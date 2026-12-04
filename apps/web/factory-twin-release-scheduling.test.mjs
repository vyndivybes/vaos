import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RELEASE_SCHEDULING_SCHEMA, PRODUCTION_BOM, checkKitting, matchVariantFrameFork,
  buildCrossSkilledOperators, scheduleDailyRelease, applyFiniteWipAdmission, materialHandlingConstraints,
  maintenanceBreakdownSensitivity, configureQualitySampling, utilityConsumptionFromSimulatedStates,
  reconcileKernels, orderBCompletenessAudit, seededScenarioReRun, NOMINAL_300_CORRECTED, QUALITY_STRESS_300_CORRECTED,
} from './factory-twin-release-scheduling.mjs';

test('B4 production BOM + kitting: no phantom output; scenario not certified VYNDI BOM', () => {
  assert.equal(PRODUCTION_BOM.saleable, 'BICYCLE_SET'); assert.equal(PRODUCTION_BOM.certifiedVyndiBom, false); assert.equal(PRODUCTION_BOM.proprietaryVyndiCad, false);
  assert.ok(PRODUCTION_BOM.requires.some((r) => r.partType === 'FRAME') && PRODUCTION_BOM.requires.some((r) => r.partType === 'FORK'));
  const kitted = { FRAME: 1, FORK: 1 }; for (const c of PRODUCTION_BOM.components) kitted[c] = 1;
  const ok = checkKitting(kitted); assert.equal(ok.kitted, true); assert.equal(ok.saleableIfKitted, 1);
  const noFork = checkKitting({ FRAME: 1 }); assert.equal(noFork.kitted, false); assert.ok(noFork.missing.some((m) => m.partType === 'FORK')); assert.equal(noFork.saleableIfKitted, 0);
  assert.equal(checkKitting({}).kitted, false); assert.equal(ok.productionWriteAuthorized, false);
});

test('B6 product variant + frame/fork compatibility', () => {
  assert.equal(matchVariantFrameFork('Road', 'Road').compatible, true);
  assert.equal(matchVariantFrameFork('Gravel', 'Gravel').compatible, true);
  assert.equal(matchVariantFrameFork('Gravel', 'Road').compatible, false);
  assert.equal(matchVariantFrameFork('Road', null).compatible, false); assert.equal(matchVariantFrameFork('Road', null).status, 'SCENARIO');
});

test('B5 cross-skilled operator allocation (no unskilled; engine supports skills[])', () => {
  const ops = buildCrossSkilledOperators(['ASSEMBLY', 'PAINTING'], { crossSkilled: true });
  assert.ok(ops.length === 2 && ops.every((o) => o.skills.length >= 1));
  assert.ok(ops.some((o) => o.skills.includes('ASSEMBLY'))); assert.ok(ops.some((o) => o.skills.length > 1)); // cross-skilled
  const single = buildCrossSkilledOperators(['ASSEMBLY'], { crossSkilled: false }); assert.deepEqual(single[0].skills, ['ASSEMBLY']);
});

test('B1 daily production release scheduling integer; no cycle-time change', () => {
  const s = scheduleDailyRelease({ grossStartsPerMonth: 336, workingDays: 22 });
  assert.equal(s.kind, 'DAILY_PRODUCTION_RELEASE_SCHEDULE'); assert.equal(s.kitsPerShift, 16); assert.equal(s.scheduledGrossStarts, 352); assert.equal(s.integerScheduling, true);
  assert.equal(s.dailyRelease.length, 22); assert.equal(s.dailyRelease.reduce((a, b) => a + b, 0), 336); assert.equal(s.dailySchedulingRealized, true);
  assert.equal(s.productionWriteAuthorized, false); assert.equal(s.accepted, false);
  const q = scheduleDailyRelease({ grossStartsPerMonth: 350, workingDays: 22 }); assert.equal(q.dailyRelease.reduce((a, b) => a + b, 0), 350);
  assert.equal(scheduleDailyRelease({ grossStartsPerMonth: -1 }).status, 'HOLD');
});

test('B2 finite intermediate WIP buffer admission (scenario; not modifying frozen engine)', () => {
  const r = applyFiniteWipAdmission([1, 2, 3, 4, 5], 2); assert.equal(r.admitted.length, 2); assert.equal(r.blocked.length, 3); assert.equal(r.wipCount, 2); assert.equal(r.finiteWipRealized, true);
  const inf = applyFiniteWipAdmission([1, 2, 3], Infinity); assert.equal(inf.admitted.length, 3); assert.equal(inf.finiteWipRealized, false);
  assert.equal(r.status, 'SCENARIO');
});

test('B3 material handling / transportation / queue constraints scenario', () => {
  const m = materialHandlingConstraints({ transportCapacityPerMin: 5, queueCapacity: 10, transportTimeMin: 2 }); assert.equal(m.materialHandlingRealized, true); assert.equal(m.noPhysicalHandlingClaim, true); assert.equal(m.status, 'SCENARIO');
});

test('B7 maintenance + breakdown sensitivity on frozen corrected engine; no cycle-time change', () => {
  const r = maintenanceBreakdownSensitivity(NOMINAL_300_CORRECTED, { baseSeed: 12345 });
  assert.equal(r.kind, 'MAINTENANCE_BREAKDOWN_SENSITIVITY'); assert.equal(typeof r.baseSaleable, 'number'); assert.equal(typeof r.adverseSaleable, 'number'); assert.equal(typeof r.deltaSaleable, 'number');
  assert.equal(r.conservedBase, true); assert.equal(r.conservedAdverse, true); assert.equal(r.calibratedMaintenanceModel, false); assert.equal(r.mtbfMttrMeasured, false);
});

test('B8 configurable quality sampling; not ISO-validated; conserved', () => {
  const a = configureQualitySampling(QUALITY_STRESS_300_CORRECTED, { destructiveSampleEveryN: 25, baseSeed: 12345 }); assert.equal(a.destructiveSampleEveryN, 25); assert.ok(a.destructiveSamplesTaken >= 1); assert.equal(a.conserved, true); assert.equal(a.validatedQualitySampling, false); assert.equal(a.isoValidated, false);
  const b = configureQualitySampling(NOMINAL_300_CORRECTED, { destructiveSampleEveryN: 0, baseSeed: 12345 }); assert.equal(b.destructiveSampleEveryN, 0); assert.equal(b.conserved, true);
});

test('B9 utility consumption linked to ACTUAL simulated equipment states; not quantified; no fabricated rates', () => {
  const fakeRun = { resourceBusyMinutes: { 'AUTOCLAVE-1': 100, 'ASSEMBLY-1': 50 }, resourceDowntimeMinutes: { 'AUTOCLAVE-1': 10 } };
  const u = utilityConsumptionFromSimulatedStates(fakeRun); assert.equal(u.totalSimulatedBusyMinutes, 150); assert.equal(u.totalSimulatedDowntimeMinutes, 10); assert.deepEqual(u.perResourceBusyMinutes, fakeRun.resourceBusyMinutes);
  assert.equal(u.utilityConsumption, null); assert.equal(u.actualUtilityRequirementsProvided, false); assert.equal(u.calibratedUtilityModel, false); assert.equal(u.status, 'SCENARIO');
});

test('B10 controlled reconciliation of both kernels; no modify/duplicate; frozen scenarios preserved', () => {
  const r = reconcileKernels(); assert.equal(r.kernelA.unchanged, true); assert.equal(r.kernelB.unchanged, true); assert.equal(r.kernelB.sha256, 'A6FC5B79E3011617549B38B919FA19877FD3B41F2544280907EFC4B3A4A1E7CB'); assert.equal(r.notDuplicated, true); assert.equal(r.notModified, true); assert.ok(r.frozenScenariosPreserved.includes('NOMINAL_300') && r.frozenScenariosPreserved.includes('QUALITY_STRESS_300'));
});

test('Order-B completeness audit honest; not operational; no overclaim', () => {
  const a = orderBCompletenessAudit(); assert.equal(a.operationalAcceptanceGranted, false); assert.equal(a.noCycleTimeReduction, true); assert.equal(a.items.length, 10);
  const byN = Object.fromEntries(a.items.map((i) => [i.n, i]));
  assert.equal(byN[1].status, 'REALIZED_SCENARIO'); assert.equal(byN[4].status, 'REALIZED_SCENARIO'); assert.equal(byN[10].status, 'REALIZED');
  assert.equal(byN[2].status, 'SCENARIO_ADMISSION_LAYER'); assert.equal(byN[9].status, 'LINKED_NOT_QUANTIFIED'); // honest not full
  assert.ok(byN[2].note.match(/not applied|NOT applied|frozen/i)); assert.ok(byN[9].note.match(/not completed|NOT completed|no measured/i));
});

test('seeded re-run of frozen corrected scenarios conserved + scenario-only', () => {
  const n = seededScenarioReRun(NOMINAL_300_CORRECTED, 12345); assert.equal(n.conserved, true); assert.equal(n.status, 'SCENARIO'); assert.equal(n.productionWriteAuthorized, false); assert.equal(typeof n.completedSaleableBicycles, 'number');
});
