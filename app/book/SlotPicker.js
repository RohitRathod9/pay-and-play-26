import { addDays, hourLabel, hoursLabel, money, rangeLabel, slotStart } from './session';
import SessionSummary from './SessionSummary';
import styles from './book.module.css';

const parts = ['Night', 'Morning', 'Afternoon', 'Evening'];
const labels = {
  free: 'Available', selected: 'Selected', taken: 'Booked', blocked: 'Unavailable', past: 'Past',
};

function DatePicker({ today, date, onDate, windowDays }) {
  const last = addDays(today, windowDays - 1);
  const tomorrow = addDays(today, 1);
  const custom = date > tomorrow;
  return (
    <div className={styles.dates} role="group" aria-label="Booking date">
      <button aria-pressed={date === today} onClick={() => onDate(today)}>Today</button>
      {windowDays > 1 &&
        <button aria-pressed={date === tomorrow} onClick={() => onDate(tomorrow)}>Tomorrow</button>}
      {windowDays > 2 &&
        <label className={styles.calendar} data-active={custom}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M7 3v5m10-5v5M3 11h18" strokeLinecap="round" />
          </svg>
          {custom ? new Date(date).toLocaleDateString('en-GB', {
            day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata',
          }) : 'Pick date'}
          <input type="date" aria-label="Pick a date" min={today} max={last} value={date}
            onChange={event => {
              const next = event.target.value;
              if (next >= today && next <= last) onDate(next);
            }} />
        </label>}
    </div>
  );
}

function Timeline({ slots }) {
  return (
    <div className={styles.timeline}>
      <div className={styles.meter} aria-hidden="true">
        {slots.map((state, h) => <span key={h} className={styles[state]} />)}
      </div>
      <div className={styles.scale} aria-hidden="true">
        {[0, 6, 12, 18, 0].map((h, i) => <span key={i}>{hourLabel(h)}</span>)}
      </div>
      <div className={styles.legend}>
        {['free', 'selected', 'taken', 'blocked'].map(state => (
          <span key={state}><i className={styles[state]} />{labels[state]}</span>
        ))}
      </div>
    </div>
  );
}

export default function SlotPicker({ date, today, info, selected, session, onDate, onSelect, onContinue }) {
  const slots = Array.from({ length: 24 }, (_, hour) => {
    const time = Date.parse(slotStart(date, hour));
    if (time <= Date.now()) return 'past';
    if (info.taken.includes(time)) return 'taken';
    if (!info.available || info.blocked.includes(time)) return 'blocked';
    return selected.includes(hour) ? 'selected' : 'free';
  });
  const firstFree = slots.findIndex(state => state === 'free' || state === 'selected');

  function pick(hour) {
    const index = selected.indexOf(hour);
    if (index === 0) onSelect(selected.slice(1));
    else if (index > 0) onSelect(selected.slice(0, index));
    else if (hour === selected[0] - 1) onSelect([hour, ...selected]);
    else if (hour === selected.at(-1) + 1) onSelect([...selected, hour]);
    else onSelect([hour]);
  }

  return (
    <div className={styles.layout}>
      <div>
        <h1>Book your session</h1>
        <p className={styles.lede}>{money(info.price)} per hour. Pick consecutive hours to play longer. All times are IST.</p>
        <DatePicker today={today} date={date} onDate={onDate} windowDays={info.window_days} />
        <section className={styles.schedule} aria-label="Hourly slots">
          <Timeline slots={slots} />
          <div className={styles.groups}>
            <div className={styles.note}>
              {info.demo && <strong>Demo · Use test details only. </strong>}
              {!info.available ? 'The host has paused bookings.'
                : firstFree < 0 ? 'No slots left. Try a different date.'
                : firstFree >= 6 ? <a href={'#period-' + Math.floor(firstFree / 6)}>Jump to {hourLabel(firstFree)} ↓</a>
                : 'Each slot lasts one hour.'}
            </div>
            {parts.map((part, group) => {
              const batch = slots.slice(group * 6, group * 6 + 6);
              const count = batch.filter(state => state === 'free').length;
              return (
                <section key={part} id={'period-' + group} className={styles.group}>
                  <h2>{part} <small>{count || 'None'} free</small></h2>
                  <div className={styles.hours}>
                    {batch.map((state, i) => {
                      const hour = group * 6 + i;
                      return (
                        <button key={hour} className={styles[state]} onClick={() => pick(hour)}
                          disabled={state !== 'free' && state !== 'selected'} aria-pressed={state === 'selected'}
                          aria-label={hourLabel(hour) + '–' + hourLabel(hour + 1) + ', ' + labels[state]}>
                          <span>{hourLabel(hour)}</span><small>{labels[state]}</small>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </section>
      </div>
      {session ? (
        <>
          <div className={styles.desktopSummary}>
            <SessionSummary session={session}>
              <button className={styles.primary} onClick={onContinue}>Continue</button>
              <button className={styles.textButton} onClick={() => onSelect([])}>Clear selection</button>
            </SessionSummary>
          </div>
          <div className={styles.sticky}>
            <div aria-live="polite">
              <strong>{hoursLabel(session.hours)} · {money(session.amount)}</strong>
              <small>{rangeLabel(session.start, session.hours)}</small>
            </div>
            <button className={styles.primary} onClick={onContinue}>Continue</button>
          </div>
        </>
      ) : (
        <aside className={styles.summary}>
          <h2>Pick a slot</h2>
          <p>Choose your hours. We’ll hold them for up to {info.hold_minutes} minutes while you pay by UPI.</p>
        </aside>
      )}
    </div>
  );
}
