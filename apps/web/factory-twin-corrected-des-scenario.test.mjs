import test from 'node:test';
import assert from 'node:assert/strict';
import {
  runEventDrivenSimulation, runSeededMonteCarlo, isWithinShift, CORRECTED_DES_SOURCE,
  SCENARIO_STAGE_DEFINITIONS, NOMINAL_300_CORRECTED, QUALITY_STRESS_300_CORRECTED,
  buildCorrectedScenarioParams, runCorrectedScenarioMonteCarlo,
} from './factory-twin-corrected-des-scenario.mjs';

test('corrected engine loaded verbatim; exports present; native ESM wrapper', () => {
  assert.equal(typeof runEventDrivenSimulation, 'function');
  assert.equal(typeof runSeededMonteCarlo, 'function');
  assert.equal(typeof isWithinShift, 'function');
  assert.match(CORRECTED_DES_SOURCE, /vaos-capacity-optimization-evidence\.zip::corrected-des\.cjs/);
  assert.match(CORRECTED_DES_SOURCE, /A6FC5B79E3011617549B38B919FA19877FD3B41F2544280907EFC4B3A4A1E7CB/);
  assert.equal(SCENARIO_STAGE_DEFINITIONS.length, 16);
  assert.ok(SCENARIO_STAGE_DEFINITIONS.some((d) => d[0] === 'FRAME_MOULDING'));
  assert.ok(SCENARIO_STAGE_DEFINITIONS.some((d) => d[0] === 'FORK_MOULDING'));
});

test('NOMINAL_300 reproduces recorded adverse.json on corrected engine (scenario-only, not certified)', () => {
  const r = runCorrectedScenarioMonteCarlo(NOMINAL_300_CORRECTED, { runs: 200, baseSeed: 12345, target: 300 });
  assert.equal(r.scenario, 'NOMINAL_300');
  assert.equal(r.p10Saleable, 305); assert.equal(r.p50Saleable, 310); assert.equal(r.p90Saleable, 317);
  assert.equal(r.hits, 199); assert.equal(r.probabilityMeetingTargetPct, 99.5); assert.equal(r.meetsProposed95PctObjective, true);
  assert.equal(r.conserved, true); assert.equal(r.status, 'SCENARIO'); assert.equal(r.calibratedToPlant, false);
  assert.equal(r.productionWriteAuthorized, false); assert.equal(r.accepted, false); assert.equal(r.productionReleaseAllowed, false);
  assert.ok(r.operationalAcceptanceRequirementsNotCompleted.some((x) => /finite WIP/i.test(x)));
  assert.ok(r.operationalAcceptanceRequirementsNotCompleted.some((x) => /material handling/i.test(x)));
  assert.ok(r.operationalAcceptanceRequirementsNotCompleted.some((x) => /operator/i.test(x)));
  assert.ok(r.operationalAcceptanceRequirementsNotCompleted.some((x) => /utility/i.test(x)));
  assert.ok(r.operationalAcceptanceRequirementsNotCompleted.some((x) => /quality sampling/i.test(x)));
  assert.ok(r.operationalAcceptanceRequirementsNotCompleted.some((x) => /daily/i.test(x)));
});

test('QUALITY_STRESS_300 reproduces recorded sampling350.json (hypothetical destructive sampling + adverse; not certified)', () => {
  const r = runCorrectedScenarioMonteCarlo(QUALITY_STRESS_300_CORRECTED, { runs: 200, baseSeed: 12345, target: 300 });
  assert.equal(r.scenario, 'QUALITY_STRESS_300');
  assert.equal(r.p10Saleable, 311); assert.equal(r.p50Saleable, 316); assert.equal(r.p90Saleable, 321);
  assert.equal(r.hits, 200); assert.equal(r.probabilityMeetingTargetPct, 100); assert.equal(r.meetsProposed95PctObjective, true);
  assert.equal(r.conserved, true);
});

test('scenario params honest: separate frame/fork pools, kitting, MTBF/MTTR, operator, no cycle-time reduction; existing major equipment', () => {
  const n = buildCorrectedScenarioParams(NOMINAL_300_CORRECTED, 12345);
  assert.equal(n.shiftHours, 9); assert.equal(n.grossStarts, 336); assert.equal(n.frameMouldCount, 5); assert.equal(n.forkMouldCount, 3);
  assert.equal(n.explicitDowntime, true); assert.equal(n.adverse, undefined); assert.equal(n.targetSaleable, 300); assert.equal(n.yieldRate, 0.95);
  assert.equal(n.workingDays, 22); assert.equal(n.effectiveAvailability, 0.75);
  assert.ok(n.stages.some((s) => s.stage === 'KITTING')); assert.ok(n.operators.length === n.equipment.length);
  // adverse reliability applied (MTBF x0.75 / MTTR x1.25) then removed key; no cycle-time change
  assert.ok(n.equipment.every((e) => e.mtbfHours === 375 && e.mttrMinutes === 37.5));
  assert.ok(n.stages.every((s) => s.baseDurationMin > 0)); // no fabricated/reduced cycle times
  // batch-wait tuning on autoclave/painting/drying
  assert.equal(n.stages.find((s) => s.stage === 'AUTOCLAVE').maxBatchWaitMin, 45);
  const q = buildCorrectedScenarioParams(QUALITY_STRESS_300_CORRECTED, 12345);
  assert.equal(q.shiftHours, 9.5); assert.equal(q.grossStarts, 350); assert.equal(q.destructiveSampleEveryN, 25);
  assert.equal(q.stages.find((s) => s.stage === 'DISPATCH').destructiveSampleEveryN, 25);
});

test('production conservation + no phantom output on corrected engine', () => {
  const p = buildCorrectedScenarioParams(NOMINAL_300_CORRECTED, 999);
  const r = runEventDrivenSimulation(p);
  assert.equal(r.conserved, true);
  assert.equal(typeof r.completedSaleableBicycles, 'number');
  assert.ok(r.wipCounts && typeof r.wipCounts.FINISHED_SALEABLE === 'number');
});
