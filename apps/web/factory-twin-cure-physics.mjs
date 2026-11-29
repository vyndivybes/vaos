/**
 * Wave 1 — CFRP Thermochemical Cure Kinetics (Kamal-Sourour + DiBenedetto Tg)
 * and Prepreg Freezer Cumulative Out-Time / Tack-Life Engine.
 * Strictly scenario/physics simulation: requires vendor resin characterization (DSC)
 * and calibrated thermocouples before certifying real cure batches.
 */

const GAS_CONSTANT_R = 8.314462618; // J/(mol·K)

const AUTHORITY = Object.freeze({
  physicalFactoryVerified: false,
  productionWriteAuthorized: false,
  cureProcessCertified: false,
});

const hold = (reason) => Object.freeze({
  status: 'HOLD',
  reason,
  ...AUTHORITY,
});

/**
 * Representative aerospace/bicycle toughened epoxy prepreg kinetic reference
 * (illustrative Toray-class 120-135 °C cure epoxy; replace with DSC fit per lot).
 */
export const REFERENCE_EPOXY_SYSTEMS = Object.freeze({
  'TORAY_REF_125C_EPOXY': Object.freeze({
    id: 'TORAY_REF_125C_EPOXY',
    label: 'Reference 125 °C Toughened Carbon Prepreg Epoxy (Illustrative)',
    a1PerSec: 1.45e5,
    ea1JPerMol: 62500,
    a2PerSec: 8.2e5,
    ea2JPerMol: 56800,
    m: 0.55,
    n: 1.45,
    tg0C: -4,
    tgInfC: 142,
    diBenedettoLambda: 0.44,
    totalReactionEnthalpyJPerKg: 460000,
    resinMassFraction: 0.36,
    throughThicknessK: 0.55,
    cpCompositeJPerKgK: 1120,
    maxRampCPerMin: 3.0,
    minTargetDegreeOfCure: 0.95,
    minCompactionBar: 4.0,
    maxExothermC: 148,
    maxOutHoursAt22C: 240,
    freezerShelfDaysAtMinus18C: 365,
    outTimeActivationEnergyJPerMol: 58000,
  }),
});

function kamalSourourRate(alpha, tempC, sys) {
  const clamped = Math.min(0.999999, Math.max(1e-6, alpha));
  const tempK = tempC + 273.15;
  if (tempK <= 150) return 0;
  const k1 = sys.a1PerSec * Math.exp(-sys.ea1JPerMol / (GAS_CONSTANT_R * tempK));
  const k2 = sys.a2PerSec * Math.exp(-sys.ea2JPerMol / (GAS_CONSTANT_R * tempK));
  return (k1 + k2 * Math.pow(clamped, sys.m)) * Math.pow(1 - clamped, sys.n);
}

export function computeGlassTransitionC(alpha, sys = REFERENCE_EPOXY_SYSTEMS.TORAY_REF_125C_EPOXY) {
  const a = Math.min(1, Math.max(0, alpha));
  const lam = sys.diBenedettoLambda;
  const denom = 1 - (1 - lam) * a;
  if (denom <= 0) return sys.tgInfC;
  return Number((sys.tg0C + (lam * a * (sys.tgInfC - sys.tg0C)) / denom).toFixed(2));
}

/**
 * Default 4-segment autoclave cycle (minutes, chamber °C, pressure bar).
 */
export const DEFAULT_CURE_SEGMENTS = Object.freeze([
  Object.freeze({ name: 'Vacuum & bag check', durationMinutes: 15, startTempC: 24, endTempC: 24, pressureBar: 1.0 }),
  Object.freeze({ name: 'Controlled ramp to intermediate dwell', durationMinutes: 35, startTempC: 24, endTempC: 85, pressureBar: 4.5 }),
  Object.freeze({ name: 'Intermediate resin flow dwell', durationMinutes: 25, startTempC: 85, endTempC: 85, pressureBar: 5.5 }),
  Object.freeze({ name: 'Ramp to cure dwell', durationMinutes: 20, startTempC: 85, endTempC: 128, pressureBar: 5.5 }),
  Object.freeze({ name: 'Primary crosslink dwell', durationMinutes: 65, startTempC: 128, endTempC: 128, pressureBar: 5.5 }),
  Object.freeze({ name: 'Controlled cooldown under compaction', durationMinutes: 30, startTempC: 128, endTempC: 45, pressureBar: 5.0 }),
]);

export function simulateCfrpCureCycle(options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) return hold('INVALID_CURE_OPTIONS');

  const systemId = options.systemId ?? 'TORAY_REF_125C_EPOXY';
  const sys = REFERENCE_EPOXY_SYSTEMS[systemId];
  if (!sys) return hold('UNKNOWN_RESIN_SYSTEM');

  const segments = options.segments ?? DEFAULT_CURE_SEGMENTS;
  if (!Array.isArray(segments) || segments.length === 0 || segments.length > 16) {
    return hold('INVALID_CURE_SEGMENTS');
  }

  const layupThicknessMm = options.layupThicknessMm ?? 3.2;
  const heatTransferCoeffWPerM2K = options.heatTransferCoeffWPerM2K ?? 48;
  const initialAlpha = options.initialAlpha ?? 0.005;

  if (
    typeof layupThicknessMm !== 'number' || !Number.isFinite(layupThicknessMm) || layupThicknessMm < 0.4 || layupThicknessMm > 40 ||
    typeof heatTransferCoeffWPerM2K !== 'number' || !Number.isFinite(heatTransferCoeffWPerM2K) || heatTransferCoeffWPerM2K < 2 || heatTransferCoeffWPerM2K > 1000 ||
    typeof initialAlpha !== 'number' || !Number.isFinite(initialAlpha) || initialAlpha < 0 || initialAlpha >= 0.5
  ) {
    return hold('INVALID_LAMINATE_THERMAL_BOUNDS');
  }

  for (const seg of segments) {
    if (
      !seg || typeof seg.name !== 'string' || !seg.name.trim() ||
      typeof seg.durationMinutes !== 'number' || !Number.isFinite(seg.durationMinutes) || seg.durationMinutes <= 0 || seg.durationMinutes > 600 ||
      typeof seg.startTempC !== 'number' || !Number.isFinite(seg.startTempC) || seg.startTempC < -20 || seg.startTempC > 300 ||
      typeof seg.endTempC !== 'number' || !Number.isFinite(seg.endTempC) || seg.endTempC < -20 || seg.endTempC > 300 ||
      typeof seg.pressureBar !== 'number' || !Number.isFinite(seg.pressureBar) || seg.pressureBar < 0 || seg.pressureBar > 30
    ) {
      return hold('INVALID_SEGMENT_DEFINITION');
    }
  }

  const dtSec = 10; // 10-second RK4 integration step
  const densityKgM3 = 1560;
  const thicknessM = layupThicknessMm / 1000;
  const arealMassKgPerM2 = densityKgM3 * thicknessM;
  const specificHeatGenJPerKgComposite = sys.totalReactionEnthalpyJPerKg * sys.resinMassFraction;
  // Effective mid-plane heat transfer accounts for both boundary convection h and internal ply conduction L/(2*k_z)
  const hEffWPerM2K = 1 / (1 / heatTransferCoeffWPerM2K + thicknessM / (2 * sys.throughThicknessK));

  let alpha = initialAlpha;
  let partTempC = segments[0].startTempC;
  let elapsedMinutes = 0;
  let peakPartTempC = partTempC;
  let peakExothermDeltaC = 0;
  let maxRampRateCPerMin = 0;
  let minCureDwellPressureBar = Infinity;
  let vitrifiedAtMinute = null;

  const trace = [];
  for (const seg of segments) {
    const rampRate = Math.abs(seg.endTempC - seg.startTempC) / seg.durationMinutes;
    if (seg.endTempC > seg.startTempC && rampRate > maxRampRateCPerMin) {
      maxRampRateCPerMin = rampRate;
    }
    if (seg.startTempC >= 110 && seg.endTempC >= 110) {
      minCureDwellPressureBar = Math.min(minCureDwellPressureBar, seg.pressureBar);
    }

    const totalSec = Math.round(seg.durationMinutes * 60);
    for (let s = 0; s < totalSec; s += dtSec) {
      const frac = s / totalSec;
      const chamberTempC = seg.startTempC + (seg.endTempC - seg.startTempC) * frac;

      // Coupled RK4 step for degree of cure alpha(t) and lumped laminate core temperature T_part(t)
      const deriv = (a, tp) => {
        const dAlpha = kamalSourourRate(a, tp, sys);
        const qExothermWPerM2 = arealMassKgPerM2 * specificHeatGenJPerKgComposite * dAlpha;
        const qConvWPerM2 = 2 * hEffWPerM2K * (chamberTempC - tp);
        const dTemp = (qExothermWPerM2 + qConvWPerM2) / (arealMassKgPerM2 * sys.cpCompositeJPerKgK);
        return [dAlpha, dTemp];
      };

      const [k1a, k1t] = deriv(alpha, partTempC);
      const [k2a, k2t] = deriv(alpha + 0.5 * dtSec * k1a, partTempC + 0.5 * dtSec * k1t);
      const [k3a, k3t] = deriv(alpha + 0.5 * dtSec * k2a, partTempC + 0.5 * dtSec * k2t);
      const [k4a, k4t] = deriv(alpha + dtSec * k3a, partTempC + dtSec * k3t);

      alpha = Math.min(0.9999, Math.max(0, alpha + (dtSec / 6) * (k1a + 2 * k2a + 2 * k3a + k4a)));
      partTempC = partTempC + (dtSec / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
      elapsedMinutes += dtSec / 60;

      if (partTempC > peakPartTempC) peakPartTempC = partTempC;
      const exoDelta = partTempC - chamberTempC;
      if (exoDelta > peakExothermDeltaC) peakExothermDeltaC = exoDelta;

      const tgC = computeGlassTransitionC(alpha, sys);
      if (vitrifiedAtMinute === null && tgC >= partTempC && alpha > 0.5) {
        vitrifiedAtMinute = Number(elapsedMinutes.toFixed(1));
      }

      if (Math.round(elapsedMinutes * 6) % 18 === 0) {
        trace.push(Object.freeze({
          minute: Number(elapsedMinutes.toFixed(1)),
          phase: seg.name,
          chamberTempC: Number(chamberTempC.toFixed(1)),
          partTempC: Number(partTempC.toFixed(1)),
          pressureBar: seg.pressureBar,
          degreeOfCure: Number(alpha.toFixed(4)),
          tgC,
        }));
      }
    }
  }

  const finalTgC = computeGlassTransitionC(alpha, sys);
  const finalAlpha = Number(alpha.toFixed(4));
  const warnings = [];
  if (finalAlpha < sys.minTargetDegreeOfCure) {
    warnings.push(`UNDER_CURED: degree of cure ${(finalAlpha * 100).toFixed(1)}% < ${(sys.minTargetDegreeOfCure * 100).toFixed(1)}% target`);
  }
  if (peakPartTempC > sys.maxExothermC) {
    warnings.push(`EXOTHERM_OVERSHOOT: peak laminate temp ${peakPartTempC.toFixed(1)} °C exceeds ${sys.maxExothermC} °C limit`);
  }
  if (maxRampRateCPerMin > sys.maxRampCPerMin + 1e-6) {
    warnings.push(`RAMP_TOO_FAST: ${maxRampRateCPerMin.toFixed(2)} °C/min exceeds ${sys.maxRampCPerMin} °C/min`);
  }
  if (minCureDwellPressureBar < sys.minCompactionBar) {
    warnings.push(`LOW_COMPACTION_PRESSURE: ${minCureDwellPressureBar === Infinity ? 0 : minCureDwellPressureBar} bar < ${sys.minCompactionBar} bar`);
  }

  return Object.freeze({
    kind: 'CFRP_CURE_PHYSICS_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    resinSystem: sys.id,
    totalCycleMinutes: Number(elapsedMinutes.toFixed(1)),
    layupThicknessMm,
    finalDegreeOfCure: finalAlpha,
    finalDegreeOfCurePercent: Number((finalAlpha * 100).toFixed(2)),
    finalTgC,
    peakPartTempC: Number(peakPartTempC.toFixed(1)),
    peakExothermDeltaC: Number(peakExothermDeltaC.toFixed(2)),
    maxRampRateCPerMin: Number(maxRampRateCPerMin.toFixed(2)),
    vitrifiedAtMinute,
    windowPass: warnings.length === 0,
    warnings: Object.freeze(warnings),
    trace: Object.freeze(trace),
    provenance: 'KAMAL_SOUROUR_DIBENEDETTO_RK4_SCENARIO',
    caveat: 'Lumped thermochemical cure ODE using illustrative prepreg constants; fit DSC kinetics to actual Toray lot datasheets and verify thermocouple placement before QA release.',
  });
}

/**
 * Cumulative prepreg out-time & freezer shelf-life calculator using Arrhenius equivalence.
 */
export function evaluatePrepregOutTime({
  lotId,
  freezerDaysRemaining,
  exposures = [],
  systemId = 'TORAY_REF_125C_EPOXY',
} = {}) {
  const sys = REFERENCE_EPOXY_SYSTEMS[systemId];
  if (!sys || typeof lotId !== 'string' || !lotId.trim() || !Number.isFinite(freezerDaysRemaining) || !Array.isArray(exposures) || exposures.length > 500) {
    return hold('INVALID_OUT_TIME_INPUT');
  }

  const refTempK = 22 + 273.15;
  let equivalentHoursAt22C = 0;
  let rawHoursOut = 0;

  for (const exp of exposures) {
    if (
      !exp || typeof exp.hours !== 'number' || !Number.isFinite(exp.hours) || exp.hours < 0 || exp.hours > 2000 ||
      typeof exp.ambientTempC !== 'number' || !Number.isFinite(exp.ambientTempC) || exp.ambientTempC < -40 || exp.ambientTempC > 60
    ) {
      return hold('INVALID_EXPOSURE_LOG');
    }
    rawHoursOut += exp.hours;
    if (exp.ambientTempC <= -15) continue; // Frozen storage contributes negligible tack advancement
    const tempK = exp.ambientTempC + 273.15;
    const accel = Math.exp((sys.outTimeActivationEnergyJPerMol / GAS_CONSTANT_R) * (1 / refTempK - 1 / tempK));
    equivalentHoursAt22C += exp.hours * accel;
  }

  const remainingEquivalentHours = Math.max(0, sys.maxOutHoursAt22C - equivalentHoursAt22C);
  const freezerExpired = freezerDaysRemaining <= 0;
  const outTimeExpired = equivalentHoursAt22C >= sys.maxOutHoursAt22C;
  const disposition = freezerExpired || outTimeExpired
    ? 'QUARANTINE_HOLD'
    : remainingEquivalentHours < 24 || freezerDaysRemaining <= 7
      ? 'EXPIRING_SOON_REVIEW'
      : 'ELIGIBLE_IN_SCENARIO';

  return Object.freeze({
    kind: 'PREPREG_OUT_TIME_LEDGER_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    lotId: lotId.trim(),
    rawHoursOut: Number(rawHoursOut.toFixed(2)),
    equivalentHoursAt22C: Number(equivalentHoursAt22C.toFixed(2)),
    maxOutHoursAt22C: sys.maxOutHoursAt22C,
    remainingEquivalentHours: Number(remainingEquivalentHours.toFixed(2)),
    freezerDaysRemaining,
    freezerExpired,
    outTimeExpired,
    disposition,
    provenance: 'ARRHENIUS_EQUIVALENT_OUT_TIME_SCENARIO',
  });
}
