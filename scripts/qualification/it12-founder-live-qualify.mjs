// VAOS V9 IT12 — Bounded Founder Browser-Session Live Qualification Workflow.
// Opens a visible Playwright browser to VAOS_STAGING_URL so the Founder signs in
// directly in the browser — ZERO session cookies, tokens, or API keys ever enter
// shell environment variables, command lines, or evidence files.
// Distinguishes:
//   Phase 1: Existing provider qualification (/api/founder-chat: CHECK_GEMINI_ADMISSION + QUALIFY_GEMINI_SYNTHETIC)
//   Phase 2: New IT12 gateway qualification (/api/jarvis-gemini: GET status, CHAT, DECISION, TTS, LIVE_TOKEN)
// Stops immediately on auth failure (401/403), quota exhaustion (429), or billing/402.
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const baseUrl = (process.env.VAOS_STAGING_URL || '').replace(/\/+$/, '');
const outPath = process.env.IT12_LIVE_EVIDENCE_OUT || 'C:/Users/shyam/.gemini/antigravity/scratch/vaos-v9/evidence/it12_founder_live_qualify.json';

const report = {
  timestamp: new Date().toISOString(),
  mode: 'LIVE_FOUNDER_BROWSER_SESSION',
  target: baseUrl || null,
  calls: 0,
  totalTokens: 0,
  phase1_existingProvider: [],
  phase2_it12Gateway: [],
  status: 'PENDING',
};

if (!baseUrl) {
  report.status = 'BLOCKED';
  report.reason = 'Set VAOS_STAGING_URL (e.g. https://vaos-staging.example) to launch the authenticated Founder browser-session qualification. No cookies or API keys are passed via shell.';
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log('IT12 FOUNDER LIVE QUALIFY: BLOCKED —', report.reason);
  process.exit(0);
}

const { chromium } = require('playwright');
const browser = await chromium.launch({ headless: false });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

async function inPageCall(phaseArr, name, method, path, body) {
  report.calls++;
  const t0 = Date.now();
  const res = await page.evaluate(async ({ method, path, body }) => {
    const r = await fetch(path, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, data: json?.data || null, error: json?.error || null };
  }, { method, path, body });

  // Redact ephemeral token value before persisting evidence
  const safeSummary = res.data ? { ...res.data, ...(res.data.token ? { token: 'auth_tokens/<redacted>' } : {}), ...(res.data.audio ? { audio: { mimeType: res.data.audio.mimeType, bytes: Math.floor((res.data.audio.data?.length || 0) * 3 / 4) } } : {}) } : res.error;
  const entry = { name, path, status: res.status, ms: Date.now() - t0, pass: res.ok, summary: safeSummary };
  if (Number.isSafeInteger(res.data?.usage?.totalTokens)) report.totalTokens += res.data.usage.totalTokens;
  phaseArr.push(entry);

  if ([401, 402, 403, 429].includes(res.status)) {
    throw new Error(`STOP_IMMEDIATELY_HTTP_${res.status}:${res.error || 'AUTH_OR_QUOTA'}`);
  }
  return entry;
}

try {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  console.log('Sign in as Founder in the opened browser window (waiting up to 180s)...');
  await page.waitForFunction(async () => {
    try {
      const r = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
      if (!r.ok) return false;
      const j = await r.json();
      return Boolean(j?.authenticated || j?.user?.email || j?.data?.email);
    } catch { return false; }
  }, { timeout: 180_000, polling: 2000 });

  // Phase 1: Existing VAOS Gemini Provider Qualification
  await inPageCall(report.phase1_existingProvider, 'CHECK_GEMINI_ADMISSION', 'POST', '/api/founder-chat', { operation: 'CHECK_GEMINI_ADMISSION' });
  await inPageCall(report.phase1_existingProvider, 'QUALIFY_GEMINI_SYNTHETIC', 'POST', '/api/founder-chat', { operation: 'QUALIFY_GEMINI_SYNTHETIC' });

  // Phase 2: New IT12 Gateway Staging Qualification
  await inPageCall(report.phase2_it12Gateway, 'IT12_STATUS', 'GET', '/api/jarvis-gemini');
  await inPageCall(report.phase2_it12Gateway, 'IT12_CHAT_AND_TOOL_CONTAINMENT', 'POST', '/api/jarvis-gemini', {
    operation: 'CHAT', model: 'gemini-4-hydrogen',
    text: 'Synthetic check: confirm VAYUSHASTR cash actuals are unavailable and navigate to workspace 3.',
    context: 'VYNDI Finance Snapshot: Unavailable (offline/hold)', tools: true,
  });
  await inPageCall(report.phase2_it12Gateway, 'IT12_DECISION', 'POST', '/api/jarvis-gemini', {
    operation: 'DECISION', text: 'Synthetic board resolution draft dated 20 Dec 2026 for CIN U30921TZ2026PTC042049.',
  });
  await inPageCall(report.phase2_it12Gateway, 'IT12_TTS', 'POST', '/api/jarvis-gemini', {
    operation: 'TTS', text: 'VAOS Iteration 12 voice qualification check.', voice: 'Puck', model: 'gemini-3.8-flash-lite-tts',
  });
  await inPageCall(report.phase2_it12Gateway, 'IT12_LIVE_TOKEN', 'POST', '/api/jarvis-gemini', {
    operation: 'LIVE_TOKEN', voice: 'Kore',
  });

  const all = [...report.phase1_existingProvider, ...report.phase2_it12Gateway];
  report.status = all.every((x) => x.pass) ? 'PASS' : 'PARTIAL';
} catch (err) {
  report.status = 'STOPPED';
  report.reason = err.message;
} finally {
  await ctx.close();
  await browser.close();
}

fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(`IT12 FOUNDER LIVE QUALIFY: ${report.status} (calls=${report.calls}, tokens=${report.totalTokens})`);
