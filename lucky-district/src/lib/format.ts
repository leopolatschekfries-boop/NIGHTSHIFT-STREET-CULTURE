const nf = new Intl.NumberFormat('de-DE');
export const fmt = (n: number) => nf.format(Math.round(n));
export const fmtCompact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace('.', ',')} Mio` : nf.format(Math.round(n));
export const pct = (x: number, digits = 2) => `${(x * 100).toFixed(digits).replace('.', ',')} %`;
export function fmtDuration(ms: number) {
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  return h > 0 ? `${h} Std ${m % 60} Min` : `${m} Min`;
}
export function oneIn(p: number) {
  if (p <= 0) return '–';
  return `1 : ${fmt(1 / p)}`;
}
