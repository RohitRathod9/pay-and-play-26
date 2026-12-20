import { useEffect, useRef, useState } from 'react';
import SessionSummary from './SessionSummary';
import { money, request, statusNames } from './session';
import styles from './book.module.css';

function PaymentCode({ booking }) {
  const [qr, setQr] = useState(booking.qr_url);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!booking.qr_url && booking.upi) {
      import('qrcode').then(({ default: QR }) => QR.toDataURL(booking.upi, { width: 320 }))
        .then(setQr).catch(() => setFailed(true));
    }
  }, [booking]);

  return (
    <div className={styles.code}>
      {failed ? <p>QR unavailable. Use the UPI ID below.</p> : qr &&
        <img src={qr} width="208" height="208" alt="UPI payment QR code"
          referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
      <p>Pay <strong>{money(booking.amount)}</strong> to <strong>{booking.upiId}</strong>.</p>
      {booking.upi?.startsWith('upi://pay?') &&
        <a className={styles.secondary} href={booking.upi}>Pay using UPI</a>}
    </div>
  );
}

function UtrForm({ booking, onStatus }) {
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const utr = new FormData(event.currentTarget).get('utr').trim();
      const data = await request('/api/pay', { body: { id: booking.id, utr } });
      onStatus(data.status);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  if (!paid) return (
    <>
      {!booking.demo && <PaymentCode booking={booking} />}
      <button className={styles.primary} onClick={() => setPaid(true)}>I have paid</button>
    </>
  );
  return (
    <form onSubmit={submit} className={styles.form}>
      <label>
        UPI transaction reference (UTR)
        <input name="utr" type="text" inputMode="numeric" autoComplete="off"
          required pattern="[0-9]{12}" maxLength={12} title="Enter all 12 digits from your receipt"
          placeholder="12-digit UTR" autoFocus />
      </label>
      <p>{booking.demo ? 'Use a unique 12-digit test number, such as 123456789012.'
        : 'Find the 12 digits on your UPI receipt. The host will verify the payment before confirming your booking.'}</p>
      {error && <div role="alert" className={styles.error}>{error}</div>}
      <button className={styles.primary} disabled={busy}>{busy ? 'Submitting…' : 'Submit for verification'}</button>
      <button type="button" className={styles.textButton} disabled={busy} onClick={() => setPaid(false)}>
        Back to payment
      </button>
    </form>
  );
}

const explanations = {
  pending: 'We received your reference. The host will check the payment and confirm your booking here. Please don’t pay again.',
  rejected: 'The host could not verify your payment. If you were charged, share your booking ID and UPI reference with support.',
  cancelled: 'Your slots have been released. If you already paid, contact support with your booking ID and UPI reference.',
  completed: 'Your GTA 6 session has ended. Thanks for playing!',
  expired: 'The payment window has closed. Please don’t pay. If you already paid, contact support with your booking ID and UPI reference.',
};

function clock(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export default function Payment({ booking, onNew }) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [refresh, setRefresh] = useState(0);
  const title = useRef(null);
  const remaining = Math.max(0, Math.ceil((Date.parse(booking.expires) - now) / 1000));
  const expired = status === 'awaiting' && remaining === 0;
  const displayStatus = expired ? 'expired' : status;
  const waiting = status === 'awaiting' || status === 'pending';

  useEffect(() => {
    if (status !== 'awaiting') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status]);

  // Do not present a payment link from storage until the server verifies the hold.
  useEffect(() => {
    const abort = new AbortController();
    let timer;
    async function check() {
      setBusy(true);
      try {
        const result = await request('/api/pay?id=' + encodeURIComponent(booking.id), { signal: abort.signal });
        if (abort.signal.aborted) return;
        setNow(Date.now());
        setStatus(result.status);
        setError('');
        if (['awaiting', 'pending'].includes(result.status)) timer = setTimeout(check, 15000);
      } catch (err) {
        if (!abort.signal.aborted) setError(err.message);
      } finally {
        if (!abort.signal.aborted) setBusy(false);
      }
    }
    check();
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [booking.id, refresh, expired]);

  useEffect(() => {
    if (displayStatus) title.current?.focus({ preventScroll: true });
  }, [displayStatus]);

  return (
    <div className={styles.layout}>
      <section className={styles.checkout}>
        <h1 tabIndex={-1} ref={title}>
          {displayStatus === 'confirmed' ? 'Your GTA 6 session is confirmed!'
            : expired ? 'Hold expired' : statusNames[status] || 'Checking your booking…'}
        </h1>
        <div className={styles.panel}>
          {booking.demo && <p className={styles.note}>Demo booking · Use test data only. Do not send money.</p>}
          {displayStatus === 'awaiting' &&
            <>
              <p>We’ll hold your slot for <strong className={styles.clock}>{clock(remaining)}</strong> more.
                Submit your UTR before the timer ends.</p>
              <UtrForm booking={booking} onStatus={next => {
                setStatus(next);
                setRefresh(value => value + 1);
              }} />
            </>}
          {displayStatus === 'confirmed' &&
            <>
              <p>You’ll receive your connection details by email and WhatsApp 10–15 minutes before your slot starts.</p>
              <p>Install the official Moonlight app before your session.</p>
              <a className={styles.primary} href="/#guide">Open the setup guide</a>
            </>}
          {explanations[displayStatus] && <p>{explanations[displayStatus]}</p>}
          {error && <div role="alert" className={styles.error}>{error}</div>}
          {(waiting || !status || error) &&
            <button className={styles.secondary} disabled={busy} onClick={() => setRefresh(value => value + 1)}>
              {busy ? 'Checking…' : 'Check status'}
            </button>}
          <div className={styles.links}>
            <a href="/">Back to home</a>
            <a href="/#contact">Contact support</a>
            <button className={styles.textButton} onClick={() => {
              if (!status || waiting || status === 'confirmed') {
                if (!window.confirm('Start another booking? This will close your current receipt without cancelling it. Save your booking ID first.')) return;
              }
              onNew();
            }}>New booking</button>
          </div>
        </div>
      </section>
      <SessionSummary session={booking} status={expired ? 'Expired' : status} />
    </div>
  );
}
