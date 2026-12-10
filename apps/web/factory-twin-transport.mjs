/**
 * Transport resource model (Order 08B Priority 4).
 *
 * Wrapper-level planning model over the canonical 44x28 m facility:
 * inter-department transfer legs along the corrected-DES stage route,
 * transfer times from canonical centre distances, and transporter
 * fleet sizing by workload. Scenario assumptions (speed, handling,
 * shift, utilization) are explicit parameters with labelled defaults.
 *
 * Honesty: the frozen corrected DES engine reserves no transport
 * resource internally (transportReservationRealized stays false in
 * ENHANCED_DES_V1). This module sizes the fleet a real cell would
 * need; it does not claim in-engine reservation or measured times.
 */
import { CANONICAL_FACILITY_PLAN } from './factory-twin-facility-canonical-44x28.mjs';
import { SCENARIO_STAGE_DEFINITIONS } from './factory-twin-corrected-des-scenario.mjs';

/** Scenario mapping from corrected-DES stages to canonical departments. */
export const STAGE_DEPARTMENT_MAP = Object.freeze({
  COLD_STORAGE: 'prepreg-storage',
  PLY_CUTTING: 'prepreg-laser',
  KITTING: 'preparation',
  FRAME_LAYUP: 'jigs-moulds',
  FORK_LAYUP: 'jigs-moulds',
  FRAME_MOULDING: 'jigs-moulds',
  FORK_MOULDING: 'jigs-moulds',
  DEMOULDING: 'jigs-moulds',
  AUTOCLAVE: 'curing',
  MACHINING: 'frame-dressing',
  INSPECTION: 'frame-qa',
  SURFACE_PREP: 'paint-booth',
  PAINTING: 'paint-booth',
  DRYING: 'paint-booth',
  ASSEMBLY: 'production',
  DISPATCH: 'dispatch',
});

const byId = new Map(CANONICAL_FACILITY_PLAN.departments.map(d => [d.id, d]));
const finite = (v) => typeof v === 'number' && Number.isFinite(v);

/** Transfer leg between two canonical departments. Null for unknown departments. */
export function transferLeg(fromDept, toDept, { speedMps = 1.0, handlingMin = 1.0 } = {}) {
  const a = byId.get(fromDept), b = byId.get(toDept);
  if (!a || !b) return null;
  const distanceM = Math.hypot(b.centerXM - a.centerXM, b.centerZM - a.centerZM);
  const timeMin = fromDept === toDept ? 0 : distanceM / (speedMps * 60) + handlingMin;
  return Object.freeze({ from: fromDept, to: toDept, distanceM, timeMin });
}

/**
 * Build the transport model for the canonical route.
 * unitsPerDay is derived from grossStartsPerMonth/workingDays when both
 * are given (that derivation wins), else unitsPerDay is used directly.
 */
export function buildTransportModel({
  unitsPerDay,
  grossStartsPerMonth,
  workingDays = 22,
  shiftHours = 8,
  utilization = 0.75,
  speedMps = 1.0,
  handlingMin = 1.0,
} = {}) {
  if (!finite(speedMps) || speedMps <= 0) throw new RangeError('transporterSpeedMps must be positive');
  if (!finite(handlingMin) || handlingMin < 0) throw new RangeError('handlingMin must be non-negative');
  const derived = finite(grossStartsPerMonth) && grossStartsPerMonth > 0 && finite(workingDays) && workingDays > 0;
  const perDay = derived ? grossStartsPerMonth / workingDays : unitsPerDay;
  if (!finite(perDay) || perDay <= 0) throw new RangeError('unitsPerDay (or grossStartsPerMonth/workingDays) must be positive');

  const routeDepts = SCENARIO_STAGE_DEFINITIONS.map(([stage]) => STAGE_DEPARTMENT_MAP[stage]).filter(Boolean);
  const legs = [];
  for (let i = 1; i < routeDepts.length; i++) {
    if (routeDepts[i] === routeDepts[i - 1]) continue;
    legs.push(transferLeg(routeDepts[i - 1], routeDepts[i], { speedMps, handlingMin }));
  }
  const totalTransferMinPerUnit = legs.reduce((s, l) => s + l.timeMin, 0);
  const transfersPerDay = perDay;
  const workloadMinPerDay = totalTransferMinPerUnit * transfersPerDay;
  const minutesPerTransporterDay = shiftHours * 60 * utilization;
  const requiredTransporters = Math.max(1, Math.ceil(workloadMinPerDay / minutesPerTransporterDay));

  return Object.freeze({
    status: 'SCENARIO',
    legs: Object.freeze(legs),
    totalTransferMinPerUnit,
    transfersPerDay,
    workloadMinPerDay,
    minutesPerTransporterDay,
    requiredTransporters,
    assumptions: Object.freeze({ speedMps, handlingMin, shiftHours, utilization, workingDays, unitsPerDay: perDay }),
    inEngineTransportReservation: false,
    caveat: 'Planning model over canonical geometry with labelled scenario speed/handling. Not measured transport times; frozen DES reserves no transport internally.',
  });
}

export function validateTransportCapacity(model, fleetCount) {
  if (!model || !finite(fleetCount) || fleetCount < 0) {
    return Object.freeze({ ok: false, reason: 'INVALID_MODEL_OR_FLEET' });
  }
  const capacityMinPerDay = fleetCount * model.minutesPerTransporterDay;
  return Object.freeze({
    ok: capacityMinPerDay >= model.workloadMinPerDay,
    fleetCount,
    capacityMinPerDay,
    workloadMinPerDay: model.workloadMinPerDay,
  });
}
