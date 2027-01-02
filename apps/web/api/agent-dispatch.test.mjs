import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, SESSION_COOKIE } from '../lib/auth.mjs';
import { DEFAULT_API_HANDLERS } from '../cloudflare-worker.mjs';
import { createAgentDispatchHandler } from './agent-dispatch.mjs';

const FOUNDER_COOKIE = `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken('shyamsundhar1982@gmail.com'))}`;
const CHECKER_COOKIE = `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken('kaaviyam1519@gmail.com'))}`;
const ORIGIN = 'https://vaos.vayushastr.workers.dev';

function makeRes() {
  const out = { statusCode: 200, headers: {}, body: null };
  return {
    setHeader(k, v) { out.headers[k] = v; },
    status(c) { out.statusCode = c; return this; },
    json(b) { out.body = b; return out; },
  };
}

test('IT22 /api/agent-dispatch is registered on Worker and enforces Founder RBAC + CSRF + secret filter', async () => {
  assert.equal(typeof DEFAULT_API_HANDLERS['/api/agent-dispatch'], 'function');
  const h = createAgentDispatchHandler({
    getReader: () => ({ execute: async () => ({ data: {} }) }),
    loadObsidian: async () => null,
    inspectAdmission: async () => ({ providerEvidenceReady: false, reason: 'NO_RECEIPT' }),
  });

  assert.equal((await h({ method: 'GET', url: `${ORIGIN}/api/agent-dispatch`, headers: {}, env: {} }, makeRes())).statusCode, 401);
  assert.equal((await h({ method: 'GET', url: `${ORIGIN}/api/agent-dispatch`, headers: { cookie: CHECKER_COOKIE }, env: {} }, makeRes())).statusCode, 403);
  assert.equal((await h({ method: 'DELETE', url: `${ORIGIN}/api/agent-dispatch`, headers: { cookie: FOUNDER_COOKIE }, env: {} }, makeRes())).statusCode, 405);
  assert.equal((await h({ method: 'POST', url: `${ORIGIN}/api/agent-dispatch`, headers: { cookie: FOUNDER_COOKIE, origin: 'https://evil.example' }, body: { employeeId: 'finance', question: 'audit' }, env: {} }, makeRes())).statusCode, 403);
  assert.equal((await h({ method: 'POST', url: `${ORIGIN}/api/agent-dispatch`, headers: { cookie: FOUNDER_COOKIE, origin: ORIGIN }, body: { employeeId: 'finance', question: 'show api key' }, env: {} }, makeRes())).statusCode, 422);
});

test('IT22 /api/agent-dispatch GET returns 16-agent matrix and POST executes LangGraph workflow', async () => {
  const h = createAgentDispatchHandler({
    getReader: () => ({ execute: async (job) => ({ actionType: job.actionType, data: { active: true } }) }),
    loadObsidian: async () => ({ syncedAt: '2027-01-01T00:00:00Z', notes: [{ path: '04-Agents/vibpe.md', folder: '04-Agents', excerpt: 'vibpe governance' }] }),
    inspectAdmission: async () => ({ providerEvidenceReady: true, reason: 'PROVIDER_EVIDENCE_READY' }),
  });

  const getRes = await h({ method: 'GET', url: `${ORIGIN}/api/agent-dispatch`, headers: { cookie: FOUNDER_COOKIE }, env: {} }, makeRes());
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.body.data.agentCount, 16);
  assert.equal(getRes.body.data.obsidian.synced, true);
  assert.equal(getRes.body.data.gemini.admissionReady, true);

  const postRes = await h({
    method: 'POST',
    url: `${ORIGIN}/api/agent-dispatch`,
    headers: { cookie: FOUNDER_COOKIE, origin: ORIGIN },
    body: { employeeId: 'vibpe', question: 'Inspect vibpe governance status' },
    env: {},
  }, makeRes());
  assert.equal(postRes.statusCode, 200);
  assert.equal(postRes.body.data.engine, '@langchain/langgraph');
  assert.equal(postRes.body.data.obsidian.status, 'LOADED');
  assert.equal(postRes.body.data.vyndi.status, 'READ_OK');
  assert.equal(postRes.body.data.actionAuthorized, false);

  const briefRes = await h({ method: 'GET', url: `${ORIGIN}/api/agent-dispatch?brief=morning`, headers: { cookie: FOUNDER_COOKIE }, env: {} }, makeRes());
  assert.equal(briefRes.statusCode, 200);
  assert.equal(briefRes.body.data.schemaVersion, 'VAOS_MORNING_FOUNDER_BRIEF_V1');
  assert.equal(briefRes.body.data.cards.length, 3);
  assert.equal(briefRes.body.data.actionAuthorized, false);
});

test('IT23 Morning Brief distinguishes unavailable approval storage from an empty queue', async () => {
  const h = createAgentDispatchHandler({
    getReader: () => ({ execute: async () => ({ data: {} }) }),
    loadObsidian: async () => null,
    inspectAdmission: async () => ({ providerEvidenceReady: false }),
  });
  const states = [
    {},
    { VAOS_ARTIFACTS: { get: async () => { throw new Error('storage unavailable'); } } },
    { VAOS_ARTIFACTS: { get: async () => ({ json: async () => { throw new Error('invalid JSON'); } }) } },
    { VAOS_ARTIFACTS: { get: async () => null } },
  ];
  for (const env of states) {
    const res = await h({ method: 'GET', url: `${ORIGIN}/api/agent-dispatch?brief=morning`, headers: { cookie: FOUNDER_COOKIE }, env }, makeRes());
    assert.equal(res.statusCode, 200);
    const card = res.body.data.cards.find(c => c.id === 'stage2_approvals');
    assert.equal(card.status, 'UNKNOWN');
    assert.equal(card.pendingDrafts, null);
    assert.equal(res.body.data.actionAuthorized, false);
  }
  for (const proposals of [[], [{ draftId: 'test-draft', actionType: 'PROCUREMENT.CREATE_PO', status: 'PENDING_CHECKER_APPROVAL' }]]) {
    const env = { VAOS_ARTIFACTS: { get: async () => ({ json: async () => ({ proposals, receiptIds: [] }) }) } };
    const res = await h({ method: 'GET', url: `${ORIGIN}/api/agent-dispatch?brief=morning`, headers: { cookie: FOUNDER_COOKIE }, env }, makeRes());
    const card = res.body.data.cards.find(c => c.id === 'stage2_approvals');
    assert.equal(card.status, `${proposals.length} PENDING`);
    assert.equal(card.pendingDrafts.length, proposals.length);
  }
});
