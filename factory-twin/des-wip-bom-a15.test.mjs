import test from 'node:test';
import assert from 'node:assert/strict';
import { BASELINE_CONFIG, runFactoryDes, solveCapacityForTarget } from './des-wip-bom-kernel.mjs';
import { A15_OEM_CATEGORIES, evaluateA15Gate } from './a15-oem-gate-manifest.mjs';

test('DES baseline parity reproduces ~148 P50 saleable/month with Mould pool bottleneck and safety locks', () => {
  const res = runFactoryDes();
  assert.equal(res.surveyCertified, false);
  assert.equal(res.productionWriteAuthorized, false);
  assert.equal(res.actuationEnabled, false);
  assert.equal(res.dataLabel, 'UNVERIFIED_SCENARIO');
  assert.equal(res.bottleneckStage, 'mouldPool');
  assert.equal(res.pAtLeast300, 0);
  assert.ok(res.p50SaleablePerMonth >= 135 && res.p50SaleablePerMonth <= 165);
});

test('DES seeded runs are 100% deterministic', () => {
  assert.deepEqual(
    runFactoryDes({ seed: 424242, replications: 10 }),
    runFactoryDes({ seed: 424242, replications: 10 })
  );
});

test('Finite WIP buffer caps enforce upstream blocking and reduce throughput vs unconstrained baseline', () => {
  const unconstrained = runFactoryDes({ seed: 777, replications: 10 });
  const constrained = runFactoryDes({
    seed: 777,
    replications: 10,
    wipCaps: { preMould: 1, preCure: 1, preCnc: 1, prePaint: 1, preQc: 1 },
  });
  const totalBlocked = Object.values(constrained.totalBlockedUnits).reduce((s, n) => s + n, 0);
  assert.ok(totalBlocked > 0);
  assert.ok(constrained.p50SaleablePerMonth < unconstrained.p50SaleablePerMonth);
});

test('Production-BOM kitting gate caps starts at scarcest kit component and logs stockouts', () => {
  const res = runFactoryDes({
    seed: 99,
    replications: 5,
    bomKitInventory: { prepregPlyKits: 500, resinConsumables: 500, hardwareInserts: 40, frameForkSubKits: 500 },
  });
  assert.ok(res.totalKitStockouts >= 5);
  assert.ok(res.p90SaleablePerMonth <= 40);
});

test('Full product-variant routing tracks multi-SKU completions and mould-family contention', () => {
  const res = runFactoryDes({ seed: 1234, replications: 5 });
  assert.ok(Object.keys(res.sampleRunSkuCompletions).length >= 4);
  assert.ok(res.sampleRunMouldFamilyStarts.ROAD > 0);
  assert.ok(res.sampleRunMouldFamilyStarts.GRAVEL > 0);
});

test('Maintenance downtime and cycle-time calibration hooks reduce throughput cleanly', () => {
  const base = runFactoryDes({ seed: 2026, replications: 10 });
  const withPm = runFactoryDes({
    seed: 2026,
    replications: 10,
    calibrationStatus: 'CALIBRATED',
    maintenance: { plannedPmHoursPerMonth: 48, mtbfHours: 100, mttrHours: 10 },
  });
  assert.equal(withPm.calibrationStatus, 'CALIBRATED');
  assert.equal(withPm.dataLabel, 'CALIBRATED_SCENARIO');
  assert.ok(withPm.p50SaleablePerMonth < base.p50SaleablePerMonth);
});

test('What-If Capacity Solver finds feasible resource configurations reaching P(>=300)', () => {
  const solved = solveCapacityForTarget({ targetMonthlyUnits: 300, seed: BASELINE_CONFIG.seed, replications: 10 });
  assert.equal(solved.surveyCertified, false);
  assert.equal(solved.productionWriteAuthorized, false);
  assert.equal(solved.actuationEnabled, false);
  assert.ok(solved.minFeasibleP50 && solved.minFeasibleP50.p50SaleablePerMonth >= 300);
  assert.ok(solved.minFeasibleP50.servers.mouldPool > 10);
});

test('A15 OEM gate stays HOLD by default and only reaches READY_FOR_REVIEW when all 17 assets + audit + survey verify', () => {
  const defaultGate = evaluateA15Gate();
  assert.equal(defaultGate.status, 'HOLD');
  assert.equal(defaultGate.totalCount, 17);
  assert.equal(defaultGate.verifiedCount, 0);
  assert.ok(defaultGate.missingCategories.some((c) => c.includes('Interroll')));
  assert.ok(defaultGate.missingCategories.some((c) => c.includes('ASCO EC1.5mx3m')));
  assert.ok(defaultGate.blockers.some((b) => b.includes('vaos-correction-audit.zip')));

  const validSha = 'a'.repeat(64);
  const allVerified = A15_OEM_CATEGORIES.map((c) => ({ ...c, status: 'VERIFIED', license: 'Apache-2.0', sha256: validSha }));
  const scaleMismatch = evaluateA15Gate({
    categories: allVerified,
    auditBundle: { filename: 'vaos-correction-audit.zip', present: true, applied: true, sha256: validSha },
    geometrySurvey: { surveyCertified: true, bayReconciled44x28m: true, metricScaleMPerUnit: 1.5, declaredHeaderScaleMPerUnit: 1.0 },
  });
  assert.equal(scaleMismatch.status, 'HOLD');
  assert.ok(scaleMismatch.blockers.includes('METRIC_SCALE_HEADER_MISMATCH'));

  const ready = evaluateA15Gate({
    categories: allVerified,
    auditBundle: { filename: 'vaos-correction-audit.zip', present: true, applied: true, sha256: validSha },
    geometrySurvey: { surveyCertified: true, bayReconciled44x28m: true, metricScaleMPerUnit: 1.5, declaredHeaderScaleMPerUnit: 1.5 },
  });
  assert.equal(ready.status, 'READY_FOR_REVIEW');
  assert.equal(ready.verifiedCount, 17);
  assert.equal(ready.productionWriteAuthorized, false);
  assert.equal(ready.actuationEnabled, false);
});
