import { bodyOf, database, endpoint, requireValid, result } from '../../../lib/db';

export const dynamic = 'force-dynamic';

function validateId(id) {
  requireValid(typeof id === 'string' && /^(PP|DEMO)-[A-F0-9]{12,24}$/.test(id), 'Invalid booking ID.');
}

export const GET = endpoint(async request => {
  const id = new URL(request.url).searchParams.get('id');
  validateId(id);
  const { client, demo } = database();
  const row = demo
    ? demo.bookings.find(item => item.id === id)
    : await result(client.from('bookings').select('status,expires_at').eq('id', id).maybeSingle());
  requireValid(row, 'Booking not found.', 404);
  if (client && row.status === 'awaiting' && Date.parse(row.expires_at) <= Date.now()) {
    await result(client.rpc('release_expired'));
    // A UTR submitted just before the deadline may have won the race.
    return result(client.from('bookings').select('status').eq('id', id).single());
  }
  return { status: row.status };
});

export const POST = endpoint(async request => {
  const { id, utr } = await bodyOf(request);
  validateId(id);
  requireValid(typeof utr === 'string' && /^\d{12}$/.test(utr), 'Enter the 12-digit reference from your UPI receipt.');
  const { client, demo } = database();
  const message = 'Hold expired or reference already used. If you paid, contact support.';
  if (demo) {
    const row = demo.bookings.find(item => item.id === id && item.status === 'awaiting');
    requireValid(row && !demo.bookings.some(item => item.utr === utr), message, 409);
    Object.assign(row, { utr, status: 'pending' });
  } else {
    const { data, error } = await client.from('bookings').update({ utr, status: 'pending' })
      .eq('id', id).eq('status', 'awaiting').gt('expires_at', new Date().toISOString()).select('id');
    if (error && error.code !== '23505') throw error;
    requireValid(data?.length, message, 409);
  }
  return { status: 'pending' };
});
