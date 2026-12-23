import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { classifyV9Route, serveV9Home, V9_HOME_CONTROL, V9_LIVE_CSP, V9_LOGIN_CSP } from './v9-home.mjs';

const FOUNDER_SESSION = { authenticated: true, email: 'shyamsundhar1982@gmail.com' };
const ORIGINAL_SHA256 = 'B0A2DE53424284F136D364A78D792B51A654D4A418C5BE24ABD6A371F8B22489';
const TEST_ORIGIN = 'https://staging.vaos.invalid';
const SAMPLE_HTML = `<!doctype html><html><head><title>VAOS V9 IT12</title></head><body><script>const P10_SCOPE='https://vaos.vayushastr.workers.dev';</script></body></html>`;

function makeFetcher(html = SAMPLE_HTML, status = 200) {
  return async () => new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });
}

test('on-disk apps/web/vaos-v9-it12.html matches authoritative IT12 SHA-256 verbatim', () => {
  const filePath = path.resolve(import.meta.dirname, '..', 'vaos-v9-it12.html');
  const hash = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').toUpperCase();
  assert.equal(hash, ORIGINAL_SHA256);
});

test('on-disk apps/web/vaos-v9-login.html is present, wired to real /api/login -> /v9, properly input-rigged, and has no demo bypass', () => {
  const filePath = path.resolve(import.meta.dirname, '..', 'vaos-v9-login.html');
  const html = fs.readFileSync(filePath, 'utf8');
  assert.match(html, /fetch\('\/api\/login'/);
  assert.match(html, /fetch\('\/api\/session'/);
  assert.match(html, /window\.location\.assign\(destinationUrl\)/);
  assert.doesNotMatch(html, /demo-fill-btn/);
  assert.doesNotMatch(html, /UNBOUND-2026/);
  // Input rigging & focus/selection/keydown safety
  assert.doesNotMatch(html, /transform-style:\s*preserve-3d/);
  assert.match(html, /user-select:\s*text/);
  assert.match(html, /<form id="signin-form" action="\/api\/login" method="post"/);
  assert.match(html, /<input id="email-input" name="email" type="email"/);
  assert.match(html, /<input id="password-input" name="password" type="password"/);
  assert.match(html, /\['INPUT', 'TEXTAREA', 'SELECT'\]\.includes\(activeTag\)/);
  assert.match(html, /els\.loginCard\.matches\(':hover'\)/);
});

test('classifyV9Route routes /v9 always and /workspace & /login when V9 control is active', () => {
  assert.equal(classifyV9Route(new Request(`${TEST_ORIGIN}/v9`), {}), 'v9');
  assert.equal(classifyV9Route(new Request(`${TEST_ORIGIN}/workspace`), {}), null);
  assert.equal(classifyV9Route(new Request(`${TEST_ORIGIN}/login`), {}), null);
  assert.equal(
    classifyV9Route(new Request(`${TEST_ORIGIN}/workspace`), { VAOS_V9_HOME_CONTROL: V9_HOME_CONTROL }),
    'default',
  );
  assert.equal(
    classifyV9Route(new Request(`${TEST_ORIGIN}/login`), { VAOS_V9_HOME_CONTROL: V9_HOME_CONTROL }),
    'login',
  );
  assert.equal(
    classifyV9Route(new Request(`${TEST_ORIGIN}/login.html`), { VAOS_V9_HOME_CONTROL: V9_HOME_CONTROL }),
    'login',
  );
  assert.equal(
    classifyV9Route(new Request(`${TEST_ORIGIN}/login.html?legacy=1`), { VAOS_V9_HOME_CONTROL: V9_HOME_CONTROL }),
    null,
  );
  assert.equal(
    classifyV9Route(new Request(`${TEST_ORIGIN}/workspace.html?legacy=1`), { VAOS_V9_HOME_CONTROL: V9_HOME_CONTROL }),
    null,
  );
});

test('serveV9Home serves V9 3D Gimbal Portal on /login without auth gate and with Three.js/Tailwind CSP', async () => {
  let fetchedPath = null;
  const res = await serveV9Home({
    request: new Request(`${TEST_ORIGIN}/login`),
    kind: 'login',
    readSession: async () => { throw new Error('must not require session on login'); },
    assetFetcher: async (req) => {
      fetchedPath = new URL(req.url).pathname;
      return new Response('<!doctype html><html><body>Gimbal Portal</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    },
  });
  assert.equal(res.status, 200);
  assert.equal(fetchedPath, '/vaos-v9-login');
  assert.equal(res.headers.get('x-vaos-login-mode'), 'V9_GIMBAL_PORTAL');
  assert.equal(res.headers.get('content-security-policy'), V9_LOGIN_CSP);
  assert.match(V9_LOGIN_CSP, /https:\/\/cdnjs\.cloudflare\.com/);
  assert.match(V9_LOGIN_CSP, /https:\/\/cdn\.tailwindcss\.com/);
  assert.match(await res.text(), /Gimbal Portal/);
});

test('serveV9Home enforces fail-closed Founder auth and redirects /workspace to /v9', async () => {
  const unauth = await serveV9Home({
    request: new Request(`${TEST_ORIGIN}/v9`),
    kind: 'v9',
    readSession: async () => null,
    assetFetcher: makeFetcher(),
  });
  assert.equal(unauth.status, 307);
  assert.equal(unauth.headers.get('location'), `${TEST_ORIGIN}/login`);

  const nonFounder = await serveV9Home({
    request: new Request(`${TEST_ORIGIN}/v9`),
    kind: 'v9',
    readSession: async () => ({ authenticated: true, email: 'member@vaos.invalid' }),
    assetFetcher: makeFetcher(),
  });
  assert.equal(nonFounder.status, 403);

  const redir = await serveV9Home({
    request: new Request(`${TEST_ORIGIN}/workspace.html`),
    kind: 'default',
    readSession: async () => FOUNDER_SESSION,
    assetFetcher: makeFetcher(),
  });
  assert.equal(redir.status, 307);
  assert.equal(redir.headers.get('location'), `${TEST_ORIGIN}/v9`);
});

test('serveV9Home binds staging P10_SCOPE, injects live runtime, and sets Gemini Live CSP', async () => {
  const res = await serveV9Home({
    request: new Request(`${TEST_ORIGIN}/v9`),
    kind: 'v9',
    readSession: async () => FOUNDER_SESSION,
    assetFetcher: makeFetcher(),
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-vaos-workspace-mode'), 'V9_IT12_SECURE_INTELLIGENCE');
  assert.equal(res.headers.get('content-security-policy'), V9_LIVE_CSP);
  assert.match(V9_LIVE_CSP, /wss:\/\/generativelanguage\.googleapis\.com/);
  assert.match(V9_LIVE_CSP, /worker-src 'self' blob:/);

  const body = await res.text();
  assert.match(body, /const P10_SCOPE="https:\/\/staging\.vaos\.invalid";/);
  assert.match(body, /<script type="module" src="\/v9-live-runtime\.mjs\?v=20261224-it12"><\/script><\/body>/);
});
