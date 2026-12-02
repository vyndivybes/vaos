import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TWIN_STATIONS,
  computeBottleneckHeatmap,
  createSpatialFloorController,
} from './lib/factory-twin-spatial-controls.mjs';
import {
  PRESET_FPA_SCENARIOS,
  createScenarioBranchStore,
  buildScenarioComparisonRows,
} from './lib/fpa-scenarios.mjs';
import { createTenantsHandler } from './api/tenants.mjs';
import { createSessionToken, SESSION_COOKIE } from './lib/auth.mjs';

test('createSpatialFloorController enforces collisions, supports undo/redo & computes bottleneck heatmap safely', () => {
  const ctrl = createSpatialFloorController();
  const hm = ctrl.heatmap();
  assert.equal(hm.bottleneckId, 'curing-autoclave');
  assert.equal(hm.cells.find((c) => c.id === 'curing-autoclave').level, 'BOTTLENECK');
  assert.equal(hm.physicalActuationEnabled, false);

  const ok = ctrl.nudge('final-assembly', 4, 0);
  assert.equal(ok.status, 'MOVED');
  assert.equal(ok.physicalActuationEnabled, false);

  // Moving prepreg-layup directly onto curing-autoclave fails closed cleanly
  const clash = ctrl.moveTo('prepreg-layup', 3, -8);
  assert.equal(clash.status, 'COLLISION_DENIED');
  assert.equal(clash.reason, 'LAYOUT_COLLISION_DETECTED');

  const undone = ctrl.undo();
  assert.equal(undone.stations.find((s) => s.id === 'final-assembly').x, 10);
  assert.equal(computeBottleneckHeatmap(DEFAULT_TWIN_STATIONS).maxQueueMinutes, 18);
});

test('createScenarioBranchStore saves preset branches and surfaces cash trough warnings deterministically', () => {
  const store = createScenarioBranchStore();
  store.saveScenario('Base plan', PRESET_FPA_SCENARIOS.base);
  store.saveScenario('2x Ramp', PRESET_FPA_SCENARIOS['fast-ramp-2x']);
  store.saveScenario('FX +10% Stress', PRESET_FPA_SCENARIOS['fx-moq-stress']);

  const cmp = store.compareAll();
  assert.equal(cmp.count, 3);
  assert.equal(cmp.actionAuthorized, false);
  const rows = buildScenarioComparisonRows(cmp.scenarios);
  assert.equal(rows.length, 3);
  assert.equal(rows[2].status, 'CASH_TROUGH_ALERT');
});

test('/api/tenants enforces 405, 401, 403, founder GET (200), founder POST (201) & validation (422)', async () => {
  const handler = createTenantsHandler();
  const makeRes = () => ({
    code: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; },
  });

  const delRes = makeRes();
  await handler({ method: 'DELETE', url: 'https://vaos.example/api/tenants', headers: {} }, delRes);
  assert.equal(delRes.code, 405);

  const unauthRes = makeRes();
  await handler({ method: 'GET', url: 'https://vaos.example/api/tenants', headers: {} }, unauthRes);
  assert.equal(unauthRes.code, 401);

  const checkerToken = createSessionToken('kaaviyam1519@gmail.com');
  const forbidRes = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/tenants',
    headers: { cookie: `${SESSION_COOKIE}=${checkerToken}` },
  }, forbidRes);
  assert.equal(forbidRes.code, 403);

  const founderToken = createSessionToken('shyamsundhar1982@gmail.com');
  const getRes = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/tenants',
    headers: { cookie: `${SESSION_COOKIE}=${founderToken}` },
  }, getRes);
  assert.equal(getRes.code, 200);
  assert.equal(getRes.body.data.targetTenants, 500);
  assert.ok(getRes.body.data.tenants.length >= 1);

  const badPost = makeRes();
  await handler({
    method: 'POST',
    url: 'https://vaos.example/api/tenants',
    headers: { cookie: `${SESSION_COOKIE}=${founderToken}`, origin: 'https://vaos.example' },
    body: { tenantId: 'BAD', slug: 'bad', companyName: 'Bad', adminEmail: 'x@example.com' },
  }, badPost);
  assert.equal(badPost.code, 422);

  const calls = [];
  const durableHandler = createTenantsHandler({
    callControl: async (_req, op, payload) => {
      calls.push({ op, payload });
      if (op === 'tenantList') return { ok: true, httpStatus: 200, data: [{ tenantId: 'vaos-founder', slug: 'vayu-shastr', companyName: 'Vayu Shastr Composites' }] };
      if (op === 'tenantUpsert') return { ok: true, httpStatus: 200, data: { tenantId: payload.tenantId } };
      return { ok: false, data: null };
    },
  });
  const dGet = makeRes();
  await durableHandler({
    method: 'GET',
    url: 'https://vaos.example/api/tenants',
    headers: { cookie: `${SESSION_COOKIE}=${founderToken}` },
  }, dGet);
  assert.equal(dGet.code, 200);
  assert.equal(dGet.body.data.source, 'SUPABASE_DURABLE');
  assert.equal(dGet.body.data.persistedToSupabase, true);

  const dPost = makeRes();
  await durableHandler({
    method: 'POST',
    url: 'https://vaos.example/api/tenants',
    headers: { cookie: `${SESSION_COOKIE}=${founderToken}`, origin: 'https://vaos.example' },
    body: {
      tenantId: 'aero-frames-in',
      slug: 'aero-frames',
      companyName: 'Aero Frames India Pvt Ltd',
      adminEmail: 'ops@aeroframes.example',
      branding: { primaryColor: '#22c55e', displayName: 'Aero Frames' },
    },
  }, dPost);
  assert.equal(dPost.code, 201);
  assert.equal(dPost.body.data.tenant.tenantId, 'aero-frames-in');
  assert.equal(dPost.body.data.dbSync.persistedToSupabase, true);
  assert.equal(dPost.body.data.actionAuthorized, false);
  assert.deepEqual(calls.map((c) => c.op), ['tenantList', 'tenantUpsert']);
});
