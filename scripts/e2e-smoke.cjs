/*
 * Browser smoke test for a running production build (vite preview or GitHub Pages URL).
 *   node scripts/e2e-smoke.cjs http://localhost:4173/
 * Requires Playwright with Chromium (not a project dependency on purpose).
 * Uses the test handle window.__NIGHTSHIFT__ exposed by src/main.ts.
 */
const { chromium, devices } = require('playwright');

const BASE = process.argv[2] || 'http://localhost:4173/';
const results = [];
const check = (name, ok, info = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`);
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const save = () => page.evaluate(() => window.__NIGHTSHIFT__.store.save);

  await page.goto(BASE);
  await page.waitForTimeout(2500);
  check('app boots', await page.evaluate(() => !document.getElementById('app').classList.contains('hidden')));
  check('phaser loaded', await page.evaluate(() => !!window.__NIGHTSHIFT__.app.game));

  for (const tab of ['city', 'garage', 'market', 'race', 'profile', 'home']) {
    await page.click(`.nav-btn[data-tab="${tab}"]`);
    await page.waitForTimeout(300);
    check(`screen ${tab}`, await page.evaluate(() => document.querySelector('#screen .screen-inner').children.length > 0));
  }

  // Market purchase
  const before = await save();
  await page.click('.nav-btn[data-tab="market"]');
  const listing = await page.evaluate(() => {
    const s = window.__NIGHTSHIFT__.store.save;
    return s.market.listings.filter((l) => l.district === 'industrial' && l.price <= s.player.credits).sort((a, b) => a.price - b.price)[0];
  });
  if (listing) {
    await page.click(`[data-action="details"][data-id="${listing.id}"]`);
    await page.click('[data-buy]');
    await page.click('[data-ok]');
    await page.waitForTimeout(500);
    const after = await save();
    check('buy car', after.garage.vehicles.length === before.garage.vehicles.length + 1);
  } else {
    check('buy car (no affordable listing – skipped)', true);
  }

  // Tuning + style
  await page.click('.nav-btn[data-tab="garage"]');
  await page.click('[data-action="tab"][data-id="tuning"]');
  const ups = (await save()).stats.upgradesInstalled;
  await page.click('[data-action="install"][data-id="intake"]').catch(() => undefined);
  await page.waitForTimeout(300);
  check('install upgrade', (await save()).stats.upgradesInstalled === ups + 1);
  await page.click('[data-action="tab"][data-id="style"]');
  await page.click('[data-action="preview"][data-key="tint"][data-value="1"]');
  await page.click('[data-action="preview-apply"]');
  await page.waitForTimeout(300);
  check('apply visual', (await save()).stats.visualsApplied >= 1);

  // Drag race to the finish
  await page.click('.nav-btn[data-tab="race"]');
  await page.click('[data-action="event"][data-id="ind_warehouse_quarter"]');
  await page.click('#go');
  await page.waitForTimeout(2100);
  await page.keyboard.down('ArrowUp');
  for (let i = 0; i < 60 && !(await page.$('.result-hero')); i++) {
    await page.waitForTimeout(400);
    const rpm = await page.evaluate(() => parseFloat(document.querySelector('[data-el="rpm"]')?.style.width || '0'));
    if (rpm >= 89) await page.keyboard.press('e');
  }
  await page.keyboard.up('ArrowUp');
  check('drag race finishes', !!(await page.$('.result-hero')));
  await page.click('[data-r="back"]').catch(() => undefined);
  const raced = await save();
  check('race recorded', raced.stats.racesRun === 1);

  // Persistence
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForTimeout(2500);
  const reloaded = await save();
  check('state survives reload', reloaded.player.credits === raced.player.credits && reloaded.stats.racesRun === 1);

  // Offline (requires the service worker, i.e. a production build)
  const sw = await page.evaluate(async () => !!(await navigator.serviceWorker?.getRegistration()));
  if (sw) {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForTimeout(2500);
    check('offline reload', await page.evaluate(() => !!window.__NIGHTSHIFT__ && !document.getElementById('app').classList.contains('hidden')));
    await ctx.setOffline(false);
  } else {
    check('service worker registered', false, 'run against a production build');
  }

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
