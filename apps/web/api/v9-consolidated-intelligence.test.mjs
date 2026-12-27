import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createV9ConsolidatedIntelligenceHandler,
  PRUNED_ROUTES_IT16B,
  CONSOLIDATED_BEST_DOMAINS,
  IT17_ENGINEERING_AND_DPP_FEEDS,
} from './v9-consolidated-intelligence.mjs';

const FOUNDER = { email: 'shyamsundhar1982@gmail.com', role: 'founder' };

function makeRes() {
  const out = { statusCode: 200, headers: {}, body: null };
  return {
    out,
    setHeader(k, v) { out.headers[k] = v; },
    status(c) { out.statusCode = c; return this; },
    json(b) { out.body = b; return out; },
  };
}

test('IT16B pruning verified: all 43 duplicate/obsolete/legacy-factory routes removed from DEFAULT_API_HANDLERS & V3/factory redirected to /v9', () => {
  const workerSrc = fs.readFileSync(path.resolve('apps/web/cloudflare-worker.mjs'), 'utf8');
  assert.match(workerSrc, /'\/api\/v9-consolidated-intelligence':\s*v9ConsolidatedIntelligence/);

  const mapMatch = workerSrc.match(/export const DEFAULT_API_HANDLERS = Object\.freeze\(\{([\s\S]*?)\}\);/);
  assert.ok(mapMatch, 'DEFAULT_API_HANDLERS block not found');
  const mapBody = mapMatch[1];

  for (const pruned of PRUNED_ROUTES_IT16B) {
    assert.ok(!mapBody.includes(`'${pruned}':`), `Pruned route still registered in DEFAULT_API_HANDLERS: ${pruned}`);
  }

  // Verify V3 and legacy factory redirects point to /v9 (not /v8)
  const redirMatch = workerSrc.match(/const LEGACY_V8_REDIRECTS = new Map\(\[([\s\S]*?)\]\);/);
  assert.ok(redirMatch, 'LEGACY_V8_REDIRECTS block not found');
  assert.doesNotMatch(redirMatch[1], /'\/v8/);
  assert.match(redirMatch[1], /\['\/v3',\s*'\/v9'\]/);
  assert.match(redirMatch[1], /\['\/factory-twin',\s*'\/v9'\]/);

  // Verify v9-live-runtime.mjs has zero /v8#factory/0 links
  const runtimeSrc = fs.readFileSync(path.resolve('apps/web/v9-live-runtime.mjs'), 'utf8');
  assert.doesNotMatch(runtimeSrc, /\/v8#factory\/0/);
});

test('IT16B consolidated intelligence API enforces Founder RBAC and returns 8 best domains, 5 IT17 feeds & 43 pruned routes', async () => {
  const hUnauth = createV9ConsolidatedIntelligenceHandler({ getSession: () => null });
  const r401 = makeRes();
  await hUnauth({ method: 'GET', url: '/api/v9-consolidated-intelligence', headers: {} }, r401);
  assert.equal(r401.out.statusCode, 401);

  const hOther = createV9ConsolidatedIntelligenceHandler({ getSession: () => ({ email: 'other@example.com' }) });
  const r403 = makeRes();
  await hOther({ method: 'GET', url: '/api/v9-consolidated-intelligence', headers: {} }, r403);
  assert.equal(r403.out.statusCode, 403);

  const h = createV9ConsolidatedIntelligenceHandler({ getSession: () => FOUNDER });
  const r200 = makeRes();
  await h({ method: 'GET', url: '/api/v9-consolidated-intelligence', headers: {} }, r200);
  assert.equal(r200.out.statusCode, 200);
  const d = r200.out.body.data;
  assert.equal(d.closure.prunedWorkerRoutesCount, 43);
  assert.equal(d.closure.legacyV8FactoryLinksRemoved, true);
  assert.equal(d.closure.legacyV3RedirectedToV9, true);
  assert.equal(d.closure.consolidatedBestDomainsCount, CONSOLIDATED_BEST_DOMAINS.length);
  assert.equal(d.closure.it17EngineeringFeedsCount, IT17_ENGINEERING_AND_DPP_FEEDS.length);
  assert.equal(d.closure.v28CadAndFactoryLayoutProtected, true);
  assert.equal(d.closure.fabricatedRecords, 0);
  assert.equal(d.closure.businessEffectsExecuted, false);
});
