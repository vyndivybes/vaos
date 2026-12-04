import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildJarvisGenerativeSpec } from './lib/jarvis-generative-cards.mjs';
import {
  UNIVERSAL_QUICK_ACTIONS,
  ONTOLOGY_PALETTE_ENTRIES,
  SKILL_PALETTE_ENTRIES,
  attachUniversalPaletteIndex,
} from './lib/command-palette-index.mjs';
import { createDecisionQueueHandler } from './api/decision-queue.mjs';
import { createSessionToken, SESSION_COOKIE } from './lib/auth.mjs';

const webDir = path.dirname(fileURLToPath(import.meta.url));

test('buildJarvisGenerativeSpec builds validated hold, approval, and kpi cards; rejects XSS and returns null for prose', () => {
  assert.equal(buildJarvisGenerativeSpec({ answer: 'Hello' }), null);

  const hold = buildJarvisGenerativeSpec({ status: 'HOLD', holdReason: 'Signed gateway missing' });
  assert.equal(hold.component, 'hold-banner');
  assert.equal(hold.provenance, 'HOLD');
  assert.equal(hold.actionAuthorized, false);

  const draft = buildJarvisGenerativeSpec({
    draftId: 'DR-101',
    actionType: 'RFQ_DRAFT',
    summary: 'Compare 2 Toray T700S supplier quotes',
  });
  assert.equal(draft.component, 'approval-card');
  assert.equal(draft.approval.approvalRequired, true);
  assert.equal(draft.approval.executed, false);

  const kpi = buildJarvisGenerativeSpec({
    sourceRef: 'vyndi-read-bridge:inventory',
    sourceCoverage: { observed: 2, held: 1 },
  });
  assert.equal(kpi.component, 'kpi-strip');
  assert.equal(kpi.provenance, 'OBSERVED');
  assert.equal(kpi.items.length, 2);

  assert.throws(() => buildJarvisGenerativeSpec({
    status: 'HOLD',
    holdReason: '<script>alert(1)</script>',
  }), /GENERATIVE_UI_TEXT_UNSAFE/);
});

test('attachUniversalPaletteIndex registers quick actions, 17 ontology types & 16 skills while vaos-shell stays zero-network', async () => {
  const registered = new Map();
  const ok = attachUniversalPaletteIndex((label, items) => registered.set(label, items));
  assert.equal(ok, true);
  assert.equal(registered.get('Quick actions').length, UNIVERSAL_QUICK_ACTIONS.length);
  assert.equal(registered.get('Enterprise ontology (17)').length, 17);
  assert.equal(ONTOLOGY_PALETTE_ENTRIES.length, 17);
  assert.equal(registered.get('Production skills (16)').length, 16);
  assert.equal(SKILL_PALETTE_ENTRIES.length, 16);

  const shellSrc = await readFile(path.join(webDir, 'vaos-shell.mjs'), 'utf8');
  assert.doesNotMatch(shellSrc, /fetch\(|XMLHttpRequest|\/api\//);
  assert.match(shellSrc, /export function registerPaletteGroup/);
});

test('/api/decision-queue enforces GET (405), auth (401), founder-only (403), and read-only queue (200)', async () => {
  const handler = createDecisionQueueHandler();
  const makeRes = () => ({
    code: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; },
  });

  const postRes = makeRes();
  await handler({ method: 'POST', url: 'https://vaos.example/api/decision-queue', headers: {} }, postRes);
  assert.equal(postRes.code, 405);

  const unauthRes = makeRes();
  await handler({ method: 'GET', url: 'https://vaos.example/api/decision-queue', headers: {} }, unauthRes);
  assert.equal(unauthRes.code, 401);

  const checkerToken = createSessionToken('kaaviyam1519@gmail.com');
  const forbidRes = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/decision-queue',
    headers: { cookie: `${SESSION_COOKIE}=${checkerToken}` },
  }, forbidRes);
  assert.equal(forbidRes.code, 403);

  const founderToken = createSessionToken('shyamsundhar1982@gmail.com');
  const okRes = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/decision-queue',
    headers: { cookie: `${SESSION_COOKIE}=${founderToken}` },
    env: {
      VAOS_ARTIFACTS: {
        async get(key) {
          assert.equal(key, 'runtime/windmill/last-health.json');
          return { text: async () => JSON.stringify({ status: 'HEALTHY_RECORDED', scheduledAt: '2026-12-02T19:00:29.000Z' }) };
        },
      },
    },
  }, okRes);
  assert.equal(okRes.code, 200);
  assert.equal(okRes.body.data.actionAuthorized, false);
  assert.equal(okRes.body.data.counts.skillsRegistered, 16);
  assert.equal(okRes.body.data.counts.ontologyEntityTypes, 17);
  assert.equal(okRes.body.data.liveTelemetry.windmill.status, 'HEALTHY_RECORDED');
  assert.ok(okRes.body.data.queue.length >= 1);
});
