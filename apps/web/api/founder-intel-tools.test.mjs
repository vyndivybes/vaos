import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, SESSION_COOKIE } from '../lib/auth.mjs';
import { DEFAULT_API_HANDLERS } from '../cloudflare-worker.mjs';
import { computeCfoWhatIfProjection, createFounderIntelToolsHandler } from './founder-intel-tools.mjs';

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

test('IT24 /api/founder-intel-tools enforces Founder RBAC, CSRF, and method guards', async () => {
  assert.equal(typeof DEFAULT_API_HANDLERS['/api/founder-intel-tools'], 'function');
  const h = createFounderIntelToolsHandler({
    inspectAdmission: async () => ({ providerEvidenceReady: false }),
  });

  assert.equal((await h({ method: 'GET', url: `${ORIGIN}/api/founder-intel-tools`, headers: {}, env: {} }, makeRes())).statusCode, 401);
  assert.equal((await h({ method: 'GET', url: `${ORIGIN}/api/founder-intel-tools`, headers: { cookie: CHECKER_COOKIE }, env: {} }, makeRes())).statusCode, 403);
  assert.equal((await h({ method: 'DELETE', url: `${ORIGIN}/api/founder-intel-tools`, headers: { cookie: FOUNDER_COOKIE }, env: {} }, makeRes())).statusCode, 405);
  assert.equal((await h({ method: 'POST', url: `${ORIGIN}/api/founder-intel-tools`, headers: { cookie: FOUNDER_COOKIE, origin: 'https://evil.example' }, body: { action: 'run_cfo_whatif_model' }, env: {} }, makeRes())).statusCode, 403);
});

test('IT24 verify_document_pdf hashes bytes, stores metadata-only receipt to R2, never stores raw base64', async () => {
  const stored = new Map();
  const h = createFounderIntelToolsHandler({
    inspectAdmission: async () => ({ providerEvidenceReady: false }),
  });
  const sampleBase64 = Buffer.from('MCA INC-20A Filing Receipt SRN AA1234567').toString('base64');
  const res = await h({
    method: 'POST',
    url: `${ORIGIN}/api/founder-intel-tools`,
    headers: { cookie: FOUNDER_COOKIE, origin: ORIGIN },
    body: { action: 'verify_document_pdf', fileName: 'inc20a.txt', mimeType: 'text/plain', documentType: 'mca_filing', base64: sampleBase64 },
    env: { VAOS_ARTIFACTS: { async put(k, v) { stored.set(k, v); } } },
  }, makeRes());

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.data.sha256.length, 64);
  assert.equal(res.body.data.rawDocumentStored, false);
  assert.equal(res.body.data.persistedToR2, true);
  assert.equal(res.body.data.actionAuthorized, false);
  const saved = [...stored.values()][0];
  assert.equal(saved.includes(sampleBase64), false);
});

test('IT24 run_cfo_whatif_model computes deterministic 12-month cash runway & prepreg sensitivity', async () => {
  const proj = computeCfoWhatIfProjection({
    openingCashInr: 20_000_000,
    monthlyBurnInr: 850_000,
    unitPriceInr: 250_000,
    variableCostInr: 135_000,
    prepregCostDeltaPct: 12,
    unitsPerMonth: 6,
    secondAutoclaveMonth: 6,
    secondAutoclaveCapexInr: 1_800_000,
    horizonMonths: 12,
  });
  assert.equal(proj.classification, 'MODEL_PROJECTION_NOT_BOOKED_ACTUALS');
  assert.equal(proj.schedule.length, 12);
  assert.equal(proj.inputs.adjustedVarCostInr, 151_200);
  assert.equal(proj.summary.breakEvenUnitsPerMonth, 9);
  assert.equal(proj.actionAuthorized, false);
});
