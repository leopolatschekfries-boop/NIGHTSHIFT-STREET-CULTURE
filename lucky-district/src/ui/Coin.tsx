export function Coin({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <radialGradient id="cg" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff6c7" />
          <stop offset=".5" stopColor="#f5c84c" />
          <stop offset="1" stopColor="#8a5a10" />
        </radialGradient>
      </defs>
      <circle cx="12" cy="12" r="11" fill="url(#cg)" stroke="#7a4f0b" strokeWidth="1" />
      <circle cx="12" cy="12" r="7.5" fill="none" stroke="#7a4f0b" strokeWidth="1" opacity=".7" />
      <path d="M12 7.5 L13.4 10.6 L16.8 10.9 L14.2 13.1 L15 16.4 L12 14.6 L9 16.4 L9.8 13.1 L7.2 10.9 L10.6 10.6 Z" fill="#7a4f0b" opacity=".85" />
    </svg>
  );
}
