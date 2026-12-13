/**
 * Independent validation & reconciliation for supplied Toray technical
 * datasheets, Economical/Premium/Pro tier configs, and Rev-1 ply schedules.
 *
 * Pure analytical screening & data-reconciliation module:
 *   - Never supplies default material properties or layups.
 *   - Explicitly separates CALCULATED_CLT_SCREENING from
 *     UNVERIFIED_COUPON_ALLOWABLES_HOLD.
 *   - Never claims physical coupon test certification or release authority.
 */
import {
  analyzeLaminate,
  isPositiveDefinite,
  isSymmetricLayup,
  LaminateError,
} from './laminate.mjs';

export const EVIDENCE_CLASS = Object.freeze({
  CALCULATED_CLT_SCREENING: 'CALCULATED_CLT_SCREENING',
  UNVERIFIED_COUPON_ALLOWABLES_HOLD: 'UNVERIFIED_COUPON_ALLOWABLES_HOLD',
});

export const CANONICAL_TORAY_GRADES = Object.freeze(['T300', 'T700S', 'T800H', 'M40J']);

export const TORAY_GRADE_ALIASES = Object.freeze({
  MJ40: 'M40J',
});

export const DEFAULT_REFERENCE_RESIN_DENSITY_GCM3 = 1.2;

const REQUIRED_UNVERIFIED_CLT_INPUTS = Object.freeze([
  'E2',
  'G12',
  'nu12',
  'prepregFawGsm',
  'resinContentPct',
  'curedPlyThicknessMm',
]);

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

function matrixScale(m) {
  let maxAbs = 0;
  for (const row of m) {
    for (const v of row) {
      maxAbs = Math.max(maxAbs, Math.abs(v));
    }
  }
  return maxAbs;
}

/**
 * Normalize a Toray grade identifier, flagging known non-canonical aliases
 * such as MJ40 -> M40J.
 */
export function normalizeTorayGradeId(rawId) {
  if (typeof rawId !== 'string' || rawId.trim().length === 0) {
    throw new LaminateError('INVALID_TORAY_GRADE', `Toray grade must be a non-empty string, received ${String(rawId)}`);
  }
  const trimmed = rawId.trim().toUpperCase();
  if (CANONICAL_TORAY_GRADES.includes(trimmed)) {
    return { canonical: trimmed, input: rawId, aliased: false };
  }
  if (Object.hasOwn(TORAY_GRADE_ALIASES, trimmed)) {
    return {
      canonical: TORAY_GRADE_ALIASES[trimmed],
      input: rawId,
      aliased: true,
      aliasNote: `Non-canonical alias "${rawId}" normalized to Toray designation "${TORAY_GRADE_ALIASES[trimmed]}"`,
    };
  }
  throw new LaminateError('UNKNOWN_TORAY_GRADE', `Unknown Toray grade "${rawId}"`, { rawId });
}

/**
 * Check exact symmetry M = M^T of a square matrix.
 */
export function checkMatrixSymmetry(m, relTol = 1e-12) {
  const n = m.length;
  const scale = Math.max(1, matrixScale(m));
  let maxAsymmetry = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      maxAsymmetry = Math.max(maxAsymmetry, Math.abs(m[i][j] - m[j][i]));
    }
  }
  const relativeAsymmetry = maxAsymmetry / scale;
  return {
    symmetric: maxAsymmetry <= relTol * scale,
    maxAsymmetry,
    scale,
    relativeAsymmetry,
  };
}

/**
 * Cholesky positive-definiteness check for an arbitrary n x n symmetric matrix
 * (used here for the full 6x6 [A B; B D] CLT stiffness matrix).
 */
export function isSymmetricPositiveDefiniteN(m, tol = 0) {
  const n = m.length;
  if (!checkMatrixSymmetry(m, 1e-12).symmetric) return false;
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = m[i][j];
      for (let k = 0; k < j; k += 1) sum -= L[i][k] * L[j][k];
      if (i === j) {
        if (!Number.isFinite(sum) || sum <= tol) return false;
        L[i][j] = Math.sqrt(sum);
      } else {
        L[i][j] = sum / L[j][j];
      }
    }
  }
  return true;
}

/**
 * Build the 6x6 [A B; B D] matrix from 3x3 A, B, D blocks.
 */
export function assembleAbd6x6(A, B, D) {
  const M = Array.from({ length: 6 }, () => new Array(6).fill(0));
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      M[i][j] = A[i][j];
      M[i][3 + j] = B[i][j];
      M[3 + i][j] = B[i][j];
      M[3 + i][3 + j] = D[i][j];
    }
  }
  return M;
}

/**
 * Determine whether a layup is balanced (every off-axis ply at +theta is paired
 * with an identical-material, identical-thickness ply at -theta).
 */
export function isBalancedLayup(plies, tol = 1e-9) {
  const offAxis = [];
  for (const p of plies) {
    let a = ((p.angleDeg % 180) + 180) % 180;
    if (a > 90) a -= 180; // map to (-90, 90]
    if (Math.abs(a) <= tol || Math.abs(Math.abs(a) - 90) <= tol) continue;
    offAxis.push({ ...p, normAngle: a });
  }
  const used = new Array(offAxis.length).fill(false);
  for (let i = 0; i < offAxis.length; i += 1) {
    if (used[i]) continue;
    const p = offAxis[i];
    let matched = -1;
    for (let j = i + 1; j < offAxis.length; j += 1) {
      if (used[j]) continue;
      const q = offAxis[j];
      const angleOpposes = Math.abs(p.normAngle + q.normAngle) <= tol;
      const sameThick = Math.abs(p.thickness - q.thickness) <= tol * Math.max(1, p.thickness);
      const sameMat = ['E1', 'E2', 'G12', 'nu12'].every(
        (k) => Math.abs(p[k] - q[k]) <= tol * Math.max(1, Math.abs(p[k]), Math.abs(q[k])),
      );
      if (angleOpposes && sameThick && sameMat) {
        matched = j;
        break;
      }
    }
    if (matched === -1) return false;
    used[i] = true;
    used[matched] = true;
  }
  return true;
}

/**
 * Verify ABD symmetry, positive-definiteness, and symmetric/balanced coupling invariants.
 */
export function checkAbdInvariants(analysisResult, normalizedPlies) {
  const { A, B, D, totalThickness, maxAbsB } = analysisResult;
  const symA = checkMatrixSymmetry(A);
  const symB = checkMatrixSymmetry(B);
  const symD = checkMatrixSymmetry(D);

  const abd6x6 = assembleAbd6x6(A, B, D);
  const pdA = isPositiveDefinite(A);
  const pdD = isPositiveDefinite(D);
  const pdAbd6x6 = isSymmetricPositiveDefiniteN(abd6x6);

  const layupSymmetric = isSymmetricLayup(normalizedPlies);
  const layupBalanced = isBalancedLayup(normalizedPlies);

  const aScale = Math.max(1, matrixScale(A));
  const bScale = Math.max(1, aScale * totalThickness);
  const relativeMaxAbsB = maxAbsB / bScale;
  const bZeroWithinTolerance = relativeMaxAbsB <= 1e-12;

  const maxAbsA16A26 = Math.max(Math.abs(A[0][2]), Math.abs(A[1][2]));
  const relativeShearExtensionCoupling = maxAbsA16A26 / aScale;
  const a16A26ZeroWithinTolerance = relativeShearExtensionCoupling <= 1e-12;

  const symmetricInvariantHolds = layupSymmetric ? bZeroWithinTolerance : true;
  const balancedInvariantHolds = layupBalanced ? a16A26ZeroWithinTolerance : true;

  return {
    evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
    matrixSymmetry: {
      A: symA.symmetric,
      B: symB.symmetric,
      D: symD.symmetric,
      maxRelativeAsymmetry: Math.max(symA.relativeAsymmetry, symB.relativeAsymmetry, symD.relativeAsymmetry),
    },
    positiveDefinite: {
      A: pdA,
      D: pdD,
      abd6x6: pdAbd6x6,
    },
    layupSymmetric,
    layupBalanced,
    maxAbsB,
    relativeMaxAbsB,
    bZeroWithinTolerance,
    maxAbsA16A26,
    relativeShearExtensionCoupling,
    a16A26ZeroWithinTolerance,
    symmetricInvariantHolds,
    balancedInvariantHolds,
    allInvariantsPassed:
      symA.symmetric
      && symB.symmetric
      && symD.symmetric
      && pdA
      && pdD
      && pdAbd6x6
      && symmetricInvariantHolds
      && balancedInvariantHolds,
  };
}

/**
 * Audit and reconcile supplied Toray technical datasheets.
 */
export function reconcileTorayDatasheets(datasheets) {
  if (!datasheets || typeof datasheets !== 'object') {
    throw new LaminateError('INVALID_DATASHEETS', 'Toray datasheets object is required');
  }

  const perGrade = {};
  const findings = [];

  for (const grade of CANONICAL_TORAY_GRADES) {
    const tds = datasheets[grade];
    if (!tds || typeof tds !== 'object') {
      throw new LaminateError('MISSING_TORAY_GRADE', `Missing canonical Toray grade "${grade}"`);
    }
    const vf = tds.fiberVolumeFraction;
    const ef = tds.fiber?.tensileModulusPa;
    const sf = tds.fiber?.tensileStrengthPa;
    const rhoF = tds.fiber?.densityKgM3;
    const e1 = tds.composite?.E1Pa;
    const xt = tds.composite?.XtPa;
    const xc = tds.composite?.XcPa;
    const yt = tds.composite?.YtPa;
    const s12 = tds.composite?.inPlaneShearPa;

    for (const [label, val] of [
      ['fiberVolumeFraction', vf],
      ['fiber.tensileModulusPa', ef],
      ['fiber.tensileStrengthPa', sf],
      ['fiber.densityKgM3', rhoF],
      ['composite.E1Pa', e1],
      ['composite.XtPa', xt],
      ['composite.XcPa', xc],
      ['composite.YtPa', yt],
      ['composite.inPlaneShearPa', s12],
    ]) {
      if (!isFiniteNumber(val) || val <= 0) {
        throw new LaminateError('INVALID_TORAY_FIELD', `${grade}.${label} must be a positive finite number`);
      }
    }
    if (vf <= 0 || vf >= 1) {
      throw new LaminateError('INVALID_VF', `${grade}.fiberVolumeFraction must be in (0, 1)`);
    }

    const romEstimatePa = vf * ef;
    const romRatio = e1 / romEstimatePa;
    const unverifiedList = Array.isArray(tds.unverifiedCltInputs) ? tds.unverifiedCltInputs : [];
    const missingUnverifiedFlags = REQUIRED_UNVERIFIED_CLT_INPUTS.filter((k) => !unverifiedList.includes(k));

    perGrade[grade] = {
      document: tds.document ?? null,
      revision: tds.revision ?? null,
      date: tds.date ?? null,
      resinSystem: tds.resinSystem ?? null,
      cureTempC: tds.cureTempC ?? null,
      fiberVolumeFraction: vf,
      lotAverageOnly: Boolean(tds.lotAverageOnly),
      fiberModulusGPa: ef / 1e9,
      fiberTensileStrengthMPa: sf / 1e6,
      fiberDensityGcm3: rhoF / 1000,
      compositeE1GPa: e1 / 1e9,
      compositeXtMPa: xt / 1e6,
      compositeXcMPa: xc / 1e6,
      compositeYtMPa: yt / 1e6,
      compositeInPlaneShearMPa: s12 / 1e6,
      romEstimateGPa: romEstimatePa / 1e9,
      romRatio,
      romConsistentWithin5Pct: Math.abs(romRatio - 1) <= 0.05,
      unverifiedCltInputsFlagged: missingUnverifiedFlags.length === 0,
      missingUnverifiedFlags,
      allowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
    };
  }

  const fiberModulusMonotonic =
    perGrade.T300.fiberModulusGPa <= perGrade.T700S.fiberModulusGPa
    && perGrade.T700S.fiberModulusGPa < perGrade.T800H.fiberModulusGPa
    && perGrade.T800H.fiberModulusGPa < perGrade.M40J.fiberModulusGPa;

  const resin2592CompositeE1Monotonic =
    perGrade.T700S.compositeE1GPa < perGrade.T800H.compositeE1GPa
    && perGrade.T800H.compositeE1GPa < perGrade.M40J.compositeE1GPa;

  const t300VsT700SResinDifference =
    perGrade.T300.resinSystem !== perGrade.T700S.resinSystem
    && perGrade.T300.compositeE1GPa > perGrade.T700S.compositeE1GPa;

  const standardIntermediateFiberStrengthMonotonic =
    perGrade.T300.fiberTensileStrengthMPa < perGrade.T700S.fiberTensileStrengthMPa
    && perGrade.T700S.fiberTensileStrengthMPa < perGrade.T800H.fiberTensileStrengthMPa;

  const standardIntermediateCompositeXtMonotonic =
    perGrade.T300.compositeXtMPa < perGrade.T700S.compositeXtMPa
    && perGrade.T700S.compositeXtMPa < perGrade.T800H.compositeXtMPa;

  const m40jHighModulusStrengthTradeoff =
    perGrade.M40J.fiberModulusGPa > perGrade.T800H.fiberModulusGPa
    && perGrade.M40J.compositeE1GPa > perGrade.T800H.compositeE1GPa
    && perGrade.M40J.compositeXtMPa < perGrade.T800H.compositeXtMPa;

  if (t300VsT700SResinDifference) {
    findings.push({
      code: 'TORAY_RESIN_SYSTEM_DIFFERENCE_T300_VS_T700S',
      severity: 'INFO',
      evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
      summary:
        `T300 composite E1 (${perGrade.T300.compositeE1GPa} GPa, ${perGrade.T300.resinSystem}) exceeds `
        + `T700S (${perGrade.T700S.compositeE1GPa} GPa, ${perGrade.T700S.resinSystem}) despite equal `
        + `230 GPa fiber modulus due to different Toray datasheet resin systems.`,
    });
  }

  return {
    evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
    allowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
    canonicalGrades: [...CANONICAL_TORAY_GRADES],
    aliasesRecognized: { ...TORAY_GRADE_ALIASES },
    perGrade,
    monotonicity: {
      fiberModulusOrder: ['T300', 'T700S', 'T800H', 'M40J'],
      fiberModulusMonotonic,
      resin2592CompositeE1Order: ['T700S', 'T800H', 'M40J'],
      resin2592CompositeE1Monotonic,
      t300VsT700SResinDifference,
      standardIntermediateFiberStrengthMonotonic,
      standardIntermediateCompositeXtMonotonic,
      m40jHighModulusStrengthTradeoff,
      allRomConsistentWithin5Pct: Object.values(perGrade).every((g) => g.romConsistentWithin5Pct),
      allLotAverageOnly: Object.values(perGrade).every((g) => g.lotAverageOnly),
      allUnverifiedCltInputsFlagged: Object.values(perGrade).every((g) => g.unverifiedCltInputsFlagged),
    },
    findings,
  };
}

/**
 * Reconcile Economical / Premium / Pro tier configurations against Toray datasheets.
 */
export function reconcileTierConfigs(tiers, datasheets) {
  const expectedTierOrder = ['economical', 'premium', 'pro'];
  const tierSummary = {};

  for (const tierName of expectedTierOrder) {
    const grades = tiers?.[tierName];
    if (!Array.isArray(grades) || grades.length === 0) {
      throw new LaminateError('INVALID_TIER_CONFIG', `Tier "${tierName}" must define a non-empty grade array`);
    }
    const normalizedGrades = grades.map((g) => normalizeTorayGradeId(g).canonical);
    const maxFiberModulusGPa = Math.max(...normalizedGrades.map((g) => datasheets[g].fiber.tensileModulusPa / 1e9));
    const maxCompositeE1GPa = Math.max(...normalizedGrades.map((g) => datasheets[g].composite.E1Pa / 1e9));
    const resin2592Grades = normalizedGrades.filter((g) => datasheets[g].resinSystem === '#2592 epoxy');
    const maxResin2592CompositeE1GPa = resin2592Grades.length
      ? Math.max(...resin2592Grades.map((g) => datasheets[g].composite.E1Pa / 1e9))
      : null;

    tierSummary[tierName] = {
      grades: normalizedGrades,
      maxFiberModulusGPa,
      maxCompositeE1GPa,
      maxResin2592CompositeE1GPa,
    };
  }

  const fiberModulusCeilingStrictlyIncreases =
    tierSummary.economical.maxFiberModulusGPa < tierSummary.premium.maxFiberModulusGPa
    && tierSummary.premium.maxFiberModulusGPa < tierSummary.pro.maxFiberModulusGPa;

  const compositeE1CeilingStrictlyIncreases =
    tierSummary.economical.maxCompositeE1GPa < tierSummary.premium.maxCompositeE1GPa
    && tierSummary.premium.maxCompositeE1GPa < tierSummary.pro.maxCompositeE1GPa;

  const resin2592E1CeilingStrictlyIncreases =
    tierSummary.economical.maxResin2592CompositeE1GPa < tierSummary.premium.maxResin2592CompositeE1GPa
    && tierSummary.premium.maxResin2592CompositeE1GPa < tierSummary.pro.maxResin2592CompositeE1GPa;

  return {
    evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
    tierOrder: expectedTierOrder,
    tiers: tierSummary,
    monotonicity: {
      fiberModulusCeilingStrictlyIncreases,
      compositeE1CeilingStrictlyIncreases,
      resin2592E1CeilingStrictlyIncreases,
    },
  };
}

/**
 * Reconcile a Rev-1 ply material spec (thickness, FAW, cured areal weight)
 * against constituent densities and void-free prepreg geometry.
 */
export function reconcilePlySpec(specId, spec, {
  mappedTorayGrade,
  fiberDensityGcm3,
  referenceResinDensityGcm3 = DEFAULT_REFERENCE_RESIN_DENSITY_GCM3,
  tdsReferenceVf = 0.60,
} = {}) {
  if (!spec || typeof spec !== 'object') {
    throw new LaminateError('INVALID_PLY_SPEC', `Invalid ply spec for ${specId}`);
  }
  const { thicknessMm, fawGsm, curedGsm = null, nominal = false } = spec;
  if (!isFiniteNumber(thicknessMm) || thicknessMm <= 0) {
    throw new LaminateError('INVALID_PLY_SPEC', `${specId}: thicknessMm must be > 0`);
  }
  if (!isFiniteNumber(fawGsm) || fawGsm <= 0) {
    throw new LaminateError('INVALID_PLY_SPEC', `${specId}: fawGsm must be > 0`);
  }
  if (!isFiniteNumber(fiberDensityGcm3) || fiberDensityGcm3 <= 0) {
    throw new LaminateError('INVALID_PLY_SPEC', `${specId}: fiberDensityGcm3 must be > 0`);
  }

  const fiberThicknessMm = fawGsm / (fiberDensityGcm3 * 1000);
  const impliedVf = fiberThicknessMm / thicknessMm;
  const vfInPhysicalBounds = impliedVf > 0 && impliedVf < 1;
  const vfInStructuralTargetRange = impliedVf >= 0.45 && impliedVf <= 0.65;

  let resinMassPct = null;
  let impliedCuredDensityGcm3 = null;
  let derivedVoidFreeCptMm = null;
  let derivedVoidFreeVf = null;
  let thicknessRatioSuppliedToDerived = null;
  let curedDensityAboveResin = null;

  if (curedGsm !== null) {
    if (!isFiniteNumber(curedGsm) || curedGsm <= fawGsm) {
      throw new LaminateError('INVALID_PLY_SPEC', `${specId}: curedGsm must exceed fawGsm`);
    }
    const resinGsm = curedGsm - fawGsm;
    resinMassPct = (resinGsm / curedGsm) * 100;
    impliedCuredDensityGcm3 = curedGsm / (thicknessMm * 1000);
    const resinThicknessMm = resinGsm / (referenceResinDensityGcm3 * 1000);
    derivedVoidFreeCptMm = fiberThicknessMm + resinThicknessMm;
    derivedVoidFreeVf = fiberThicknessMm / derivedVoidFreeCptMm;
    thicknessRatioSuppliedToDerived = thicknessMm / derivedVoidFreeCptMm;
    curedDensityAboveResin = impliedCuredDensityGcm3 >= referenceResinDensityGcm3;
  }

  const discrepancies = [];
  if (nominal || curedGsm === null) {
    discrepancies.push({
      code: 'NOMINAL_PLY_MISSING_CURED_AREAL_MASS',
      status: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      detail: `${specId} is marked nominal=${Boolean(nominal)} without curedGsm; cured density and resin content cannot be verified.`,
    });
  }
  if (!vfInStructuralTargetRange) {
    discrepancies.push({
      code: 'REV1_IMPLIED_VF_OUTSIDE_STRUCTURAL_BAND',
      status: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      detail:
        `${specId} supplied thickness ${thicknessMm} mm at ${fawGsm} g/m^2 FAW implies `
        + `Vf=${(impliedVf * 100).toFixed(2)}% (vs ${(tdsReferenceVf * 100).toFixed(0)}% Toray TDS basis).`,
    });
  }
  if (curedDensityAboveResin === false) {
    discrepancies.push({
      code: 'REV1_SUPPLIED_CPT_VS_DERIVED_DENSITY_DISCREPANCY',
      status: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      detail:
        `${specId} supplied CPT ${thicknessMm} mm vs curedGsm ${curedGsm} g/m^2 implies `
        + `density ${impliedCuredDensityGcm3.toFixed(3)} g/cm^3 < reference resin density `
        + `${referenceResinDensityGcm3.toFixed(2)} g/cm^3 (void-free derived CPT is `
        + `${derivedVoidFreeCptMm.toFixed(4)} mm; ratio ${thicknessRatioSuppliedToDerived.toFixed(3)}x).`,
    });
  }
  if (/T800S/i.test(specId) && mappedTorayGrade === 'T800H') {
    discrepancies.push({
      code: 'GRADE_DESIGNATION_GAP_T800S_VS_T800H',
      status: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      detail:
        `Rev-1 ply spec "${specId}" names T800S whereas supplied Toray technical datasheet is T800H; `
        + `requires supplier prepreg COA / datasheet reconciliation before coupon qualification.`,
    });
  }

  return {
    specId,
    mappedTorayGrade,
    nominal: Boolean(nominal),
    supplied: { thicknessMm, fawGsm, curedGsm },
    derived: {
      fiberDensityGcm3,
      referenceResinDensityGcm3,
      fiberThicknessMm,
      impliedVf,
      resinMassPct,
      impliedCuredDensityGcm3,
      derivedVoidFreeCptMm,
      derivedVoidFreeVf,
      thicknessRatioSuppliedToDerived,
    },
    checks: {
      vfInPhysicalBounds,
      vfInStructuralTargetRange,
      curedDensityAboveResin,
    },
    evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
    allowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
    discrepancies,
  };
}

/**
 * Reconcile all Rev-1 frame & fork zones using the VAOS CLT engine, plus
 * a grade-sweep monotonicity check on the symmetric baseline DT zone.
 */
export function reconcileRev1Zones({
  zones,
  plyMaterials,
  datasheets,
  screeningTransverseOverrides = { E2Pa: 10e9, G12Pa: 5e9, nu12: 0.3 },
}) {
  const gradeForSpec = (specId) => {
    if (/T700S/i.test(specId)) return 'T700S';
    if (/T800[SH]/i.test(specId)) return 'T800H';
    if (/T300/i.test(specId)) return 'T300';
    if (/M40J|MJ40/i.test(specId)) return 'M40J';
    throw new LaminateError('UNMAPPED_PLY_SPEC', `Cannot map Rev-1 spec "${specId}" to a Toray grade`);
  };

  const plySpecs = {};
  for (const [specId, spec] of Object.entries(plyMaterials)) {
    const mappedTorayGrade = gradeForSpec(specId);
    const tds = datasheets[mappedTorayGrade];
    plySpecs[specId] = reconcilePlySpec(specId, spec, {
      mappedTorayGrade,
      fiberDensityGcm3: tds.fiber.densityKgM3 / 1000,
      tdsReferenceVf: tds.fiberVolumeFraction,
    });
  }

  const zoneResults = {};
  for (const [zoneId, zoneDef] of Object.entries(zones)) {
    const wovenSet = new Set(zoneDef.wovenPlies || []);
    const baseGrade = gradeForSpec(zoneDef.defaultSpec);
    const baseTds = datasheets[baseGrade];

    const rawPlies = zoneDef.anglesDeg.map((angleDeg, idx) => {
      const woven = wovenSet.has(idx);
      const specId = woven ? 'WOV-T800S-TW200' : zoneDef.defaultSpec;
      const spec = plyMaterials[specId];
      const grade = gradeForSpec(specId);
      const tds = datasheets[grade];
      return {
        E1: tds.composite.E1Pa,
        E2: screeningTransverseOverrides.E2Pa,
        G12: screeningTransverseOverrides.G12Pa,
        nu12: screeningTransverseOverrides.nu12,
        thickness: spec.thicknessMm * 1e-3,
        angleDeg,
        materialId: specId,
      };
    });

    const clt = analyzeLaminate({
      units: { length: 'm', stress: 'Pa' },
      plies: rawPlies,
      loads: { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 },
    });

    const invariants = checkAbdInvariants(clt, rawPlies);

    zoneResults[zoneId] = {
      zoneId,
      label: zoneDef.label,
      component: zoneDef.component,
      defaultSpec: zoneDef.defaultSpec,
      mappedTorayGrade: baseGrade,
      mappedTdsDocument: baseTds.document,
      plyCount: rawPlies.length,
      wovenPlyIndices: [...wovenSet],
      totalThicknessMm: clt.totalThickness * 1e3,
      stiffnessSummary: {
        A11_NPerM: clt.A[0][0],
        A22_NPerM: clt.A[1][1],
        A66_NPerM: clt.A[2][2],
        D11_Nm: clt.D[0][0],
        D22_Nm: clt.D[1][1],
        D66_Nm: clt.D[2][2],
        reciprocalConditionEstimate: clt.reciprocalConditionEstimate,
      },
      invariants,
      evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
      allowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      gates: {
        physicalReleaseAuthorized: clt.physicalReleaseAuthorized,
        productionWriteAuthorized: clt.productionWriteAuthorized,
        complianceCertified: clt.complianceCertified,
        couponAllowablesVerified: false,
      },
    };
  }

  // Symmetric baseline DT grade sweep across all 4 Toray grades
  const dtZone = zones.DT;
  const dtSpec = plyMaterials[dtZone.defaultSpec];
  const gradeSweepDT = {};
  for (const grade of CANONICAL_TORAY_GRADES) {
    const tds = datasheets[grade];
    const plies = dtZone.anglesDeg.map((angleDeg) => ({
      E1: tds.composite.E1Pa,
      E2: screeningTransverseOverrides.E2Pa,
      G12: screeningTransverseOverrides.G12Pa,
      nu12: screeningTransverseOverrides.nu12,
      thickness: dtSpec.thicknessMm * 1e-3,
      angleDeg,
      materialId: grade,
    }));
    const clt = analyzeLaminate({
      units: { length: 'm', stress: 'Pa' },
      plies,
      loads: { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 },
    });
    gradeSweepDT[grade] = {
      compositeE1GPa: tds.composite.E1Pa / 1e9,
      A11_NPerM: clt.A[0][0],
      D11_Nm: clt.D[0][0],
      invariantsPassed: checkAbdInvariants(clt, plies).allInvariantsPassed,
    };
  }

  const dtSweepMonotonicByCompositeE1 =
    gradeSweepDT.T700S.A11_NPerM < gradeSweepDT.T300.A11_NPerM
    && gradeSweepDT.T300.A11_NPerM < gradeSweepDT.T800H.A11_NPerM
    && gradeSweepDT.T800H.A11_NPerM < gradeSweepDT.M40J.A11_NPerM
    && gradeSweepDT.T700S.D11_Nm < gradeSweepDT.T300.D11_Nm
    && gradeSweepDT.T300.D11_Nm < gradeSweepDT.T800H.D11_Nm
    && gradeSweepDT.T800H.D11_Nm < gradeSweepDT.M40J.D11_Nm;

  return {
    evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
    allowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
    screeningTransverseOverrides: {
      ...screeningTransverseOverrides,
      status: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      note: 'Synthetic plane-stress screening transverse overrides; not physical coupon allowables.',
    },
    plySpecs,
    zones: zoneResults,
    gradeSweepDT: {
      orderByCompositeE1: ['T700S', 'T300', 'T800H', 'M40J'],
      monotonicByCompositeE1: dtSweepMonotonicByCompositeE1,
      grades: gradeSweepDT,
    },
  };
}

/**
 * Build a complete, deterministic reconciliation receipt for the supplied
 * Toray datasheets, tier configs, and Rev-1 ply schedules.
 */
export function buildTorayRev1ReconciliationReceipt({
  datasheets,
  tiers,
  plyMaterials,
  zones,
  governanceStatus = null,
  engineSha256 = null,
  moduleSha256 = null,
  screeningTransverseOverrides = { E2Pa: 10e9, G12Pa: 5e9, nu12: 0.3 },
}) {
  const torayAudit = reconcileTorayDatasheets(datasheets);
  const tierAudit = reconcileTierConfigs(tiers, datasheets);
  const rev1Audit = reconcileRev1Zones({
    zones,
    plyMaterials,
    datasheets,
    screeningTransverseOverrides,
  });

  const zoneList = Object.values(rev1Audit.zones);
  const symmetricZones = zoneList.filter((z) => z.invariants.layupSymmetric).map((z) => z.zoneId);
  const unsymmetricZones = zoneList.filter((z) => !z.invariants.layupSymmetric).map((z) => z.zoneId);
  const balancedZones = zoneList.filter((z) => z.invariants.layupBalanced).map((z) => z.zoneId);
  const unbalancedZones = zoneList.filter((z) => !z.invariants.layupBalanced).map((z) => z.zoneId);

  const openDiscrepancies = [
    ...Object.values(rev1Audit.plySpecs).flatMap((spec) =>
      spec.discrepancies.map((d) => ({ specId: spec.specId, ...d })),
    ),
  ];

  const allCltInvariantsPassed =
    zoneList.every((z) => z.invariants.allInvariantsPassed)
    && rev1Audit.gradeSweepDT.monotonicByCompositeE1
    && torayAudit.monotonicity.fiberModulusMonotonic
    && torayAudit.monotonicity.resin2592CompositeE1Monotonic
    && torayAudit.monotonicity.allRomConsistentWithin5Pct
    && tierAudit.monotonicity.fiberModulusCeilingStrictlyIncreases
    && tierAudit.monotonicity.compositeE1CeilingStrictlyIncreases;

  return {
    schema: 'vaos.composite-laminate.toray-rev1-reconciliation.v1',
    generatedBy: 'packages/composite-laminate/evidence/run-toray-rev1-reconciliation.mjs',
    evidenceClassification: {
      cltScreeningStatus: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
      couponAllowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      note:
        'Analytical ABD/CLT invariants and prepreg geometry reconciliations are CALCULATED_CLT_SCREENING only. '
        + 'All transverse moduli, prepreg CPT/FAW/RC values, and laminate allowables remain under '
        + 'UNVERIFIED_COUPON_ALLOWABLES_HOLD until physical coupon testing closes MATERIAL-01.',
    },
    engine: {
      name: 'vaos-composite-laminate',
      theory: 'classical-lamination-theory-plane-stress',
      laminateSha256Lf: engineSha256,
      reconciliationModuleSha256Lf: moduleSha256,
    },
    sourceGovernance: governanceStatus
      ? {
          materialGate: governanceStatus.materialGate ?? null,
          releaseState: governanceStatus.releaseState ?? null,
          gatesOpen: governanceStatus.gatesOpen ?? null,
        }
      : null,
    summary: {
      canonicalTorayGradesAudited: torayAudit.canonicalGrades.length,
      tiersAudited: tierAudit.tierOrder.length,
      rev1PlySpecsAudited: Object.keys(rev1Audit.plySpecs).length,
      rev1ZonesAudited: zoneList.length,
      symmetricZones,
      unsymmetricZones,
      balancedZones,
      unbalancedZones,
      allCltInvariantsPassed,
      openDiscrepancyCount: openDiscrepancies.length,
    },
    torayDatasheets: torayAudit,
    tierConfigs: tierAudit,
    rev1Reconciliation: rev1Audit,
    openDiscrepancies,
    bounds: {
      physicalReleaseAuthorized: false,
      productionWriteAuthorized: false,
      complianceCertified: false,
      productCertification: false,
      couponAllowablesVerified: false,
    },
    caveat:
      'Independent analytical CLT screening and dataset reconciliation only (CALCULATED_CLT_SCREENING). '
      + 'Physical coupon allowables are NOT verified (UNVERIFIED_COUPON_ALLOWABLES_HOLD). '
      + 'Not a product certification and not a production release.',
  };
}
