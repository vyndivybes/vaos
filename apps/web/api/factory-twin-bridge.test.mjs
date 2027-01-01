import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, SESSION_COOKIE } from '../lib/auth.mjs';
import { DEFAULT_API_HANDLERS } from '../cloudflare-worker.mjs';
import { createFactoryTwinBridgeHandler } from './factory-twin-bridge.mjs';

const FOUNDER_COOKIE = `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken('shyamsundhar1982@gmail.com'))}`;
const CHECKER_COOKIE = `${SESSION_COOKIE}=${encodeURIComponent(createSessionToken('kaaviyam1519@gmail.com'))}`;
const V28_SHA = '56a5e12b2ce8736dd6c38bf877d1f7ea37a0395718433cd46a31cc4a26eab151';

function makeRes() {
  const out = { statusCode: 200, headers: {}, body: null };
  return {
    setHeader(k, v) { out.headers[k] = v; },
    status(c) { out.statusCode = c; return this; },
    json(b) { out.body = b; return out; },
  };
}

test('IT17 /api/factory-twin-bridge is registered on Worker and enforces GET + Founder RBAC', async () => {
  assert.equal(typeof DEFAULT_API_HANDLERS['/api/factory-twin-bridge'], 'function');
  const h = createFactoryTwinBridgeHandler();

  const badMethod = await h({ method: 'POST', headers: { cookie: FOUNDER_COOKIE }, env: {} }, makeRes());
  assert.equal(badMethod.statusCode, 405);

  const unauth = await h({ method: 'GET', headers: {}, env: {} }, makeRes());
  assert.equal(unauth.statusCode, 401);

  const nonFounder = await h({ method: 'GET', headers: { cookie: CHECKER_COOKIE }, env: {} }, makeRes());
  assert.equal(nonFounder.statusCode, 403);
});

test('IT17 /api/factory-twin-bridge serves same-origin read-only v24 bundle and rejects localhost origin', async () => {
  const h = createFactoryTwinBridgeHandler();
  for (const rawOrigin of [undefined, 'http://127.0.0.1:8092', 'https://localhost:8092']) {
    const res = await h({
      method: 'GET',
      headers: { cookie: FOUNDER_COOKIE },
      env: rawOrigin ? { FACTORY_TWIN_ORIGIN: rawOrigin } : {},
    }, makeRes());
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.twinConnected, true);
    assert.equal(res.body.connectionMode, 'SAME_ORIGIN_STATIC_READONLY');
    assert.equal(res.body.launchUrl, '/factory-twin-v24/index.html');
    assert.equal(res.body.governance.posture, 'READ_ONLY_PREPARE_ONLY');
    assert.equal(res.body.governance.activeHoldsCount, 8);
    assert.equal(res.body.governance.productionAuthorized, false);
    assert.equal(res.body.ftipV29Closure.checksPassed, '12/12');
  }
});

test('IT17 /api/factory-twin-bridge verifies upstream HTTPS manifest contract and fails closed on mismatch or error', async () => {
  const okHandler = createFactoryTwinBridgeHandler({
    fetcher: async () => new Response(JSON.stringify({
      status: 'ok',
      bridge_version: 'VAOS-V9-BRIDGE-1.0',
      vaos_repo_posture: 'READ_ONLY_PREPARE_ONLY',
      governance: {
        productionAuthorized: false,
        iso4210Certified: false,
        active_holds_count: 8,
        telemetry_default_mode: 'SIMULATED_DRY_RUN',
      },
      locked_design_boundaries: { v28_master_step_sha256: V28_SHA },
      plant_assets: { departments: 17 },
    }), { status: 200 }),
  });
  const okRes = await okHandler({
    method: 'GET',
    headers: { cookie: FOUNDER_COOKIE },
    env: { FACTORY_TWIN_ORIGIN: 'https://twin.vayushastr.in' },
  }, makeRes());
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.twinConnected, true);
  assert.equal(okRes.body.launchUrl, 'https://twin.vayushastr.in/index.html');

  const badContract = createFactoryTwinBridgeHandler({
    fetcher: async () => new Response(JSON.stringify({
      status: 'ok',
      vaos_repo_posture: 'READ_ONLY_PREPARE_ONLY',
      governance: { productionAuthorized: true, iso4210Certified: false, active_holds_count: 8 },
      locked_design_boundaries: { v28_master_step_sha256: V28_SHA },
    }), { status: 200 }),
  });
  const mismatchRes = await badContract({
    method: 'GET',
    headers: { cookie: FOUNDER_COOKIE },
    env: { FACTORY_TWIN_ORIGIN: 'https://twin.vayushastr.in' },
  }, makeRes());
  assert.equal(mismatchRes.statusCode, 503);
  assert.equal(mismatchRes.body.error.code, 'FACTORY_TWIN_CONTRACT_MISMATCH');
  assert.equal(mismatchRes.body.twinConnected, false);

  const downHandler = createFactoryTwinBridgeHandler({
    fetcher: async () => { throw new Error('network down'); },
  });
  const downRes = await downHandler({
    method: 'GET',
    headers: { cookie: FOUNDER_COOKIE },
    env: { FACTORY_TWIN_ORIGIN: 'https://twin.vayushastr.in' },
  }, makeRes());
  assert.equal(downRes.statusCode, 503);
  assert.equal(downRes.body.error.code, 'FACTORY_TWIN_UNREACHABLE');
  assert.equal(downRes.body.twinConnected, false);
});
