import { useState } from 'react';
import { dateLabel, dayInIndia, hoursLabel, money, rangeLabel, statusNames } from '../book/session';
import common from '../book/book.module.css';
import styles from './admin.module.css';

const actions = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  awaiting: ['cancelled'],
  confirmed: ['completed', 'cancelled'],
};
const actionNames = {
  confirmed: 'Confirm payment & booking',
  completed: 'Mark completed',
  rejected: 'Reject payment',
  cancelled: 'Cancel booking',
};
const payment = {
  awaiting: 'Awaiting payment', pending: 'Verification pending', confirmed: 'Verified',
  rejected: 'Rejected', cancelled: 'Cancelled', completed: 'Verified',
};

function SendDetails({ row, settings }) {
  const { stream_ip, stream_pin, instructions } = settings;
  if (!stream_ip) return <span>Set the host IP in Settings to send details.</span>;
  const message = [
    'Hi ' + row.name + ', your Pay & Play GTA 6 session is confirmed.',
    row.id + ' · ' + dateLabel(row.starts_at) + ' · ' + rangeLabel(row.starts_at, row.hours),
    'In Moonlight, add this host using the + button. Host IP ' + stream_ip,
    stream_pin && 'Connection info ' + stream_pin,
    instructions,
  ].filter(Boolean).join('\n\n');
  const text = encodeURIComponent(message);
  return (
    <>
      <a href={'https://wa.me/' + row.phone.slice(1) + '?text=' + text} target="_blank" rel="noreferrer">
        WhatsApp details
      </a>
      <a href={'mailto:' + encodeURIComponent(row.email).replace('%40', '@') + '?subject=' +
        encodeURIComponent('Pay & Play session ' + row.id) + '&body=' + text}>Email details</a>
    </>
  );
}

function Row({ row, settings, busy, action }) {
  function update(status) {
    const question = status === 'confirmed'
      ? 'Have you verified ' + money(row.amount) + ' and UTR ' + row.utr +
        ' in your bank or UPI app? Confirm booking ' + row.id + ' for ' + row.name + '?'
      : actionNames[status] + ' for ' + row.name + ' (' + row.id + ')?';
    if (window.confirm(question)) action({ id: row.id, status }, row.id + ' · ' + statusNames[status]);
  }
  return (
    <tr>
      <td data-label="Booking">
        <strong>{row.id}</strong>
        <span className={styles[row.status]}>{statusNames[row.status]}</span>
      </td>
      <td data-label="Customer">
        <strong>{row.name}</strong>
        <span>{row.email}</span>
        <span>{row.phone}</span>
      </td>
      <td data-label="Session">
        <strong>{dateLabel(row.starts_at)}</strong>
        <span>{rangeLabel(row.starts_at, row.hours)}</span>
        <span>{hoursLabel(row.hours)}</span>
      </td>
      <td data-label="Payment">
        <strong>{money(row.amount)} · {payment[row.status]}</strong>
        <span>{row.utr ? 'UTR ' + row.utr : 'No UTR'}</span>
      </td>
      <td data-label="Actions">
        <div className={styles.actions}>
          {actions[row.status]?.map(status =>
            <button key={status} onClick={() => update(status)} disabled={busy}
              className={status === 'confirmed' ? common.primary : ''}>
              {actionNames[status]}
            </button>)}
          {row.status === 'confirmed' && <SendDetails row={row} settings={settings} />}
          {!actions[row.status] && '—'}
        </div>
      </td>
    </tr>
  );
}

export default function Bookings({ data, busy, action }) {
  const [filter, setFilter] = useState('All bookings');
  const [search, setSearch] = useState('');
  const now = Date.now();
  const filters = {
    'All bookings': () => true,
    'Today': row => dayInIndia(Date.parse(row.starts_at)) === dayInIndia(now),
    'Upcoming': row => row.status === 'confirmed' && Date.parse(row.starts_at) >= now,
    'Pending payments': row => row.status === 'pending',
    'Confirmed': row => row.status === 'confirmed',
    'Completed': row => row.status === 'completed',
  };
  const term = search.trim().toLowerCase();
  const rows = data.bookings.filter(filters[filter]).filter(row =>
    [row.id, row.name, row.phone, row.email].some(value => value.toLowerCase().includes(term)));
  if (filter === 'Upcoming') rows.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  return (
    <>
      <div className={styles.stats} role="group" aria-label="Filter bookings">
        {Object.entries(filters).map(([label, matches]) =>
          <button key={label} aria-pressed={filter === label} onClick={() => setFilter(label)}>
            {label}
            <strong>{data.bookings.filter(matches).length}</strong>
          </button>)}
      </div>
      <div className={styles.toolbar}>
        <h2>{filter}</h2>
        <label className={common.form}>
          <input type="search" aria-label="Search bookings" placeholder="Search ID, name, phone or email"
            value={search} onChange={event => setSearch(event.target.value)} />
        </label>
      </div>
      <p className={styles.warning}>Verify the transaction in your bank or UPI app before confirming a booking.</p>
      {rows.length ? (
        <table className={styles.table} aria-label="Bookings">
          <thead><tr>
            <th>Booking</th><th>Customer</th><th>Session</th><th>Payment</th><th>Actions</th>
          </tr></thead>
          <tbody>{rows.map(row =>
            <Row key={row.id} row={row} settings={data.settings} busy={busy} action={action} />)}</tbody>
        </table>
      ) : <p className={styles.empty}>{search ? 'No bookings match that search.' : 'No bookings here yet.'}</p>}
    </>
  );
}
