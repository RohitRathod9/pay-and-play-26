'use client';

import { useState } from 'react';
import Brand from '../Brand';
import { dateLabel, dayInIndia, hourLabel, rangeLabel, request, slotStart } from '../book/session';
import common from '../book/book.module.css';
import Bookings from './Bookings';
import Settings from './Settings';
import styles from './admin.module.css';

function Availability({ blocks, action, busy }) {
  const [day, setDay] = useState(dayInIndia);
  const [hour, setHour] = useState('');
  const times = blocks.filter(time => Date.parse(time) > Date.now());
  return (
    <section className={styles.section}>
      <h2>Block an hour</h2>
      <p>Times are in India Standard Time. Only free slots can be blocked.</p>
      <form className={common.form + ' ' + styles.blockForm} onSubmit={async event => {
        event.preventDefault();
        if (await action({ block: slotStart(day, Number(hour)) }, 'Hour blocked.')) setHour('');
      }}>
        <label>Date
          <input type="date" min={dayInIndia()} value={day} required onChange={event => {
            setDay(event.target.value);
            setHour('');
          }} />
        </label>
        <label>Time slot
          <select value={hour} onChange={event => setHour(event.target.value)} required>
            <option value="">Select time</option>
            {Array.from({ length: 24 }, (_, h) =>
              <option key={h} value={h} disabled={Date.parse(slotStart(day, h)) <= Date.now()}>
                {hourLabel(h)}–{hourLabel(h + 1)}
              </option>)}
          </select>
        </label>
        <button className={common.primary} disabled={busy}>Block hour</button>
      </form>
      <h2>Blocked hours</h2>
      {times.length === 0 && <p>No upcoming hours are blocked.</p>}
      {times.map(time => (
        <div key={time} className={styles.block}>
          <div>{dateLabel(time)} <span>{rangeLabel(time, 1)}</span></div>
          <button disabled={busy} onClick={() => action({ unblock: time }, 'Hour unblocked.')}>Unblock</button>
        </div>
      ))}
    </section>
  );
}

export default function Admin() {
  const [password, setPassword] = useState('');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [tab, setTab] = useState('Bookings');

  function signOut() {
    setData(null);
    setPassword('');
    setNotice(null);
    setTab('Bookings');
  }

  async function action(body, message) {
    if (busy) return false;
    const headers = { 'x-pass': password };
    setBusy(true);
    setNotice(null);
    let saved = false;
    try {
      if (body) {
        await request('/api/admin', { headers, body });
        saved = true;
      }
      setData(await request('/api/admin', { headers }));
      if (message) setNotice({ text: message });
      return true;
    } catch (err) {
      if (err.status === 401) signOut();
      setNotice({
        error: true,
        text: saved ? 'Saved, but could not reload the dashboard. Please refresh.' : err.message,
      });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const alert = notice && (
    <div role={notice.error ? 'alert' : 'status'} className={notice.error ? common.error : common.note}>
      {notice.text}
    </div>
  );
  return (
    <div className={common.page}>
      <header className={common.header}>
        <div>
          <Brand />
          {data ? <button className={common.textButton} disabled={busy} onClick={signOut}>Sign out</button>
            : <a href="/book">Book a session</a>}
        </div>
      </header>
      <main className={common.main}>
        {!data ? (
          <section className={styles.login}>
            <h1>Admin sign in</h1>
            <p className={common.lede}>Manage sessions and verify UPI payments.</p>
            <form className={common.form} onSubmit={event => { event.preventDefault(); action(); }}>
              <label>Admin password
                <input type="password" name="password" autoComplete="current-password"
                  value={password} onChange={event => setPassword(event.target.value)} required />
              </label>
              {alert}
              <button className={common.primary} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            </form>
          </section>
        ) : (
          <>
            <div className={styles.top}>
              <h1>Host dashboard</h1>
              <button disabled={busy} onClick={() => action(null, 'Dashboard refreshed.')}>
                {busy ? 'Updating…' : 'Refresh'}
              </button>
            </div>
            {data.demo && <p className={styles.demo}>Demo data · No real payments or bookings</p>}
            <nav className={styles.tabs} aria-label="Admin sections">
              {['Bookings', 'Availability', 'Settings'].map(item =>
                <button key={item} aria-pressed={tab === item} onClick={() => {
                  setNotice(null);
                  setTab(item);
                }}>{item}</button>)}
            </nav>
            {alert && <div className={styles.notice}>{alert}</div>}
            {tab === 'Bookings' && <Bookings data={data} action={action} busy={busy} />}
            {tab === 'Availability' && <Availability blocks={data.blocks} action={action} busy={busy} />}
            {tab === 'Settings' && <Settings key={JSON.stringify(data.settings)}
              settings={data.settings} action={action} busy={busy} />}
          </>
        )}
      </main>
    </div>
  );
}
