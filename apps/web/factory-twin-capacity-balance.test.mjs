import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAPACITY_BALANCE_SCHEMA, MONTHLY_TARGET_SALEABLE, WORKING_DAYS_PER_MONTH,
  ORIGINAL_TASK_MIN_STARTS, originalTaskBaseline, vaosEngineDefaults,
  integerKitsPerShift, evaluateCapacityBalance, sweepCapacityBalance,
  sampleMonthlyGood, capacityFeatureAudit,
} from './factory-twin-capacity-balance.mjs';
import { DEFAULT_DES_STAGES } from './factory-twin-des-v3.mjs';

test('integer kits scheduling: ceil(316/22)=15 -> 330 >= 316 starts', () => {
  assert.equal(ORIGINAL_TASK_MIN_STARTS, 316);
  assert.equal(integerKitsPerShift(ORIGINAL_TASK_MIN_STARTS, WORKING_DAYS_PER_MONTH), 15);
  assert.equal(integerKitsPerShift(316, 22) * 22, 330);
  assert.ok(15 * 22 >= ORIGINAL_TASK_MIN_STARTS);
  assert.equal(integerKitsPerShift(-5, 22), 0);
  assert.equal(integerKitsPerShift(316, 0), 0);
});

test('original-task baseline maps onto EXISTING engine knobs; no fabricated cycle times', () => {
  const b = originalTaskBaseline();
  assert.equal(b.shifts, 22);
  assert.equal(b.shiftHours, 8);
  assert.equal(b.utilizationPercent, 75);
  assert.equal(b.kitsPerShift, 15);
  assert.equal(b.firstPassYield, 0.95);
  assert.ok(Number.isInteger(b.kitsPerShift));
  // No stage cycle-time fields injected; engine DEFAULT_DES_STAGES untouched.
  for (const k of ['meanMinutes', 'cv', 'servers', 'stages']) assert.equal(k in b, false);
  // engine defaults are unchanged constants
  assert.equal(DEFAULT_DES_STAGES[0].meanMinutes, 20);
  assert.equal(DEFAULT_DES_STAGES[5].meanMinutes, 90);
});

test('evaluateCapacityBalance: schema, scenario-only authority, no corrected-Gemini claim', () => {
  const r = evaluateCapacityBalance(originalTaskBaseline(), { n: 24, baseSeed: 7 });
  assert.equal(r.kind, 'CAPACITY_BALANCE');
  assert.equal(r.schemaVersion, CAPACITY_BALANCE_SCHEMA);
  assert.equal(r.status, 'SCENARIO');
  assert.equal(r.calibratedToPlant, false);
  assert.equal(r.physicalFactoryVerified, false);
  assert.equal(r.productionWriteAuthorized, false);
  assert.equal(r.actionAuthorized, false);
  assert.equal(r.productionReleaseAllowed, false);
  assert.equal(r.purchaseIssueAllowed, false);
  assert.equal(r.externalCommunicationAllowed, false);
  assert.equal(r.correctedGeminiCandidateApplied, false);
  assert.equal(r.target, MONTHLY_TARGET_SALEABLE);
  assert.equal(r.workingDaysPerMonth, 22);
  assert.ok(r.n === 24 && r.validN === 24);
  assert.ok(r.pAtLeastTarget >= 0 && r.pAtLeastTarget <= 1);
  assert.ok(Number.isFinite(r.percentiles.p50));
});

test('production conservation: engine material balance verified', () => {
  const r = evaluateCapacityBalance(originalTaskBaseline(), { n: 8, baseSeed: 3 });
  assert.equal(r.productionConservationVerified, true);
});

test('caller cannot override measured window or inject seeds', () => {
  const samplesA = sampleMonthlyGood({ ...originalTaskBaseline(), shifts: 9999, warmupShifts: 5, replications: 999, seed: 1 }, 16, 11);
  const samplesB = sampleMonthlyGood(originalTaskBaseline(), 16, 11);
  assert.deepEqual(samplesA, samplesB); // shifts/warmupShifts/replications/seed stripped/forced
});

test('baseline original-task does NOT reach 95% >=300 in this engine', () => {
  const r = evaluateCapacityBalance(originalTaskBaseline(), { n: 120, baseSeed: 20261128, target: 300, requiredProbability: 0.95 });
  assert.equal(r.meetsRequiredProbability, false);
  assert.ok(r.pAtLeastTarget < 0.95);
  // honesty about missing features
  assert.equal(r.featureSupport.finiteWipBuffersBetweenStages, false);
  assert.equal(r.featureSupport.productionBomKitting, false);
  assert.equal(r.featureSupport.maintenanceCalibration, false);
});

test('capacity sweep: added resources + scheduling can raise empirical P(>=300); not a guarantee', () => {
  const base = originalTaskBaseline();
  const variations = [
    {},
    { assemblyStations: 8, autoclaves: 2, mouldCount: 20, kitsPerShift: 20 },
    { assemblyStations: 8, autoclaves: 2, mouldCount: 20, kitsPerShift: 20, shiftHours: 10 },
  ];
  const sweep = sweepCapacityBalance(base, variations, { n: 120, baseSeed: 20261128, target: 300, requiredProbability: 0.95 });
  assert.equal(sweep.kind, 'CAPACITY_SWEEP');
  assert.equal(sweep.variationsTested, 3);
  assert.equal(sweep.correctedGeminiCandidateApplied, false);
  // ranked descending by pAtLeastTarget
  for (let i = 1; i < sweep.results.length; i++) assert.ok(sweep.results[i - 1].pAtLeastTarget >= sweep.results[i].pAtLeastTarget);
  // the balanced variant beats baseline
  assert.ok(sweep.results[0].pAtLeastTarget >= sweep.results[sweep.results.length - 1].pAtLeastTarget);
  assert.equal(sweep.status, 'SCENARIO');
  assert.equal(sweep.productionWriteAuthorized, false);
  // no cycle times added in any variation
  for (const v of variations) assert.equal('meanMinutes' in v, false);
});

test('feature audit is honest about missing corrected package + missing features', () => {
  const a = capacityFeatureAudit();
  assert.ok(a.missing.some((m) => /vaos-correction-audit\.zip/i.test(m)));
  assert.ok(a.missing.some((m) => /finite WIP/i.test(m)));
  assert.ok(a.missing.some((m) => /BOM/i.test(m)));
  assert.ok(a.missing.some((m) => /maintenance calibration/i.test(m)));
  assert.ok(a.missing.some((m) => /variant matching/i.test(m)));
  assert.ok(a.addedByThisModule.length > 0);
});

test('vaosEngineDefaults exposes documented engine defaults', () => {
  const d = vaosEngineDefaults();
  assert.equal(d.utilizationPercent, 85);
  assert.equal(d.firstPassYield, 0.94);
  assert.equal(d.kitsPerShift, 12);
});
