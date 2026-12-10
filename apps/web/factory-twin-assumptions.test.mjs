/**
 * Order 08 Task E: verify founder production assumptions against the
 * actual corrected-DES scenario parameters (no invented numbers).
 * 4 parallel stations / 90-min reference cycle / 8 h shift / 75% /
 * 316 gross baseline / 330 ceiling / 300 accepted monthly target.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCorrectedScenarioParams } from './factory-twin-corrected-des-scenario.mjs';
import {
  ORDER08_ASSUMPTIONS,
  stationDailyCapacity,
  verifyProductionAssumptions,
} from './factory-twin-assumptions.mjs';

test('assumptions constants match the order', () => {
  assert.deepEqual({ ...ORDER08_ASSUMPTIONS }, {
    parallelStations: 4,
    referenceCycleMin: 90,
    shiftHours: 8,
    utilization: 0.75,
    grossStartBaseline: 316,
    grossStartCeiling: 330,
    acceptedTargetMonthly: 300,
  });
});

test('station capacity formula honours batch, setup, availability', () => {
  // FRAME_LAYUP definition in the corrected scenario: 4 equip, batch 1, 90 min + 10 setup
  const cap = stationDailyCapacity(
    { stage: 'FRAME_LAYUP', equipmentCount: 4, batchSize: 1, durationMin: 90, setupMin: 10 },
    { shiftHours: 8, effectiveAvailability: 0.75 },
  );
  assert.equal(cap, 14.4); // 4 * 480 * 0.75 / 100
});

test('verifier derives 316 from DES params and keeps 300/330 ordering consistent', () => {
  const params = buildCorrectedScenarioParams();
  assert.equal(params.shiftHours, 8);
  assert.equal(params.workingDays, 22);
  assert.equal(params.effectiveAvailability, 0.75);
  assert.equal(params.yieldRate, 0.95);

  const v = verifyProductionAssumptions(params);
  assert.equal(v.bottleneck.unitsPerDay, 14.4);
  assert.ok(v.bottleneck.stages.includes('FRAME_LAYUP'));
  assert.ok(v.bottleneck.stages.includes('FORK_LAYUP'));
  assert.equal(v.monthlyGrossCapacity, 316);
  assert.equal(v.acceptedFromBaseline, 300);
  assert.equal(v.consistent, true, JSON.stringify(v.checks));
  assert.equal(v.status, 'SCENARIO');
  assert.equal(v.calibratedToPlant, false);
  for (const c of v.checks) assert.equal(c.ok, true, `${c.id}: ${c.detail}`);
});

test('drift detection: altered DES params break consistency loudly', () => {
  const params = buildCorrectedScenarioParams();
  params.workingDays = 20;
  const v = verifyProductionAssumptions(params);
  assert.equal(v.consistent, false);
  assert.equal(v.monthlyGrossCapacity, 288); // floor(14.4 * 20)
});
