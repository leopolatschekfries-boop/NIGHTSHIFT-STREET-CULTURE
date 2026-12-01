// Renders public/icons/icon.svg to the PNG sizes required by the manifest and iOS.
// Usage: npm run icons   (requires Playwright + Chromium, which are only needed at dev time)
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require(resolve(process.env.NODE_PATH ?? '', 'playwright')));
}
const svg = readFileSync(resolve(root, 'public/icons/icon.svg'), 'utf8');
const targets = [
  { file: 'icon-192.png', size: 192, pad: 0 },
  { file: 'icon-512.png', size: 512, pad: 0 },
  { file: 'apple-touch-icon.png', size: 180, pad: 0, square: true },
  { file: 'icon-maskable-512.png', size: 512, pad: 0.12, square: true },
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  const inner = Math.round(t.size * (1 - t.pad * 2));
  const body = t.square
    ? `<div style="width:${t.size}px;height:${t.size}px;background:#090B0E;display:grid;place-items:center">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `).replace(/rx="112"/g, t.pad ? 'rx="112"' : 'rx="0"')}</div>`
    : svg.replace('<svg ', `<svg width="${t.size}" height="${t.size}" `);
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${body}</body></html>`);
  await page.screenshot({ path: resolve(root, 'public/icons', t.file), omitBackground: !t.square, clip: { x: 0, y: 0, width: t.size, height: t.size } });
  console.log('wrote', t.file);
}
await browser.close();
