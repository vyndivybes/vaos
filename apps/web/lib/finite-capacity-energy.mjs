/**
 * VAOS Finite-Capacity Multi-Resource Scheduler & Machine-Bound Utility/Energy Demand Engine.
 *
 * Implements P1 #11 (deterministic finite-capacity constraint scheduling) and
 * P1 #14 (dynamic per-hour machine-bound electrical, compressed-air, HVAC/cleanroom
 * thermal, and dust-extraction demand modeling).
 *
 * Governance & Honesty:
 * - Scenario optimization model ONLY. NOT measured plant telemetry, NOT an MEP survey,
 *   NOT utility sizing authorization, and NOT production write authority.
 * - Always stamps `status: 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT'` and
 *   `measuredPlantData: false`.
 * - Enforces the canonical VAOS production envelope:
 *   300 monthly saleable target, 316 baseline gross starts, 330 hard planning ceiling.
 */

export const FINITE_CAPACITY_ENERGY_SCHEMA = 'VAOS_FINITE_CAPACITY_ENERGY_V1';

export const PRODUCTION_ENVELOPE = Object.freeze({
  monthlySaleableTarget: 300,
  baselineGrossStarts: 316,
  planningCeilingGrossStarts: 330,
  baselineYieldRate: 300 / 316,
});

export const PROVENANCE_STAMP = Object.freeze({
  status: 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT',
  measuredPlantData: false,
  calibratedToPlant: false,
  physicalFactoryVerified: false,
  sizingAuthorized: false,
  productionWriteAuthorized: false,
});

/**
 * Canonical VAOS stage sequence & baseline machine counts / cycle durations.
 * Aligned with `factory-twin-corrected-des-scenario.mjs` and `factory-command-v5-utility-model.mjs`.
 */
export const DEFAULT_STAGE_CONFIG = Object.freeze([
  Object.freeze({
    stage: 'COLD_STORAGE',
    machineCount: 1,
    batchSize: 1,
    setupMin: 0,
    processMin: 2,
    operatorsRequired: 0,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'PLY_CUTTING',
    machineCount: 1,
    batchSize: 1,
    setupMin: 0,
    processMin: 20,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'KITTING',
    machineCount: 1,
    batchSize: 1,
    setupMin: 0,
    processMin: 10,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'FRAME_LAYUP',
    machineCount: 4,
    batchSize: 1,
    setupMin: 0,
    processMin: 90,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'FORK_LAYUP',
    machineCount: 2,
    batchSize: 1,
    setupMin: 0,
    processMin: 45,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'FRAME_MOULDING',
    machineCount: 2,
    batchSize: 1,
    setupMin: 4,
    processMin: 42,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'FORK_MOULDING',
    machineCount: 1,
    batchSize: 1,
    setupMin: 2,
    processMin: 22,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'AUTOCLAVE',
    machineCount: 1,
    batchSize: 12,
    setupMin: 15,
    processMin: 150,
    operatorsRequired: 1,
    continuousCycleException: true,
    operatorOnlyDuringSetup: true,
  }),
  Object.freeze({
    stage: 'DEMOULDING',
    machineCount: 2,
    batchSize: 1,
    setupMin: 0,
    processMin: 6,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'MACHINING',
    machineCount: 1,
    batchSize: 1,
    setupMin: 2,
    processMin: 20,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'SURFACE_PREP',
    machineCount: 1,
    batchSize: 1,
    setupMin: 0,
    processMin: 10,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'PAINTING',
    machineCount: 1,
    batchSize: 8,
    setupMin: 16,
    processMin: 80,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'DRYING',
    machineCount: 1,
    batchSize: 8,
    setupMin: 0,
    processMin: 60,
    operatorsRequired: 0,
    continuousCycleException: true,
  }),
  Object.freeze({
    stage: 'ASSEMBLY',
    machineCount: 4,
    batchSize: 1,
    setupMin: 0,
    processMin: 85,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
  Object.freeze({
    stage: 'INSPECTION',
    machineCount: 1,
    batchSize: 1,
    setupMin: 0,
    processMin: 18,
    operatorsRequired: 1,
    continuousCycleException: false,
  }),
]);

/**
 * Scenario machine-bound utility load curves (NOT OEM-qualified / NOT measured plant ratings).
 * Each stage defines phase-weighted curves across:
 * - electricalKw: direct process machine electrical draw (kW)
 * - compressedAirCfm: pneumatic demand (CFM)
 * - hvacThermalKw: process thermal rejection / cleanroom HVAC load (kW thermal)
 * - dustExtractionKw: dust/fume extraction fan electrical draw (kW)
 * - dustExtractionCfm: dust/fume extraction airflow (CFM)
 *
 * `phases` splits the operation into fractional progress intervals [0..1] for dynamic
 * ramp/soak/cooldown modeling (especially critical for AUTOCLAVE and MOULDING presses).
 */
export const DEFAULT_UTILITY_CURVES = Object.freeze({
  compressorKwPerCfm: 0.22,
  hvacCop: 3.2,
  operatorSensibleThermalKw: 0.15,
  facilityBaseload: Object.freeze({
    coldRoomElectricalKw: 6.5,
    coldRoomThermalKw: 18.0,
    cleanroomHvacActiveThermalKw: 28.0,
    cleanroomHvacSetbackThermalKw: 10.0,
    controlsAndLightingActiveKw: 5.5,
    controlsAndLightingSetbackKw: 1.5,
  }),
  stages: Object.freeze({
    COLD_STORAGE: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 1.2, compressedAirCfm: 0, hvacThermalKw: 3.5, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    PLY_CUTTING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 12.0, compressedAirCfm: 8, hvacThermalKw: 6.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    KITTING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 1.5, compressedAirCfm: 0, hvacThermalKw: 2.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    FRAME_LAYUP: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 3.2, compressedAirCfm: 2, hvacThermalKw: 3.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    FORK_LAYUP: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 2.4, compressedAirCfm: 2, hvacThermalKw: 2.2, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    FRAME_MOULDING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 0.25, electricalKw: 34.0, compressedAirCfm: 22, hvacThermalKw: 12.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
        Object.freeze({ upTo: 0.85, electricalKw: 22.0, compressedAirCfm: 14, hvacThermalKw: 18.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
        Object.freeze({ upTo: 1.0, electricalKw: 10.0, compressedAirCfm: 18, hvacThermalKw: 24.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    FORK_MOULDING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 0.25, electricalKw: 24.0, compressedAirCfm: 16, hvacThermalKw: 8.5, dustExtractionKw: 0, dustExtractionCfm: 0 }),
        Object.freeze({ upTo: 0.85, electricalKw: 15.0, compressedAirCfm: 10, hvacThermalKw: 13.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
        Object.freeze({ upTo: 1.0, electricalKw: 7.0, compressedAirCfm: 12, hvacThermalKw: 16.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    AUTOCLAVE: Object.freeze({
      // Setup/load -> Heat-up ramp peak -> Cure soak -> Active chiller cooldown
      phases: Object.freeze([
        Object.freeze({ upTo: 0.10, electricalKw: 8.0, compressedAirCfm: 18, hvacThermalKw: 6.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
        Object.freeze({ upTo: 0.38, electricalKw: 108.0, compressedAirCfm: 28, hvacThermalKw: 18.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
        Object.freeze({ upTo: 0.82, electricalKw: 62.0, compressedAirCfm: 12, hvacThermalKw: 26.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
        Object.freeze({ upTo: 1.0, electricalKw: 18.0, compressedAirCfm: 10, hvacThermalKw: 48.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    DEMOULDING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 2.5, compressedAirCfm: 14, hvacThermalKw: 2.0, dustExtractionKw: 4.5, dustExtractionCfm: 650 }),
      ]),
    }),
    MACHINING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 0.15, electricalKw: 6.0, compressedAirCfm: 8, hvacThermalKw: 3.0, dustExtractionKw: 7.5, dustExtractionCfm: 1100 }),
        Object.freeze({ upTo: 1.0, electricalKw: 26.0, compressedAirCfm: 18, hvacThermalKw: 11.0, dustExtractionKw: 11.5, dustExtractionCfm: 1600 }),
      ]),
    }),
    SURFACE_PREP: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 3.0, compressedAirCfm: 16, hvacThermalKw: 2.5, dustExtractionKw: 9.0, dustExtractionCfm: 1400 }),
      ]),
    }),
    PAINTING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 0.20, electricalKw: 8.0, compressedAirCfm: 10, hvacThermalKw: 12.0, dustExtractionKw: 6.5, dustExtractionCfm: 1200 }),
        Object.freeze({ upTo: 1.0, electricalKw: 14.0, compressedAirCfm: 34, hvacThermalKw: 22.0, dustExtractionKw: 12.0, dustExtractionCfm: 2400 }),
      ]),
    }),
    DRYING: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 0.30, electricalKw: 32.0, compressedAirCfm: 0, hvacThermalKw: 18.0, dustExtractionKw: 3.0, dustExtractionCfm: 500 }),
        Object.freeze({ upTo: 1.0, electricalKw: 20.0, compressedAirCfm: 0, hvacThermalKw: 14.0, dustExtractionKw: 2.5, dustExtractionCfm: 400 }),
      ]),
    }),
    ASSEMBLY: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 2.0, compressedAirCfm: 4, hvacThermalKw: 1.5, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
    INSPECTION: Object.freeze({
      phases: Object.freeze([
        Object.freeze({ upTo: 1.0, electricalKw: 4.5, compressedAirCfm: 0, hvacThermalKw: 2.0, dustExtractionKw: 0, dustExtractionCfm: 0 }),
      ]),
    }),
  }),
});

const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MINUTES_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR;

const round = (value, decimals = 3) => {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

const isPositiveInt = (n) => Number.isSafeInteger(n) && n > 0;
const isNonNegInt = (n) => Number.isSafeInteger(n) && n >= 0;

/**
 * Validates requested monthly gross starts against the canonical VAOS production envelope
 * (300 saleable target, 316 baseline gross starts, 330 hard planning ceiling).
 */
export function validateProductionEnvelope(
  requestedGrossStarts = PRODUCTION_ENVELOPE.baselineGrossStarts,
  { ceilingPolicy = 'REJECT' } = {},
) {
  if (!isNonNegInt(requestedGrossStarts)) {
    return {
      ...PROVENANCE_STAMP,
      valid: false,
      envelopeViolation: true,
      reason: 'INVALID_GROSS_STARTS_INTEGER',
      requestedGrossStarts,
      effectiveGrossStarts: 0,
      clampedToCeiling: false,
      envelope: PRODUCTION_ENVELOPE,
    };
  }

  if (requestedGrossStarts > PRODUCTION_ENVELOPE.planningCeilingGrossStarts) {
    if (ceilingPolicy === 'CLAMP') {
      return {
        ...PROVENANCE_STAMP,
        valid: true,
        envelopeViolation: false,
        reason: 'CLAMPED_TO_PLANNING_CEILING_330',
        requestedGrossStarts,
        effectiveGrossStarts: PRODUCTION_ENVELOPE.planningCeilingGrossStarts,
        clampedToCeiling: true,
        ceilingClampedDelta: requestedGrossStarts - PRODUCTION_ENVELOPE.planningCeilingGrossStarts,
        envelope: PRODUCTION_ENVELOPE,
      };
    }
    return {
      ...PROVENANCE_STAMP,
      valid: false,
      envelopeViolation: true,
      reason: 'EXCEEDS_PLANNING_CEILING_330',
      requestedGrossStarts,
      effectiveGrossStarts: 0,
      clampedToCeiling: false,
      ceilingExcess: requestedGrossStarts - PRODUCTION_ENVELOPE.planningCeilingGrossStarts,
      envelope: PRODUCTION_ENVELOPE,
    };
  }

  return {
    ...PROVENANCE_STAMP,
    valid: true,
    envelopeViolation: false,
    reason: 'WITHIN_PLANNING_ENVELOPE',
    requestedGrossStarts,
    effectiveGrossStarts: requestedGrossStarts,
    clampedToCeiling: false,
    envelope: PRODUCTION_ENVELOPE,
  };
}

/**
 * Build minute-resolution shift calendar mask for the planning horizon.
 * Returns a Uint8Array of length `totalMinutes` where 1 = active shift minute, 0 = off-shift.
 */
function buildShiftMask({ workingDays, shiftsPerDay, shiftHours, shiftStartHour }) {
  const totalHours = workingDays * HOURS_PER_DAY;
  const totalMinutes = totalHours * MINUTES_PER_HOUR;
  const mask = new Uint8Array(totalMinutes);
  const shiftDurationMin = Math.round(shiftHours * MINUTES_PER_HOUR);

  for (let day = 0; day < workingDays; day += 1) {
    const dayStartMin = day * MINUTES_PER_DAY;
    for (let s = 0; s < shiftsPerDay; s += 1) {
      const startMin = dayStartMin + Math.round((shiftStartHour + s * shiftHours) * MINUTES_PER_HOUR);
      const endMin = Math.min(dayStartMin + MINUTES_PER_DAY, startMin + shiftDurationMin);
      for (let m = startMin; m < endMin; m += 1) {
        mask[m] = 1;
      }
    }
  }
  return { mask, totalHours, totalMinutes };
}

/**
 * Normalize prepreg cold-room lots for deterministic FEFO (First-Expired, First-Out) allocation.
 */
function normalizePrepregLots(prepregLots, totalHours, defaultOutTimeLimitHours) {
  const source = Array.isArray(prepregLots) && prepregLots.length > 0
    ? prepregLots
    : [
        {
          lotId: 'PREPREG-LOT-01',
          availableAtHour: 0,
          quantityKits: 180,
          freezerExpiryHour: Math.max(360, Math.floor(totalHours * 0.65)),
          outTimeLimitHours: defaultOutTimeLimitHours,
        },
        {
          lotId: 'PREPREG-LOT-02',
          availableAtHour: Math.floor(totalHours * 0.4),
          quantityKits: 180,
          freezerExpiryHour: totalHours + 240,
          outTimeLimitHours: defaultOutTimeLimitHours,
        },
      ];

  return source
    .map((lot, idx) => ({
      lotId: String(lot.lotId ?? `PREPREG-LOT-${idx + 1}`),
      availableAtHour: Number.isFinite(lot.availableAtHour) ? Math.max(0, lot.availableAtHour) : 0,
      quantityKits: isNonNegInt(lot.quantityKits) ? lot.quantityKits : 0,
      remainingKits: isNonNegInt(lot.quantityKits) ? lot.quantityKits : 0,
      consumedKits: 0,
      freezerExpiryHour: Number.isFinite(lot.freezerExpiryHour) ? lot.freezerExpiryHour : totalHours + 240,
      outTimeLimitHours: Number.isFinite(lot.outTimeLimitHours) && lot.outTimeLimitHours > 0
        ? lot.outTimeLimitHours
        : defaultOutTimeLimitHours,
    }))
    .sort((a, b) => a.freezerExpiryHour - b.freezerExpiryHour || a.availableAtHour - b.availableAtHour || a.lotId.localeCompare(b.lotId));
}

/**
 * Allocate 1 prepreg kit from cold storage at or after `earliestMin` using deterministic FEFO.
 */
function allocatePrepregLot(lots, earliestMin, totalMinutes) {
  let best = null;
  let bestStartMin = Infinity;

  for (const lot of lots) {
    if (lot.remainingKits <= 0) continue;
    const lotAvailMin = Math.ceil(lot.availableAtHour * MINUTES_PER_HOUR);
    const lotExpiryMin = Math.floor(lot.freezerExpiryHour * MINUTES_PER_HOUR);
    const candidateStart = Math.max(earliestMin, lotAvailMin);
    if (candidateStart >= lotExpiryMin || candidateStart >= totalMinutes) continue;
    // Prefer FEFO among lots available at candidateStart, or earliest available lot if waiting
    if (
      best === null ||
      candidateStart < bestStartMin ||
      (candidateStart === bestStartMin && lot.freezerExpiryHour < best.freezerExpiryHour)
    ) {
      best = lot;
      bestStartMin = candidateStart;
    }
  }

  if (!best) return null;
  best.remainingKits -= 1;
  best.consumedKits += 1;
  return {
    lotId: best.lotId,
    availableMin: bestStartMin,
    freezerExpiryHour: best.freezerExpiryHour,
    outTimeLimitMin: Math.round(best.outTimeLimitHours * MINUTES_PER_HOUR),
  };
}

/**
 * Find the earliest contiguous slot `[start, start + duration)` where:
 * - One machine instance in `machineBusyList` is completely free.
 * - During labor-active minutes, `shiftMask[m] === 1` and `laborUsed[m] + operatorsRequired <= shiftLaborHeadcount`.
 * - For non-continuous machines, all minutes `[start, start + duration)` must fall inside active shift minutes.
 * - For continuous-cycle machines (e.g. AUTOCLAVE, DRYING), the start (and setup window) must be inside active shift,
 *   while cure/dry soak may complete past shift boundary within the planning horizon.
 */
function findEarliestSlot({
  earliestMin,
  durationMin,
  setupMin,
  operatorsRequired,
  operatorOnlyDuringSetup,
  continuousCycleException,
  machineBusyList,
  laborUsed,
  shiftMask,
  shiftLaborHeadcount,
  totalMinutes,
}) {
  if (durationMin <= 0) {
    return { machineIndex: 0, startMin: earliestMin, endMin: earliestMin };
  }
  const laborWindowEndOffset = operatorOnlyDuringSetup && setupMin > 0 ? setupMin : durationMin;
  const maxStart = totalMinutes - durationMin;

  for (let start = Math.max(0, Math.floor(earliestMin)); start <= maxStart; start += 1) {
    if (shiftMask[start] !== 1) continue;

    // Check shift & labor feasibility first (shared across all machine instances)
    let shiftAndLaborOk = true;
    for (let offset = 0; offset < durationMin; offset += 1) {
      const m = start + offset;
      const needsShift = !continuousCycleException || offset < laborWindowEndOffset;
      if (needsShift && shiftMask[m] !== 1) {
        shiftAndLaborOk = false;
        break;
      }
      if (operatorsRequired > 0 && offset < laborWindowEndOffset) {
        if (laborUsed[m] + operatorsRequired > shiftLaborHeadcount) {
          shiftAndLaborOk = false;
          break;
        }
      }
    }
    if (!shiftAndLaborOk) continue;

    // Pick first available machine instance deterministically
    for (let idx = 0; idx < machineBusyList.length; idx += 1) {
      const busy = machineBusyList[idx];
      let machineFree = true;
      for (let offset = 0; offset < durationMin; offset += 1) {
        if (busy[start + offset] !== 0) {
          machineFree = false;
          break;
        }
      }
      if (machineFree) {
        return { machineIndex: idx, startMin: start, endMin: start + durationMin };
      }
    }
  }
  return null;
}

function reserveSlot({
  slot,
  setupMin,
  operatorsRequired,
  operatorOnlyDuringSetup,
  machineBusyList,
  laborUsed,
}) {
  const busy = machineBusyList[slot.machineIndex];
  const durationMin = slot.endMin - slot.startMin;
  const laborWindowEndOffset = operatorOnlyDuringSetup && setupMin > 0 ? setupMin : durationMin;
  for (let offset = 0; offset < durationMin; offset += 1) {
    const m = slot.startMin + offset;
    busy[m] = 1;
    if (operatorsRequired > 0 && offset < laborWindowEndOffset) {
      laborUsed[m] += operatorsRequired;
    }
  }
}

/**
 * Deterministic finite-capacity multi-resource constraint scheduler.
 *
 * Enforces:
 * 1. Canonical VAOS envelope (300 target / 316 baseline / 330 hard planning ceiling).
 * 2. Autoclave batch capacity (`autoclaveBatchCapacity`, default 12).
 * 3. Shift labor headcount (`shiftLaborHeadcount`, default 16).
 * 4. Prepreg cold-room inventory availability (FEFO) & out-time shelf-life constraint.
 */
export function scheduleFiniteCapacityProduction(config = {}) {
  const {
    requestedGrossStarts = PRODUCTION_ENVELOPE.baselineGrossStarts,
    ceilingPolicy = 'REJECT',
    workingDays = 22,
    shiftsPerDay = 1,
    shiftHours = 9,
    shiftStartHour = 8,
    shiftLaborHeadcount = 16,
    autoclaveBatchCapacity = 12,
    autoclaveCount = 1,
    prepregOutTimeLimitHours = 48,
    prepregLots = null,
    yieldRate = PRODUCTION_ENVELOPE.baselineYieldRate,
    pipelineDrainDays = null,
    stageOverrides = {},
  } = config;

  const envelopeCheck = validateProductionEnvelope(requestedGrossStarts, { ceilingPolicy });
  if (!envelopeCheck.valid) {
    return {
      schemaVersion: FINITE_CAPACITY_ENERGY_SCHEMA,
      ...PROVENANCE_STAMP,
      feasible: false,
      envelopeViolation: true,
      reason: envelopeCheck.reason,
      envelopeCheck,
      horizon: { workingDays, shiftsPerDay, shiftHours, shiftStartHour, totalHours: workingDays * HOURS_PER_DAY },
      production: {
        monthlySaleableTarget: PRODUCTION_ENVELOPE.monthlySaleableTarget,
        baselineGrossStarts: PRODUCTION_ENVELOPE.baselineGrossStarts,
        planningCeilingGrossStarts: PRODUCTION_ENVELOPE.planningCeilingGrossStarts,
        requestedGrossStarts,
        scheduledGrossStarts: 0,
        completedGrossStarts: 0,
        projectedSaleableFrames: 0,
        meetsSaleableTarget: false,
        autoclaveBatchesScheduled: 0,
        autoclaveBatchCapacity,
        maxAutoclaveBatchSizeUsed: 0,
        materialBlockedKits: 0,
        capacityBlockedKits: 0,
        outTimeViolations: 0,
        maxOutTimeHoursObserved: 0,
      },
      prepregLots: [],
      utilization: { byResource: [], shiftLabor: null, bottleneck: null },
      operations: [],
    };
  }

  if (
    !isPositiveInt(workingDays) ||
    !isPositiveInt(shiftsPerDay) ||
    !(Number.isFinite(shiftHours) && shiftHours > 0 && shiftHours * shiftsPerDay <= 24) ||
    !isPositiveInt(shiftLaborHeadcount) ||
    !isPositiveInt(autoclaveBatchCapacity) ||
    !isPositiveInt(autoclaveCount) ||
    !(Number.isFinite(prepregOutTimeLimitHours) && prepregOutTimeLimitHours > 0) ||
    !(Number.isFinite(yieldRate) && yieldRate > 0 && yieldRate <= 1)
  ) {
    return {
      schemaVersion: FINITE_CAPACITY_ENERGY_SCHEMA,
      ...PROVENANCE_STAMP,
      feasible: false,
      envelopeViolation: false,
      reason: 'INVALID_SCHEDULER_PARAMETERS',
      envelopeCheck,
      operations: [],
    };
  }

  const effectiveGrossStarts = envelopeCheck.effectiveGrossStarts;
  // Unbreakable invariant: never exceed 330 planning ceiling
  if (effectiveGrossStarts > PRODUCTION_ENVELOPE.planningCeilingGrossStarts) {
    throw new Error('INVARIANT_VIOLATION_PLANNING_CEILING_330');
  }

  const { mask: shiftMask, totalHours, totalMinutes } = buildShiftMask({
    workingDays,
    shiftsPerDay,
    shiftHours,
    shiftStartHour,
  });

  // Build normalized stage configs with autoclave & custom overrides
  const stages = DEFAULT_STAGE_CONFIG.map((base) => {
    const override = stageOverrides?.[base.stage] ?? {};
    const stageCfg = { ...base, ...override };
    if (base.stage === 'AUTOCLAVE') {
      stageCfg.batchSize = autoclaveBatchCapacity;
      stageCfg.machineCount = autoclaveCount;
    }
    return stageCfg;
  });

  const stageMap = new Map(stages.map((s) => [s.stage, s]));
  const machineBusy = new Map();
  const stageBusyMinutes = new Map();

  for (const st of stages) {
    machineBusy.set(
      st.stage,
      Array.from({ length: st.machineCount }, () => new Uint8Array(totalMinutes)),
    );
    stageBusyMinutes.set(st.stage, 0);
  }

  const laborUsed = new Uint16Array(totalMinutes);
  const lots = normalizePrepregLots(prepregLots, totalHours, prepregOutTimeLimitHours);

  // Compute balanced daily release targets across active release days, reserving tail
  // pipeline-drain days so final kits complete curing, painting, assembly & inspection
  // within the planning horizon without front-loading prepreg out-time expiration.
  const drainDays = isNonNegInt(pipelineDrainDays)
    ? Math.min(pipelineDrainDays, Math.max(0, workingDays - 1))
    : (workingDays >= 5 ? 2 : 0);
  const releaseDays = Math.max(1, workingDays - drainDays);
  const dailyReleaseTargets = Array.from({ length: releaseDays }, (_, d) => {
    const base = Math.floor(effectiveGrossStarts / releaseDays);
    const rem = effectiveGrossStarts % releaseDays;
    return base + (d < rem ? 1 : 0);
  });

  const kitReleaseSchedule = [];
  let kitCounter = 1;
  for (let day = 0; day < releaseDays; day += 1) {
    const dayShiftStartMin = day * MINUTES_PER_DAY + Math.round(shiftStartHour * MINUTES_PER_HOUR);
    const count = dailyReleaseTargets[day];
    for (let i = 0; i < count; i += 1) {
      kitReleaseSchedule.push({
        kitId: `KIT-${String(kitCounter).padStart(3, '0')}`,
        releaseDay: day,
        earliestReleaseMin: dayShiftStartMin,
      });
      kitCounter += 1;
    }
  }

  const operations = [];
  let opSeq = 1;
  let materialBlockedKits = 0;
  let capacityBlockedKits = 0;
  let outTimeViolations = 0;
  let maxOutTimeMinObserved = 0;
  let autoclaveBatchesScheduled = 0;
  let maxAutoclaveBatchSizeUsed = 0;

  const scheduleSingleOp = (stageName, kitIds, earliestMin) => {
    const st = stageMap.get(stageName);
    const durationMin = st.setupMin + st.processMin;
    const slot = findEarliestSlot({
      earliestMin,
      durationMin,
      setupMin: st.setupMin,
      operatorsRequired: st.operatorsRequired,
      operatorOnlyDuringSetup: Boolean(st.operatorOnlyDuringSetup),
      continuousCycleException: Boolean(st.continuousCycleException),
      machineBusyList: machineBusy.get(stageName),
      laborUsed,
      shiftMask,
      shiftLaborHeadcount,
      totalMinutes,
    });
    if (!slot) return null;

    reserveSlot({
      slot,
      setupMin: st.setupMin,
      operatorsRequired: st.operatorsRequired,
      operatorOnlyDuringSetup: Boolean(st.operatorOnlyDuringSetup),
      machineBusyList: machineBusy.get(stageName),
      laborUsed,
    });
    stageBusyMinutes.set(stageName, stageBusyMinutes.get(stageName) + durationMin);

    const op = {
      opId: `OP-${String(opSeq).padStart(5, '0')}`,
      stage: stageName,
      machineId: `${stageName}-${slot.machineIndex + 1}`,
      kitIds: [...kitIds],
      batchSize: kitIds.length,
      startMin: slot.startMin,
      endMin: slot.endMin,
      setupMin: st.setupMin,
      processMin: st.processMin,
      durationMin,
      operatorsRequired: st.operatorsRequired,
      operatorOnlyDuringSetup: Boolean(st.operatorOnlyDuringSetup),
    };
    opSeq += 1;
    operations.push(op);
    return op;
  };

  // Phase 1: Schedule pre-autoclave stages (COLD_STORAGE -> PLY_CUTTING -> KITTING -> LAYUP -> MOULDING)
  // and collect kits ready for autoclave batching.
  const preAutoclaveReady = [];
  let scheduledGrossStarts = 0;

  for (const kit of kitReleaseSchedule) {
    const lotAlloc = allocatePrepregLot(lots, kit.earliestReleaseMin, totalMinutes);
    if (!lotAlloc) {
      materialBlockedKits += 1;
      continue;
    }

    const coldOp = scheduleSingleOp('COLD_STORAGE', [kit.kitId], lotAlloc.availableMin);
    if (!coldOp) {
      capacityBlockedKits += 1;
      continue;
    }
    const coldRoomPullMin = coldOp.startMin;

    const plyOp = scheduleSingleOp('PLY_CUTTING', [kit.kitId], coldOp.endMin);
    if (!plyOp) {
      capacityBlockedKits += 1;
      continue;
    }

    const kitOp = scheduleSingleOp('KITTING', [kit.kitId], plyOp.endMin);
    if (!kitOp) {
      capacityBlockedKits += 1;
      continue;
    }

    const frameLayupOp = scheduleSingleOp('FRAME_LAYUP', [kit.kitId], kitOp.endMin);
    const forkLayupOp = scheduleSingleOp('FORK_LAYUP', [kit.kitId], kitOp.endMin);
    if (!frameLayupOp || !forkLayupOp) {
      capacityBlockedKits += 1;
      continue;
    }

    const frameMouldOp = scheduleSingleOp('FRAME_MOULDING', [kit.kitId], frameLayupOp.endMin);
    const forkMouldOp = scheduleSingleOp('FORK_MOULDING', [kit.kitId], forkLayupOp.endMin);
    if (!frameMouldOp || !forkMouldOp) {
      capacityBlockedKits += 1;
      continue;
    }

    scheduledGrossStarts += 1;
    preAutoclaveReady.push({
      kitId: kit.kitId,
      lotId: lotAlloc.lotId,
      coldRoomPullMin,
      outTimeLimitMin: lotAlloc.outTimeLimitMin,
      readyForAutoclaveMin: Math.max(frameMouldOp.endMin, forkMouldOp.endMin),
    });
  }

  // Sort kits ready for autoclave deterministically by ready time then kitId
  preAutoclaveReady.sort((a, b) => a.readyForAutoclaveMin - b.readyForAutoclaveMin || a.kitId.localeCompare(b.kitId));

  // Phase 2: Batch kits into AUTOCLAVE respecting `autoclaveBatchCapacity` and prepreg out-time limits.
  const postAutoclaveReady = [];
  for (let i = 0; i < preAutoclaveReady.length; i += autoclaveBatchCapacity) {
    const batch = preAutoclaveReady.slice(i, i + autoclaveBatchCapacity);
    const batchReadyMin = Math.max(...batch.map((k) => k.readyForAutoclaveMin));
    const batchKitIds = batch.map((k) => k.kitId);

    const cureOp = scheduleSingleOp('AUTOCLAVE', batchKitIds, batchReadyMin);
    if (!cureOp) {
      capacityBlockedKits += batch.length;
      continue;
    }

    autoclaveBatchesScheduled += 1;
    if (batch.length > maxAutoclaveBatchSizeUsed) {
      maxAutoclaveBatchSizeUsed = batch.length;
    }

    for (const kit of batch) {
      const outTimeMin = cureOp.startMin - kit.coldRoomPullMin;
      if (outTimeMin > maxOutTimeMinObserved) {
        maxOutTimeMinObserved = outTimeMin;
      }
      if (outTimeMin > kit.outTimeLimitMin) {
        outTimeViolations += 1;
        // Out-time violated kits are quarantined and do not proceed to saleable completion
        continue;
      }
      postAutoclaveReady.push({
        kitId: kit.kitId,
        readyMin: cureOp.endMin,
      });
    }
  }

  // Phase 3: Demoulding -> Machining -> Surface Prep -> Batch Painting -> Batch Drying -> Assembly -> Inspection
  const readyForPainting = [];
  for (const kit of postAutoclaveReady) {
    const demouldOp = scheduleSingleOp('DEMOULDING', [kit.kitId], kit.readyMin);
    if (!demouldOp) {
      capacityBlockedKits += 1;
      continue;
    }
    const machOp = scheduleSingleOp('MACHINING', [kit.kitId], demouldOp.endMin);
    if (!machOp) {
      capacityBlockedKits += 1;
      continue;
    }
    const prepOp = scheduleSingleOp('SURFACE_PREP', [kit.kitId], machOp.endMin);
    if (!prepOp) {
      capacityBlockedKits += 1;
      continue;
    }
    readyForPainting.push({ kitId: kit.kitId, readyMin: prepOp.endMin });
  }

  readyForPainting.sort((a, b) => a.readyMin - b.readyMin || a.kitId.localeCompare(b.kitId));

  const paintBatchSize = stageMap.get('PAINTING').batchSize;
  const readyForAssembly = [];
  for (let i = 0; i < readyForPainting.length; i += paintBatchSize) {
    const batch = readyForPainting.slice(i, i + paintBatchSize);
    const batchReadyMin = Math.max(...batch.map((k) => k.readyMin));
    const batchKitIds = batch.map((k) => k.kitId);

    const paintOp = scheduleSingleOp('PAINTING', batchKitIds, batchReadyMin);
    if (!paintOp) {
      capacityBlockedKits += batch.length;
      continue;
    }
    const dryOp = scheduleSingleOp('DRYING', batchKitIds, paintOp.endMin);
    if (!dryOp) {
      capacityBlockedKits += batch.length;
      continue;
    }
    for (const kit of batch) {
      readyForAssembly.push({ kitId: kit.kitId, readyMin: dryOp.endMin });
    }
  }

  let completedGrossStarts = 0;
  for (const kit of readyForAssembly) {
    const asmOp = scheduleSingleOp('ASSEMBLY', [kit.kitId], kit.readyMin);
    if (!asmOp) {
      capacityBlockedKits += 1;
      continue;
    }
    const inspOp = scheduleSingleOp('INSPECTION', [kit.kitId], asmOp.endMin);
    if (!inspOp) {
      capacityBlockedKits += 1;
      continue;
    }
    completedGrossStarts += 1;
  }

  // Sort operations deterministically
  operations.sort((a, b) => a.startMin - b.startMin || a.stage.localeCompare(b.stage) || a.machineId.localeCompare(b.machineId));

  // Compute utilization metrics & bottleneck identification
  let totalShiftMinutes = 0;
  let busyOperatorMinutes = 0;
  let peakConcurrentOperators = 0;
  for (let m = 0; m < totalMinutes; m += 1) {
    if (shiftMask[m] === 1) {
      totalShiftMinutes += 1;
    }
    const used = laborUsed[m];
    busyOperatorMinutes += used;
    if (used > peakConcurrentOperators) {
      peakConcurrentOperators = used;
    }
  }

  const byResource = stages.map((st) => {
    const availableMinutes = totalShiftMinutes * st.machineCount;
    const busyMinutes = stageBusyMinutes.get(st.stage) ?? 0;
    const utilizationPct = availableMinutes > 0 ? round((busyMinutes / availableMinutes) * 100, 2) : 0;
    return {
      stage: st.stage,
      machineCount: st.machineCount,
      busyMinutes,
      availableMinutes,
      utilizationPct,
    };
  });

  const availableOperatorMinutes = totalShiftMinutes * shiftLaborHeadcount;
  const laborUtilizationPct = availableOperatorMinutes > 0
    ? round((busyOperatorMinutes / availableOperatorMinutes) * 100, 2)
    : 0;

  const shiftLabor = {
    headcountPerShift: shiftLaborHeadcount,
    busyOperatorMinutes,
    availableOperatorMinutes,
    utilizationPct: laborUtilizationPct,
    peakConcurrentOperators,
  };

  // Determine bottleneck across all machine stages + shift labor
  const candidates = [
    ...byResource.map((r) => ({
      resource: r.stage,
      type: 'MACHINE_STAGE',
      utilizationPct: r.utilizationPct,
      busyMinutes: r.busyMinutes,
      availableMinutes: r.availableMinutes,
    })),
    {
      resource: 'SHIFT_LABOR',
      type: 'LABOR',
      utilizationPct: shiftLabor.utilizationPct,
      busyMinutes: shiftLabor.busyOperatorMinutes,
      availableMinutes: shiftLabor.availableOperatorMinutes,
    },
  ].sort((a, b) => b.utilizationPct - a.utilizationPct || a.resource.localeCompare(b.resource));

  const topBottleneck = candidates[0];
  let bindingConstraint = topBottleneck.resource;
  if (materialBlockedKits > 0) {
    bindingConstraint = 'PREPREG_COLD_ROOM_MATERIAL';
  } else if (outTimeViolations > 0) {
    bindingConstraint = 'PREPREG_OUT_TIME_SHELF_LIFE';
  }

  const projectedSaleableFrames = Math.floor(completedGrossStarts * yieldRate);

  return {
    schemaVersion: FINITE_CAPACITY_ENERGY_SCHEMA,
    ...PROVENANCE_STAMP,
    feasible: materialBlockedKits === 0 && capacityBlockedKits === 0 && outTimeViolations === 0,
    envelopeViolation: false,
    reason: materialBlockedKits > 0
      ? 'PARTIAL_MATERIAL_SHORTAGE'
      : outTimeViolations > 0
        ? 'PARTIAL_PREPREG_OUT_TIME_VIOLATION'
        : capacityBlockedKits > 0
          ? 'PARTIAL_CAPACITY_CONSTRAINED'
          : 'SCHEDULED_WITHIN_CONSTRAINTS',
    envelopeCheck,
    horizon: {
      workingDays,
      shiftsPerDay,
      shiftHours,
      shiftStartHour,
      totalHours,
      totalShiftMinutes,
    },
    constraints: {
      shiftLaborHeadcount,
      autoclaveBatchCapacity,
      autoclaveCount,
      prepregOutTimeLimitHours,
      yieldRate: round(yieldRate, 6),
    },
    production: {
      monthlySaleableTarget: PRODUCTION_ENVELOPE.monthlySaleableTarget,
      baselineGrossStarts: PRODUCTION_ENVELOPE.baselineGrossStarts,
      planningCeilingGrossStarts: PRODUCTION_ENVELOPE.planningCeilingGrossStarts,
      requestedGrossStarts,
      effectiveGrossStarts,
      scheduledGrossStarts,
      completedGrossStarts,
      projectedSaleableFrames,
      meetsSaleableTarget: projectedSaleableFrames >= PRODUCTION_ENVELOPE.monthlySaleableTarget,
      autoclaveBatchesScheduled,
      autoclaveBatchCapacity,
      maxAutoclaveBatchSizeUsed,
      materialBlockedKits,
      capacityBlockedKits,
      outTimeViolations,
      maxOutTimeHoursObserved: round(maxOutTimeMinObserved / MINUTES_PER_HOUR, 2),
    },
    prepregLots: lots.map((l) => ({
      lotId: l.lotId,
      availableAtHour: l.availableAtHour,
      freezerExpiryHour: l.freezerExpiryHour,
      outTimeLimitHours: l.outTimeLimitHours,
      quantityKits: l.quantityKits,
      consumedKits: l.consumedKits,
      remainingKits: l.remainingKits,
    })),
    kitReleaseSchedule: kitReleaseSchedule.map((kit) => ({ ...kit })),
    utilization: {
      byResource,
      shiftLabor,
      bottleneck: {
        ...topBottleneck,
        bindingConstraint,
      },
    },
    operations,
  };
}

function getPhaseLoad(stageCurve, progressFraction) {
  const phases = stageCurve?.phases;
  if (!Array.isArray(phases) || phases.length === 0) {
    return { electricalKw: 0, compressedAirCfm: 0, hvacThermalKw: 0, dustExtractionKw: 0, dustExtractionCfm: 0 };
  }
  for (const p of phases) {
    if (progressFraction <= p.upTo) return p;
  }
  return phases[phases.length - 1];
}

/**
 * Binds each scheduled machine operation to dynamic per-hour electrical kW,
 * compressed-air (CFM), HVAC/cleanroom thermal load, and dust-extraction load curves.
 *
 * Computes peak kW demand (hourly and 15-minute utility demand interval),
 * total kWh/frame, stage-level utility breakdown, and full hourly load profile.
 */
export function computeMachineBoundEnergyDemand(scheduleResult, utilityOverrides = {}) {
  if (!scheduleResult || !Array.isArray(scheduleResult.operations) || !scheduleResult.horizon) {
    return {
      schemaVersion: FINITE_CAPACITY_ENERGY_SCHEMA,
      ...PROVENANCE_STAMP,
      valid: false,
      reason: 'INVALID_SCHEDULE_RESULT',
    };
  }

  const curves = {
    compressorKwPerCfm: utilityOverrides.compressorKwPerCfm ?? DEFAULT_UTILITY_CURVES.compressorKwPerCfm,
    hvacCop: utilityOverrides.hvacCop ?? DEFAULT_UTILITY_CURVES.hvacCop,
    operatorSensibleThermalKw: utilityOverrides.operatorSensibleThermalKw ?? DEFAULT_UTILITY_CURVES.operatorSensibleThermalKw,
    facilityBaseload: {
      ...DEFAULT_UTILITY_CURVES.facilityBaseload,
      ...(utilityOverrides.facilityBaseload ?? {}),
    },
    stages: {
      ...DEFAULT_UTILITY_CURVES.stages,
      ...(utilityOverrides.stages ?? {}),
    },
  };

  const { workingDays, shiftsPerDay, shiftHours, shiftStartHour, totalHours } = scheduleResult.horizon;
  const { mask: shiftMask, totalMinutes } = buildShiftMask({
    workingDays,
    shiftsPerDay,
    shiftHours,
    shiftStartHour,
  });

  // 15-minute demand intervals for accurate industrial peak demand calculation
  const intervalsPerHour = 4;
  const totalIntervals = totalHours * intervalsPerHour;
  const intervalElectricalKwSum = new Float64Array(totalIntervals);

  // Per-hour accumulators (summed per minute, divided by 60 for hourly average kW / CFM)
  const hourProcessKwMin = new Float64Array(totalHours);
  const hourCompressedAirCfmMin = new Float64Array(totalHours);
  const hourHvacThermalKwMin = new Float64Array(totalHours);
  const hourDustExtractionKwMin = new Float64Array(totalHours);
  const hourDustExtractionCfmMin = new Float64Array(totalHours);
  const hourActiveMachineMins = new Float64Array(totalHours);
  const hourActiveOperatorMins = new Float64Array(totalHours);

  const byStage = {};
  for (const st of DEFAULT_STAGE_CONFIG) {
    byStage[st.stage] = {
      stage: st.stage,
      operations: 0,
      busyMinutes: 0,
      processElectricalKwh: 0,
      compressedAirCfmHours: 0,
      hvacThermalKwh: 0,
      dustExtractionKwh: 0,
      dustExtractionCfmHours: 0,
    };
  }

  // Track minute-level active operators for HVAC sensible heat gain
  const minuteOperators = new Uint16Array(totalMinutes);

  for (const op of scheduleResult.operations) {
    const stageCurve = curves.stages[op.stage];
    const stageTotals = byStage[op.stage] ?? (byStage[op.stage] = {
      stage: op.stage,
      operations: 0,
      busyMinutes: 0,
      processElectricalKwh: 0,
      compressedAirCfmHours: 0,
      hvacThermalKwh: 0,
      dustExtractionKwh: 0,
      dustExtractionCfmHours: 0,
    });
    stageTotals.operations += 1;
    stageTotals.busyMinutes += op.durationMin;

    const laborEndOffset = op.operatorOnlyDuringSetup && op.setupMin > 0 ? op.setupMin : op.durationMin;

    for (let offset = 0; offset < op.durationMin; offset += 1) {
      const m = op.startMin + offset;
      if (m < 0 || m >= totalMinutes) continue;
      const h = Math.floor(m / MINUTES_PER_HOUR);
      const q = Math.floor(m / 15);
      const progress = (offset + 0.5) / op.durationMin;
      const load = getPhaseLoad(stageCurve, progress);

      hourProcessKwMin[h] += load.electricalKw;
      hourCompressedAirCfmMin[h] += load.compressedAirCfm;
      hourHvacThermalKwMin[h] += load.hvacThermalKw;
      hourDustExtractionKwMin[h] += load.dustExtractionKw;
      hourDustExtractionCfmMin[h] += load.dustExtractionCfm;
      hourActiveMachineMins[h] += 1;

      if (op.operatorsRequired > 0 && offset < laborEndOffset) {
        minuteOperators[m] += op.operatorsRequired;
        hourActiveOperatorMins[h] += op.operatorsRequired;
      }

      const minuteTotalElecKw =
        load.electricalKw +
        load.compressedAirCfm * curves.compressorKwPerCfm +
        load.hvacThermalKw / curves.hvacCop +
        load.dustExtractionKw;
      intervalElectricalKwSum[q] += minuteTotalElecKw;

      stageTotals.processElectricalKwh += load.electricalKw / MINUTES_PER_HOUR;
      stageTotals.compressedAirCfmHours += load.compressedAirCfm / MINUTES_PER_HOUR;
      stageTotals.hvacThermalKwh += load.hvacThermalKw / MINUTES_PER_HOUR;
      stageTotals.dustExtractionKwh += load.dustExtractionKw / MINUTES_PER_HOUR;
      stageTotals.dustExtractionCfmHours += load.dustExtractionCfm / MINUTES_PER_HOUR;
    }
  }

  // Add facility baseload (cold room 24/7, cleanroom HVAC active vs setback, controls/lighting, operator heat gain)
  const base = curves.facilityBaseload;
  for (let m = 0; m < totalMinutes; m += 1) {
    const h = Math.floor(m / MINUTES_PER_HOUR);
    const q = Math.floor(m / 15);
    const isShift = shiftMask[m] === 1;

    const baseElecKw = base.coldRoomElectricalKw + (isShift ? base.controlsAndLightingActiveKw : base.controlsAndLightingSetbackKw);
    const baseThermalKw =
      base.coldRoomThermalKw +
      (isShift ? base.cleanroomHvacActiveThermalKw : base.cleanroomHvacSetbackThermalKw) +
      minuteOperators[m] * curves.operatorSensibleThermalKw;

    hourProcessKwMin[h] += baseElecKw;
    hourHvacThermalKwMin[h] += baseThermalKw;

    intervalElectricalKwSum[q] += baseElecKw + baseThermalKw / curves.hvacCop;
  }

  // Compute 15-minute peak electrical demand
  let peak15MinElectricalKw = 0;
  let peak15MinIntervalIndex = 0;
  for (let q = 0; q < totalIntervals; q += 1) {
    const avgKw = intervalElectricalKwSum[q] / 15;
    if (avgKw > peak15MinElectricalKw) {
      peak15MinElectricalKw = avgKw;
      peak15MinIntervalIndex = q;
    }
  }

  // Build per-hour profile and aggregate totals & peaks
  const hourlyProfile = [];
  let totalProcessElectricalKwh = 0;
  let totalCompressedAirElectricalKwh = 0;
  let totalHvacElectricalKwh = 0;
  let totalDustExtractionElectricalKwh = 0;
  let totalHvacThermalKwh = 0;
  let totalCompressedAirCfmHours = 0;
  let totalDustExtractionCfmHours = 0;

  let peakElectricalKw = 0;
  let peakElectricalHour = 0;
  let peakCompressedAirCfm = 0;
  let peakCompressedAirHour = 0;
  let peakHvacThermalKw = 0;
  let peakHvacThermalHour = 0;
  let peakDustExtractionKw = 0;
  let peakDustExtractionCfm = 0;
  let peakDustExtractionHour = 0;

  for (let h = 0; h < totalHours; h += 1) {
    const processKw = hourProcessKwMin[h] / MINUTES_PER_HOUR;
    const compressedAirCfm = hourCompressedAirCfmMin[h] / MINUTES_PER_HOUR;
    const compressedAirKw = compressedAirCfm * curves.compressorKwPerCfm;
    const hvacThermalKw = hourHvacThermalKwMin[h] / MINUTES_PER_HOUR;
    const hvacElectricalKw = hvacThermalKw / curves.hvacCop;
    const dustExtractionKw = hourDustExtractionKwMin[h] / MINUTES_PER_HOUR;
    const dustExtractionCfm = hourDustExtractionCfmMin[h] / MINUTES_PER_HOUR;
    const totalElectricalKw = processKw + compressedAirKw + hvacElectricalKw + dustExtractionKw;

    totalProcessElectricalKwh += processKw;
    totalCompressedAirElectricalKwh += compressedAirKw;
    totalHvacElectricalKwh += hvacElectricalKw;
    totalDustExtractionElectricalKwh += dustExtractionKw;
    totalHvacThermalKwh += hvacThermalKw;
    totalCompressedAirCfmHours += compressedAirCfm;
    totalDustExtractionCfmHours += dustExtractionCfm;

    if (totalElectricalKw > peakElectricalKw) {
      peakElectricalKw = totalElectricalKw;
      peakElectricalHour = h;
    }
    if (compressedAirCfm > peakCompressedAirCfm) {
      peakCompressedAirCfm = compressedAirCfm;
      peakCompressedAirHour = h;
    }
    if (hvacThermalKw > peakHvacThermalKw) {
      peakHvacThermalKw = hvacThermalKw;
      peakHvacThermalHour = h;
    }
    if (dustExtractionKw > peakDustExtractionKw) {
      peakDustExtractionKw = dustExtractionKw;
      peakDustExtractionCfm = dustExtractionCfm;
      peakDustExtractionHour = h;
    }

    const day = Math.floor(h / HOURS_PER_DAY);
    const hourOfDay = h % HOURS_PER_DAY;
    const shiftActive = shiftMask[h * MINUTES_PER_HOUR] === 1;

    hourlyProfile.push({
      hour: h,
      day,
      hourOfDay,
      shiftActive,
      processElectricalKw: round(processKw, 3),
      compressedAirCfm: round(compressedAirCfm, 3),
      compressedAirElectricalKw: round(compressedAirKw, 3),
      hvacThermalKw: round(hvacThermalKw, 3),
      hvacElectricalKw: round(hvacElectricalKw, 3),
      dustExtractionKw: round(dustExtractionKw, 3),
      dustExtractionCfm: round(dustExtractionCfm, 2),
      totalElectricalKw: round(totalElectricalKw, 3),
      activeMachineEquivalent: round(hourActiveMachineMins[h] / MINUTES_PER_HOUR, 3),
      activeOperatorEquivalent: round(hourActiveOperatorMins[h] / MINUTES_PER_HOUR, 3),
    });
  }

  const totalElectricalKwh =
    totalProcessElectricalKwh +
    totalCompressedAirElectricalKwh +
    totalHvacElectricalKwh +
    totalDustExtractionElectricalKwh;

  const completedGrossStarts = scheduleResult.production?.completedGrossStarts ?? 0;
  const projectedSaleableFrames = scheduleResult.production?.projectedSaleableFrames ?? 0;

  const roundedByStage = Object.fromEntries(
    Object.entries(byStage).map(([stage, s]) => [
      stage,
      {
        stage: s.stage,
        operations: s.operations,
        busyMinutes: s.busyMinutes,
        processElectricalKwh: round(s.processElectricalKwh, 3),
        compressedAirCfmHours: round(s.compressedAirCfmHours, 3),
        hvacThermalKwh: round(s.hvacThermalKwh, 3),
        dustExtractionKwh: round(s.dustExtractionKwh, 3),
        dustExtractionCfmHours: round(s.dustExtractionCfmHours, 2),
      },
    ]),
  );

  return {
    schemaVersion: FINITE_CAPACITY_ENERGY_SCHEMA,
    ...PROVENANCE_STAMP,
    valid: true,
    summary: {
      totalElectricalKwh: round(totalElectricalKwh, 3),
      processElectricalKwh: round(totalProcessElectricalKwh, 3),
      compressedAirElectricalKwh: round(totalCompressedAirElectricalKwh, 3),
      hvacElectricalKwh: round(totalHvacElectricalKwh, 3),
      dustExtractionElectricalKwh: round(totalDustExtractionElectricalKwh, 3),
      totalHvacThermalKwh: round(totalHvacThermalKwh, 3),
      totalCompressedAirCfmHours: round(totalCompressedAirCfmHours, 3),
      totalDustExtractionCfmHours: round(totalDustExtractionCfmHours, 2),
      kwhPerGrossStart: completedGrossStarts > 0 ? round(totalElectricalKwh / completedGrossStarts, 3) : null,
      kwhPerSaleableFrame: projectedSaleableFrames > 0 ? round(totalElectricalKwh / projectedSaleableFrames, 3) : null,
      peakElectricalKw: round(peakElectricalKw, 3),
      peakElectricalHour,
      peak15MinElectricalKw: round(peak15MinElectricalKw, 3),
      peak15MinHour: round((peak15MinIntervalIndex * 15) / MINUTES_PER_HOUR, 2),
      peakCompressedAirCfm: round(peakCompressedAirCfm, 3),
      peakCompressedAirHour,
      peakHvacThermalKw: round(peakHvacThermalKw, 3),
      peakHvacThermalHour,
      peakDustExtractionKw: round(peakDustExtractionKw, 3),
      peakDustExtractionCfm: round(peakDustExtractionCfm, 2),
      peakDustExtractionHour,
    },
    byStage: roundedByStage,
    hourlyProfile,
  };
}

/**
 * End-to-end deterministic scenario runner combining finite-capacity scheduling
 * and machine-bound utility/energy demand computation.
 */
export function runFiniteCapacityEnergyScenario(config = {}) {
  const schedule = scheduleFiniteCapacityProduction(config);
  if (!schedule.operations || schedule.envelopeViolation || schedule.reason === 'INVALID_SCHEDULER_PARAMETERS') {
    return {
      schemaVersion: FINITE_CAPACITY_ENERGY_SCHEMA,
      ...PROVENANCE_STAMP,
      feasible: false,
      envelopeViolation: Boolean(schedule.envelopeViolation),
      reason: schedule.reason,
      production: schedule.production ?? null,
      utilization: schedule.utilization ?? null,
      energy: null,
      schedule,
    };
  }

  const energy = computeMachineBoundEnergyDemand(schedule, config.utilityOverrides);

  return {
    schemaVersion: FINITE_CAPACITY_ENERGY_SCHEMA,
    ...PROVENANCE_STAMP,
    feasible: schedule.feasible,
    envelopeViolation: false,
    reason: schedule.reason,
    horizon: schedule.horizon,
    constraints: schedule.constraints,
    production: schedule.production,
    prepregLots: schedule.prepregLots,
    kitReleaseSchedule: schedule.kitReleaseSchedule,
    utilization: schedule.utilization,
    energy: energy.summary,
    energyByStage: energy.byStage,
    hourlyProfile: energy.hourlyProfile,
    operations: schedule.operations,
  };
}
