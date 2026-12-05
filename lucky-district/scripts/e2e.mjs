/**
 * End-to-end smoke test. Start the dev server first (npm run dev), then:
 *   node scripts/e2e.mjs [baseUrl]
 * Drives the real app in Chromium on an iPhone viewport and a desktop viewport,
 * plays every machine and every bonus game, checks credit bookkeeping and
 * persistence, and fails on any console error.
 */
import { chromium, devices } from './lib/playwright.mjs';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:5173/';
const OUT = new URL('../test-results/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const errors = [];
let failures = 0;
const check = (cond, msg) => {
  if (cond) console.log('  ✓', msg);
  else { console.log('  ✗', msg); failures++; }
};

async function run(name, contextOpts) {
  console.log(`\n=== ${name} ===`);
  const browser = await chromium.launch();
  const ctx = await browser.newContext(contextOpts);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${name}] ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
  const shot = (n) => page.screenshot({ path: `${OUT}${name}-${n}.png` });
  const state = () => page.evaluate(() => {
    const s = window.__LD__.useGame.getState();
    return { credits: s.credits, xp: s.xp, spins: s.stats.spins, pending: s.pending, won: s.stats.won, wagered: s.stats.wagered, onboarded: s.onboarded };
  });

  try {
    await scenario(page, name, shot, state);
  } catch (e) {
    await shot('FAILED');
    console.log('  ✗ scenario aborted:', e.message.split('\n')[0]);
    failures++;
  }
  await browser.close();
}

async function scenario(page, name, shot, state) {
  await page.goto(BASE);
  await page.waitForSelector('text=Willkommen im District', { timeout: 15000 });
  await shot('01-onboarding');
  for (let i = 0; i < 4; i++) await page.click('button:has-text("Weiter")');
  await page.click('button:has-text("Los geht")');
  await page.waitForTimeout(400);
  await shot('02-lobby');
  check(await page.isVisible('text=Spielautomaten'), 'lobby visible');

  // --- Golden Classic: real spins & bookkeeping ---
  await page.click('[aria-label="Golden Classic spielen"]');
  await page.waitForSelector('text=Verstanden');
  await page.click('button:has-text("Verstanden")');
  const s0 = await state();
  check(s0.credits === 10000, 'starts with 10.000 credits');
  for (let i = 0; i < 6; i++) {
    await page.click('[aria-label="Spin"]');
    await page.waitForFunction(() => !document.querySelector('[aria-label="Spin"]').disabled || window.__LD__.useGame.getState().pending, null, { timeout: 15000 });
    if ((await state()).pending) break;
  }
  await shot('03-golden-spun');
  const s1 = await state();
  check(s1.spins >= 1, `spins recorded (${s1.spins})`);
  check(s1.credits === 10000 - s1.wagered + s1.won, 'credits = start − wagered + won');
  check(s1.xp >= s1.spins * 10, 'XP awarded per spin');

  // Info modal tabs
  await page.click('[aria-label="Spielinformationen"]');
  for (const t of ['Linien', 'Bonus', 'Fairness']) {
    await page.click(`[role=dialog] button:has-text("${t}")`);
    await page.waitForTimeout(150);
  }
  check(await page.isVisible('text=Auszahlungsquote (RTP) gesamt'), 'fairness tab shows RTP');
  await shot('04-info-fairness');
  await page.click('[aria-label="Schließen"]');
  await page.waitForTimeout(300);

  // Unlock everything for the remaining tests (level 30)
  await page.evaluate(() => window.__LD__.useGame.setState({ xp: 60000 }));

  // --- force each bonus via a real feature start & play it through the UI ---
  const startBonus = async (machine, count) => {
    await page.evaluate(([machine, count]) => {
      const { useGame, features, math, rng } = window.__LD__;
      const m = math.MACHINE_MATH[machine];
      const r = rng.cryptoRng();
      const feature = machine === 'neon' ? features.startNeonGrid(m, 2, r) : features.startFeature(m, count, 2, r);
      useGame.setState({ pending: { machine, feature, bet: 2 * m.lines } });
    }, [machine, count]);
  };
  const enter = async (label) => {
    await page.click('[aria-label="Zurück zur Lobby"]').catch(() => {});
    await page.waitForSelector('text=Spielautomaten');
    await page.click(`[aria-label="${label} spielen"]`);
    const hint = await page.waitForSelector('button:has-text("Verstanden")', { timeout: 3000 }).catch(() => null);
    if (hint) await hint.click();
  };
  const collect = async (btnText) => {
    const before = await state();
    const won = before.pending.feature.won;
    await page.click(`button:has-text("${btnText}")`);
    await page.waitForTimeout(500);
    // dismiss a big-win overlay if shown
    if (await page.isVisible('text=Tippen zum Fortfahren')) await page.click('text=Tippen zum Fortfahren');
    const after = await state();
    check(after.pending === null && after.credits === before.credits + won, `bonus paid ${won} credits`);
  };

  // finish golden pending (if a real trigger happened) or force one
  if (!(await state()).pending) await startBonus('golden', 3);
  await enter('Golden Classic');
  await page.waitForSelector('button:has-text("Start"), button:has-text("Fortsetzen")', { timeout: 8000 });
  await shot('05-golden-intro');
  await page.click('button:has-text("Start"), button:has-text("Fortsetzen")');
  await page.waitForSelector('button:has-text("Einsammeln")', { timeout: 60000 });
  await shot('06-golden-summary');
  await collect('Einsammeln');

  // Neon Grid
  await startBonus('neon');
  await enter('Neon City');
  await page.waitForSelector('text=NEON GRID');
  for (let i = 0; i < 15; i++) {
    const tile = await page.$('[aria-label^="Knoten"]:not([disabled])');
    if (!tile) break;
    await tile.click();
    await page.waitForTimeout(120);
  }
  await shot('07-neon-grid');
  await collect('Credits einsammeln');

  // Treasure hunt
  await startBonus('treasure', 4);
  await enter('Treasure Island');
  await page.waitForSelector('text=Schatzsuche');
  for (let i = 0; i < 4; i++) {
    await page.click('[aria-label$="umgraben"] >> nth=0');
    await page.waitForTimeout(800);
  }
  await shot('08-treasure-map');
  await page.click('[aria-label="Truhe 2 öffnen"]', { force: true });
  await page.waitForTimeout(600);
  await shot('09-treasure-chest');
  await collect('Schatz einsammeln');

  // Royal
  await startBonus('royal', 3);
  await enter('Royal Palace');
  await page.waitForSelector('text=Der Thronsaal');
  await page.click('[aria-label="Karte 3 wählen"]');
  await page.waitForSelector('button:has-text("Freispiele mit")', { timeout: 5000 });
  await shot('10-royal-cards');
  await page.click('button:has-text("Freispiele mit")');
  await page.waitForSelector('button:has-text("Einsammeln")', { timeout: 60000 });
  await collect('Einsammeln');

  // Space
  await startBonus('space', 3);
  await enter('Space Odyssey');
  await page.waitForSelector('button:has-text("Start")');
  await page.click('button:has-text("Start")');
  await page.waitForTimeout(2500);
  await shot('11-space-galaxy');
  await page.waitForSelector('button:has-text("Einsammeln")', { timeout: 60000 });
  await collect('Einsammeln');

  // a normal spin on Neon (expanding wilds path) and Space
  await page.click('[aria-label="Spin"]');
  await page.waitForTimeout(2600);
  await shot('12-space-spin');

  // other screens
  await page.click('[aria-label="Zurück zur Lobby"]');
  for (const [label, file] of [['Ziele', '13-goals'], ['Sammlung', '14-collection'], ['Statistik', '15-stats'], ['Optionen', '16-settings']]) {
    await page.click(`nav button:has-text("${label}")`);
    await page.waitForTimeout(500);
    await shot(file);
  }

  // training reset + persistence across reload
  await page.click('button:has-text("Trainings-Reset der Credits")');
  await page.click('[role=dialog] button:has-text("Zurücksetzen")');
  await page.waitForTimeout(300);
  const beforeReload = await state();
  check(beforeReload.credits === 10000, 'training reset sets credits to 10.000');
  await page.reload();
  await page.waitForSelector('text=Spielautomaten', { timeout: 15000 });
  await page.waitForFunction(() => window.__LD__);
  const afterReload = await state();
  check(afterReload.spins === beforeReload.spins && afterReload.xp === beforeReload.xp && afterReload.onboarded, 'progress persists after reload');

  // pause screen
  await page.click('[aria-label="Pause einlegen"]');
  await page.waitForSelector('text=Einatmen');
  await shot('17-pause');
  await page.click('button:has-text("Fortsetzen")');
}

await run('iphone', { ...devices['iPhone 14 Pro'] });
await run('desktop', { viewport: { width: 1440, height: 900 } });

console.log('\nConsole errors:', errors.length ? errors : 'none');
if (errors.length) failures += errors.length;
console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL CHECKS PASSED');
process.exit(failures ? 1 : 0);
