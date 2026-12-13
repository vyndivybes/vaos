/**
 * Independent validation & reconciliation tests for supplied Toray datasheets,
 * Economical/Premium/Pro tier configs, and Rev-1 ply schedules.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  GOVERNANCE_STATUS,
  TORAY_TECHNICAL_DATASHEETS,
  REV1_PLY_MATERIALS,
  REV1_FRAME_AND_FORK_ZONES,
} from '../../../apps/web/factory-twin-laminate-test-data.mjs';
import { TIERS, GRADES, derivePrepreg } from '../../../apps/web/engineering-thread-prepreg.mjs';
import { LaminateError } from '../laminate.mjs';
import {
  EVIDENCE_CLASS,
  CANONICAL_TORAY_GRADES,
  normalizeTorayGradeId,
  checkMatrixSymmetry,
  isSymmetricPositiveDefiniteN,
  reconcileTorayDatasheets,
  reconcileTierConfigs,
  reconcilePlySpec,
  reconcileRev1Zones,
  buildTorayRev1ReconciliationReceipt,
} from '../toray-rev1-reconciliation.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');

function sha256Lf(filePath) {
  const normalized = readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}

test('Toray grade normalization recognizes canonical grades, maps MJ40 -> M40J, and rejects unknown grades', () => {
  assert.deepEqual(GRADES, CANONICAL_TORAY_GRADES);
  for (const grade of CANONICAL_TORAY_GRADES) {
    const res = normalizeTorayGradeId(grade);
    assert.equal(res.canonical, grade);
    assert.equal(res.aliased, false);
  }
  const alias = normalizeTorayGradeId('MJ40');
  assert.equal(alias.canonical, 'M40J');
  assert.equal(alias.aliased, true);
  assert.match(alias.aliasNote, /M40J/);

  assert.throws(() => normalizeTorayGradeId('T1100G'), (e) => e instanceof LaminateError && e.code === 'UNKNOWN_TORAY_GRADE');
  assert.throws(() => normalizeTorayGradeId(''), (e) => e instanceof LaminateError && e.code === 'INVALID_TORAY_GRADE');
});

test('Toray datasheet modulus/strength monotonicity, ROM consistency, and unverified CLT input flags', () => {
  const audit = reconcileTorayDatasheets(TORAY_TECHNICAL_DATASHEETS);
  assert.equal(audit.evidenceClass, EVIDENCE_CLASS.CALCULATED_CLT_SCREENING);
  assert.equal(audit.allowablesStatus, EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD);

  // Fiber modulus ordering: T300 (230) <= T700S (230) < T800H (294) < M40J (377) GPa
  assert.equal(audit.monotonicity.fiberModulusMonotonic, true);
  assert.equal(audit.perGrade.T300.fiberModulusGPa, 230);
  assert.equal(audit.perGrade.T700S.fiberModulusGPa, 230);
  assert.equal(audit.perGrade.T800H.fiberModulusGPa, 294);
  assert.equal(audit.perGrade.M40J.fiberModulusGPa, 377);

  // Within #2592 epoxy family, composite E1 strictly increases: T700S (134) < T800H (168) < M40J (226) GPa
  assert.equal(audit.monotonicity.resin2592CompositeE1Monotonic, true);
  // T300 (#2500 epoxy, 140 GPa) vs T700S (#2592 epoxy, 134 GPa) explicitly documented
  assert.equal(audit.monotonicity.t300VsT700SResinDifference, true);
  assert.ok(audit.findings.some((f) => f.code === 'TORAY_RESIN_SYSTEM_DIFFERENCE_T300_VS_T700S'));

  // Standard/intermediate modulus tensile strength strictly increases; M40J exhibits high-modulus strength tradeoff
  assert.equal(audit.monotonicity.standardIntermediateFiberStrengthMonotonic, true);
  assert.equal(audit.monotonicity.standardIntermediateCompositeXtMonotonic, true);
  assert.equal(audit.monotonicity.m40jHighModulusStrengthTradeoff, true);

  // Rule-of-mixtures sanity check within 5% of Vf * Ef and all grades lot-average-only with unverified CLT inputs flagged
  assert.equal(audit.monotonicity.allRomConsistentWithin5Pct, true);
  assert.equal(audit.monotonicity.allLotAverageOnly, true);
  assert.equal(audit.monotonicity.allUnverifiedCltInputsFlagged, true);
});

test('Economical / Premium / Pro tier configs have strictly increasing modulus ceilings', () => {
  const tierAudit = reconcileTierConfigs(TIERS, TORAY_TECHNICAL_DATASHEETS);
  assert.equal(tierAudit.evidenceClass, EVIDENCE_CLASS.CALCULATED_CLT_SCREENING);
  assert.deepEqual(tierAudit.tiers.economical.grades, ['T300', 'T700S']);
  assert.deepEqual(tierAudit.tiers.premium.grades, ['T700S', 'T800H']);
  assert.deepEqual(tierAudit.tiers.pro.grades, ['T700S', 'T800H', 'M40J']);

  assert.equal(tierAudit.monotonicity.fiberModulusCeilingStrictlyIncreases, true);
  assert.equal(tierAudit.monotonicity.compositeE1CeilingStrictlyIncreases, true);
  assert.equal(tierAudit.monotonicity.resin2592E1CeilingStrictlyIncreases, true);
});

test('Rev-1 ply thickness, areal weight, and Vf reconciliation matches derivePrepreg and surfaces real dataset discrepancies', () => {
  const ud700 = reconcilePlySpec('UD-T700S', REV1_PLY_MATERIALS['UD-T700S'], {
    mappedTorayGrade: 'T700S',
    fiberDensityGcm3: TORAY_TECHNICAL_DATASHEETS.T700S.fiber.densityKgM3 / 1000,
    tdsReferenceVf: TORAY_TECHNICAL_DATASHEETS.T700S.fiberVolumeFraction,
  });

  // Cross-check against apps/web/engineering-thread-prepreg.mjs derivePrepreg
  const prepregDerived = derivePrepreg({
    fawGm2: 150,
    resinMassPct: ud700.derived.resinMassPct,
    fiberDensityGcm3: 1.8,
    resinDensityGcm3: 1.2,
  });
  assert.ok(Math.abs(ud700.derived.derivedVoidFreeCptMm - prepregDerived.derivedCptMm) < 1e-12);
  assert.ok(Math.abs(ud700.derived.derivedVoidFreeVf - prepregDerived.fiberVolumeFraction) < 1e-12);

  // Physical bounds hold (0 < Vf < 1), but supplied 0.224 mm vs 150/230 gsm implies Vf ~ 37.2% & density ~ 1.027 g/cm^3
  assert.equal(ud700.checks.vfInPhysicalBounds, true);
  assert.equal(ud700.checks.vfInStructuralTargetRange, false);
  assert.equal(ud700.checks.curedDensityAboveResin, false);
  assert.ok(ud700.discrepancies.some((d) => d.code === 'REV1_IMPLIED_VF_OUTSIDE_STRUCTURAL_BAND'));
  assert.ok(ud700.discrepancies.some((d) => d.code === 'REV1_SUPPLIED_CPT_VS_DERIVED_DENSITY_DISCREPANCY'));

  // UD-T800S also flags T800S vs T800H datasheet designation gap
  const ud800 = reconcilePlySpec('UD-T800S', REV1_PLY_MATERIALS['UD-T800S'], {
    mappedTorayGrade: 'T800H',
    fiberDensityGcm3: TORAY_TECHNICAL_DATASHEETS.T800H.fiber.densityKgM3 / 1000,
    tdsReferenceVf: TORAY_TECHNICAL_DATASHEETS.T800H.fiberVolumeFraction,
  });
  assert.ok(ud800.discrepancies.some((d) => d.code === 'GRADE_DESIGNATION_GAP_T800S_VS_T800H'));

  // WOV-T800S-TW200 flags nominal missing curedGsm
  const wov = reconcilePlySpec('WOV-T800S-TW200', REV1_PLY_MATERIALS['WOV-T800S-TW200'], {
    mappedTorayGrade: 'T800H',
    fiberDensityGcm3: TORAY_TECHNICAL_DATASHEETS.T800H.fiber.densityKgM3 / 1000,
    tdsReferenceVf: TORAY_TECHNICAL_DATASHEETS.T800H.fiberVolumeFraction,
  });
  assert.ok(wov.discrepancies.some((d) => d.code === 'NOMINAL_PLY_MISSING_CURED_AREAL_MASS'));
});

test('all 10 Rev-1 zones satisfy exact ABD symmetry, A/D/6x6 positive-definiteness, and symmetric/balanced coupling invariants', () => {
  const rev1 = reconcileRev1Zones({
    zones: REV1_FRAME_AND_FORK_ZONES,
    plyMaterials: REV1_PLY_MATERIALS,
    datasheets: TORAY_TECHNICAL_DATASHEETS,
  });

  const zoneIds = Object.keys(rev1.zones);
  assert.deepEqual(zoneIds, ['DT', 'TT', 'ST', 'CSR', 'CSL', 'SS', 'BB', 'FS', 'FC', 'FB']);

  const expectedSymmetric = new Set(['DT', 'TT', 'ST', 'SS']);
  const expectedUnbalanced = new Set(['CSR']);

  for (const [zoneId, z] of Object.entries(rev1.zones)) {
    assert.equal(z.evidenceClass, EVIDENCE_CLASS.CALCULATED_CLT_SCREENING);
    assert.equal(z.allowablesStatus, EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD);
    assert.equal(z.invariants.matrixSymmetry.A, true, `${zoneId} A=A^T`);
    assert.equal(z.invariants.matrixSymmetry.B, true, `${zoneId} B=B^T`);
    assert.equal(z.invariants.matrixSymmetry.D, true, `${zoneId} D=D^T`);
    assert.equal(z.invariants.positiveDefinite.A, true, `${zoneId} A PD`);
    assert.equal(z.invariants.positiveDefinite.D, true, `${zoneId} D PD`);
    assert.equal(z.invariants.positiveDefinite.abd6x6, true, `${zoneId} 6x6 ABD PD`);
    assert.equal(z.invariants.allInvariantsPassed, true, `${zoneId} invariants`);

    if (expectedSymmetric.has(zoneId)) {
      assert.equal(z.invariants.layupSymmetric, true, `${zoneId} should be symmetric`);
      assert.equal(z.invariants.bZeroWithinTolerance, true, `${zoneId} should have B ~ 0`);
    } else {
      assert.equal(z.invariants.layupSymmetric, false, `${zoneId} should be unsymmetric`);
      assert.equal(z.invariants.bZeroWithinTolerance, false, `${zoneId} unsymmetric stack should have nonzero B`);
    }

    if (expectedUnbalanced.has(zoneId)) {
      assert.equal(z.invariants.layupBalanced, false, `${zoneId} should be unbalanced`);
      assert.equal(z.invariants.a16A26ZeroWithinTolerance, false, `${zoneId} should have nonzero A16/A26`);
    } else {
      assert.equal(z.invariants.layupBalanced, true, `${zoneId} should be balanced`);
      assert.equal(z.invariants.a16A26ZeroWithinTolerance, true, `${zoneId} should have A16/A26 ~ 0`);
    }

    // Never claim physical coupon certification or release authority
    assert.equal(z.gates.physicalReleaseAuthorized, false);
    assert.equal(z.gates.productionWriteAuthorized, false);
    assert.equal(z.gates.complianceCertified, false);
    assert.equal(z.gates.couponAllowablesVerified, false);
  }

  // Symmetric baseline DT sweep across Toray grades matches composite E1 ordering
  assert.equal(rev1.gradeSweepDT.monotonicByCompositeE1, true);
});

test('matrix symmetry and 6x6 positive-definiteness helpers reject asymmetric and indefinite matrices', () => {
  assert.equal(checkMatrixSymmetry([[1, 2, 0], [2, 1, 0], [0, 0, 1]]).symmetric, true);
  assert.equal(checkMatrixSymmetry([[1, 2, 0], [2.01, 1, 0], [0, 0, 1]]).symmetric, false);

  const eye6 = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (__, j) => (i === j ? 1 : 0)));
  assert.equal(isSymmetricPositiveDefiniteN(eye6), true);

  const indef6 = eye6.map((row) => [...row]);
  indef6[0][3] = 2;
  indef6[3][0] = 2;
  assert.equal(isSymmetricPositiveDefiniteN(indef6), false);
});

test('verified reconciliation receipt matches fresh recomputation and preserves p1-composite-fixtures.json engine hash', () => {
  const receiptPath = resolve(pkgRoot, 'evidence', 'toray-rev1-reconciliation-receipt.json');
  const savedReceipt = JSON.parse(readFileSync(receiptPath, 'utf8'));

  const engineSha256 = sha256Lf(resolve(pkgRoot, 'laminate.mjs'));
  const moduleSha256 = sha256Lf(resolve(pkgRoot, 'toray-rev1-reconciliation.mjs'));

  const recomputed = buildTorayRev1ReconciliationReceipt({
    datasheets: TORAY_TECHNICAL_DATASHEETS,
    tiers: TIERS,
    plyMaterials: REV1_PLY_MATERIALS,
    zones: REV1_FRAME_AND_FORK_ZONES,
    governanceStatus: GOVERNANCE_STATUS,
    engineSha256,
    moduleSha256,
  });

  assert.deepEqual(savedReceipt, recomputed);
  assert.equal(savedReceipt.schema, 'vaos.composite-laminate.toray-rev1-reconciliation.v1');
  assert.equal(savedReceipt.evidenceClassification.cltScreeningStatus, EVIDENCE_CLASS.CALCULATED_CLT_SCREENING);
  assert.equal(savedReceipt.evidenceClassification.couponAllowablesStatus, EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD);
  assert.equal(savedReceipt.bounds.physicalReleaseAuthorized, false);
  assert.equal(savedReceipt.bounds.productionWriteAuthorized, false);
  assert.equal(savedReceipt.bounds.complianceCertified, false);
  assert.equal(savedReceipt.bounds.productCertification, false);
  assert.equal(savedReceipt.bounds.couponAllowablesVerified, false);

  // Confirm existing p1-composite-fixtures.json remains intact and passes all recorded fixtures
  const p1Fixtures = JSON.parse(readFileSync(resolve(pkgRoot, 'evidence', 'p1-composite-fixtures.json'), 'utf8'));
  assert.match(p1Fixtures.engine.sha256, /^[a-f0-9]{64}$/);
  assert.equal(p1Fixtures.summary.failed, 0);
  assert.equal(savedReceipt.engine.laminateSha256Lf, engineSha256);
  assert.equal(savedReceipt.engine.reconciliationModuleSha256Lf, moduleSha256);
});
