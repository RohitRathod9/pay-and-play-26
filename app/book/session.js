const DAY = 86400000;
const IST_OFFSET = 5.5 * 3600000;

// The console uses Indian time even when the customer's device doesn't.
export const dayInIndia = (ms = Date.now()) => new Date(ms + IST_OFFSET).toISOString().slice(0, 10);
export const addDays = (day, count) => new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);
// 24-hour HH:00 for ISO slot strings only — keep API/data format unchanged.
const hourPad = hour => String(((hour % 24) + 24) % 24).padStart(2, '0') + ':00';

/** Display label for a whole hour (0–23), e.g. 9 → "9:00 AM", 13 → "1:00 PM". */
export function hourLabel(hour) {
  const h = ((hour % 24) + 24) % 24;
  const period = h < 12 ? 'AM' : 'PM';
  return (h % 12 || 12) + ':00 ' + period;
}

export const slotStart = (day, hour) => day + 'T' + hourPad(hour) + ':00+05:30';
export const hoursLabel = hours => hours + (hours === 1 ? ' hour' : ' hours');
export const money = amount => '₹' + amount.toLocaleString('en-IN');

export function dateLabel(start) {
  return new Date(start).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function rangeLabel(start, hours) {
  const hour = new Date(Date.parse(start) + IST_OFFSET).getUTCHours();
  return hourLabel(hour) + '–' + hourLabel(hour + hours) + ' IST';
}

export const statusNames = {
  awaiting: 'Awaiting payment',
  pending: 'Verification pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  rejected: 'Payment rejected',
  completed: 'Completed',
};

export async function request(url, { body, headers, signal } = {}) {
  const response = await fetch(url, {
    cache: 'no-store',
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.error) {
    const error = new Error(data?.error || 'Could not reach Pay & Play. Please try again.');
    error.status = response.status;
    throw error;
  }
  return data;
}
