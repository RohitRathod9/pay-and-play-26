import {
  bodyOf, canBook, conflict, database, DAY, demoReserve, emailPattern, endpoint,
  HOUR, midnight, readSettings, requireValid, validHour,
} from '../../../lib/db';

export const POST = endpoint(async request => {
  const { name, email, phone, start, hours, price } = await bodyOf(request);
  const ms = typeof start === 'string' ? Date.parse(start) : NaN;
  requireValid(typeof name === 'string' && !!name.trim() && name.length <= 80 &&
    typeof email === 'string' && email.length <= 254 && emailPattern.test(email) &&
    typeof phone === 'string' && /^\+[1-9]\d{7,14}$/.test(phone),
    'Enter a name, a valid email and a WhatsApp number including the country code.');
  requireValid(validHour(ms) && ms > Date.now() && Number.isInteger(hours) &&
    hours >= 1 && hours <= 24 && ms + hours * HOUR <= midnight(ms) + DAY,
    'Select consecutive hours on one day in the future.');

  const db = database();
  const settings = await readSettings(db);
  requireValid(canBook(settings), 'The host is not taking bookings right now.', 409);
  requireValid(ms + hours * HOUR <= midnight() + settings.window_days * DAY,
    'This time is outside the booking window.', 409);
  requireValid(price === settings.price, 'The hourly rate changed. Please review your total.', 409);

  const input = { name: name.trim(), email, phone, starts_at: new Date(ms).toISOString(), hours };
  if (db.demo) {
    const row = demoReserve(db.demo, input);
    return { id: row.id, amount: row.amount, expires: row.expires_at, demo: true };
  }
  const { data, error } = await db.client.rpc('reserve', {
    p_name: input.name, p_email: email, p_phone: phone, p_start: input.starts_at,
    p_hours: hours, p_price: price,
  });
  if (error?.code === '23505') requireValid(false, conflict, 409);
  if (error?.code === 'P0001') requireValid(false, 'Availability changed. Please choose again.', 409);
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  const { upi_id: upiId, qr_url } = settings;
  const params = new URLSearchParams({
    pa: upiId, pn: 'Pay and Play', am: String(row.amount), cu: 'INR', tn: row.id,
  });
  return {
    id: row.id, amount: row.amount, expires: row.expires_at,
    upi: 'upi://pay?' + params.toString().replaceAll('+', '%20'), upiId, qr_url, demo: false,
  };
});
