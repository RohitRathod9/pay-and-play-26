const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  next: 'm9 6 6 6-6 6',
  play: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM10 8l6 4-6 4Z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'm5 5 14 14M5 19 19 5',
  check: 'm4 12 5 5L20 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  mail: 'M2 5h20v14H2V5Zm0 0 10 8L22 5',
  chat: 'M3 21l1.4-5A9.3 9.3 0 1 1 8 19.6L3 21Z',
  monitor: 'M3 4h18v13H3zM9 21h6m-3-4v4',
  phone: 'M7 2h10a1.5 1.5 0 0 1 1.5 1.5v17A1.5 1.5 0 0 1 17 22H7a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 7 2ZM11 19h2',
};

export function Icon({ name, size = 18 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

export function GameMark() {
  return (
    <svg width="124" height="94" viewBox="0 0 124 94" role="img" aria-label="Grand Theft Auto VI">
      <defs>
        <linearGradient id="sunset" x2="0" y2="1">
          <stop stopColor="#6758f6" />
          <stop offset=".36" stopColor="#c839dc" />
          <stop offset=".59" stopColor="#ff5490" />
          <stop offset="1" stopColor="#ffc26f" />
        </linearGradient>
        <path id="six" d="M6 5h30l12 30L60 5h29L48 88Zm86 0h26v83H92z" />
      </defs>
      <g strokeLinejoin="round">
        <use href="#six" stroke="#110e1e" strokeWidth="8" />
        <use href="#six" stroke="#ffe7ff" strokeWidth="2" fill="url(#sunset)" />
      </g>
      <g fontSize="26" fontWeight="1000" textAnchor="middle" letterSpacing="-1.2" stroke="#140f1a"
        strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" fill="white">
        <text x="67" y="32" textLength="72" lengthAdjust="spacingAndGlyphs">GRAND</text>
        <text x="67" y="53" textLength="72" lengthAdjust="spacingAndGlyphs">THEFT</text>
        <text x="67" y="74" textLength="60" lengthAdjust="spacingAndGlyphs">AUTO</text>
      </g>
    </svg>
  );
}
