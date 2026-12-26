import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectKpiAnomalies,
  runKpiAnomalyMissionTrigger,
} from './kpi-anomaly-mission-trigger.mjs';

test('detectKpiAnomalies returns empty array on nominal snapshot', () => {
  const anomalies = detectKpiAnomalies({
    compositeIndex: 86,
    metrics: { dscr: 2.14, icr: 4.49, oee: 71.9 },
    holdDomains: [],
  });
  assert.deepEqual(anomalies, []);
});

test('detectKpiAnomalies flags breached thresholds and HOLD domains', () => {
  const anomalies = detectKpiAnomalies({
    compositeIndex: 70,
    metrics: { dscr: 1.2, icr: 4.49, oee: 60 },
    holdDomains: ['programSchedule'],
  });
  const keys = anomalies.map((a) => a.key);
  assert.ok(keys.includes('compositeIndex'));
  assert.ok(keys.includes('dscr'));
  assert.ok(keys.includes('oee'));
  assert.ok(keys.includes('hold:programSchedule'));
  assert.ok(!keys.includes('icr'));
});

test('runKpiAnomalyMissionTrigger skips mission creation when nominal', async () => {
  let called = false;
  const res = await runKpiAnomalyMissionTrigger({
    kpiSnapshot: { compositeIndex: 85.75, metrics: { dscr: 2.14, icr: 4.49, oee: 71.9 } },
    env: { VAOS_ARTIFACTS: {} },
    engineFactory: () => {
      called = true;
      throw new Error('should not be called');
    },
  });
  assert.equal(called, false);
  assert.equal(res.triggered, false);
  assert.equal(res.status, 'NOMINAL');
  assert.equal(res.modelInvocation, false);
  assert.equal(res.externalWriteAuthorized, false);
});

test('runKpiAnomalyMissionTrigger fails closed when R2 bucket is missing', async () => {
  const res = await runKpiAnomalyMissionTrigger({
    kpiSnapshot: { compositeIndex: 62, holdDomains: ['programSchedule'] },
    env: {},
  });
  assert.equal(res.triggered, false);
  assert.equal(res.status, 'HOLD_STORAGE_UNAVAILABLE');
  assert.equal(res.stateC, 'HOLD');
});

test('runKpiAnomalyMissionTrigger creates idempotent State B mission on anomaly', async () => {
  const calls = [];
  const res = await runKpiAnomalyMissionTrigger({
    kpiSnapshot: { compositeIndex: 68, metrics: { dscr: 1.3 }, holdDomains: ['programSchedule'] },
    env: { VAOS_ARTIFACTS: { get: async () => null, put: async () => {} } },
    scheduledTime: Date.parse('2026-12-26T02:00:00Z'),
    engineFactory: () => ({
      createMission: async (args) => {
        calls.push(args);
        return { replayed: false, mission: { missionId: 'M-ANOMALY-001' } };
      },
    }),
  });
  assert.equal(res.triggered, true);
  assert.equal(res.status, 'MISSION_CREATED');
  assert.equal(res.missionId, 'M-ANOMALY-001');
  assert.equal(res.modelInvocation, false);
  assert.equal(res.externalWriteAuthorized, false);
  assert.equal(calls.length, 1);
  assert.match(calls[0].idempotencyKey, /^kpi-anomaly:2026-12-26:/);
});
