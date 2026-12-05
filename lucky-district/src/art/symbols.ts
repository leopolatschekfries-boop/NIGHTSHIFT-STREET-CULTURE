/**
 * Hand-built SVG artwork for every reel symbol. Symbols are converted to
 * data-URL images once and cached by the browser, which keeps the spinning
 * reels cheap to draw even on low-end phones.
 */
const W = (inner: string, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${defs}` +
  `<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2.5" stdDeviation="2" flood-color="#000" flood-opacity=".55"/></filter>` +
  `<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
  `</defs>${inner}</svg>`;

const lg = (id: string, stops: [string, string][], x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
const rg = (id: string, stops: [string, string][], cx = 0.35, cy = 0.3, r = 0.75) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</radialGradient>`;

const GOLD = lg('gold', [['0', '#fff6c7'], ['.35', '#f5c84c'], ['.65', '#b8801c'], ['1', '#ffe28a']]);
const GOLD_H = lg('goldh', [['0', '#fff3b8'], ['.5', '#d9a531'], ['1', '#8a5a10']], 1, 0);
const SEVEN_PATH = 'M22 20 H80 V33 L52 82 H33 L61 34 H22 Z';
const font = `font-family="Impact, 'Arial Black', 'Helvetica Neue', Arial, sans-serif" font-weight="900"`;
const label = (text: string, fill: string, stroke: string, y = 92, size = 15) =>
  `<text x="50" y="${y}" text-anchor="middle" ${font} font-size="${size}" fill="${fill}" stroke="${stroke}" stroke-width="1.2" paint-order="stroke" letter-spacing="1">${text}</text>`;

const gem = (edge: string) => `
  <g filter="url(#sh)">
    <path d="M22 36 L34 20 H66 L78 36 L50 82 Z" fill="url(#gemA)" stroke="${edge}" stroke-width="1.5"/>
    <path d="M22 36 H78 L50 82 Z" fill="url(#gemB)" opacity=".9"/>
    <path d="M34 20 L42 36 L50 20 L58 36 L66 20" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>
    <path d="M42 36 L50 82 L58 36" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>
    <path d="M30 30 L36 23 L40 23 L34 31 Z" fill="#fff" opacity=".85"/>
  </g>`;
const gemDefs = (a: string, b: string, c: string) =>
  lg('gemA', [['0', a], ['1', b]]) + lg('gemB', [['0', b], ['1', c]]);

export const SYMBOL_SVG: Record<string, string> = {
  /* ---------------- GOLDEN CLASSIC ---------------- */
  cherry: W(
    `<g filter="url(#sh)">
      <path d="M50 18 C46 34 38 44 32 56 M50 18 C56 34 64 42 70 58" stroke="#3f7d20" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M50 18 C60 10 76 12 82 20 C72 26 58 26 50 18 Z" fill="url(#leaf)"/>
      <circle cx="31" cy="66" r="17" fill="url(#cher)"/><circle cx="69" cy="68" r="17" fill="url(#cher)"/>
      <ellipse cx="25" cy="59" rx="5" ry="3.5" fill="#fff" opacity=".75" transform="rotate(-30 25 59)"/>
      <ellipse cx="63" cy="61" rx="5" ry="3.5" fill="#fff" opacity=".75" transform="rotate(-30 63 61)"/>
    </g>`,
    rg('cher', [['0', '#ff8a8a'], ['.5', '#e01b2f'], ['1', '#6d0010']]) + lg('leaf', [['0', '#a8e063'], ['1', '#3f7d20']]),
  ),
  lemon: W(
    `<g filter="url(#sh)"><path d="M14 52 C14 30 34 20 50 20 C66 20 86 30 86 52 C86 72 66 82 50 82 C34 82 14 72 14 52 Z" fill="url(#lem)" transform="rotate(-18 50 51)"/>
    <path d="M10 56 L16 50 M90 46 L84 52" stroke="#c99a00" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="38" cy="38" rx="12" ry="6" fill="#fff" opacity=".6" transform="rotate(-25 38 38)"/></g>`,
    rg('lem', [['0', '#fff9b0'], ['.55', '#ffd51e'], ['1', '#c98a00']]),
  ),
  bell: W(
    `<g filter="url(#sh)"><path d="M50 14 C33 14 27 30 27 46 C27 60 22 66 15 72 H85 C78 66 73 60 73 46 C73 30 67 14 50 14 Z" fill="url(#gold)" stroke="#7a4f0b" stroke-width="1.5"/>
    <rect x="13" y="70" width="74" height="9" rx="4.5" fill="url(#goldh)" stroke="#7a4f0b" stroke-width="1.2"/>
    <circle cx="50" cy="85" r="7" fill="url(#gold)" stroke="#7a4f0b" stroke-width="1.2"/>
    <circle cx="50" cy="11" r="4" fill="url(#gold)"/>
    <path d="M38 26 C34 34 34 44 35 56" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6" fill="none"/></g>`,
    GOLD + GOLD_H,
  ),
  bar: W(
    `<g filter="url(#sh)"><rect x="8" y="30" width="84" height="40" rx="8" fill="#140d02" stroke="url(#gold)" stroke-width="4"/>
    <rect x="13" y="35" width="74" height="30" rx="5" fill="url(#barbg)"/>
    <text x="50" y="62" text-anchor="middle" ${font} font-size="27" fill="url(#gold)" stroke="#4a2f00" stroke-width="1" letter-spacing="2">BAR</text></g>`,
    GOLD + lg('barbg', [['0', '#3b2606'], ['1', '#0d0800']]),
  ),
  seven: W(
    `<g filter="url(#sh)"><path d="${SEVEN_PATH}" fill="url(#red7)" stroke="url(#gold)" stroke-width="5" stroke-linejoin="round"/>
    <path d="M27 24 H74" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/></g>`,
    GOLD + lg('red7', [['0', '#ff5a5a'], ['.5', '#d40f1e'], ['1', '#6e0009']]),
  ),
  diamond:
    W(
      gem('#bfe9ff') + label('WILD', '#fff', '#0a4a8f'),
      gemDefs('#e9f9ff', '#5cc8ff', '#0b4fa8'),
    ),
  star: W(
    `<g filter="url(#glow)"><path d="M50 8 L61 36 L91 37 L67 56 L76 86 L50 69 L24 86 L33 56 L9 37 L39 36 Z" fill="url(#gold)" stroke="#8a5a10" stroke-width="2" stroke-linejoin="round"/></g>
    <path d="M50 22 L56 39 L50 36 L44 39 Z" fill="#fff" opacity=".7"/>` + label('FREE', '#fff', '#7a3d00', 64, 13),
    GOLD,
  ),

  /* ---------------- NEON CITY ---------------- */
  heart: W(
    `<g filter="url(#glow)" fill="none" stroke-linejoin="round">
      <path d="M50 82 C20 62 12 46 12 34 C12 22 22 14 32 14 C41 14 47 20 50 27 C53 20 59 14 68 14 C78 14 88 22 88 34 C88 46 80 62 50 82 Z" stroke="#ff2fd6" stroke-width="5"/>
      <path d="M50 70 C30 56 24 46 24 37 C24 30 29 25 35 25" stroke="#ffd1f7" stroke-width="2.5" stroke-linecap="round"/>
    </g>`,
  ),
  laser: W(
    `<g filter="url(#glow)" stroke-linecap="round">
      <path d="M12 82 L88 18" stroke="#2ef2ff" stroke-width="6"/><path d="M12 82 L88 18" stroke="#e8feff" stroke-width="2"/>
      <path d="M22 88 L70 46" stroke="#ff2fd6" stroke-width="4"/><path d="M30 54 L78 12" stroke="#8a5bff" stroke-width="4"/>
      <circle cx="88" cy="18" r="6" fill="#fff"/>
    </g>`,
  ),
  mask: W(
    `<g filter="url(#sh)"><path d="M10 38 C10 26 26 20 50 20 C74 20 90 26 90 38 C90 56 80 74 64 78 C58 66 42 66 36 78 C20 74 10 56 10 38 Z" fill="url(#maskg)" stroke="#b46bff" stroke-width="2.5"/>
    <g filter="url(#glow)"><path d="M20 42 L44 40 L42 50 L24 50 Z M80 42 L56 40 L58 50 L76 50 Z" fill="#2ef2ff"/></g>
    <path d="M50 24 V40 M30 62 H40 M60 62 H70" stroke="#ff2fd6" stroke-width="2.5" stroke-linecap="round"/></g>`,
    lg('maskg', [['0', '#3a1466'], ['1', '#0d0420']]),
  ),
  ndiamond: W(
    `<g filter="url(#glow)" fill="none" stroke-linejoin="round">
      <path d="M18 38 L32 20 H68 L82 38 L50 84 Z" stroke="#2ef2ff" stroke-width="4.5" fill="#06323c" fill-opacity=".6"/>
      <path d="M18 38 H82 M32 20 L42 38 L50 84 L58 38 L68 20 M42 38 L50 20 L58 38" stroke="#bff9ff" stroke-width="1.8"/>
    </g>`,
  ),
  n7: W(
    `<g filter="url(#glow)"><path d="${SEVEN_PATH}" fill="#2a0631" stroke="#ff2fd6" stroke-width="5" stroke-linejoin="round"/>
    <path d="${SEVEN_PATH}" fill="none" stroke="#ffd6f6" stroke-width="1.6" stroke-linejoin="round"/></g>`,
  ),
  nwild: W(
    `<rect x="8" y="22" width="84" height="56" rx="12" fill="#140726" stroke="#8a5bff" stroke-width="3"/>
    <g filter="url(#glow)"><path d="M56 10 L36 52 H50 L42 90 L66 44 H52 Z" fill="#fff36b" opacity=".9"/></g>
    <g filter="url(#glow)"><text x="50" y="61" text-anchor="middle" ${font} font-size="25" fill="#2ef2ff" stroke="#fff" stroke-width=".8" letter-spacing="2">WILD</text></g>`,
  ),
  jackpot: W(
    `<g filter="url(#glow)"><circle cx="50" cy="46" r="32" fill="url(#jp)" stroke="#ff2fd6" stroke-width="4"/></g>
    <circle cx="50" cy="46" r="24" fill="none" stroke="#fff6c7" stroke-width="1.5" stroke-dasharray="3 3"/>
    <text x="50" y="57" text-anchor="middle" ${font} font-size="30" fill="url(#gold)" stroke="#4a2600" stroke-width="1">$</text>` +
      label('JACKPOT', '#fff', '#b4006f', 94, 14),
    GOLD + rg('jp', [['0', '#6b1ba8'], ['1', '#14042b']]),
  ),

  /* ---------------- TREASURE ISLAND ---------------- */
  anchor: W(
    `<g filter="url(#sh)" fill="none" stroke="url(#iron)" stroke-linecap="round" stroke-width="7">
      <circle cx="50" cy="18" r="7"/><path d="M50 25 V84 M32 40 H68"/>
      <path d="M16 58 C18 76 34 86 50 86 C66 86 82 76 84 58"/>
    </g><path d="M10 62 L16 52 L24 62 Z M90 62 L84 52 L76 62 Z" fill="#9fb3c8"/>`,
    lg('iron', [['0', '#e3edf7'], ['1', '#5d7389']], 1, 1),
  ),
  compass: W(
    `<g filter="url(#sh)"><circle cx="50" cy="50" r="38" fill="url(#gold)" stroke="#6b4508" stroke-width="2"/>
    <circle cx="50" cy="50" r="30" fill="#f6ecd2" stroke="#6b4508" stroke-width="1.5"/>
    <path d="M50 22 L57 50 L50 78 L43 50 Z" fill="#c81d25"/><path d="M50 50 L57 50 L50 78 L43 50 Z" fill="#203a5c"/>
    <path d="M22 50 L50 45 L78 50 L50 55 Z" fill="#7b5a2a" opacity=".6"/><circle cx="50" cy="50" r="4" fill="url(#gold)"/></g>`,
    GOLD,
  ),
  coins: W(
    `<g filter="url(#sh)">${[0, 1, 2, 3]
      .map((i) => `<ellipse cx="38" cy="${78 - i * 9}" rx="24" ry="8" fill="url(#gold)" stroke="#7a4f0b" stroke-width="1.5"/>`)
      .join('')}
      <circle cx="64" cy="56" r="22" fill="url(#gold)" stroke="#7a4f0b" stroke-width="2"/>
      <circle cx="64" cy="56" r="16" fill="none" stroke="#7a4f0b" stroke-width="1.5"/>
      <text x="64" y="64" text-anchor="middle" ${font} font-size="22" fill="#8a5a10">$</text>
      <ellipse cx="56" cy="44" rx="6" ry="3" fill="#fff" opacity=".7"/></g>`,
    GOLD,
  ),
  ship: W(
    `<g filter="url(#sh)"><path d="M12 64 H88 L78 82 H22 Z" fill="url(#wood)" stroke="#3b1d07" stroke-width="2"/>
    <path d="M50 12 V64 M30 22 V64" stroke="#3b1d07" stroke-width="3"/>
    <path d="M52 16 C70 22 72 46 52 56 Z" fill="#f2e6c9" stroke="#8b7650" stroke-width="1.5"/>
    <path d="M32 26 C46 30 46 50 32 56 Z" fill="#f2e6c9" stroke="#8b7650" stroke-width="1.5"/>
    <path d="M50 12 L64 15 L50 19 Z" fill="#111"/><circle cx="56" cy="15" r="1.4" fill="#fff"/>
    <path d="M6 84 C16 78 26 90 36 84 C46 78 56 90 66 84 C76 78 86 90 96 84" stroke="#2e9fd6" stroke-width="3" fill="none"/></g>`,
    lg('wood', [['0', '#9b5a24'], ['1', '#4a2209']]),
  ),
  tdiamond: W(gem('#c8ffe0'), gemDefs('#e6fff2', '#2fd17a', '#055c2e')),
  skull: W(
    `<g filter="url(#sh)"><path d="M16 70 L84 86 M16 86 L84 70" stroke="#e9e2cf" stroke-width="7" stroke-linecap="round"/>
    <path d="M50 12 C28 12 18 28 18 44 C18 56 26 62 30 64 V74 H70 V64 C74 62 82 56 82 44 C82 28 72 12 50 12 Z" fill="url(#bone)" stroke="#5c5447" stroke-width="1.5"/>
    <circle cx="37" cy="44" r="8" fill="#1a1207"/><circle cx="63" cy="44" r="8" fill="#1a1207"/>
    <path d="M50 52 L45 62 H55 Z" fill="#1a1207"/><path d="M38 74 V68 M46 74 V68 M54 74 V68 M62 74 V68" stroke="#5c5447" stroke-width="2"/></g>` +
      label('WILD', '#ffd34d', '#5a0000', 30, 13),
    lg('bone', [['0', '#fffaf0'], ['1', '#c9bfa6']]),
  ),
  chest: W(
    `<g filter="url(#sh)"><path d="M14 44 C14 22 86 22 86 44 Z" fill="url(#wood)" stroke="#3b1d07" stroke-width="2"/>
    <rect x="14" y="44" width="72" height="38" rx="3" fill="url(#wood)" stroke="#3b1d07" stroke-width="2"/>
    <path d="M14 46 H86" stroke="url(#gold)" stroke-width="5"/><path d="M28 28 V82 M72 28 V82" stroke="url(#gold)" stroke-width="5"/>
    <rect x="42" y="42" width="16" height="18" rx="3" fill="url(#gold)" stroke="#6b4508"/><circle cx="50" cy="50" r="2.5" fill="#3b1d07"/>
    <g filter="url(#glow)"><path d="M30 24 L32 18 L34 24 Z M66 20 L68 14 L70 20 Z" fill="#fff6c7"/></g></g>`,
    GOLD + lg('wood', [['0', '#a3622a'], ['1', '#4a2209']]),
  ),

  /* ---------------- ROYAL PALACE ---------------- */
  scepter: W(
    `<g filter="url(#sh)" transform="rotate(35 50 50)"><rect x="46" y="30" width="8" height="62" rx="4" fill="url(#goldh)"/>
    <rect x="42" y="56" width="16" height="6" rx="3" fill="url(#gold)"/>
    <circle cx="50" cy="20" r="13" fill="url(#ruby)" stroke="url(#gold)" stroke-width="3"/>
    <path d="M50 3 V9 M44 6 H56" stroke="url(#gold)" stroke-width="3"/><circle cx="46" cy="16" r="3" fill="#fff" opacity=".7"/></g>`,
    GOLD + GOLD_H + rg('ruby', [['0', '#ff8f9a'], ['.6', '#b0001e'], ['1', '#4a0010']]),
  ),
  gold: W(
    `<g filter="url(#sh)"><path d="M10 78 L20 58 H52 L62 78 Z" fill="url(#gold)" stroke="#7a4f0b" stroke-width="1.5"/>
    <path d="M38 78 L48 58 H80 L90 78 Z" fill="url(#gold)" stroke="#7a4f0b" stroke-width="1.5"/>
    <path d="M24 56 L34 36 H66 L76 56 Z" fill="url(#gold)" stroke="#7a4f0b" stroke-width="1.5"/>
    <path d="M36 40 H62" stroke="#fff" stroke-opacity=".8" stroke-width="2.5"/><path d="M22 62 H48 M50 62 H76" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></g>`,
    GOLD,
  ),
  rdiamond: W(gem('#ffc8d0'), gemDefs('#ffe3e8', '#e0123a', '#4f0014')),
  queen: W(
    `<g filter="url(#sh)"><rect x="14" y="10" width="72" height="80" rx="10" fill="url(#card)" stroke="url(#gold)" stroke-width="3"/>
    <path d="M30 34 L36 22 L44 30 L50 18 L56 30 L64 22 L70 34 Z" fill="url(#gold)"/>
    <circle cx="50" cy="48" r="12" fill="#f2d3b6"/><path d="M36 50 C36 30 64 30 64 50 C64 60 58 64 58 64 H42 C42 64 36 60 36 50 Z" fill="none" stroke="#4a1a08" stroke-width="5"/>
    <path d="M30 86 C30 68 70 68 70 86 Z" fill="#8f0f24"/></g>` + label('Q', '#ffd34d', '#4a0010', 86, 18),
    GOLD + lg('card', [['0', '#3a0a14'], ['1', '#12030a']]),
  ),
  king: W(
    `<g filter="url(#sh)"><rect x="14" y="10" width="72" height="80" rx="10" fill="url(#card)" stroke="url(#gold)" stroke-width="3"/>
    <path d="M30 36 L32 18 L41 28 L50 14 L59 28 L68 18 L70 36 Z" fill="url(#gold)" stroke="#6b4508"/>
    <circle cx="50" cy="48" r="11" fill="#f2d3b6"/><path d="M38 52 C40 70 60 70 62 52 C58 58 42 58 38 52 Z" fill="#d9d2c4"/>
    <path d="M28 86 C28 68 72 68 72 86 Z" fill="#7a0a1e"/><path d="M50 70 V86" stroke="url(#gold)" stroke-width="3"/></g>` +
      label('K', '#ffd34d', '#4a0010', 86, 18),
    GOLD + lg('card', [['0', '#2a0a20'], ['1', '#0f030c']]),
  ),
  crown: W(
    `<g filter="url(#glow)"><path d="M12 72 L8 28 L30 46 L50 18 L70 46 L92 28 L88 72 Z" fill="url(#gold)" stroke="#6b4508" stroke-width="2" stroke-linejoin="round"/></g>
    <rect x="12" y="70" width="76" height="12" rx="3" fill="url(#goldh)" stroke="#6b4508"/>
    <circle cx="30" cy="62" r="5" fill="#d11a3a"/><circle cx="50" cy="58" r="6" fill="#2a7bff"/><circle cx="70" cy="62" r="5" fill="#d11a3a"/>
    <circle cx="8" cy="28" r="4" fill="url(#gold)"/><circle cx="50" cy="18" r="4" fill="url(#gold)"/><circle cx="92" cy="28" r="4" fill="url(#gold)"/>` +
      label('WILD ×2', '#fff', '#4a0010', 96, 12),
    GOLD + GOLD_H,
  ),
  r7: W(
    `<g filter="url(#glow)"><path d="${SEVEN_PATH}" fill="url(#ruby7)" stroke="url(#gold)" stroke-width="5" stroke-linejoin="round"/></g>
    <path d="M14 60 C10 40 18 26 26 20 M86 60 C90 40 82 26 74 20" stroke="url(#gold)" stroke-width="3" fill="none"/>
    ${[0, 1, 2].map((i) => `<ellipse cx="${14 + i * 2}" cy="${54 - i * 12}" rx="4" ry="2" fill="#d9a531" transform="rotate(-50 ${14 + i * 2} ${54 - i * 12})"/><ellipse cx="${86 - i * 2}" cy="${54 - i * 12}" rx="4" ry="2" fill="#d9a531" transform="rotate(50 ${86 - i * 2} ${54 - i * 12})"/>`).join('')}`,
    GOLD + lg('ruby7', [['0', '#ff6f86'], ['.5', '#b0001e'], ['1', '#3d000c']]),
  ),

  /* ---------------- SPACE ODYSSEY ---------------- */
  comet: W(
    `<path d="M80 22 L22 70" stroke="url(#tail)" stroke-width="16" stroke-linecap="round"/>
    <g filter="url(#glow)"><circle cx="76" cy="26" r="13" fill="url(#cometg)"/></g>`,
    `<linearGradient id="tail" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe7ff"/><stop offset="1" stop-color="#7fe7ff" stop-opacity="0"/></linearGradient>` +
      rg('cometg', [['0', '#fff'], ['.6', '#9ff0ff'], ['1', '#2a8fd6']]),
  ),
  sstar: W(
    `<g filter="url(#glow)"><path d="M50 8 L57 43 L92 50 L57 57 L50 92 L43 57 L8 50 L43 43 Z" fill="url(#sst)"/>
    <path d="M50 26 L54 46 L74 50 L54 54 L50 74 L46 54 L26 50 L46 46 Z" fill="#fff"/></g>`,
    rg('sst', [['0', '#fffbe0'], ['1', '#ffb92e']], 0.5, 0.5, 0.6),
  ),
  planet: W(
    `<g filter="url(#sh)"><circle cx="50" cy="50" r="26" fill="url(#pl)"/>
    <path d="M30 44 C40 40 60 40 72 46 M28 56 C42 52 62 54 74 58" stroke="#ffd8a8" stroke-opacity=".5" stroke-width="3" fill="none"/>
    <ellipse cx="50" cy="52" rx="44" ry="11" fill="none" stroke="url(#ring)" stroke-width="5" transform="rotate(-16 50 52)"/>
    <path d="M26 46 A26 26 0 0 1 74 46" fill="none" stroke="url(#pl)" stroke-width="0"/></g>`,
    rg('pl', [['0', '#ffcf8a'], ['.6', '#e0702c'], ['1', '#5a1a08']]) + lg('ring', [['0', '#fff1c9'], ['1', '#b28140']], 1, 0),
  ),
  rocket: W(
    `<g filter="url(#sh)" transform="rotate(35 50 50)">
      <path d="M50 6 C64 18 66 40 64 66 H36 C34 40 36 18 50 6 Z" fill="url(#hull)" stroke="#5d6b85" stroke-width="1.5"/>
      <path d="M50 6 C56 11 60 18 62 24 H38 C40 18 44 11 50 6 Z" fill="#e8364b"/>
      <circle cx="50" cy="38" r="8" fill="#2fb7ff" stroke="#5d6b85" stroke-width="3"/>
      <path d="M36 52 L22 70 L36 66 Z M64 52 L78 70 L64 66 Z" fill="#e8364b"/>
      <g filter="url(#glow)"><path d="M40 68 C42 82 50 94 50 94 C50 94 58 82 60 68 Z" fill="#ffb52e"/><path d="M45 68 C46 78 50 86 50 86 C50 86 54 78 55 68 Z" fill="#fff6c7"/></g>
    </g>`,
    lg('hull', [['0', '#ffffff'], ['1', '#a9b6cc']], 1, 0),
  ),
  astronaut: W(
    `<g filter="url(#sh)"><path d="M22 92 C22 70 34 62 50 62 C66 62 78 70 78 92 Z" fill="url(#suit)"/>
    <circle cx="50" cy="40" r="28" fill="url(#suit)" stroke="#8796ad" stroke-width="2"/>
    <rect x="30" y="28" width="40" height="28" rx="14" fill="url(#visor)"/>
    <path d="M36 34 C40 31 46 31 50 32" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8" fill="none"/>
    <rect x="40" y="72" width="20" height="10" rx="2" fill="#2fb7ff"/><circle cx="46" cy="77" r="2" fill="#fff"/><circle cx="54" cy="77" r="2" fill="#e8364b"/></g>`,
    lg('suit', [['0', '#ffffff'], ['1', '#9aa8bf']]) + lg('visor', [['0', '#ffb84d'], ['.5', '#8f3bd6'], ['1', '#1b1048']], 1, 1),
  ),
  blackhole: W(
    `<g filter="url(#glow)"><ellipse cx="50" cy="50" rx="44" ry="16" fill="none" stroke="url(#disk)" stroke-width="7" transform="rotate(-12 50 50)"/></g>
    <circle cx="50" cy="50" r="18" fill="#000" stroke="#ffb34d" stroke-width="2.5"/>
    <path d="M14 46 C30 38 70 38 86 46" stroke="#fff3c4" stroke-width="2" fill="none" opacity=".8" transform="rotate(-12 50 50)"/>` +
      label('WILD', '#fff', '#5a2a00', 94, 14),
    lg('disk', [['0', '#ff6a00'], ['.5', '#fff3c4'], ['1', '#b62cff']], 1, 0),
  ),
  galaxy: W(
    `<g filter="url(#glow)"><circle cx="50" cy="48" r="8" fill="#fff"/>
    <path d="M50 48 C64 34 86 44 82 62 C78 78 54 82 44 70" stroke="#c78bff" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M50 48 C36 62 14 52 18 34 C22 18 46 14 56 26" stroke="#5ec8ff" stroke-width="6" fill="none" stroke-linecap="round"/></g>
    ${[[24, 70], [78, 26], [70, 80], [30, 22], [86, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('')}` +
      label('BONUS', '#fff', '#4a0d7a', 96, 12),
  ),
};

const urlCache = new Map<string, string>();
export function symbolUrl(id: string): string {
  let u = urlCache.get(id);
  if (!u) {
    const svg = SYMBOL_SVG[id];
    if (!svg) throw new Error(`unknown symbol ${id}`);
    u = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    urlCache.set(id, u);
  }
  return u;
}

/** Decodes all symbol images up front so the first spin never stutters. */
export function preloadSymbols(): Promise<void> {
  return Promise.all(
    Object.keys(SYMBOL_SVG).map(
      (id) =>
        new Promise<void>((res) => {
          const img = new Image();
          img.onload = img.onerror = () => res();
          img.src = symbolUrl(id);
          img.decode?.().then(() => res(), () => res());
        }),
    ),
  ).then(() => undefined);
}
