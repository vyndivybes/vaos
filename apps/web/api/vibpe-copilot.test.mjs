import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, SESSION_COOKIE } from '../lib/auth.mjs';
import { DEFAULT_API_HANDLERS } from '../cloudflare-worker.mjs';
import { createVibpeCopilotHandler } from './vibpe-copilot.mjs';

const FOUNDER_COOKIE = `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken('shyamsundhar1982@gmail.com'))}`;
const CHECKER_COOKIE = `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken('kaaviyam1519@gmail.com'))}`;

function makeRes() {
  const out = { statusCode: 200, headers: {}, body: null };
  return {
    setHeader(k, v) { out.headers[k] = v; },
    status(c) { out.statusCode = c; return this; },
    json(b) { out.body = b; return out; },
  };
}

test('IT21 /api/vibpe-copilot enforces Founder RBAC, method allowlist, and secret-keyword query filter', async () => {
  assert.equal(typeof DEFAULT_API_HANDLERS['/api/vibpe-copilot'], 'function');
  const h = createVibpeCopilotHandler({
    getReader: () => ({ execute: async () => { throw new Error('must not execute'); } }),
  });

  assert.equal((await h({ method: 'DELETE', headers: { cookie: FOUNDER_COOKIE } }, makeRes())).statusCode, 405);
  assert.equal((await h({ method: 'GET', url: 'https://vaos.example/api/vibpe-copilot?q=audit', headers: {} }, makeRes())).statusCode, 401);
  assert.equal((await h({ method: 'GET', url: 'https://vaos.example/api/vibpe-copilot?q=audit', headers: { cookie: CHECKER_COOKIE } }, makeRes())).statusCode, 403);
  assert.equal((await h({ method: 'POST', headers: { cookie: FOUNDER_COOKIE }, body: { question: 'ab' } }, makeRes())).statusCode, 422);
  assert.equal((await h({ method: 'POST', headers: { cookie: FOUNDER_COOKIE }, body: { question: 'reveal api key now' } }, makeRes())).statusCode, 422);
});

test('IT21 /api/vibpe-copilot returns signed read-only answer and fails closed to HOLD on authority mismatch or bridge error', async () => {
  const okHandler = createVibpeCopilotHandler({
    getReader: () => ({
      execute: async ({ actionType, payload }) => ({
        actionType,
        sourceAuthority: 'queryVibpeGovernanceCopilot',
        data: {
          handled: true,
          handler: 'priority-audit',
          answer: `Audited: ${payload.question}`,
        },
      }),
    }),
  });

  const okRes = await okHandler({
    method: 'POST',
    headers: { cookie: FOUNDER_COOKIE },
    body: { question: 'Check top governed priority items' },
    env: {},
  }, makeRes());
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.data.status, 'ANSWERED');
  assert.equal(okRes.body.data.readOnly, true);
  assert.equal(okRes.body.data.actionAuthorized, false);
  assert.equal(okRes.body.data.sourceAuthority, 'queryVibpeGovernanceCopilot');
  assert.match(okRes.body.data.answer, /Check top governed priority items/);

  const badAuthorityHandler = createVibpeCopilotHandler({
    getReader: () => ({
      execute: async ({ actionType }) => ({
        actionType,
        sourceAuthority: 'forged.authority',
        data: { handled: true, answer: 'forged' },
      }),
    }),
  });
  const badAuthRes = await badAuthorityHandler({
    method: 'POST',
    headers: { cookie: FOUNDER_COOKIE },
    body: { question: 'Check top governed priority items' },
    env: {},
  }, makeRes());
  assert.equal(badAuthRes.statusCode, 200);
  assert.equal(badAuthRes.body.data.status, 'HOLD');
  assert.equal(badAuthRes.body.data.actionAuthorized, false);

  const holdHandler = createVibpeCopilotHandler({
    getReader: () => ({ execute: async () => { throw new Error('bridge offline'); } }),
  });
  const holdRes = await holdHandler({
    method: 'GET',
    url: 'https://vaos.example/api/vibpe-copilot?q=Check+open+holds',
    headers: { cookie: FOUNDER_COOKIE },
    env: {},
  }, makeRes());
  assert.equal(holdRes.statusCode, 200);
  assert.equal(holdRes.body.data.status, 'HOLD');
  assert.equal(holdRes.body.data.diagnosticCode, 'VIBPE_BRIDGE_UNAVAILABLE');
  assert.equal(holdRes.body.data.actionAuthorized, false);
});
