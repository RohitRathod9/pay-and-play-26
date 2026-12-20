'use client';

import { useEffect, useRef, useState } from 'react';
import Brand from './Brand';
import { GameMark, Icon } from './homeIcons';
import { HowItWorks, Guide, Questions } from './homeGuide';
import { hourLabel } from './book/session';
import styles from './home.module.css';

const navigation = [
  ['game', 'The game'],
  ['how', 'How it works'],
  ['price', 'Price'],
  ['guide', 'Guide'],
  ['faq', 'FAQ'],
  ['contact', 'Contact'],
];

const hour = 3600000;
const istDate = ms => new Date(ms + 5.5 * hour).toISOString().slice(0, 10);

function useAvailability() {
  const [day, setDay] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer;

    async function refresh() {
      const date = istDate(Date.now());
      try {
        const response = await fetch('/api/slots?date=' + date, {
          signal: controller.signal, cache: 'no-store',
        });
        if (!response.ok) throw new Error('Could not fetch slots');
        const info = await response.json();
        setDay({ ...info, date, now: Date.now() });
      } catch {
        if (!controller.signal.aborted) setDay({ offline: true });
      }
      if (!controller.signal.aborted) timer = setTimeout(refresh, 60000);
    }

    refresh();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return day;
}

function Header({ price }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);

  function handleEscape(event) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      toggle.current.focus();
    }
  }

  return (
    <>
      <a className={styles.skip} href="#main">Skip to content</a>
      <div className={styles.announcement}>
        <span>Book a PS5 session {price ? 'for ' + price + ' an hour' : 'by the hour'}.</span>
        <a href="#guide">Moonlight setup guide →</a>
      </div>
      <header className={styles.header} onKeyDown={handleEscape}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
        <div className={styles.wrap}>
          <Brand />
          <button className={styles.menu} ref={toggle} type="button" onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'} aria-controls="site-navigation" aria-expanded={open}>
            <Icon name={open ? 'close' : 'menu'} size={22} />
          </button>
          <nav id="site-navigation" aria-label="Main" data-open={open}>
            {navigation.map(([id, label]) => (
              <a key={id} href={'#' + id} onClick={() => setOpen(false)}>{label}</a>
            ))}
          </nav>
          <a className={styles.action} href="/book">Book now</a>
        </div>
      </header>
    </>
  );
}

function Hero({ price }) {
  return (
    <section className={styles.hero} aria-labelledby="headline">
      <picture className={styles.heroArt}>
        <img src="/images/Jason_and_Lucia_Robbery_With_Logo_landscape.jpg" alt="Lucia and Jason in bandanas outside a gas station at sunset" fetchPriority="high" />
      </picture>
      <div className={styles.wrap}>
        <GameMark />
        <h1 id="headline">Play GTA 6 on <br />your phone or PC.</h1>
        <p className={styles.lead}>
          Grand Theft Auto VI runs on our PS5. Book a session and stream it to your Android phone or Windows PC with Moonlight. No console or game to buy.
        </p>
        <div className={styles.rate}>
          <span>PS5</span> {price ? price + ' per hour' : 'Hourly sessions'} <i /> Pay with UPI
        </div>
        <div className={styles.actions}>
          <a href="/book" className={styles.action}>Book now <Icon name="arrow" /></a>
          <a href="#how" className={styles.secondary}><Icon name="play" /> How it works</a>
        </div>
      </div>
    </section>
  );
}

function Availability({ day }) {
  if (!day || !day.available) {
    return (
      <div className={styles.wrap + ' ' + styles.availability}>
        {!day ? 'Checking today’s slots…' : day.offline ? 'We couldn’t load today’s slots. Try again soon.' : 'Bookings are currently paused.'}
      </div>
    );
  }
  const midnight = Date.parse(day.date + 'T00:00:00+05:30');
  const hours = Array.from({ length: 24 }, (_, i) => {
    const start = midnight + hour * i;
    if (start <= day.now) return 'Past';
    if (day.taken.includes(start)) return 'Booked';
    if (day.blocked.includes(start)) return 'Unavailable';
    return 'Free';
  });
  const first = hours.indexOf('Free');
  const tomorrow = first < 0 && day.window_days > 1;
  const target = tomorrow ? istDate(midnight + 24 * hour) : day.date;
  return (
    <section className={styles.wrap + ' ' + styles.availability} aria-label="Today’s availability">
      <div className={styles.row}>
        <span>{day.demo ? 'Demo slots' : 'Today’s slots'} · IST</span>
        <span>{first < 0 ? 'No free hours left today' : 'Next free slot at ' + hourLabel(first)}</span>
      </div>
      <div className={styles.timeline}>
        {hours.map((state, index) => (
          <span key={index} data-state={state} title={hourLabel(index) + ' · ' + state} />
        ))}
      </div>
      <div className={styles.row} aria-hidden="true">
        <span>{hourLabel(0)}</span><span>{hourLabel(6)}</span><span>{hourLabel(12)}</span>
        <span>{hourLabel(18)}</span><span>{hourLabel(0)}</span>
      </div>
      <a className={styles.inlineLink} href={'/book?date=' + target}>
        {tomorrow ? 'See tomorrow’s slots' : 'See all slots'} <Icon name="arrow" size={16} />
      </a>
    </section>
  );
}

function Game() {
  return (
    <>
      <div className={styles.marquee} aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => <span key={index}>Book <i /> Pay <i /> Play <i /></span>)}
      </div>
      <section id="game" className={styles.section}>
        <div className={styles.wrap}>
          <div className={styles.columns}>
            <h2>One game.<br />Grand Theft Auto&nbsp;VI.</h2>
            <p className={styles.lead}>
              Cruise through Vice City or take the coastal roads out to the Leonida Keys.
              The PlayStation 5 is yours alone for the time you book.
            </p>
          </div>
          <div className={styles.gallery}>
            <img loading="lazy" src="/images/Jason_Lucia_Lock_And_Load_square.jpg" alt="Jason and Lucia beside a red car at sunset" />
            <img loading="lazy" src="/images/DreQuan_Priest_square.jpg" alt="Dre’Quan Priest sitting on a truck outside a neon-lit club" />
            <img loading="lazy" src="/images/Raul_Bautista_square.jpg" alt="Raul Bautista adjusting his gloves" />
          </div>
        </div>
      </section>
    </>
  );
}

function Price({ price }) {
  return (
    <section id="price" className={styles.section}>
      <div className={styles.wrap + ' ' + styles.columns}>
        <div>
          <h2>{price ? <>{price} <span>per hour.</span></> : 'Hourly pricing'}</h2>
          <p className={styles.lead}>Choose a date and book one or more consecutive hours. You’ll see the total before you pay.</p>
        </div>
        <div className={styles.pricing}>
          <h3>Grand Theft Auto VI</h3>
          <ul>
            <li><Icon name="check" /> Private session on our PS5</li>
            <li><Icon name="check" /> Android or Windows PC via Moonlight</li>
            <li><Icon name="check" /> One-hour minimum, pay by UPI</li>
          </ul>
          <a className={styles.action} href="/book">Book your session <Icon name="arrow" /></a>
        </div>
      </div>
    </section>
  );
}

function Contact({ day }) {
  const { whatsapp, support_email: email } = day || {};
  let message = 'Find answers about bookings and Moonlight setup.';
  if (whatsapp || email) message = 'Contact your host about a booking or connection issue.';
  else if (day && !day.offline) message = 'The host hasn’t set up direct support yet.';
  return (
    <footer id="contact" className={styles.wrap}>
      <div className={styles.support}>
        <div>
          <h2>Need a hand?</h2>
          <p>{message}</p>
        </div>
        <div className={styles.actions}>
          {whatsapp && (
            <a className={styles.secondary} target="_blank" rel="noopener noreferrer" href={'https://wa.me/' + whatsapp}>
              <Icon name="chat" /> WhatsApp support
            </a>
          )}
          {email && <a className={styles.secondary} href={'mailto:' + email}><Icon name="mail" /> Email support</a>}
          {!whatsapp && !email && <>
            <a className={styles.secondary} href="#guide">Setup guide <Icon name="arrow" /></a>
            <a className={styles.inlineLink} href="#faq">Read the FAQ</a>
          </>}
        </div>
      </div>
      <div className={styles.footer}>
        <Brand />
        <p>Pay &amp; Play is an independent service. Grand Theft Auto VI and PlayStation are trademarks of their respective owners.</p>
        <a className={styles.inlineLink} href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}

export default function Home() {
  const day = useAvailability();
  const price = day?.price ? '₹' + day.price.toLocaleString('en-IN') : null;
  return (
    <div id="top" className={styles.site}>
      <Header price={price} />
      <main id="main">
        <Hero price={price} />
        <Availability day={day} />
        <Game />
        <HowItWorks price={price} />
        <Price price={price} />
        <Guide hasContact={Boolean(day?.whatsapp || day?.support_email)} />
        <Questions />
      </main>
      <Contact day={day} />
    </div>
  );
}
