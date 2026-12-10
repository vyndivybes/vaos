/**
 * Order 11 P8 — interaction recording.
 *
 * Records a real authenticated browser session demonstrating the V5 dashboard
 * interactions (orbit, zoom, walkthrough, overhead view, overlay modes, mobile).
 * The video is written to a gitignored evidence folder; a JSON sidecar records
 * its SHA-256 so the recording can be verified without committing binaries.
 *
 * Usage:
 *   VAOS_BASE=http://127.0.0.1:8789 node factory-twin/scripts/order11-interaction-recording.mjs
 */
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const BASE = process.env.VAOS_BASE || 'http://127.0.0.1:8789';
const CHROME = process.env.VAOS_CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PROFILE = process.env.VAOS_PROFILE || 'C:\\Users\\shyam\\commissioning-00b\\work-browser\\auth-profile';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(HERE, '../evidence/order11-recordings');
mkdirSync(OUT, { recursive: true });

const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME,
  headless: true,
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: OUT, size: { width: 1280, height: 800 } },
});
const page = await ctx.newPage();
const video = page.video();
await page.goto(BASE + '/factory-command-v5', { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(
  () => document.querySelector('#command-render-diagnostic')?.dataset?.render === 'READY',
  null, { timeout: 60000 },
);
await page.waitForTimeout(1500);

const box = await page.locator('.command-scene canvas').boundingBox();
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;

// orbit
await page.mouse.move(cx, cy);
await page.mouse.down();
for (let i = 1; i <= 12; i += 1) { await page.mouse.move(cx - i * 14, cy - i * 3); await page.waitForTimeout(40); }
await page.mouse.up();
await page.waitForTimeout(600);
// zoom in and back out
for (let i = 0; i < 3; i += 1) { await page.mouse.wheel(0, -140); await page.waitForTimeout(150); }
for (let i = 0; i < 2; i += 1) { await page.mouse.wheel(0, 140); await page.waitForTimeout(150); }
await page.waitForTimeout(500);

// walkthrough: three stops, inspect, close
await page.click('#command-walk-toggle');
await page.waitForTimeout(900);
await page.click('#command-walk-next');
await page.waitForTimeout(800);
await page.click('#command-walk-next');
await page.waitForTimeout(800);
await page.click('#command-walk-inspect');
await page.waitForTimeout(900);
await page.evaluate(() => document.querySelector('#command-equipment-reference')?.close());
await page.waitForTimeout(300);
await page.click('#command-walk-close');
await page.waitForTimeout(600);

// overhead plan, then reset
await page.click('#command-camera-plan');
await page.waitForTimeout(1300);
await page.click('#command-camera-reset');
await page.waitForTimeout(1000);

// overlay modes
for (const mode of ['blueprint', 'bottleneck', 'quality', 'ehs', 'flow']) {
  await page.selectOption('#command-3d-mode', mode);
  await page.waitForTimeout(800);
}
// lighting
for (const light of ['night', 'thermal', 'day']) {
  await page.selectOption('#command-3d-light', light);
  await page.waitForTimeout(700);
}
// department navigation through the disclosure
await page.click('.command-business-zones > summary');
await page.waitForTimeout(400);
const depts = await page.evaluate(() => [...document.querySelectorAll('#command-departments [data-department]')].map((b) => b.dataset.department));
for (const id of depts.slice(0, 5)) {
  await page.click(`#command-departments [data-department="${id}"]`);
  await page.waitForTimeout(700);
}
// mobile
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(1800);
await page.setViewportSize({ width: 1280, height: 800 });
await page.waitForTimeout(1200);

const final = await page.evaluate(() => ({
  render: document.querySelector('#command-render-diagnostic')?.dataset?.render || null,
  camMode: document.querySelector('#command-render-host')?.dataset?.cameraMode || null,
}));
await ctx.close();

const path = await video.path();
const bytes = statSync(path).size;
const sha = createHash('sha256').update(readFileSync(path)).digest('hex').toUpperCase();
const report = {
  order: 'Order 11 P8 interaction recording',
  base: BASE,
  generatedAt: new Date().toISOString(),
  video: resolve(path),
  bytes,
  sha256: sha,
  final,
  sequence: [
    'orbit drag', 'wheel zoom in/out', 'walkthrough stops 1-3 + inspect + close',
    'overhead plan', 'camera reset', 'overlay modes blueprint/bottleneck/quality/ehs/flow',
    'lighting night/thermal/day', 'department navigation x5', 'mobile 390x844',
  ],
};
writeFileSync(resolve(HERE, '../evidence/order11-interaction-recording.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: final.render === 'READY' ? 'PASS' : 'FAIL', bytes, sha256: sha }));
if (final.render !== 'READY') process.exitCode = 1;
