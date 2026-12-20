import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
const IST = 5.5 * HOUR;
export const midnight = (ms = Date.now()) => Math.floor((ms + IST) / DAY) * DAY - IST;
export const validHour = ms => Number.isFinite(ms) && (ms + IST) % HOUR === 0;
export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const upiPattern = /^[\w.-]{2,128}@[\w.-]{2,64}$/;

class RequestError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function requireValid(condition, message, status = 400) {
  if (!condition) throw new RequestError(message, status);
}

export function endpoint(handle) {
  return async request => {
    try {
      const result = await handle(request);
      return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
    } catch (error) {
      if (error instanceof RequestError) {
        return Response.json({ error: error.message }, { status: error.status });
      }
      if (error instanceof SyntaxError) {
        return Response.json({ error: 'Invalid request.' }, { status: 400 });
      }
      console.error('Booking service error', error.code || error.name);
      return Response.json({ error: 'Bookings are temporarily unavailable. Please try again later.' }, { status: 503 });
    }
  };
}

export async function bodyOf(request) {
  const body = await request.json();
  requireValid(body && typeof body === 'object' && !Array.isArray(body), 'Invalid request.');
  return body;
}

// Only used in the local dev server when neither Supabase secret exists.
// All demo state is process-local. Payment links are never emitted in this mode.
function preview() {
  if (!globalThis.payPlayDemo) {
    globalThis.payPlayDemo = {
      settings: {
        price: 199, hold_minutes: 10, window_days: 14, available: true, buffer_minutes: 0,
        whatsapp: '', support_email: '', upi_id: 'demo@upi', qr_url: '',
        stream_ip: '', stream_pin: '', instructions: '',
      },
      bookings: [],
      blocks: new Set(),
    };
  }
  const data = globalThis.payPlayDemo;
  for (const row of data.bookings) {
    if (row.status === 'awaiting' && Date.parse(row.expires_at) <= Date.now()) row.status = 'cancelled';
  }
  return data;
}

export function database() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (process.env.NODE_ENV === 'development' && !url && !key) return { demo: preview() };
  requireValid(url && key, 'Online booking is not configured yet.', 503);
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, options) => fetch(url, { ...options, cache: 'no-store' }) },
  });
  return { client };
}

export async function result(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function readSettings({ client, demo }) {
  return demo ? demo.settings : result(client.from('settings').select('*').eq('id', 1).single());
}

export function canBook(settings) {
  return settings.available && upiPattern.test(settings.upi_id) && settings.upi_id !== 'yourname@upi';
}

function demoHours(demo) {
  const hours = [...demo.blocks].map(starts_at => ({ starts_at, booking_id: null }));
  for (const row of demo.bookings) {
    if (['cancelled', 'rejected'].includes(row.status)) continue;
    for (let i = 0; i < row.hours; i++) {
      hours.push({ starts_at: new Date(Date.parse(row.starts_at) + i * HOUR).toISOString(), booking_id: row.id });
    }
  }
  return hours;
}

export function availability(rows, day, buffer) {
  const taken = new Set();
  const blocked = new Set();
  for (const row of rows) {
    const time = Date.parse(row.starts_at);
    if (row.booking_id) {
      taken.add(time);
      if (buffer > 0) {
        blocked.add(time - HOUR);
        blocked.add(time + HOUR);
      }
    } else blocked.add(time);
  }
  const withinDay = time => time >= day && time < day + DAY;
  return {
    taken: [...taken].filter(withinDay),
    blocked: [...blocked].filter(time => withinDay(time) && !taken.has(time)),
  };
}

export async function daySlots({ client, demo }, day, buffer) {
  if (demo) return availability(demoHours(demo), day, buffer);
  await result(client.rpc('release_expired'));
  const rows = await result(client.from('slots').select('starts_at,booking_id')
    .gte('starts_at', new Date(day - HOUR).toISOString())
    .lt('starts_at', new Date(day + DAY + HOUR).toISOString()));
  return availability(rows, day, buffer);
}

export const conflict = 'One of these hours is no longer free. Please choose another time.';

export function demoReserve(demo, booking) {
  const time = Date.parse(booking.starts_at);
  const { taken, blocked } = availability(demoHours(demo), midnight(time), demo.settings.buffer_minutes);
  for (let i = 0; i < booking.hours; i++) {
    const hour = time + i * HOUR;
    requireValid(!taken.includes(hour) && !blocked.includes(hour), conflict, 409);
  }
  const row = {
    ...booking, id: 'DEMO-' + randomBytes(8).toString('hex').toUpperCase(),
    created_at: new Date().toISOString(), amount: booking.hours * demo.settings.price,
    status: 'awaiting', utr: null,
    expires_at: new Date(Math.min(time, Date.now() + demo.settings.hold_minutes * 60000)).toISOString(),
  };
  demo.bookings.unshift(row);
  return row;
}

export function demoBlock(demo, time) {
  requireValid(!demoHours(demo).some(row => row.starts_at === time), 'Hour already taken.', 409);
  demo.blocks.add(time);
}
