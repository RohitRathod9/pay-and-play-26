import { database, endpoint, daySlots, canBook, midnight, readSettings, requireValid, DAY } from '../../../lib/db';

export const dynamic = 'force-dynamic';

export const GET = endpoint(async request => {
  const date = new URL(request.url).searchParams.get('date');
  const calendarDate = new Date(date + 'T00:00:00Z');
  requireValid(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(+calendarDate)
    && calendarDate.toISOString().slice(0, 10) === date, 'Choose a valid date.');
  const day = midnight(+calendarDate);

  const db = database();
  const settings = await readSettings(db);
  const { window_days, price, whatsapp, support_email, hold_minutes, buffer_minutes } = settings;
  const today = midnight();
  const inWindow = day >= today && day < today + window_days * DAY;
  const slots = inWindow ? await daySlots(db, day, buffer_minutes) : { taken: [], blocked: [] };
  return {
    ...slots, price, hold_minutes, window_days, demo: !!db.demo,
    available: inWindow && canBook(settings),
    whatsapp: whatsapp === '910000000000' ? '' : whatsapp, support_email,
  };
});
