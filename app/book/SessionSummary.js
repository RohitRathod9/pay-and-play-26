import { dateLabel, hoursLabel, money, rangeLabel, statusNames } from './session';
import styles from './book.module.css';

export default function SessionSummary({ session, status, children }) {
  const { id, name, start, hours, amount } = session;
  return (
    <aside className={styles.summary} aria-label="Booking summary">
      <h2>Your session</h2>
      <p>Grand Theft Auto VI · PS5</p>
      <dl>
        {id && <><dt>Booking ID</dt><dd>{id}</dd></>}
        {name && <><dt>Name</dt><dd>{name}</dd></>}
        <dt>Date</dt><dd>{dateLabel(start)}</dd>
        <dt>Time</dt><dd>{rangeLabel(start, hours)}</dd>
        <dt>Duration</dt><dd>{hoursLabel(hours)}</dd>
        {status && <><dt>Status</dt><dd>{statusNames[status] || status}</dd></>}
      </dl>
      <div className={styles.total}>
        <span>{['confirmed', 'completed'].includes(status) ? 'Amount paid' : 'Total'}</span>
        <strong>{money(amount)}</strong>
      </div>
      {children}
    </aside>
  );
}
