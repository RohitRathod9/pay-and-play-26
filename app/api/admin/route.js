import { timingSafeEqual } from 'node:crypto';
import {
  bodyOf, database, demoBlock, emailPattern, endpoint, readSettings, requireValid,
  result, upiPattern, validHour,
} from '../../../lib/db';

export const dynamic = 'force-dynamic';

function authenticate(request) {
  const password = Buffer.from(process.env.ADMIN_PASSWORD || '');
  const supplied = Buffer.from(request.headers.get('x-pass') || '');
  requireValid(password.length, 'Admin access is not configured.', 503);
  requireValid(password.length === supplied.length && timingSafeEqual(password, supplied),
    'Incorrect password.', 401);
}

async function listRows(query) {
  const rows = [];
  const pageSize = 500;
  while (true) {
    const page = await result(query.range(rows.length, rows.length + pageSize - 1));
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export const GET = endpoint(async request => {
  authenticate(request);
  const db = database();
  const { client, demo } = db;
  if (demo) {
    return { demo: true, settings: demo.settings, blocks: [...demo.blocks].sort(), bookings: demo.bookings };
  }
  await result(client.rpc('release_expired'));
  const [bookings, blocks, settings] = await Promise.all([
    listRows(client.from('bookings').select('*').order('starts_at', { ascending: false }).order('id')),
    listRows(client.from('slots').select('starts_at').is('booking_id', null)
      .gt('starts_at', new Date().toISOString()).order('starts_at')),
    readSettings(db),
  ]);
  return { bookings, blocks: blocks.map(row => row.starts_at), settings, demo: false };
});

function validateSettings(values) {
  const settings = {};
  for (const [field, min, max] of [
    ['price', 1, 100000], ['window_days', 1, 90], ['hold_minutes', 1, 60], ['buffer_minutes', 0, 60],
  ]) {
    const value = values[field];
    requireValid(Number.isInteger(value) && value >= min && value <= max,
      'Check the hourly price, booking window, hold time and buffer.');
    settings[field] = value;
  }
  requireValid(typeof values.available === 'boolean', 'Choose a booking availability.');
  settings.available = values.available;
  for (const [field, max] of Object.entries({
    upi_id: 193, whatsapp: 15, support_email: 254, qr_url: 2048,
    stream_ip: 255, stream_pin: 128, instructions: 2000,
  })) {
    const value = values[field] ?? '';
    requireValid(typeof value === 'string' && value.length <= max, 'One of the settings is too long.');
    settings[field] = value.trim();
  }
  requireValid(upiPattern.test(settings.upi_id) && settings.upi_id !== 'yourname@upi', 'Enter your UPI ID.');
  requireValid(!settings.whatsapp || /^[1-9]\d{7,14}$/.test(settings.whatsapp), 'Enter WhatsApp digits with country code.');
  requireValid(!settings.support_email || emailPattern.test(settings.support_email), 'Enter a valid email address.');
  requireValid(!settings.qr_url || (URL.canParse(settings.qr_url) && new URL(settings.qr_url).protocol === 'https:'),
    'Enter an HTTPS link for your QR code.');
  return settings;
}

const transitions = new Map([
  ['confirmed', ['pending']],
  ['rejected', ['pending']],
  ['completed', ['confirmed']],
  ['cancelled', ['awaiting', 'pending', 'confirmed']],
]);

export const POST = endpoint(async request => {
  authenticate(request);
  const { id, status, block, unblock, settings } = await bodyOf(request);
  const { demo, client } = database();
  if (settings) {
    const next = validateSettings(settings);
    if (demo) demo.settings = next;
    else await result(client.from('settings').update(next).eq('id', 1).select('id').single());
    return { ok: true };
  }
  if (block || unblock) {
    const ms = Date.parse(block || unblock);
    requireValid(validHour(ms) && (!block || ms > Date.now()), 'Choose a valid future hour in IST.');
    const starts_at = new Date(ms).toISOString();
    if (demo) {
      if (block) demoBlock(demo, starts_at);
      else demo.blocks.delete(starts_at);
    } else if (block) {
      await result(client.rpc('release_expired'));
      const { error } = await client.from('slots').insert({ starts_at });
      requireValid(error?.code !== '23505', 'This hour is already taken.', 409);
      if (error) throw error;
    } else {
      await result(client.from('slots').delete().eq('starts_at', starts_at).is('booking_id', null));
    }
    return { ok: true };
  }
  const from = transitions.get(status);
  requireValid(from && typeof id === 'string' && !!id, 'Invalid booking action.');
  const changed = 'Booking changed. Refresh and try again.';
  if (demo) {
    const row = demo.bookings.find(item => item.id === id && from.includes(item.status));
    requireValid(row, changed, 409);
    row.status = status;
  } else {
    const rows = await result(client.from('bookings').update({ status }).eq('id', id)
      .in('status', from).select('id'));
    requireValid(rows.length, changed, 409);
    if (status === 'rejected' || status === 'cancelled') await result(client.rpc('release_expired'));
  }
  return { ok: true };
});
