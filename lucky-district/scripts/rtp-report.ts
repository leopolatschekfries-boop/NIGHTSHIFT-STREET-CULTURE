/**
 * Prints the exact RTP breakdown of every machine and (with --write)
 * regenerates src/machines/simStats.json: hit frequency and volatility,
 * measured by simulating 1,000,000 base-game spins per machine with the
 * game's own spin code and a fixed seed.
 */
import { writeFileSync } from 'node:fs';
import { MACHINE_MATH } from '../src/machines/math';
import { analyzeMachine } from '../src/engine/math';
import { spin } from '../src/engine/evaluate';
import { seededRng } from '../src/engine/rng';

const write = process.argv.includes('--write');
const out: Record<string, { spins: number; hitFrequency: number; stdDev: number }> = {};
for (const m of Object.values(MACHINE_MATH)) {
  const r = analyzeMachine(m);
  const pct = (x: number) => (x * 100).toFixed(2) + '%';
  console.log(
    `${m.id.padEnd(9)} RTP ${pct(r.totalRtp)} | lines ${pct(r.lineRtp)} scatter ${pct(r.scatterRtp)} feature ${pct(r.featureRtp)} random ${pct(r.randomBonusRtp)} | 1 in ${(1 / (r.featureProbability || r.randomBonusProbability)).toFixed(1)} | avg bonus ${(r.featureAverage || r.randomBonusRtp / (r.randomBonusProbability || 1)).toFixed(1)}x`,
  );
  if (write) {
    const N = 1_000_000;
    const rng = seededRng(20261205);
    let hits = 0, sum = 0, sq = 0;
    for (let i = 0; i < N; i++) {
      const o = spin(m, rng, 1);
      const x = o.baseWin / m.lines;
      if (o.baseWin > 0) hits++;
      sum += x; sq += x * x;
    }
    const mean = sum / N;
    out[m.id] = { spins: N, hitFrequency: hits / N, stdDev: Math.sqrt(sq / N - mean * mean) };
    console.log(`          hit frequency ${pct(hits / N)}  base std-dev ${out[m.id].stdDev.toFixed(2)}x`);
  }
}
if (write) writeFileSync(new URL('../src/machines/simStats.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
