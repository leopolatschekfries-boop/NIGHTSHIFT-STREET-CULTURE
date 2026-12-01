/** Custom line icons (24×24, stroke = currentColor). */
const s = (d: string, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

export const ICONS = {
  home: s('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>'),
  map: s('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>'),
  garage: s('<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-7h10v7"/><path d="M7 17h10"/>'),
  market: s('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
  race: s('<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>'),
  profile: s('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  settings: s('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  car: s('<path d="M5 17h14v-4l-2-5H7l-2 5v4z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/><path d="M5 13h14"/>'),
  trophy: s('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
  bolt: s('<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>'),
  drift: s('<path d="M4 18c4 0 5-6 9-6s4 4 7 4"/><path d="M4 12c3 0 4-5 8-5"/><circle cx="18" cy="7" r="2"/>'),
  coin: s('<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.7 0-3 1-3 2.3 0 3 6 1.5 6 4.3 0 1.3-1.3 2.4-3 2.4-1.2 0-2.3-.6-2.8-1.6M12 6v12"/>'),
  star: s('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>'),
  wrench: s('<path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L3 18l3 3 6.5-6.5a4 4 0 0 0 5.2-5.2l-2.4 2.4-2.8-.6-.6-2.8 2.8-2z"/>'),
  flag: s('<path d="M4 22V4"/><path d="M4 4h6v4h6v8h-6v-4H4"/>'),
  lock: s('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  check: s('<path d="m5 12 5 5 9-10"/>'),
  left: s('<path d="m15 5-7 7 7 7"/>', 'stroke-width="2.6"'),
  right: s('<path d="m9 5 7 7-7 7"/>', 'stroke-width="2.6"'),
  up: s('<path d="m5 15 7-7 7 7"/>', 'stroke-width="2.6"'),
  down: s('<path d="m5 9 7 7 7-7"/>', 'stroke-width="2.6"'),
  pause: s('<path d="M9 5v14M15 5v14"/>', 'stroke-width="2.6"'),
  close: s('<path d="M6 6l12 12M18 6 6 18"/>'),
  download: s('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>'),
  upload: s('<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>'),
  refresh: s('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>'),
  search: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  sell: s('<path d="M12 3v18M17 7.5C16.4 6 14.4 5 12 5 9.2 5 7 6.5 7 8.5c0 4.8 10 2.5 10 7 0 2-2.2 3.5-5 3.5-2.6 0-4.7-1.2-5.2-3"/>'),
  tune: s('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
  paint: s('<path d="M19 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6h16z"/><path d="M3 11h16v2a2 2 0 0 1-2 2h-4v4a2 2 0 0 1-4 0v-4"/>'),
  info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'),
  sound: s('<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>'),
  handbrake: s('<path d="M7 20 17 4"/><rect x="13" y="2" width="6" height="5" rx="1.5" transform="rotate(32 16 4.5)"/>'),
  pedal: s('<rect x="7" y="3" width="10" height="18" rx="3"/><path d="M10 7h4M10 11h4M10 15h4"/>'),
  brakePedal: s('<rect x="5" y="7" width="14" height="10" rx="3"/><path d="M9 10v4M12 10v4M15 10v4"/>'),
  shift: s('<path d="M12 21V7M7 12l5-5 5 5"/><path d="M8 3h8"/>', 'stroke-width="2.2"'),
} as const;

export type IconName = keyof typeof ICONS;

export const MODE_ICONS: Record<string, string> = {
  drag: s('<path d="M3 8h18M3 16h18"/><path d="M14 5l3 3-3 3M14 13l3 3-3 3"/>'),
  sprint: s('<path d="M4 19 10 5l4 8 6-6"/><circle cx="20" cy="7" r="1.5"/>'),
  circuit: s('<path d="M7 5h8a5 5 0 0 1 0 10h-1l-3 4H7a4 4 0 0 1 0-8h4"/>'),
  touge: s('<path d="M3 20 8 14l-3-4 6-5 4 4-3 4 5 4 3-2"/>'),
  drift: ICONS.drift,
  timeattack: s('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>'),
};
