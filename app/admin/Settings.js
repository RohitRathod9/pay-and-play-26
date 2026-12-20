import common from '../book/book.module.css';
import styles from './admin.module.css';

export default function Settings({ settings, busy, action }) {
  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form);
    values.available = form.has('available');
    values.whatsapp = values.whatsapp.replace(/[\s()+-]/g, '');
    for (const key of ['price', 'window_days', 'hold_minutes', 'buffer_minutes']) {
      values[key] = Number(values[key]);
    }
    await action({ settings: values }, 'Settings saved.');
    window.scrollTo(0, 0);
  }
  return (
    <form className={common.form + ' ' + styles.settings} onSubmit={save}>
      <fieldset>
        <legend>Booking settings</legend>
        <label className={styles.toggle}>
          <input type="checkbox" name="available" defaultChecked={settings.available} />
          Accept new bookings
        </label>
        <label>Hourly price (₹)
          <input type="number" name="price" min={1} max={100000} defaultValue={settings.price} required />
        </label>
        <label>Booking window (days)
          <input type="number" name="window_days" min={1} max={90} defaultValue={settings.window_days} required />
        </label>
        <label>Payment hold (minutes)
          <input type="number" name="hold_minutes" min={1} max={60} defaultValue={settings.hold_minutes} required />
        </label>
        <label>Buffer between sessions (minutes)
          <input type="number" name="buffer_minutes" min={0} max={60} defaultValue={settings.buffer_minutes} required />
        </label>
        <p>Any buffer above zero leaves a full hour free between separate bookings, since sessions start on the hour.</p>
      </fieldset>
      <fieldset>
        <legend>Payment & support</legend>
        <label>UPI ID
          <input name="upi_id" defaultValue={settings.upi_id} maxLength={193} required />
        </label>
        <label>UPI QR image URL (optional)
          <input name="qr_url" type="url" placeholder="https://" pattern="https://.+" maxLength={2048}
            defaultValue={settings.qr_url} />
        </label>
        <p>Leave the image URL blank to generate a QR code with the exact booking amount.</p>
        <label>WhatsApp with country code
          <input name="whatsapp" type="tel" placeholder="+91 98765 43210" defaultValue={settings.whatsapp} />
        </label>
        <label>Support email
          <input type="email" name="support_email" maxLength={254} defaultValue={settings.support_email} />
        </label>
      </fieldset>
      <fieldset>
        <legend>Private connection details</legend>
        <p>These details are included when you share a confirmed session by email or WhatsApp. Never enter your PSN password.</p>
        <label>Streaming IP address
          <input name="stream_ip" maxLength={255} defaultValue={settings.stream_ip} autoComplete="off" />
        </label>
        <label>PIN or connection information
          <input name="stream_pin" maxLength={128} defaultValue={settings.stream_pin} autoComplete="off" />
        </label>
        <label className={styles.full}>Session instructions
          <textarea name="instructions" rows="4" maxLength={2000} defaultValue={settings.instructions} />
        </label>
      </fieldset>
      <button className={common.primary} disabled={busy}>Save settings</button>
    </form>
  );
}
