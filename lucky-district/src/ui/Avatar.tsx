import { AVATARS } from '../state/progression';

const GLYPHS: Record<string, string> = {
  spade: 'M50 18 C40 34 22 44 22 58 C22 68 30 74 38 74 C43 74 47 71 48 68 L44 84 H56 L52 68 C53 71 57 74 62 74 C70 74 78 68 78 58 C78 44 60 34 50 18 Z',
  heart: 'M50 82 C24 62 18 50 18 38 C18 28 26 20 35 20 C42 20 47 25 50 31 C53 25 58 20 65 20 C74 20 82 28 82 38 C82 50 76 62 50 82 Z',
  club: 'M50 18 a14 14 0 1 1 -0.1 0 Z M32 44 a14 14 0 1 1 -0.1 0 Z M68 44 a14 14 0 1 1 -0.1 0 Z M46 56 L42 84 H58 L54 56 Z',
  diamond: 'M50 14 L80 50 L50 86 L20 50 Z',
  fox: 'M20 24 L38 40 H62 L80 24 L76 56 L50 84 L24 56 Z M36 54 L44 58 M64 54 L56 58',
  anchor: 'M47 20 H53 V30 H47 Z M46 30 H54 V74 C62 72 70 66 72 56 L66 58 L74 46 L80 60 L76 58 C72 72 62 80 50 80 C38 80 28 72 24 58 L20 60 L26 46 L34 58 L28 56 C30 66 38 72 46 74 Z M38 38 H62 V44 H38 Z',
  crown: 'M18 72 L14 32 L34 48 L50 22 L66 48 L86 32 L82 72 Z',
  planet: 'M50 26 a24 24 0 1 1 -0.1 0 Z M8 60 C30 44 70 40 92 44 C88 46 70 52 50 58 C30 64 14 66 8 60 Z',
  seven: 'M24 22 H78 V34 L52 82 H36 L62 34 H24 Z',
  flame: 'M50 12 C56 30 74 38 74 60 C74 76 62 86 50 86 C38 86 26 76 26 60 C26 46 36 40 40 28 C44 38 46 42 50 44 C52 34 50 22 50 12 Z',
  gem: 'M26 36 L38 20 H62 L74 36 L50 82 Z',
  star: 'M50 10 L61 38 L91 39 L67 58 L76 88 L50 70 L24 88 L33 58 L9 39 L39 38 Z',
  infinity: 'M30 38 C18 38 12 46 12 50 C12 54 18 62 30 62 C44 62 56 38 70 38 C82 38 88 46 88 50 C88 54 82 62 70 62 C56 62 44 38 30 38 Z',
};

export function Avatar({ id, size = 48, ring = true }: { id: string; size?: number; ring?: boolean }) {
  const a = AVATARS.find((x) => x.id === id) ?? AVATARS[0];
  const gid = `av-${a.id}-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label={`Avatar ${a.name}`}>
      <defs>
        <radialGradient id={`${gid}-bg`} cx=".35" cy=".25" r=".9">
          <stop offset="0" stopColor={a.colors[0]} stopOpacity=".55" />
          <stop offset="1" stopColor={a.colors[1]} />
        </radialGradient>
        <linearGradient id={`${gid}-fg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor={a.colors[0]} />
        </linearGradient>
        <linearGradient id={`${gid}-ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1b0" />
          <stop offset=".5" stopColor="#b8801c" />
          <stop offset="1" stopColor="#f5c84c" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill={`url(#${gid}-bg)`} stroke={ring ? `url(#${gid}-ring)` : 'none'} strokeWidth="5" />
      <g transform="translate(50 52) scale(.62) translate(-50 -50)">
        <path d={GLYPHS[a.glyph]} fill={`url(#${gid}-fg)`} stroke="rgba(0,0,0,.35)" strokeWidth="2" fillRule="evenodd" />
      </g>
      <ellipse cx="38" cy="24" rx="16" ry="7" fill="#fff" opacity=".18" />
    </svg>
  );
}
