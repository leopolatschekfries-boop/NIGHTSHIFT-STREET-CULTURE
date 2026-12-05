/**
 * Random number generation.
 *
 * Production uses the browser's cryptographically secure generator
 * (crypto.getRandomValues) with rejection sampling, so every reel stop is
 * exactly uniform. Tests use a seeded xoshiro128** generator so that results
 * are reproducible. Nothing in the game ever adjusts randomness based on past
 * results: every spin is independent.
 */
export interface Rng {
  /** Uniform 32-bit unsigned integer. */
  u32(): number;
}

/** Uniform integer in [0, n) without modulo bias. */
export function randInt(rng: Rng, n: number): number {
  if (!Number.isInteger(n) || n <= 0 || n > 2 ** 32) throw new Error(`randInt: invalid range ${n}`);
  const limit = Math.floor(2 ** 32 / n) * n;
  let x: number;
  do x = rng.u32();
  while (x >= limit);
  return x % n;
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function cryptoRng(): Rng {
  const buf = new Uint32Array(256);
  let idx = buf.length;
  return {
    u32() {
      if (idx >= buf.length) {
        crypto.getRandomValues(buf);
        idx = 0;
      }
      return buf[idx++];
    },
  };
}

/** Deterministic xoshiro128** generator, seeded via splitmix32. */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0;
  const split = () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  };
  let a = split(), b = split(), c = split(), d = split();
  const rotl = (x: number, k: number) => ((x << k) | (x >>> (32 - k))) >>> 0;
  return {
    u32() {
      const result = Math.imul(rotl(Math.imul(b, 5) >>> 0, 7), 9) >>> 0;
      const t = (b << 9) >>> 0;
      c ^= a; d ^= b; b ^= c; a ^= d;
      c ^= t;
      d = rotl(d, 11);
      return result;
    },
  };
}
