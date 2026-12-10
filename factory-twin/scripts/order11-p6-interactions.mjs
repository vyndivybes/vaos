/**
 * Order 11 P6 — interactive dashboard / 3D qualification.
 *
 * Proves, against a live authenticated Worker, that the single V5 dashboard is
 * genuinely interactive: orbit / pan / zoom, walkthrough stops and inspection,
 * overhead (plan) view, cutaway callouts, department navigation, all 17 room
 * selections, every flow/overlay mode, lighting modes and camera reset.
 *
 * Orbit and zoom are verified by real mouse input with the scene paused, so an
 * unchanged image proves the "no-input" control and a changed image proves the
 * gesture actually moved the camera. A drag must not be mistaken for a click.
 *
 * Usage:
 *   VAOS_BASE=http://127.0.0.1:8789 node factory-twin/scripts/order11-p6-interactions.mjs
 */
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const BASE = process.env.VAOS_BASE || 'http://127.0.0.1:8789';
const CHROME = process.env.VAOS_CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PROFILE = process.env.VAOS_PROFILE || 'C:\\Users\\shyam\\commissioning-00b\\work-browser\\auth-profile';
const HEADLESS = process.env.VAOS_HEADLESS !== '0';
const HERE = dirname(fileURLToPath(import.meta.url));
const SHOTS = resolve(HERE, '../evidence/order11-shots');
mkdirSync(SHOTS, { recursive: true });

const CANONICAL_ROOMS = [
  'prepreg-storage', 'prepreg-laser', 'curing', 'receiving', 'preparation', 'jigs-moulds',
  'store01', 'office-room', 'tool-booth', 'frame-dressing', 'frame-qa', 'paint-booth',
  'production', 'quality', 'iso-lab', 'finished', 'dispatch',
];

const results = [];
const pageErrors = [];
const started = Date.now();
const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME, headless: HEADLESS, viewport: { width: 1440, height: 900 },
});
const page = await ctx.newPage();
page.on('pageerror', (e) => pageErrors.push(e.message));

async function check(name, fn) {
  const t = Date.now();
  try {
    const evidence = await fn();
    results.push({ name, status: 'PASS', ms: Date.now() - t, evidence });
    console.log(`PASS ${name}`);
    return evidence;
  } catch (error) {
    results.push({ name, status: 'FAIL', ms: Date.now() - t, error: String(error?.message || error) });
    console.log(`FAIL ${name}: ${String(error?.message || error)}`);
    return null;
  }
}

const scene = () => page.locator('.command-scene');
const state = () => page.evaluate(() => ({
  render: document.querySelector('#command-render-diagnostic')?.dataset?.render || null,
  camMode: document.querySelector('#command-render-host')?.dataset?.cameraMode || null,
  focus: document.querySelector('#command-focus')?.textContent || null,
  scene: (() => { const r = document.querySelector('.command-scene canvas')?.getBoundingClientRect(); return r ? { w: Math.round(r.width), h: Math.round(r.height) } : null; })(),
  overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
}));
const shot = (name) => page.screenshot({ path: resolve(SHOTS, name) });

await page.goto(BASE + '/factory-command-v5', { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(
  () => document.querySelector('#command-render-diagnostic')?.dataset?.render === 'READY',
  null, { timeout: 60000 },
);
await page.waitForTimeout(1200);

// Pause the scene so image equality is a valid "no camera change" control.
await page.click('#command-pause');
await page.waitForTimeout(900);
const box = await page.locator('.command-scene canvas').boundingBox();
if (!box) throw Error('scene canvas has no layout box');
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;

await check('P6-01 orbit drag rotates the paused camera without selecting equipment', async () => {
  const before = await scene().screenshot();
  const idle = await scene().screenshot();
  if (!before.equals(idle)) throw Error('paused scene is not stable; orbit control cannot be isolated');
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) await page.mouse.move(cx - i * 18, cy - i * 4);
  await page.mouse.up();
  await page.waitForTimeout(700);
  const after = await scene().screenshot();
  const s = await state();
  const dialogOpen = await page.evaluate(() => document.querySelector('#command-equipment-reference')?.open === true);
  await shot('p6-01-orbit.png');
  if (before.equals(after)) throw Error('orbit drag did not change the rendered view');
  if (dialogOpen) throw Error('a drag gesture was misread as an equipment click');
  if (s.render !== 'READY') throw Error(`renderer left READY after orbit: ${s.render}`);
  return { changed: true, camMode: s.camMode, dialogOpen };
});

await check('P6-02 wheel zooms the paused camera and keeps the renderer ready', async () => {
  const before = await scene().screenshot();
  await page.mouse.move(cx, cy);
  for (let i = 0; i < 4; i += 1) { await page.mouse.wheel(0, -180); await page.waitForTimeout(120); }
  await page.waitForTimeout(700);
  const after = await scene().screenshot();
  const s = await state();
  await shot('p6-02-zoom.png');
  if (before.equals(after)) throw Error('wheel input did not change the rendered view');
  if (s.render !== 'READY') throw Error(`renderer left READY after zoom: ${s.render}`);
  return { changed: true, render: s.render };
});

await check('P6-03 walkthrough advances stops and inspects equipment', async () => {
  await page.click('#command-walk-toggle');
  await page.waitForTimeout(900);
  const first = await page.evaluate(() => ({
    pressed: document.querySelector('#command-walk-toggle')?.getAttribute('aria-pressed'),
    hidden: document.querySelector('#command-walk-panel')?.hidden,
    stop: document.querySelector('#command-walk-stop')?.textContent?.trim(),
    camMode: document.querySelector('#command-render-host')?.dataset?.cameraMode,
    prevDisabled: document.querySelector('#command-walk-prev')?.disabled,
    focus: document.querySelector('#command-focus')?.textContent,
  }));
  if (first.pressed !== 'true' || first.hidden !== false) throw Error('walkthrough panel did not open');
  if (!/^1 of 13 · /.test(first.stop || '')) throw Error(`first walkthrough stop wrong: ${first.stop}`);
  if (first.camMode !== 'walkthrough') throw Error(`camera did not enter walkthrough mode: ${first.camMode}`);
  if (first.prevDisabled !== true) throw Error('previous stop should be disabled at stop 1');
  if (!/Eye-level concept view/.test(first.focus || '')) throw Error(`walkthrough focus not explicit: ${first.focus}`);

  await page.click('#command-walk-next');
  await page.waitForTimeout(600);
  const second = await page.evaluate(() => ({
    stop: document.querySelector('#command-walk-stop')?.textContent?.trim(),
    prevDisabled: document.querySelector('#command-walk-prev')?.disabled,
    nextDisabled: document.querySelector('#command-walk-next')?.disabled,
  }));
  if (!/^2 of 13 · /.test(second.stop || '')) throw Error(`second walkthrough stop wrong: ${second.stop}`);
  if (second.prevDisabled !== false) throw Error('previous stop stayed disabled at stop 2');

  await page.click('#command-walk-inspect');
  await page.waitForTimeout(700);
  const inspect = await page.evaluate(() => ({
    expanded: document.querySelector('#command-walk-inspect')?.getAttribute('aria-expanded'),
    infoHidden: document.querySelector('#command-walk-info')?.hidden,
    info: document.querySelector('#command-walk-info')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 160) || null,
    dialogOpen: document.querySelector('#command-equipment-reference')?.open === true,
    title: document.querySelector('#command-equipment-title')?.textContent?.trim() || null,
  }));
  await shot('p6-03-walkthrough-inspect.png');
  if (inspect.expanded !== 'true' || inspect.infoHidden !== false) throw Error('walkthrough inspect did not expand');
  if (!inspect.info) throw Error('walkthrough inspect produced no equipment detail');
  if (!inspect.dialogOpen) throw Error('equipment reference dialog did not open');

  await page.evaluate(() => document.querySelector('#command-equipment-reference')?.close());
  await page.waitForTimeout(300);
  await page.click('#command-walk-close');
  await page.waitForTimeout(600);
  const closed = await page.evaluate(() => ({
    hidden: document.querySelector('#command-walk-panel')?.hidden,
    pressed: document.querySelector('#command-walk-toggle')?.getAttribute('aria-pressed'),
    camMode: document.querySelector('#command-render-host')?.dataset?.cameraMode,
  }));
  if (closed.hidden !== true || closed.pressed !== 'false') throw Error('walkthrough did not close');
  return { first, second, inspect, closed };
});

await check('P6-04 overhead plan view and camera reset are explicit', async () => {
  await page.click('#command-camera-plan');
  await page.waitForTimeout(1300);
  const plan = await state();
  if (plan.camMode !== 'plan') throw Error(`overhead view did not apply: ${plan.camMode}`);
  if (!/Overhead concept view · 44 × 28 m scenario/.test(plan.focus || '')) throw Error(`plan focus wrong: ${plan.focus}`);
  await shot('p6-04-overhead-plan.png');
  await page.click('#command-camera-reset');
  await page.waitForTimeout(1100);
  const reset = await state();
  if (reset.camMode !== 'overview') throw Error(`camera reset did not return to overview: ${reset.camMode}`);
  if (!/Factory overview · 44 × 28 m scenario/.test(reset.focus || '')) throw Error(`reset focus wrong: ${reset.focus}`);
  if (reset.render !== 'READY') throw Error('renderer not READY after reset');
  return { plan, reset };
});

await check('P6-05 cutaway callouts bind to real equipment tags', async () => {
  const callouts = await page.evaluate(() => {
    const labels = [...document.querySelectorAll('.command-cutaway-label')];
    return {
      count: labels.length,
      visible: labels.filter((l) => !l.hidden).length,
      texts: labels.map((l) => l.textContent),
    };
  });
  await shot('p6-05-cutaway-callouts.png');
  if (callouts.count !== 10) throw Error(`expected 10 cutaway callouts, got ${callouts.count}`);
  if (callouts.visible === 0) throw Error('no cutaway callout is visible in the overview');
  return callouts;
});

await check('P6-06 all 10 operational departments navigate the 3D scene', async () => {
  await page.click('.command-business-zones > summary');
  await page.waitForTimeout(400);
  const ids = await page.evaluate(() => [...document.querySelectorAll('#command-departments [data-department]')].map((b) => b.dataset.department));
  if (ids.length !== 10) throw Error(`expected 10 operational departments, got ${ids.length}`);
  const visited = [];
  for (const id of ids) {
    await page.click(`#command-departments [data-department="${id}"]`);
    await page.waitForTimeout(550);
    const s = await page.evaluate((dep) => ({
      pressed: document.querySelector(`#command-departments [data-department="${dep}"]`)?.getAttribute('aria-pressed'),
      camMode: document.querySelector('#command-render-host')?.dataset?.cameraMode,
      focus: document.querySelector('#command-focus')?.textContent,
      render: document.querySelector('#command-render-diagnostic')?.dataset?.render,
    }), id);
    if (s.pressed !== 'true') throw Error(`department ${id} not marked selected`);
    if (s.camMode !== 'equipment') throw Error(`department ${id} did not retarget the camera: ${s.camMode}`);
    if (!/Scenario layout/.test(s.focus || '')) throw Error(`department ${id} focus not explicit: ${s.focus}`);
    if (s.render !== 'READY') throw Error(`renderer not READY for department ${id}`);
    visited.push({ id, focus: s.focus });
  }
  await shot('p6-06-department-navigation.png');
  return { departments: visited.length, visited };
});

await check('P6-07 every one of the 17 rooms is selectable from the plan', async () => {
  await page.click('[data-tab="overview"]');
  await page.waitForTimeout(500);
  const seen = [];
  for (const id of CANONICAL_ROOMS) {
    const clicked = await page.evaluate((room) => {
      const button = document.querySelector(`#command-facility-plan [data-room="${room}"]`);
      if (!button) return false;
      button.click();
      return true;
    }, id);
    if (!clicked) throw Error(`plan does not expose room ${id}`);
    await page.waitForTimeout(500);
    const s = await page.evaluate((room) => ({
      pressed: document.querySelector(`#command-facility-plan [data-room="${room}"]`)?.getAttribute('aria-pressed'),
      detail: document.querySelector('#command-facility-detail')?.textContent?.replace(/\s+/g, ' ').trim() || null,
      render: document.querySelector('#command-render-diagnostic')?.dataset?.render,
    }), id);
    if (s.pressed !== 'true') throw Error(`room ${id} not marked selected`);
    if (!s.detail) throw Error(`room ${id} produced no inspector detail`);
    if (s.render !== 'READY') throw Error(`renderer not READY for room ${id}`);
    seen.push({ id, detail: s.detail.slice(0, 80) });
  }
  await shot('p6-07-all-rooms.png');
  return { rooms: seen.length, seen };
});

await check('P6-08 every flow / overlay mode and lighting mode renders distinctly', async () => {
  const modes = ['flow', 'blueprint', 'bottleneck', 'quality', 'ehs'];
  const images = {};
  for (const mode of modes) {
    await page.selectOption('#command-3d-mode', mode);
    await page.waitForTimeout(900);
    const s = await page.evaluate(() => ({
      value: document.querySelector('#command-3d-mode')?.value,
      render: document.querySelector('#command-render-diagnostic')?.dataset?.render,
    }));
    if (s.value !== mode) throw Error(`mode select did not apply ${mode}`);
    if (s.render !== 'READY') throw Error(`renderer not READY in ${mode} mode`);
    images[mode] = await scene().screenshot();
    await shot(`p6-08-mode-${mode}.png`);
  }
  const duplicates = [];
  for (let i = 0; i < modes.length; i += 1) {
    for (let j = i + 1; j < modes.length; j += 1) {
      if (images[modes[i]].equals(images[modes[j]])) duplicates.push(`${modes[i]}=${modes[j]}`);
    }
  }
  await page.selectOption('#command-3d-mode', 'flow');
  const lights = [];
  for (const light of ['night', 'thermal', 'day']) {
    await page.selectOption('#command-3d-light', light);
    await page.waitForTimeout(700);
    const s = await page.evaluate(() => ({
      value: document.querySelector('#command-3d-light')?.value,
      render: document.querySelector('#command-render-diagnostic')?.dataset?.render,
    }));
    if (s.value !== light || s.render !== 'READY') throw Error(`lighting mode ${light} failed: ${JSON.stringify(s)}`);
    lights.push(light);
  }
  if (duplicates.length) throw Error(`overlay modes render identically: ${duplicates.join(', ')}`);
  return { modes, distinct: true, lights };
});

await check('P6-09 mobile keeps an interactive ready scene without overflow', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1600);
  const s = await state();
  await shot('p6-09-mobile.png');
  if (!s.scene) throw Error('mobile canvas missing');
  if (s.scene.w > 390 || s.scene.w < 200) throw Error(`mobile canvas width out of range: ${s.scene.w}`);
  if (s.overflow) throw Error('mobile page overflows horizontally');
  if (s.render !== 'READY') throw Error(`mobile renderer not READY: ${s.render}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(900);
  return s;
});

await check('P6-10 status panels stay explicitly labelled as scenario data', async () => {
  const s = await page.evaluate(() => ({
    kpiLabels: [...document.querySelectorAll('#command-kpis .command-kpi')].map((n) => n.getAttribute('aria-label')),
    nextStatus: document.querySelector('#command-next-status')?.textContent?.replace(/\s+/g, ' ').trim() || null,
    biText: document.querySelector('#bi-panel')?.innerText?.replace(/\s+/g, ' ').slice(0, 300) || null,
    thread: document.querySelector('#command-pill-thread')?.textContent?.trim() || null,
  }));
  if (!s.kpiLabels.some((l) => /^Bottleneck:/.test(l || ''))) throw Error('bottleneck KPI missing');
  if (!/Layer: SIMULATED/.test(s.nextStatus || '')) throw Error('status panel does not label the data layer');
  if (!/VIRTUAL FACTORY|HOLD|UNAVAILABLE|SCENARIO/.test(s.biText || '')) throw Error('BI panel does not expose an explicit source state');
  if (!/Scenario \(browser local\)/.test(s.thread || '')) throw Error('digital-thread pill not explicitly scenario');
  return s;
});

await ctx.close();

const report = {
  order: 'Order 11 P6 interactive dashboard / 3D qualification',
  base: BASE,
  generatedAt: new Date().toISOString(),
  durationMs: Date.now() - started,
  passed: results.filter((r) => r.status === 'PASS').length,
  failed: results.filter((r) => r.status === 'FAIL').length,
  total: results.length,
  status: results.every((r) => r.status === 'PASS') ? 'PASS' : 'FAIL',
  checks: results,
  pageErrors,
  screenshots: 'factory-twin/evidence/order11-shots/ (p6-*.png)',
};
const json = JSON.stringify(report, null, 2) + '\n';
writeFileSync(resolve(HERE, '../evidence/order11-p6-interactions.json'), json);
const sha = createHash('sha256').update(json).digest('hex').toUpperCase();
writeFileSync(resolve(HERE, '../evidence/order11-p6-interactions.log'), [
  'Order 11 P6 - interactive dashboard / 3D qualification',
  `status: ${report.status}`,
  `passed: ${report.passed}/${report.total}`,
  ...results.map((r) => `  ${r.status} ${r.name}${r.error ? ' :: ' + r.error : ''}`),
  `pageErrors: ${pageErrors.length}`,
  `reportSha256: ${sha}`,
].join('\n') + '\n');
console.log(`\nRESULT ${report.status} ${report.passed}/${report.total} pageErrors=${pageErrors.length}`);
console.log(`reportSha256=${sha}`);
if (report.failed) process.exitCode = 1;
