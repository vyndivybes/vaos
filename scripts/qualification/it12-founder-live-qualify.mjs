// VAOS V9 IT12 — Bounded Founder Browser-Session Live Qualification Workflow.
// Opens a visible Playwright browser to VAOS_STAGING_URL so the Founder signs in
// directly in the browser — ZERO session cookies, tokens, or API keys ever enter
// shell environment variables, command lines, or evidence files.
// Phases:
//   Phase 1: Existing provider qualification (/api/founder-chat: CHECK_GEMINI_ADMISSION + QUALIFY_GEMINI_SYNTHETIC)
//   Phase 2: New IT12 gateway qualification (/api/jarvis-gemini: GET status, CHAT, DECISION, TTS, TRANSCRIBE, LIVE_TOKEN + WS setupComplete)
//   Phase 3: VAOS / VYNDI OS read-only connectivity (/api/enterprise-bi, /api/workforce-analytics)
// Stops immediately on auth failure (401/403), quota exhaustion (429), or billing/402.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const baseUrl = (process.env.VAOS_STAGING_URL || '').replace(/\/+$/, '');
const outPath = process.env.IT12_LIVE_EVIDENCE_OUT || 'C:/Users/shyam/.gemini/antigravity/scratch/vaos-v9/evidence/it12_founder_live_qualify.json';

function makeSyntheticWavBase64() {
  const sr = 16000, n = 3200; // 0.2s 16kHz 16-bit mono WAV
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sr) * 8000), 44 + i * 2);
  return { base64: buf.toString('base64'), sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

const report = {
  timestamp: new Date().toISOString(),
  mode: 'LIVE_FOUNDER_BROWSER_SESSION',
  target: baseUrl || null,
  calls: 0,
  totalTokens: 0,
  phase1_existingProvider: [],
  phase2_it12Gateway: [],
  phase3_vaosVyndiConnectivity: [],
  status: 'PENDING',
};

if (!baseUrl) {
  report.status = 'BLOCKED';
  report.reason = 'Set VAOS_STAGING_URL (e.g. https://vaos-it12-staging-vaos.<subdomain>.workers.dev) to launch the authenticated Founder browser-session qualification.';
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log('IT12 FOUNDER LIVE QUALIFY: BLOCKED —', report.reason);
  process.exit(1);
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

  const rawToken = res.data?.token || null;
  const safeSummary = res.data ? {
    ...res.data,
    ...(res.data.token ? { token: 'auth_tokens/<redacted>' } : {}),
    ...(res.data.audio ? { audio: { mimeType: res.data.audio.mimeType, bytes: Math.floor((res.data.audio.data?.length || 0) * 3 / 4) } } : {}),
  } : res.error;
  const entry = { name, path, status: res.status, ms: Date.now() - t0, pass: res.ok, summary: safeSummary };
  if (Number.isSafeInteger(res.data?.usage?.totalTokens)) report.totalTokens += res.data.usage.totalTokens;
  phaseArr.push(entry);

  if ([401, 402, 403, 429].includes(res.status)) {
    throw new Error(`STOP_IMMEDIATELY_HTTP_${res.status}:${res.error || 'AUTH_OR_QUOTA'}`);
  }
  return { entry, rawToken };
}

try {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  console.log('Sign in as Founder in the opened browser window (waiting up to 180s)...');
  const deadline = Date.now() + 180_000;
  let authedEmail = null;
  while (Date.now() < deadline) {
    try {
      const s = await page.evaluate(async () => {
        const r = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' });
        const j = await r.json().catch(() => null);
        return { status: r.status, authenticated: j?.authenticated === true, email: j?.email || null };
      });
      if (s.status === 200 && s.authenticated && s.email) {
        authedEmail = s.email;
        break;
      }
    } catch { /* page navigating during login */ }
    await new Promise((r) => setTimeout(r, 2000));
  }
  if (!authedEmail) throw new Error('SIGNIN_TIMEOUT_180S');
  console.log('Founder session confirmed:', authedEmail);

  // Phase 1: Existing VAOS Gemini Provider Qualification
  await inPageCall(report.phase1_existingProvider, 'CHECK_GEMINI_ADMISSION', 'POST', '/api/founder-chat', { operation: 'CHECK_GEMINI_ADMISSION' });
  await inPageCall(report.phase1_existingProvider, 'QUALIFY_GEMINI_SYNTHETIC', 'POST', '/api/founder-chat', { operation: 'QUALIFY_GEMINI_SYNTHETIC' });

  // Phase 2: New IT12 Gateway Staging Qualification
  await inPageCall(report.phase2_it12Gateway, 'IT12_STATUS', 'GET', '/api/jarvis-gemini');
  await inPageCall(report.phase2_it12Gateway, 'IT12_CHAT_AND_TOOL_CONTAINMENT', 'POST', '/api/jarvis-gemini', {
    operation: 'CHAT', model: 'gemini-3.6-flash',
    text: 'Synthetic check: confirm VAYUSHASTR cash actuals are unavailable and navigate to workspace 3.',
    context: 'VYNDI Finance Snapshot: Unavailable (offline/hold)', tools: true,
  });
  await inPageCall(report.phase2_it12Gateway, 'IT12_DECISION', 'POST', '/api/jarvis-gemini', {
    operation: 'DECISION', text: 'Synthetic board resolution draft dated 20 Dec 2026 for CIN U30921TZ2026PTC042049.',
  });
  await inPageCall(report.phase2_it12Gateway, 'IT12_TTS', 'POST', '/api/jarvis-gemini', {
    operation: 'TTS', text: 'VAOS Iteration 12 voice qualification check.', voice: 'Puck', model: 'gemini-3.8-flash-lite-tts',
  });
  const wav = makeSyntheticWavBase64();
  await inPageCall(report.phase2_it12Gateway, 'IT12_TRANSCRIBE', 'POST', '/api/jarvis-gemini', {
    operation: 'TRANSCRIBE', attachmentsConsent: true,
    attachments: [{ mimeType: 'audio/wav', data: wav.base64, sha256: wav.sha256, name: 'synthetic.wav' }],
  });
  const liveTok = await inPageCall(report.phase2_it12Gateway, 'IT12_LIVE_TOKEN', 'POST', '/api/jarvis-gemini', {
    operation: 'LIVE_TOKEN', voice: 'Kore',
  });
  if (liveTok.rawToken?.startsWith('auth_tokens/')) {
    const t0 = Date.now();
    const wsRes = await page.evaluate((tok) => new Promise((resolve) => {
      const ws = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=${encodeURIComponent(tok)}`);
      const timer = setTimeout(() => { try { ws.close(); } catch {} resolve({ ok: false, reason: 'TIMEOUT' }); }, 8000);
      ws.onopen = () => ws.send(JSON.stringify({ setup: { model: 'models/gemini-4-live' } }));
      ws.onmessage = async (ev) => {
        const txt = typeof ev.data === 'string' ? ev.data : await ev.data.text();
        if (txt.includes('setupComplete')) {
          clearTimeout(timer);
          ws.close(1000, 'Qualification complete');
          resolve({ ok: true, reason: 'SETUP_COMPLETE' });
        }
      };
      ws.onerror = () => { clearTimeout(timer); resolve({ ok: false, reason: 'WS_ERROR' }); };
    }), liveTok.rawToken);
    report.phase2_it12Gateway.push({ name: 'IT12_LIVE_WS_HANDSHAKE', path: 'BidiGenerateContentConstrained', status: wsRes.ok ? 101 : 0, ms: Date.now() - t0, pass: wsRes.ok, summary: wsRes.reason });
  }

  // Phase 3: VAOS / VYNDI OS Read-Only Connectivity
  await inPageCall(report.phase3_vaosVyndiConnectivity, 'VAOS_ENTERPRISE_BI', 'GET', '/api/enterprise-bi?employee=all&from=2026-12-01&to=2026-12-22&limit=10&offset=0');
  await inPageCall(report.phase3_vaosVyndiConnectivity, 'VAOS_WORKFORCE_ANALYTICS', 'GET', '/api/workforce-analytics');

  const all = [...report.phase1_existingProvider, ...report.phase2_it12Gateway, ...report.phase3_vaosVyndiConnectivity];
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

process.exitCode = report.status === 'PASS' ? 0 : 1;
