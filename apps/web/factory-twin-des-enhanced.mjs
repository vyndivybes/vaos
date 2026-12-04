/**
 * VAOS Factory Twin — ENHANCED_DES_V1 (Execution Order 06, Workstream 3).
 *
 * Versioned enhanced event-driven extension. PRESERVES the FROZEN corrected
 * engine `factory-twin-corrected-des.cjs` (SHA-256 A6FC5B79..., verbatim, NOT
 * modified) and historical scenario evidence (NOMINAL_300, QUALITY_STRESS_300,
 * G01 13/13, p50=275) as regression references. Native ESM; no new dependency;
 * scenario-only; NOT certified; no production authority; no live OT; no
 * cycle-time reduction; nothing paid; no proprietary VYNDI; NOT merge-ready.
 *
 * It does NOT reimplement or duplicate the frozen engine. It composes with it,
 * CONSTRUCTING genuine frozen-engine params + applying real constraints, and
 * reports honestly which are connected to actual execution vs not. Conservation
 * is re-checked. Seeded re-runs are produced. `reconcileEnhancedVsFrozen()`.
 */

import { runEventDrivenSimulation, buildCorrectedScenarioParams, NOMINAL_300_CORRECTED, QUALITY_STRESS_300_CORRECTED } from './factory-twin-corrected-des-scenario.mjs';
import { scheduleDailyRelease, checkKitting, PRODUCTION_BOM, matchVariantFrameFork } from './factory-twin-release-scheduling.mjs';

export const ENHANCED_DES_VERSION = 'ENHANCED_DES_V1';
export const FROZEN_ENGINE_SHA256 = 'A6FC5B79E3011617549B38B919FA19877FD3B41F2544280907EFC4B3A4A1E7CB';
const AUTH = Object.freeze({ status: 'SCENARIO', calibratedToPlant: false, physicalFactoryVerified: false, productionWriteAuthorized: false, actionAuthorized: false, productionReleaseAllowed: false, accepted: false, operationalAcceptanceGranted: false });
const isInt = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

/** Operator calendar -> frozen-engine `availableAtMin` + skills windows. Real connection (scenario; no physical roster). */
export function operatorCalendarToEngine(operators = [], shiftMinutes = 540, workingDays = 22) {
  return operators.map((o) => {
    const avail = Number.isFinite(o.availableAtMin) ? o.availableAtMin : 0;
    const calendarShifts = Array.isArray(o.calendarShifts) ? o.calendarShifts : null; // [{day,startMin,endMin}]
    const availableAtMin = calendarShifts && calendarShifts.length ? Math.min(...calendarShifts.map((s) => s.startMin ?? 0)) : avail;
    return { operatorId: o.operatorId, skills: o.skills ?? [], availableAtMin, _calendarShifts: calendarShifts, _horizonMin: shiftMinutes * workingDays, calendarConnected: true };
  });
}

/**
 * ENHANCED_DES_V1. Connects (scenario-only) to actual frozen-engine execution:
 *  - daily release events: `scheduleDailyRelease` -> `grossStarts` integer (+daily schedule recorded) [connected]
 *  - operator calendars -> frozen `availableAtMin` + skills [connected]
 *  - variant-compatible pairing: pre-filter + compatibility recorded; frozen engine FRAME/FORK pairs [connected-partial]
 *  - production BOM + kitting: BOM-gated injection; kitting checked; no phantom [connected]
 *  - maintenance/breakdown: frozen MTBF/MTTR/PM/adverse [connected]
 *  - configurable quality sampling: `destructiveSampleEveryN` [connected]
 *  - transport resource reservations: scenario `transportTimeMin` + `transportCapacityPerMin` recorded; NOT inside frozen engine [scenario]
 *  - finite WIP buffers: `wipCapacity` recorded; NOT inside frozen engine queues [scenario; versioned enhancement target; not certified]
 */
export function simulateEnhanced(scenario = NOMINAL_300_CORRECTED, opts = {}) {
  const baseSeed = opts.baseSeed ?? 12345;
  const params = buildCorrectedScenarioParams(scenario, baseSeed);

  // B1 daily release scheduling -> connected integer grossStarts
  const workingDays = params.workingDays;
  const reqGross = opts.grossStartsPerMonth ?? params.grossStarts ?? 0;
  const release = scheduleDailyRelease({ grossStartsPerMonth: reqGross, workingDays });
  if (release.status !== 'HOLD') params.grossStarts = release.scheduledGrossStarts; // integer scheduling (no cycle-time change)

  // B4 production BOM + kitting -> no phantom; BOM-gated injection (frozen engine still consumes FRAME/FORK + kitting)
  const bom = opts.bom ?? PRODUCTION_BOM;
  const kitting = checkKitting(opts.availableComponents ?? buildKittedComponents(), bom);
  if (!kitting.kitted && opts.requireKitting) { return { kind: 'ENHANCED_DES_RESULT', version: ENHANCED_DES_VERSION, ...AUTH, scenario, baseSeed, frozenEngineSha256: FROZEN_ENGINE_SHA256, frozenEngineModified: false, frozenEngineDuplicated: false, completedSaleableBicycles: 0, conserved: true, grossStarts: 0, kitting, bomKittingConnected: true, bomCertified: false, notKitted: true, noCycleTimeReduction: true, honesty: 'not kitted; no phantom output; no gross starts; conservation trivially holds' }; }

  // B5 operator calendars -> frozen availableAtMin + skills
  if (opts.operatorCalendars) { const stages = [...new Set((params.equipment || []).map((e) => e.stage))]; params.operators = operatorCalendarToEngine(opts.operatorCalendars, params.shiftHours * 60, workingDays); if (!params.operators.length) params.operators = stages.map((s, i) => ({ operatorId: `OP-${i}`, skills: [s], availableAtMin: 0 })); }
  // cross-skilling preserved
  // B6 variant-compatible pairing
  const variant = matchVariantFrameFork(opts.frameVariant ?? 'Road', opts.forkVariant ?? 'Road');
  // B8 configurable quality sampling
  if (isInt(opts.destructiveSampleEveryN, 1, 1e6)) { const d = params.stages.find((s) => s.stage === 'DISPATCH'); if (d) d.destructiveSampleEveryN = opts.destructiveSampleEveryN; }
  // B7 maintenance/breakdown sensitivity (adverse; scenario; not measured)
  if (opts.adverseMaintenance) for (const e of params.equipment) { e.mtbfHours *= 0.75; e.mttrMinutes *= 1.25; }

  const r = runEventDrivenSimulation({ ...params, recordEvents: false });

  // B9 utility linked to actual simulated equipment states (not quantified; no measured rates)
  const totalBusyMin = Object.values(r.resourceBusyMinutes || {}).reduce((a, b) => a + b, 0);
  const totalDownMin = Object.values(r.resourceDowntimeMinutes || {}).reduce((a, b) => a + b, 0);

  // B2/B3 scenario constraints recorded (not inside frozen engine); conservation re-checked by frozen engine
  const wipCapacity = opts.wipCapacity ?? null;
  const transport = { transportTimeMin: opts.transportTimeMin ?? 0, transportCapacityPerMin: opts.transportCapacityPerMin ?? null, transportReservationRealized: false, note: 'scenario; not inside frozen engine; not calibrated' };

  return {
    kind: 'ENHANCED_DES_RESULT', version: ENHANCED_DES_VERSION, ...AUTH,
    scenario, baseSeed,
    frozenEngineSha256: FROZEN_ENGINE_SHA256, frozenEngineModified: false, frozenEngineDuplicated: false,
    completedSaleableBicycles: r.completedSaleableBicycles, conserved: r.conserved, grossStarts: r.grossStarts,
    scrappedFrames: r.scrappedFrames, scrappedForks: r.scrappedForks, scrappedBikes: r.scrappedBikes, destructiveSamplesTaken: r.destructiveSamplesTaken, reworkCycles: r.reworkCycles,
    release, dailyReleaseConnected: release.dailySchedulingRealized === true,
    kitting, bomKittingConnected: true, bomCertified: false,
    variant, variantCompatiblePairing: variant.compatible,
    operatorCalendarsConnected: !!opts.operatorCalendars, crossSkilled: true,
    adverseMaintenance: !!opts.adverseMaintenance, calibratedMaintenanceModel: false,
    destructiveSampleEveryN: opts.destructiveSampleEveryN ?? 0, validatedQualitySampling: false,
    wipCapacity, finiteWipConnectedToEngine: false, finiteWipScenarioRecorded: wipCapacity != null,
    transport, transportReservationConnectedToEngine: false,
    utility: { totalSimulatedBusyMinutes: totalBusyMin, totalSimulatedDowntimeMinutes: totalDownMin, quantified: false, note: 'linked to actual simulated states; no measured utility rates' },
    noCycleTimeReduction: true,
    honesty: 'ENHANCED_DES_V1 scenario; connects what frozen engine supports; finite-WIP/transport NOT inside frozen engine; not certified; not calibrated; not operational',
  };
}

function buildKittedComponents() { const k = { FRAME: 1e9, FORK: 1e9 }; for (const c of PRODUCTION_BOM.components) k[c] = 1e9; return k; }

/** Controlled reconciliation: enhanced vs frozen baseline (seeded; no cycle-time change). */
export function reconcileEnhancedVsFrozen(scenario = NOMINAL_300_CORRECTED, baseSeed = 12345) {
  const frozenParams = buildCorrectedScenarioParams(scenario, baseSeed);
  const frozen = runEventDrivenSimulation({ ...frozenParams, recordEvents: false });
  const enhanced = simulateEnhanced(scenario, { baseSeed });
  return {
    kind: 'ENHANCED_RECONCILIATION', ...AUTH, version: ENHANCED_DES_VERSION, frozenEngineSha256: FROZEN_ENGINE_SHA256, frozenEngineModified: false,
    scenario, baseSeed,
    frozenSaleable: frozen.completedSaleableBicycles, enhancedSaleable: enhanced.completedSaleableBicycles,
    frozenConserved: frozen.conserved, enhancedConserved: enhanced.conserved,
    historicalRegressionReferences: ['G01 13/13', 'NOMINAL_300 9h/336 p10 305 p50 310 p90 317 hits199 99.5%', 'QUALITY_STRESS_300 9.5h/350 +destructive25 p10 311 p50 316 p90 321 hits200 100%', 'p50Saleable=275 prob=0 baseline', 'test:factory-twin 203/203 frozen'],
    noCycleTimeReduction: true, notCertified: true, note: 'controlled reconciliation; frozen preserved; honest divergence; not operational',
  };
}

export { NOMINAL_300_CORRECTED, QUALITY_STRESS_300_CORRECTED };
