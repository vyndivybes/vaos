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
  assert.ok(a.missing.some((m) => /factory-twin-corrected-des-scenario|corrected engine integrated/i.test(m)));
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

test('CAPACITY OPTIMIZATION: original 8h baseline preserved; NOMINAL_300 + QUALITY_STRESS_300 scenario-only', async () => {
  const m = await import('./factory-twin-capacity-balance.mjs');
  assert.equal(m.ORIGINAL_BASELINE_SHIFT_HOURS, 8);
  assert.equal(m.SHIFT_HOURS, 8);
  assert.equal(m.originalTaskBaseline().shiftHours, 8); // original 8h preserved for comparison
  // NOMINAL_300
  const n = m.NOMINAL_300;
  assert.equal(n.id, 'NOMINAL_300'); assert.equal(n.kind, 'SCENARIO');
  assert.equal(n.shiftHours, 9); assert.equal(n.grossStartsPerMonth, 336);
  assert.equal(n.kitsPerShift, 16); assert.equal(n.scheduledGrossStarts, 352); // integer scheduling; 336 not divisible by 22
  assert.equal(n.frameMoulds, 5); assert.equal(n.forkMoulds, 3); assert.equal(n.independentFrameForkLines, true);
  assert.equal(n.reportedReliabilityPercentUnderAssumedDowntime, 99.5); // reported, not reproduced
  assert.equal(n.cycleTimesReduced, false);
  // QUALITY_STRESS_300
  const q = m.QUALITY_STRESS_300;
  assert.equal(q.id, 'QUALITY_STRESS_300'); assert.equal(q.shiftHours, 9.5); assert.equal(q.grossStartsPerMonth, 350);
  assert.equal(q.kitsPerShift, 16); assert.equal(q.scheduledGrossStarts, 352);
  assert.equal(q.hypotheticalDestructiveSampling, true); assert.equal(q.adverseMtbfMttr, true);
  assert.equal(q.validatedQualitySampling, false); assert.equal(q.reportedTargetAttainmentPercent, 100); assert.equal(q.replicationsReported, 200);
  assert.equal(q.cycleTimesReduced, false);
  // scenario-only authority
  for (const s of [n, q]) {
    assert.equal(s.accepted, false); assert.equal(s.productionReleaseAllowed, false); assert.equal(s.productionWriteAuthorized, false);
    assert.equal(s.calibratedToPlant, false); assert.equal(s.physicalFactoryVerified, false);
    assert.ok(s.missingBeforeOperationalAcceptance.includes('finite WIP buffers'));
    assert.ok(s.missingBeforeOperationalAcceptance.includes('material-handling constraints'));
    assert.ok(s.missingBeforeOperationalAcceptance.includes('operator allocation'));
    assert.ok(s.missingBeforeOperationalAcceptance.includes('actual utility requirements'));
    assert.ok(s.missingBeforeOperationalAcceptance.includes('validated quality sampling'));
    assert.ok(s.missingBeforeOperationalAcceptance.includes('daily production release scheduling'));
  }
  // evidence package honesty
  assert.equal(m.CAPACITY_OPTIMIZATION_EVIDENCE_PACKAGE, 'vaos-capacity-optimization-evidence.zip');
});

test('scenarioToEngineConfig: honest mapping; no cycle-time changes; combined mould pool note', async () => {
  const m = await import('./factory-twin-capacity-balance.mjs');
  const cfg = m.scenarioToEngineConfig(m.NOMINAL_300);
  assert.equal(cfg.shiftHours, 9); assert.equal(cfg.kitsPerShift, 16); assert.equal(cfg.mouldCount, 8); // 5+3 combined; separate pools NOT modelled
  assert.equal('meanMinutes' in cfg, false); assert.equal('reliabilityPercent' in cfg, false); // not mapped; no fabricated cycle time
});

test('evaluateCapacityOptimizationScenario: real measured evidence on this engine; NOT reported-claim verification; NOT accepted', async () => {
  const m = await import('./factory-twin-capacity-balance.mjs');
  const r = m.evaluateCapacityOptimizationScenario('NOMINAL_300', { n: 24, baseSeed: 5 });
  assert.equal(r.kind, 'CAPACITY_OPTIMIZATION_SCENARIO');
  assert.equal(r.originalBaselineShiftHours, 8); assert.equal(r.scenarioShiftHours, 9);
  assert.equal(r.reportedClaimsVerifiedLocally, false); assert.equal(r.evidencePackagePresent, true);
  assert.equal(r.operationalAcceptanceGranted, false); assert.equal(r.accepted, false);
  assert.equal(r.measuredOnThisEngine.status, 'SCENARIO'); assert.equal(r.measuredOnThisEngine.calibratedToPlant, false);
  assert.equal(r.measuredOnThisEngine.productionWriteAuthorized, false);
  assert.ok(r.operationalAcceptanceRequirements.length === 6);
  // unknown scenario
  const bad = m.evaluateCapacityOptimizationScenario('NOPE');
  assert.equal(bad.status, 'HOLD'); assert.ok(Array.isArray(bad.knownScenarios));
});

test('assessOperationalAcceptance: never grants acceptance; all requirements incomplete', async () => {
  const m = await import('./factory-twin-capacity-balance.mjs');
  const a = m.assessOperationalAcceptance('QUALITY_STRESS_300');
  assert.equal(a.accepted, false); assert.equal(a.scenarioKnown, true); assert.equal(a.status, 'SCENARIO');
  assert.equal(a.requirements.length, 6); assert.ok(a.requirements.every((r) => r.completed === false));
});
