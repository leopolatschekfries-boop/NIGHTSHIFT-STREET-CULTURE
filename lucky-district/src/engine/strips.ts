import { seededRng, shuffle } from './rng';

/**
 * Builds a reel strip from symbol counts with a fixed seed, so strips are
 * identical on every device. Spread symbols (scatters) are placed at least
 * 3 stops apart, so a reel never shows more than one of them at a time.
 */
export function buildStrip(counts: Record<string, number>, seed: number, spread: string[] = []): string[] {
  const base: string[] = [];
  for (const [id, n] of Object.entries(counts)) for (let i = 0; i < n; i++) base.push(id);
  for (let attempt = 0; attempt < 10000; attempt++) {
    const strip = shuffle(seededRng(seed + attempt * 7919), base);
    if (spread.every((s) => isSpread(strip, s))) return strip;
  }
  throw new Error('buildStrip: could not satisfy spacing constraint');
}

function isSpread(strip: string[], id: string): boolean {
  const pos = strip.flatMap((s, i) => (s === id ? [i] : []));
  const n = strip.length;
  for (let i = 0; i < pos.length; i++) {
    const next = pos[(i + 1) % pos.length] + (i + 1 === pos.length ? n : 0);
    if (pos.length > 1 && next - pos[i] < 3) return false;
  }
  return true;
}
