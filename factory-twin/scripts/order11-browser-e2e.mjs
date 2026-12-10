/**
 * Order 11 P8 — genuine end-to-end browser qualification (15 checks).
 *
 * Runs against a live Worker with an authenticated Playwright profile.
 * Every check records PASS/FAIL and the observed evidence; screenshots are
 * written next to the JSON report. Honest by construction: a check that
 * cannot observe the required state FAILS rather than reporting success.
 *
 * The Worker may legitimately be in a fail-closed mode when a live backend
 * credential is absent (e.g. VAOS_DB_RPC_SECRET_MISSING). Those checks assert
 * the explicit, non-fabricated degradation instead of pretending it is live.
 *
 * Usage:
 *   VAOS_BASE=http://127.0.0.1:8789 node factory-twin/scripts/order11-browser-e2e.mjs
 *   VAOS_PROFILE=<chrome profile dir> VAOS_CHROME=<chrome.exe> ... [VAOS_HEADLESS=0]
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

const results = [];
const consoleErrors = [];
const pageErrors = [];
const started = Date.now();

const ctx = await chromium.launchPersistentContext(PROFILE, {
  executablePath: CHROME, headless: HEADLESS, viewport: { width: 1440, height: 900 },
});

let page = await ctx.newPage();
function wire(p, tag) {
  p.on('pageerror', (e) => pageErrors.push(`${tag}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`${tag}: ${m.text().slice(0, 200)}`); });
}
wire(page, 'main');

// A clean page per heavyweight phase avoids accumulating WebGL contexts.
async function resetPage(tag = 'main') {
  try { await page.close(); } catch { /* already closed */ }
  page = await ctx.newPage();
  wire(page, tag);
  return page;
}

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

const shot = (name) => page.screenshot({ path: resolve(SHOTS, name), fullPage: false });
const text = (sel) => page.evaluate((s) => document.querySelector(s)?.textContent?.replace(/\s+/g, ' ').trim() || null, sel);
const session = () => page.evaluate(async () => {
  const r = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
  return { status: r.status, body: await r.json().catch(() => null) };
});

async function waitRenderReady(timeout = 60000) {
  try {
    await page.waitForFunction(
      () => ['READY', 'FAIL'].includes(document.querySelector('#command-render-diagnostic')?.dataset?.render),
      null, { timeout },
    );
  } catch (error) {
    throw Error(`render diagnostic never settled: ${String(error?.message || error).slice(0, 80)}`);
  }
  const d = await page.evaluate(() => ({
    render: document.querySelector('#command-render-diagnostic')?.dataset?.render || null,
    diag: document.querySelector('#command-render-diagnostic')?.textContent?.replace(/\s+/g, ' ').trim() || null,
  }));
  if (d.render !== 'READY') throw Error(`renderer reported ${d.render}: ${d.diag}`);
  return d;
}

async function openV5() {
  await page.goto(BASE + '/factory-command-v5', { waitUntil: 'domcontentloaded', timeout: 60000 });
  return waitRenderReady();
}

async function openTab(tab) {
  const ok = await page.evaluate((t) => {
    const b = document.querySelector(`[data-tab="${t}"]`);
    return Boolean(b) && getComputedStyle(b).display !== 'none';
  }, tab);
  if (!ok) throw Error(`tab control unavailable: ${tab}`);
  await page.click(`[data-tab="${tab}"]`);
  await page.waitForTimeout(450);
}

const CANONICAL_ROOMS = [
  'prepreg-storage', 'prepreg-laser', 'curing', 'receiving', 'preparation', 'jigs-moulds',
  'store01', 'office-room', 'tool-booth', 'frame-dressing', 'frame-qa', 'paint-booth',
  'production', 'quality', 'iso-lab', 'finished', 'dispatch',
];
const MATERIAL_FLOW = [
  'receiving', 'prepreg-storage', 'prepreg-laser', 'preparation', 'jigs-moulds', 'curing',
  'frame-dressing', 'frame-qa', 'paint-booth', 'production', 'quality', 'finished', 'dispatch',
];

// 1. Login / authenticated session
const sessionInfo = await check('01 login: authenticated session resolves', async () => {
  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const s = await session();
  if (s.status !== 200 || s.body?.authenticated !== true) throw Error(`session status=${s.status} body=${JSON.stringify(s.body)}`);
  return { status: s.status, email: s.body.email, environment: s.body.environment };
});

// 2. Workspace initialization resolves to an explicit, non-fabricated state.
//    A missing live backend credential is an expected fail-closed mode.
let workspaceMode = null;
const workspaceEvidence = await check('02 workspace initializes to an explicit control-plane state', async () => {
  await page.goto(BASE + '/workspace', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => {
    const shell = document.querySelector('#control-shell');
    const loading = document.querySelector('#workspace-loading');
    const shellShown = shell && shell.hidden === false;
    const loadingShown = loading && loading.hidden === false;
    return shellShown || loadingShown;
  }, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const s = await page.evaluate(() => ({
    shellVisible: document.querySelector('#control-shell')?.hidden === false,
    loadingVisible: document.querySelector('#workspace-loading')?.hidden === false,
    loadingText: document.querySelector('#workspace-loading')?.innerText?.replace(/\s+/g, ' ').slice(0, 260) || null,
    controlStatus: document.querySelector('#control-plane-status')?.textContent?.trim() || null,
    agents: document.querySelectorAll('#agent-grid > *').length,
  }));
  await shot('01-workspace-desktop.png');
  if (s.shellVisible && s.agents > 0) {
    workspaceMode = 'LIVE_CONTROL_PLANE';
    return { mode: workspaceMode, ...s };
  }
  // Fail-closed must be explicit: diagnostic shown, shell hidden, zero agents.
  if (s.shellVisible) throw Error('control shell visible without any agents rendered');
  if (!s.loadingVisible) throw Error('workspace settled with no shell and no loading state');
  if (!/Diagnostic:\s*\S+/.test(s.loadingText || '')) throw Error(`missing explicit diagnostic: ${s.loadingText}`);
  if (!/No unauthorised workspace data has been displayed/.test(s.loadingText || '')) throw Error('fail-closed notice missing');
  if (!/unavailable/i.test(s.controlStatus || '')) throw Error(`control-plane status not explicit: ${s.controlStatus}`);
  if (s.agents !== 0) throw Error(`fabricated agents rendered while control plane unavailable (${s.agents})`);
  workspaceMode = 'FAIL_CLOSED_DIAGNOSTIC';
  return { mode: workspaceMode, ...s };
});

// 3. Workspace snapshot: explicit source state, never fabricated data.
await check('03 workspace snapshot exposes source state without fabricating live data', async () => {
  if (workspaceMode === 'LIVE_CONTROL_PLANE') {
    const s = await page.evaluate(() => ({
      sourceStatus: document.querySelector('#cockpit-source-status')?.textContent?.replace(/\s+/g, ' ').trim() || null,
      sourceCount: document.querySelector('#cockpit-source-count')?.textContent?.replace(/\s+/g, ' ').trim() || null,
      decisionCount: document.querySelector('#cockpit-decision-count')?.textContent?.trim() || null,
    }));
    if (!s.sourceStatus && !s.sourceCount) throw Error('no cockpit source status rendered');
    return { mode: workspaceMode, ...s };
  }
  const s = await page.evaluate(() => ({
    diagnostic: document.querySelector('#workspace-loading')?.innerText?.replace(/\s+/g, ' ').slice(0, 260) || null,
    visibleBody: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400),
    fabricatedAgentCards: document.querySelectorAll('.agent-card').length,
    businessNumbers: document.querySelectorAll('#cockpit-business, #pulse-grid').length,
  }));
  if (s.fabricatedAgentCards !== 0) throw Error('agent cards rendered while control plane is unavailable');
  if (!/No unauthorised workspace data has been displayed/.test(s.diagnostic || '')) throw Error('missing fail-closed notice');
  return { mode: workspaceMode, ...s };
});

// 4. Twin navigation
await check('04 twin navigation reaches Factory Command V5 and legacy twin', async () => {
  await openV5();
  const v5 = { title: await page.title(), main: await page.evaluate(() => Boolean(document.querySelector('#command-main'))) };
  await page.goto(BASE + '/factory-twin', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1800);
  const twin = await page.evaluate(() => ({
    title: document.title,
    canvases: document.querySelectorAll('canvas').length,
    body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160),
  }));
  if (!v5.main) throw Error('V5 main shell did not become visible');
  if (twin.canvases === 0) throw Error('legacy twin rendered no canvas');
  return { v5, twin };
});

// 5. Industrial assets load into one Babylon renderer
await check('05 industrial assets load into one Babylon renderer', async () => {
  await openV5();
  const s = await page.evaluate(() => {
    const host = document.querySelector('.command-render-host');
    const c = document.querySelector('.command-scene canvas');
    const r = c?.getBoundingClientRect();
    return {
      render: document.querySelector('#command-render-diagnostic')?.dataset?.render,
      diag: document.querySelector('#command-render-diagnostic')?.textContent?.replace(/\s+/g, ' ').trim(),
      canvases: document.querySelectorAll('.command-scene canvas').length,
      canvas: r ? { w: Math.round(r.width), h: Math.round(r.height) } : null,
      trimClips: host?.dataset?.trimClips || null,
      instances: (document.querySelector('#command-render-diagnostic')?.textContent || '').match(/(\d+)\s+base equipment instances/)?.[1] || null,
    };
  });
  await shot('02-v5-desktop-ready.png');
  if (s.render !== 'READY') throw Error('render not READY');
  if (s.canvases !== 1) throw Error(`expected exactly one scene canvas, got ${s.canvases}`);
  if (s.instances !== '41') throw Error(`expected 41 base equipment instances, got ${s.instances}`);
  return s;
});

// 6. Selection / inspection metadata (3D facility + cutaway section)
await check('06 selection updates facility inspector and cutaway section metadata', async () => {
  const facility = await page.evaluate(() => {
    const button = document.querySelector('#command-facility-plan [data-room="curing"]');
    if (!button) return null;
    button.click();
    return { room: 'curing', label: button.getAttribute('aria-label') };
  });
  await page.waitForTimeout(700);
  const facilityState = await page.evaluate(() => ({
    pressed: document.querySelector('#command-facility-plan [data-room="curing"]')?.getAttribute('aria-pressed'),
    detail: document.querySelector('#command-facility-detail')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 220) || null,
  }));
  const section = await page.evaluate(() => {
    const select = document.querySelector('#command-dept-select');
    const option = [...select.options].find((o) => o.value === 'molding-curing');
    if (!option) return null;
    select.value = option.value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return { value: option.value, label: option.textContent.trim() };
  });
  await page.waitForTimeout(500);
  const sectionState = await page.evaluate(() => ({
    status: document.querySelector('#command-dept-status')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 240) || null,
    cards: document.querySelectorAll('#command-dept-cards .command-equipment-card').length,
  }));
  await shot('03-v5-selection.png');
  if (!facility) throw Error('facility directory did not expose the curing room');
  if (facilityState.pressed !== 'true') throw Error('curing room not marked selected');
  if (!/cur(e|ing)/i.test(facilityState.detail || '')) throw Error(`facility inspector did not update: ${facilityState.detail}`);
  if (!section) throw Error('cutaway section control missing molding-curing');
  if (!/OEE/.test(sectionState.status || '') || !/WIP/.test(sectionState.status || '')) throw Error(`section metadata not rendered: ${sectionState.status}`);
  if (sectionState.cards === 0) throw Error('no equipment cards rendered for the selected section');
  return { facility, facilityState, section, sectionState };
});

// 7. Simulation start / pause / resume + reset control
await check('07 simulation pause, resume and camera reset are interactive', async () => {
  const initial = await page.evaluate(() => {
    const b = document.querySelector('#command-pause');
    return { pressed: b?.getAttribute('aria-pressed'), title: b?.title, disabled: b?.disabled ?? null };
  });
  await page.click('#command-pause');
  await page.waitForTimeout(400);
  const paused = await page.evaluate(() => {
    const b = document.querySelector('#command-pause');
    return { pressed: b?.getAttribute('aria-pressed'), title: b?.title };
  });
  await page.click('#command-pause');
  await page.waitForTimeout(400);
  const resumed = await page.evaluate(() => {
    const b = document.querySelector('#command-pause');
    return { pressed: b?.getAttribute('aria-pressed'), title: b?.title };
  });
  await page.click('#command-camera-reset');
  await page.waitForTimeout(400);
  const reset = await page.evaluate(() => {
    const b = document.querySelector('#command-camera-reset');
    return { disabled: b?.disabled ?? null, render: document.querySelector('#command-render-diagnostic')?.dataset?.render };
  });
  if (initial.pressed !== 'false') throw Error(`scene not initially playing: ${JSON.stringify(initial)}`);
  if (paused.pressed !== 'true' || !/Resume/.test(paused.title || '')) throw Error(`pause did not apply: ${JSON.stringify(paused)}`);
  if (resumed.pressed !== 'false' || !/Pause/.test(resumed.title || '')) throw Error(`resume did not apply: ${JSON.stringify(resumed)}`);
  if (reset.disabled !== false) throw Error('camera reset stayed disabled after render');
  if (reset.render !== 'READY') throw Error('camera reset destabilised the renderer');
  return { initial, paused, resumed, reset };
});

// 8. DES workflow state syncs to the scene replay (status, readout, scrub, reset)
await check('08 DES workflow replays modeled machinery state and resets to reference', async () => {
  await openTab('workbench');
  const submitted = await page.evaluate(() => {
    const panel = document.querySelector('#command-manufacturing-workflow');
    const form = panel?.querySelector('form');
    form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    return { submitted: Boolean(form) };
  });
  await page.waitForTimeout(3000);
  const afterSubmit = await page.evaluate(() => {
    const panel = document.querySelector('#command-manufacturing-workflow');
    const mc = document.querySelector('#command-motion-controls');
    const status = panel?.querySelector('[role="status"]');
    const slider = mc?.querySelector('input[type="range"]');
    return {
      status: status?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 260) || null,
      motionHidden: mc?.hidden ?? null,
      readout: mc?.querySelector('[role="status"]')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 240) || null,
      slider: slider ? { min: slider.min, max: slider.max, value: slider.value } : null,
      sceneTrimPhase: document.querySelector('.command-render-host')?.dataset?.trimPhase || null,
    };
  });
  if (!submitted.submitted) throw Error('manufacturing workflow form missing');
  if (!/SCENARIO ONLY/.test(afterSubmit.status || '')) throw Error(`workflow status not SCENARIO ONLY: ${afterSubmit.status}`);
  if (!/seed/.test(afterSubmit.status || '')) throw Error('workflow status missing deterministic seed');
  if (!/conservation check passed/.test(afterSubmit.status || '')) throw Error('workflow conservation check not reported');
  if (afterSubmit.motionHidden !== false) throw Error('modeled machinery panel did not open');
  if (!/modeled minute/.test(afterSubmit.readout || '')) throw Error(`DES readout missing modeled minute: ${afterSubmit.readout}`);

  const scrub = await page.evaluate(async () => {
    const mc = document.querySelector('#command-motion-controls');
    const slider = mc?.querySelector('input[type="range"]');
    const before = mc?.querySelector('[role="status"]')?.textContent || '';
    if (!slider) return null;
    slider.value = String(Math.min(500, Number(slider.max)));
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 350));
    const after = mc?.querySelector('[role="status"]')?.textContent || '';
    const exit = [...mc.querySelectorAll('button')].find((b) => /Return scene to reference motion/.test(b.textContent));
    exit?.click();
    await new Promise((r) => setTimeout(r, 350));
    return {
      before: before.replace(/\s+/g, ' ').trim().slice(0, 200),
      after: after.replace(/\s+/g, ' ').trim().slice(0, 200),
      reset: mc?.querySelector('[role="status"]')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 200) || null,
      activeMachines: /([A-Z0-9-]+) active/.exec(after)?.[1] || null,
    };
  });
  await shot('04-v5-des-workflow.png');
  if (!scrub) throw Error('DES timeline slider missing');
  if (!/modeled minute/.test(scrub.after)) throw Error('scrubbed readout lost modeled minute');
  if (scrub.after === scrub.before) throw Error('scrubbing did not change the modeled frame');
  if (!/Reference motion restored/.test(scrub.reset || '')) throw Error(`reference-motion reset missing: ${scrub.reset}`);
  return { ...submitted, ...afterSubmit, scrub };
});

// 9. Facility directory + three distinct taxonomies (no silent conflation)
await check('09 facility directory exposes all 17 rooms and the material route', async () => {
  await openTab('overview').catch(() => {});
  const s = await page.evaluate(() => {
    const rooms = [...document.querySelectorAll('#command-facility-plan [data-room]')].map((b) => b.dataset.room);
    const steps = [...document.querySelectorAll('#command-facility-plan .command-facility-step')].map((n) => Number(n.textContent));
    const operational = [...document.querySelectorAll('#command-departments [data-department]')].map((b) => b.dataset.department);
    const cutaway = [...document.querySelectorAll('#command-dept-select option')].map((o) => o.value);
    const facilityPlan = document.querySelector('#command-facility-plan');
    return {
      rooms, steps, operational, cutaway,
      planLabel: facilityPlan?.getAttribute('aria-label') || null,
      sidebarLabel: document.querySelector('#command-departments')?.getAttribute('aria-label') || null,
      cutawayLabel: document.querySelector('#command-dept-select')?.getAttribute('aria-label') || null,
    };
  });
  const missing = CANONICAL_ROOMS.filter((id) => !s.rooms.includes(id));
  if (missing.length) throw Error(`facility directory missing rooms: ${missing.join(', ')}`);
  if (s.rooms.length !== 17) throw Error(`expected 17 facility rooms, got ${s.rooms.length}`);
  for (const id of MATERIAL_FLOW) if (!s.rooms.includes(id)) throw Error(`material route room not bound: ${id}`);
  const ordered = [...s.steps].sort((a, b) => a - b);
  if (ordered.length !== MATERIAL_FLOW.length || ordered[0] !== 1 || ordered.at(-1) !== MATERIAL_FLOW.length) {
    throw Error(`material route steps not contiguous 1..${MATERIAL_FLOW.length}: ${ordered.join(',')}`);
  }
  if (s.operational.length !== 10) throw Error(`expected 10 operational departments, got ${s.operational.length}`);
  if (s.cutaway.length !== 10) throw Error(`expected 10 cutaway sections, got ${s.cutaway.length}`);
  await shot('07-v5-facility-directory.png');
  return { ...s, routeSteps: ordered.length };
});

// 10. Bottleneck / WIP vs simulation are separately labelled
await check('10 bottleneck and WIP are labelled separately from the simulated layer', async () => {
  await openTab('operations');
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => ({
    kpiLabels: [...document.querySelectorAll('#command-kpis .command-kpi')].map((n) => n.getAttribute('aria-label')),
    kpiHidden: document.querySelector('#command-kpis')?.hidden ?? null,
    deptStatus: document.querySelector('#command-dept-status')?.textContent?.replace(/\s+/g, ' ').trim() || null,
    nextStatus: document.querySelector('#command-next-status')?.textContent?.replace(/\s+/g, ' ').trim() || null,
    biText: document.querySelector('#bi-panel')?.innerText?.replace(/\s+/g, ' ') || null,
    biHeadings: [...document.querySelectorAll('#bi-panel h3')].map((n) => n.textContent.trim()),
  }));
  await shot('08-v5-operations-kpis.png');
  if (s.kpiHidden !== false) throw Error('KPI ribbon not visible in operations view');
  if (!s.kpiLabels.some((l) => /^Bottleneck:/.test(l || ''))) throw Error('no Bottleneck KPI card');
  if (!s.kpiLabels.some((l) => /^Work in progress:/.test(l || ''))) throw Error('no WIP KPI card');
  if (!/WIP\s*\d+/.test(s.deptStatus || '')) throw Error(`department status missing WIP: ${s.deptStatus}`);
  if (!/Layer: SIMULATED/.test(s.nextStatus || '')) throw Error(`data layer not labelled SIMULATED: ${s.nextStatus}`);
  if (!/Physical actuation: disabled/.test(s.nextStatus || '')) throw Error('physical actuation not explicitly disabled');
  if (!/Bottleneck:/.test(s.biText || '')) throw Error('BI panel missing bottleneck decomposition');
  if (!s.biHeadings.includes('Actual') || !s.biHeadings.includes('Finance (CAPEX / OPEX / cash flow / 36-month plan)')) throw Error(`BI lanes missing: ${s.biHeadings.join(' | ')}`);
  if (!/UNAVAILABLE_NO_SOURCED_ACTUALS/.test(s.biText || '')) throw Error('BI panel does not expose the UNAVAILABLE actual lane');
  if (!/UNAVAILABLE_NO_SOURCED_FINANCIAL_INPUTS/.test(s.biText || '')) throw Error('BI panel does not expose the UNAVAILABLE finance lane');
  return s;
});

// 11. BI / dashboard explicit source state
await check('11 business BI panel reflects explicit source state, not fabricated data', async () => {
  await page.waitForTimeout(800);
  const s = await page.evaluate(() => {
    const panel = document.querySelector('#bi-panel');
    return {
      present: Boolean(panel),
      status: panel?.dataset?.biStatus || null,
      text: panel?.innerText?.replace(/\s+/g, ' ').slice(0, 700) || null,
      virtual: /VIRTUAL FACTORY|HOLD|UNAVAILABLE|SCENARIO/.test(document.body.innerText),
    };
  });
  await shot('05-v5-bi-panel.png');
  if (!s.present) throw Error('BI panel missing');
  if (!s.virtual) throw Error('no explicit HOLD/UNAVAILABLE/SCENARIO/VIRTUAL FACTORY state rendered');
  if (s.status !== 'RENDERED') throw Error(`BI panel did not render (status=${s.status})`);
  return s;
});

// 12. Invalid credentials rejected
await check('12 invalid credentials are rejected without a session', async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    const context = await browser.newContext();
    const p = await context.newPage();
    await p.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 60000 });
    const result = await p.evaluate(async () => {
      const r = await fetch('/api/login', {
        method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin',
        body: JSON.stringify({ email: 'shyamsundhar1982@gmail.com', password: 'definitely-not-the-password' }),
      });
      const body = await r.json().catch(() => null);
      const s = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
      return { loginStatus: r.status, body, sessionStatus: s.status };
    });
    await context.close();
    if (result.loginStatus !== 401) throw Error(`invalid login returned ${result.loginStatus}, expected 401`);
    if (result.sessionStatus !== 401) throw Error(`session established after invalid login (${result.sessionStatus})`);
    return result;
  } finally { await browser.close(); }
});

// 13. Degraded dependencies surface explicit states
await check('13 degraded dependencies surface explicit states, not crashes', async () => {
  await openV5();
  const s = await page.evaluate(() => ({
    sourceBar: document.querySelector('#command-source-bar')?.textContent?.replace(/\s+/g, ' ').trim() || null,
    thread: document.querySelector('#command-pill-thread')?.textContent?.trim() || null,
    companion: document.querySelector('#command-pill-companion')?.textContent?.trim() || null,
    telemetry: document.querySelector('#command-pill-telemetry')?.textContent?.trim() || null,
    authHidden: document.querySelector('#command-auth')?.hidden ?? null,
  }));
  if (!/Scenario \(browser local\)/.test(s.thread || '')) throw Error(`thread state not explicit: ${s.thread}`);
  if (!/Not linked/.test(s.companion || '')) throw Error(`companion state not explicit: ${s.companion}`);
  if (!/Unconnected/.test(s.telemetry || '')) throw Error(`telemetry state not explicit: ${s.telemetry}`);
  if (s.authHidden !== true) throw Error('authorized session did not hide auth gate');
  return s;
});

// 14. Mobile responsive renderer
await check('14 mobile layout renders a ready renderer without horizontal overflow', async () => {
  await resetPage('mobile');
  await page.setViewportSize({ width: 390, height: 844 });
  await openV5();
  await page.waitForTimeout(600);
  const s = await page.evaluate(() => {
    const c = document.querySelector('.command-scene canvas');
    const scene = document.querySelector('.command-scene');
    const r = c?.getBoundingClientRect();
    const sr = scene?.getBoundingClientRect();
    return {
      render: document.querySelector('#command-render-diagnostic')?.dataset?.render,
      canvas: r ? { w: Math.round(r.width), h: Math.round(r.height) } : null,
      scene: sr ? { w: Math.round(sr.width), h: Math.round(sr.height) } : null,
      horizontalOverflow: document.documentElement.scrollWidth > 391,
    };
  });
  await shot('06-v5-mobile-ready.png');
  if (!s.canvas) throw Error('mobile canvas missing');
  if (s.canvas.w > 390 || s.canvas.w < 200) throw Error(`mobile canvas width out of range: ${s.canvas.w}`);
  if (s.horizontalOverflow) throw Error('mobile page overflows horizontally');
  await page.setViewportSize({ width: 1440, height: 900 });
  return s;
});

// 15. Reload preserves governed session and restarts simulation
await check('15 reload preserves governed session and restarts simulation', async () => {
  await resetPage('reload');
  await openV5();
  const before = await page.evaluate(() => ({
    sim: document.querySelector('#command-sim-state')?.textContent?.trim() || null,
    auth: document.querySelector('#command-auth')?.hidden ?? null,
  }));
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('#command-main') && !document.querySelector('#command-main').hidden, null, { timeout: 60000 });
  await waitRenderReady();
  await page.waitForFunction(() => /^Running/.test(document.querySelector('#command-sim-state')?.textContent || ''), null, { timeout: 30000 });
  const s = await session();
  const after = await page.evaluate(() => ({
    sim: document.querySelector('#command-sim-state')?.textContent?.trim() || null,
    auth: document.querySelector('#command-auth')?.hidden ?? null,
    thread: document.querySelector('#command-pill-thread')?.textContent?.trim() || null,
    render: document.querySelector('#command-render-diagnostic')?.dataset?.render || null,
  }));
  await shot('09-v5-reload.png');
  if (s.status !== 200 || s.body?.authenticated !== true) throw Error('session lost after reload');
  if (after.auth !== true) throw Error('auth gate visible after reload');
  if (!/^Running/.test(after.sim || '')) throw Error(`simulation not running after reload: ${after.sim}`);
  if (after.render !== 'READY') throw Error(`renderer not READY after reload: ${after.render}`);
  return { before, after, session: s.status };
});

await ctx.close();

const report = {
  order: 'Order 11 P8 browser end-to-end qualification',
  base: BASE,
  generatedAt: new Date().toISOString(),
  durationMs: Date.now() - started,
  workspaceMode,
  passed: results.filter((r) => r.status === 'PASS').length,
  failed: results.filter((r) => r.status === 'FAIL').length,
  total: results.length,
  status: results.every((r) => r.status === 'PASS') ? 'PASS' : 'FAIL',
  checks: results,
  pageErrors,
  consoleErrorCount: consoleErrors.length,
  consoleErrorsSample: consoleErrors.slice(0, 20),
  screenshots: 'factory-twin/evidence/order11-shots/',
  sessionEmail: sessionInfo?.email ?? null,
  notes: workspaceMode === 'FAIL_CLOSED_DIAGNOSTIC'
    ? ['Workspace control plane is fail-closed (missing live DB credential); live agent qualification remains blocked, not fabricated.']
    : [],
};
const json = JSON.stringify(report, null, 2) + '\n';
writeFileSync(resolve(HERE, '../evidence/order11-browser-e2e.json'), json);
const sha = createHash('sha256').update(json).digest('hex').toUpperCase();
writeFileSync(resolve(HERE, '../evidence/order11-browser-e2e.log'), [
  'Order 11 P8 - browser end-to-end qualification',
  `status: ${report.status}`,
  `passed: ${report.passed}/${report.total}`,
  `workspaceMode: ${workspaceMode}`,
  ...results.map((r) => `  ${r.status} ${r.name}${r.error ? ' :: ' + r.error : ''}`),
  `pageErrors: ${pageErrors.length}`,
  `consoleErrors: ${consoleErrors.length} (expected fail-closed 503s permitted)`,
  `reportSha256: ${sha}`,
].join('\n') + '\n');
console.log(`\nRESULT ${report.status} ${report.passed}/${report.total} pageErrors=${pageErrors.length} workspaceMode=${workspaceMode}`);
console.log(`reportSha256=${sha}`);
if (report.failed) process.exitCode = 1;
