import { useState } from 'react';
import { Icon } from './homeIcons';
import { hourLabel } from './book/session';
import styles from './home.module.css';

const steps = [
  ['Book your slot', 'Choose your date and consecutive hours. Add your name, email and WhatsApp number.'],
  ['Pay with UPI', 'Pay the amount shown before the hold expires. Submit the 12-digit UTR so your host can verify the payment.'],
  ['Get connection details', 'Once confirmed, you’ll receive the address and pairing instructions by email and WhatsApp 10–15 minutes before your slot.'],
  ['Play GTA 6', 'Open Moonlight, add the host and follow the pairing instructions. Start the stream when your session begins.'],
];

function Example({ step, price }) {
  return (
    <figure className={styles.example}>
      <figcaption>Example <span>Step {step + 1} of 4</span></figcaption>
      {step === 0 && (
        <div>
          <h3>Evening <small>IST</small></h3>
          <div className={styles.exampleSlots}>
            {[18, 19, 20, 21, 22, 23].map(h => (
              <div key={h} data-active={h === 19}>{hourLabel(h)}<small>{h === 19 ? 'Selected' : 'Free'}</small></div>
            ))}
          </div>
        </div>
      )}
      {step === 1 && (
        <div>
          <h3>Payment summary</h3>
          <p>Time <span>{hourLabel(19)} – {hourLabel(20)} IST</span></p>
          <p>Duration <span>1 hour</span></p>
          <p>Amount <span>{price || 'Hourly rate'}</span></p>
          <p>Method <span>UPI</span></p>
        </div>
      )}
      {step === 2 && (
        <div>
          <h3><Icon name="mail" /> Session confirmed</h3>
          <p>Starts at <span>{hourLabel(19)} IST</span></p>
          <p>Details sent by <span>6:50 PM IST</span></p>
          <p>Check <span>Email &amp; WhatsApp</span></p>
        </div>
      )}
      {step === 3 && (
        <div>
          <img src="/images/Jason_Lucia_Lock_And_Load_square.jpg" loading="lazy" alt="Jason and Lucia at sunset" />
          <h3><Icon name="play" /> Grand Theft Auto VI</h3>
        </div>
      )}
    </figure>
  );
}

export function HowItWorks({ price }) {
  const [step, setStep] = useState(0);
  return (
    <section id="how" className={styles.section}>
      <div className={styles.wrap}>
        <h2>How it works</h2>
        <div className={styles.columns + ' ' + styles.walkthrough}>
          <ol>
            {steps.map(([title, instructions], i) => (
              <li key={title}>
                <button type="button" onClick={() => setStep(i)} aria-expanded={i === step}
                  aria-controls={'step-' + i}>
                  <span>{i + 1}</span> {title}
                </button>
                <p id={'step-' + i} hidden={i !== step}>{instructions}</p>
              </li>
            ))}
          </ol>
          <Example step={step} price={price} />
        </div>
      </div>
    </section>
  );
}

const clients = [
  {
    name: 'Android',
    icon: 'phone',
    link: 'https://play.google.com/store/apps/details?id=com.limelight',
    button: 'Get it on Google Play',
    install: 'Install Moonlight Game Streaming from Google Play on your Android phone.',
  },
  {
    name: 'Windows PC',
    icon: 'monitor',
    link: 'https://github.com/moonlight-stream/moonlight-qt/releases',
    button: 'Get Moonlight for Windows',
    install: 'Download the Windows installer for your PC from the latest Moonlight release and run it.',
  },
];

export function Guide({ hasContact }) {
  const [device, setDevice] = useState(clients[0]);
  return (
    <section id="guide" className={styles.section + ' ' + styles.guide}>
      <div className={styles.wrap + ' ' + styles.columns}>
        <div>
          <h2>How to play GTA 6 remotely</h2>
          <div className={styles.devices} role="group" aria-label="Your device">
            {clients.map(client => (
              <button type="button" key={client.name} aria-pressed={device === client} onClick={() => setDevice(client)}>
                <Icon name={client.icon} /> {client.name}
              </button>
            ))}
          </div>
          <a href={device.link} className={styles.action} target="_blank" rel="noopener noreferrer">
            <Icon name="download" /> {device.button}
          </a>
          <p className={styles.notice}>Only install the official Moonlight app from the links here. You don’t need any other app.</p>
        </div>
        <div>
          <ol>
            <li>{device.install}</li>
            <li>Open Moonlight and choose <b>+</b> to add a host.</li>
            <li>Enter the IP address your host sent by email and WhatsApp.</li>
            <li>Select the host. If Moonlight shows a PIN, send it privately to your host for pairing.</li>
            <li>Once paired, select the stream your host specified and start playing.</li>
          </ol>
          <details className={styles.disclosure}>
            <summary>Having trouble connecting?</summary>
            <p>
              Check the address and your start time. Restart Moonlight and try a stable Wi-Fi or wired connection. For stuttering, lower the resolution or bitrate.
              {hasContact && <> If you still can’t connect, <a href="#contact">contact your host</a> with your booking ID.</>}
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}

const questions = [
  ['How does Pay & Play work?', 'You rent time on our PS5. Reserve your hours, pay by UPI and submit the transaction reference. Your host checks the payment, confirms your booking and sends private streaming instructions.'],
  ['Can I play GTA 6 on Android?', 'Yes. Use the Moonlight app on a compatible Android phone. The game runs on our console and streams to your phone.'],
  ['Can I play GTA 6 on Windows?', 'Yes. Install Moonlight on your Windows PC or laptop and connect a compatible gamepad before your session.'],
  ['Do I need to purchase GTA 6 separately?', 'No. Access to the game is included in your session.'],
  ['Do I need a PS5?', 'No. We provide the PS5. You’ll need a supported device, a stable internet connection and Moonlight.'],
  ['Do I need to install Moonlight?', 'Yes. Use the official download in the setup guide before your scheduled time.'],
  ['Is a controller required?', 'Use a compatible USB or Bluetooth gamepad on Windows. On Android, a gamepad is recommended for driving and aiming. Test your controller with your device in advance.'],
  ['Can I use touch controls?', 'Moonlight for Android offers an on-screen gamepad in Settings. Some button combinations can be harder to use on a touchscreen.'],
  ['What internet speed do I need?', 'Your sustained download speed should exceed the bitrate you choose in Moonlight. For a 10 Mbps stream, for example, leave some headroom above 10 Mbps. Use stable Wi-Fi or Ethernet.'],
  ['Will there be any lag?', 'Streaming adds some delay. Latency, network stability and your device’s video decoder affect the result. Closing background downloads can help.'],
  ['When will I receive my connection details?', 'After payment verification, your host sends connection details by email and WhatsApp 10–15 minutes before your session.'],
  ['What happens if I cannot connect?', 'Check your booking time and host address, then restart Moonlight. If that doesn’t help, contact your host right away with your booking ID.'],
  ['Can I book multiple hours?', 'Yes. Pick consecutive available hours on the same day. The booking summary updates as you select each hour.'],
  ['Can I cancel my booking?', 'Ask your host about cancellation as early as possible and include your booking ID. Unpaid holds expire automatically.'],
  ['What happens when my session ends?', 'Your host ends the stream at the booked finish time. Save your progress before the hour ends.'],
];

export function Questions() {
  return (
    <section id="faq" className={styles.section}>
      <div className={styles.wrap + ' ' + styles.faq}>
        <h2>Frequently asked questions</h2>
        <div>
          {questions.map(([title, answer]) => (
            <details key={title} className={styles.disclosure}>
              <summary>{title}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
