'use client';

import { useEffect, useState } from 'react';
import Brand from '../Brand';
import { addDays, dayInIndia, money, request, slotStart } from './session';
import SessionSummary from './SessionSummary';
import SlotPicker from './SlotPicker';
import Payment from './Payment';
import styles from './book.module.css';

const RECEIPT = 'pay-and-play.session';

function Details({ info, session, onBack, onBooked, onConflict }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const name = form.get('name').trim();
    const email = form.get('email').trim();
    const phone = form.get('phone').replace(/[\s()-]/g, '');
    if (!name) return setError('Enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email address.');
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) return setError('Include your country code, for example +919876543210.');
    setBusy(true);
    setError('');
    try {
      const result = await request('/api/book', { body: {
        name, email, phone, start: session.start, hours: session.hours, price: info.price,
      } });
      onBooked({ ...session, name, ...result });
    } catch (err) {
      if (err.status === 409) onConflict(err.message);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.layout}>
      <section className={styles.checkout}>
        <h1>Your details</h1>
        <p className={styles.lede}>We’ll use your email and WhatsApp to send connection details.</p>
        <form className={styles.form} onSubmit={submit}>
          {info.demo && <p className={styles.note}>Demo booking · Use test details only. No payment will be taken.</p>}
          <label>Full name
            <input name="name" autoComplete="name" placeholder="Your full name" maxLength={80} required />
          </label>
          <label>Email address
            <input name="email" type="email" autoComplete="email" placeholder="name@example.com" maxLength={254} required />
          </label>
          <label>WhatsApp number with country code
            <input name="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" maxLength={24} required />
          </label>
          <p>After you reserve, you’ll have up to {info.hold_minutes} minutes to pay and submit your UPI reference.</p>
          {error && <div role="alert" className={styles.error}>{error}</div>}
          <button className={styles.primary} disabled={busy}>
            {busy ? 'Reserving…' : 'Reserve and pay ' + money(session.amount)}
          </button>
          <button type="button" className={styles.textButton} disabled={busy} onClick={onBack}>Change slots</button>
        </form>
      </section>
      <SessionSummary session={session} />
    </div>
  );
}

export default function Book() {
  const [date, setDate] = useState('');
  const [info, setInfo] = useState(null);
  const [selected, setSelected] = useState([]);
  const [details, setDetails] = useState(false);
  const [booking, setBooking] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const today = dayInIndia();
  const session = selected.length && info ? {
    start: slotStart(date, selected[0]), hours: selected.length, amount: info.price * selected.length,
  } : null;

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('date');
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested));
    setDate(valid && requested >= dayInIndia() ? requested : dayInIndia());
    try {
      const saved = JSON.parse(sessionStorage.getItem(RECEIPT));
      if (saved?.id && Number.isFinite(Date.parse(saved.start)) && saved.amount) setBooking(saved);
    } catch {
      // Storage may be disabled in a private browser.
    }
  }, []);

  useEffect(() => {
    if (!date || booking || details) return;
    const abort = new AbortController();
    let timer;
    async function load() {
      try {
        const data = await request('/api/slots?date=' + date, { signal: abort.signal });
        if (abort.signal.aborted) return;
        if (date < dayInIndia() || date >= addDays(dayInIndia(), data.window_days)) {
          setDate(dayInIndia());
          setSelected([]);
          setInfo(null);
          return;
        }
        setInfo(data);
        setError('');
        setSelected(current => current.some(hour => {
          const time = Date.parse(slotStart(date, hour));
          return !data.available || time <= Date.now() || data.taken.includes(time) || data.blocked.includes(time);
        }) ? [] : current);
        timer = setTimeout(load, 30000);
      } catch (err) {
        if (!abort.signal.aborted) setError(err.message);
      }
    }
    load();
    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [date, booking, refresh, details]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [details, booking]);

  function save(result) {
    setBooking(result);
    setDetails(false);
    try {
      sessionStorage.setItem(RECEIPT, JSON.stringify(result));
    } catch {
      // Keep checkout usable without storage.
    }
  }

  function reset() {
    try {
      sessionStorage.removeItem(RECEIPT);
    } catch {}
    setBooking(null);
    setSelected([]);
    setInfo(null);
    setDate(dayInIndia());
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div><Brand /><a href="/#how">How it works</a></div>
      </header>
      <main className={styles.main}>
        {notice && <p role="alert" className={styles.error}>{notice}</p>}
        {booking ? <Payment booking={booking} onNew={reset} />
          : details && session ? (
            <Details session={session} info={info} onBooked={save} onBack={() => setDetails(false)}
              onConflict={message => {
                setNotice(message);
                setSelected([]);
                setInfo(null);
                setDetails(false);
              }} />
          ) : error ? (
            <div className={styles.panel}>
              <h1>Booking unavailable</h1>
              <p role="alert">{error}</p>
              <button className={styles.secondary} onClick={() => {
                setInfo(null);
                setError('');
                setDate(dayInIndia());
                setRefresh(value => value + 1);
              }}>Try again</button>
              <a href="/#contact">Contact support</a>
            </div>
          ) : info ? (
            <SlotPicker date={date} today={today} info={info} session={session} selected={selected}
              onDate={next => {
                if (next === date) return;
                setDate(next);
                setNotice('');
                setInfo(null);
                setSelected([]);
              }}
              onSelect={slots => {
                setSelected(slots);
                setNotice('');
              }}
              onContinue={() => setDetails(true)} />
          ) : <><h1>Book your session</h1><p className={styles.lede} role="status">Checking availability…</p></>}
      </main>
    </div>
  );
}
