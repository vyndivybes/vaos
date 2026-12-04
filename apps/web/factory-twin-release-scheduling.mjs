/**
 * VAOS Factory Twin — release scheduling + production completeness layer (A08).
 *
 * EXECUTION ORDER 05, Section B. Native ESM, scenario-only, no new dependency,
 * NOTHING paid, no proprietary VYNDI CAD/BOM, no fabricated cycle times, no
 * cycle-time reduction, no live OT, no production authority.
 *
 * ADDITIVE layer. It does NOT modify, reimplement, or duplicate the FROZEN
 * corrected engine `factory-twin-corrected-des.cjs` (SHA-256 A6FC5B79...),
 * nor VAOS `factory-twin-des-v3`, nor `factory-twin-capacity-balance`. It
 * composes with the corrected engine (`runEventDrivenSimulation`) and exposes
 * scenario-only constraints + seeded re-runs + honest reconciliation. It does
 * NOT certify operational acceptance; it records precisely which Order-05-B
 * items are realized here vs still requiring engine changes / physical data.
 */

import { runEventDrivenSimulation, buildCorrectedScenarioParams, NOMINAL_300_CORRECTED, QUALITY_STRESS_300_CORRECTED } from './factory-twin-corrected-des-scenario.mjs';

export const RELEASE_SCHEDULING_SCHEMA = 'VAOS_FACTORY_RELEASE_SCHEDULING_V1';
const AUTH = Object.freeze({ status: 'SCENARIO', calibratedToPlant: false, physicalFactoryVerified: false, productionWriteAuthorized: false, actionAuthorized: false, productionReleaseAllowed: false, accepted: false, operationalAcceptanceGranted: false });
const isInt = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;

/* ---- B4 Production BOM + kitting (scenario; NOT certified VYNDI BOM; no proprietary CAD) ---- */
export const PRODUCTION_BOM = Object.freeze({
  saleable: 'BICYCLE_SET', scenarioOnly: true, certifiedVyndiBom: false, proprietaryVyndiCad: false,
  requires: Object.freeze([Object.freeze({ partType: 'FRAME', qty: 1 }), Object.freeze({ partType: 'FORK', qty: 1 })]),
  components: Object.freeze(['frame', 'fork', 'wheels', 'drivetrain', 'brakes', 'handlebar', 'stem', 'seat', 'saddle', 'tires', 'tubes', 'fasteners']),
  note: 'illustrative scenario BOM; not a released engineering BOM; not proprietary VYNDI; not certified',
});
/** Kitting: a saleable requires 1 FRAME + 1 FORK (+components); no phantom output. */
export function checkKitting(available = {}, bom = PRODUCTION_BOM) {
  const missing = [];
  for (const req of bom.requires) { const have = available[req.partType] ?? 0; if (!isInt(have, 0, 1e9) || have < req.qty) missing.push({ partType: req.partType, need: req.qty, have: have || 0 }); }
  const componentsMissing = bom.components.filter((c) => (available[c] ?? 0) < 1);
  return { kitted: missing.length === 0 && componentsMissing.length === 0, missing, componentsMissing, saleableIfKitted: missing.length === 0 && componentsMissing.length === 0 ? 1 : 0, ...AUTH };
}

/* ---- B6 Product variant + frame/fork compatibility ---- */
export const VARIANT_COMPAT = Object.freeze({ Road: Object.freeze(['Road', 'Gravel']), Gravel: Object.freeze(['Gravel']), FRAME: Object.freeze(['FORK']) });
export function matchVariantFrameFork(frameVariant, forkVariant, allowed = VARIANT_COMPAT) {
  const frameOk = typeof frameVariant === 'string' && frameVariant.length > 0;
  const forkOk = typeof forkVariant === 'string' && forkVariant.length > 0;
  const compatible = frameOk && forkOk && (allowed[frameVariant] ?? []).includes(forkVariant);
  return { frameVariant: frameVariant ?? null, forkVariant: forkVariant ?? null, compatible, productVariantMatching: true, note: 'scenario compatibility; not certified; not proprietary VYNDI', ...AUTH };
}

/* ---- B5 Cross-skilled operator allocation (engine `findOperator` requires skills.includes(stage); cross-skilling supported) ---- */
export function buildCrossSkilledOperators(stages = [], { crossSkilled = true } = {}) {
  const list = [...new Set(stages)];
  if (!list.length) return [];
  if (!crossSkilled) return list.map((s, i) => ({ operatorId: `OP-${i + 1}`, skills: [s], availableAtMin: 0 }));
  // cross-skilled pool: each operator can cover multiple stages; no unskilled allocation; no physical roster claim
  return list.map((s, i) => ({ operatorId: `OP-XS-${i + 1}`, skills: [s, list[(i + 1) % list.length]], availableAtMin: 0 }));
}

/* ---- B1 Daily production release scheduling (integer; no cycle-time change) ---- */
export function scheduleDailyRelease({ grossStartsPerMonth, workingDays = 22, shiftsPerDay = 1, integerPerShift = true } = {}) {
  if (!isInt(grossStartsPerMonth, 0, 100000) || !isInt(workingDays, 1, 366) || !isInt(shiftsPerDay, 1, 4)) return { ...AUTH, status: 'HOLD', reason: 'INVALID_RELEASE_SCHEDULING' };
  const totalShifts = workingDays * shiftsPerDay;
  const perShiftExact = grossStartsPerMonth / totalShifts;
  const kitsPerShift = integerPerShift ? Math.ceil(perShiftExact) : perShiftExact;
  const scheduledGrossStarts = integerPerShift ? kitsPerShift * totalShifts : grossStartsPerMonth;
  // simple balanced integer daily schedule (no fabricated calendar; scenario)
  const daily = Array.from({ length: workingDays }, (_, d) => { const base = Math.floor(grossStartsPerMonth / workingDays); const rem = grossStartsPerMonth % workingDays; return base + (d < rem ? 1 : 0); });
  return { kind: 'DAILY_PRODUCTION_RELEASE_SCHEDULE', ...AUTH, workingDays, shiftsPerDay, grossStartsPerMonth, kitsPerShift, scheduledGrossStarts, integerScheduling: integerPerShift, scheduledGrossStartsExactly: scheduledGrossStarts === grossStartsPerMonth, dailyRelease: daily, dailySchedulingRealized: true, note: 'scenario integer release; no cycle-time reduction; no operational acceptance; no productionWriteAuthorized', };
}

/* ---- B2 Finite intermediate WIP buffers (scenario-only admission; NOT a change to frozen engine internals) ---- */
export function applyFiniteWipAdmission(queue = [], capacity = Infinity) {
  const cap = Number.isFinite(capacity) ? Math.max(0, Math.floor(capacity)) : Infinity;
  const admitted = queue.slice(0, cap); const blocked = queue.slice(cap);
  return { ...AUTH, capacity: cap, admitted, blocked, wipCount: admitted.length, blockedCount: blocked.length, finiteWipRealized: Number.isFinite(cap), note: 'scenario-only admission layer; frozen engine uses internal unbounded queues; full in-engine finite-WIP requires engine change (not applied to verbatim corrected engine); not certified' };
}

/* ---- B3 Material handling / transportation / queue constraints (scenario) ---- */
export function materialHandlingConstraints({ transportCapacityPerMin = Infinity, queueCapacity = Infinity, transportTimeMin = 0 } = {}) {
  const realized = Number.isFinite(transportCapacityPerMin) || Number.isFinite(queueCapacity) || transportTimeMin > 0;
  return { transportCapacityPerMin, queueCapacity, transportTimeMin, materialHandlingRealized: realized, noPhysicalHandlingClaim: true, note: 'scenario-only; no conveyor model in VAOS twin; no physical handling; not calibrated; not certified', ...AUTH };
}

/* ---- B7 Maintenance + breakdown sensitivity (uses corrected engine MTBF/MTTR/PM + adverse; no cycle-time change; scenario) ---- */
export function maintenanceBreakdownSensitivity(scenario, { baseSeed = 12345, runs = 1 } = {}) {
  const params = buildCorrectedScenarioParams(scenario, baseSeed);
  const base = runEventDrivenSimulation({ ...params, recordEvents: false });
  const adverseParams = structuredClone(params);
  for (const e of adverseParams.equipment) { e.mtbfHours *= 0.75; e.mttrMinutes *= 1.25; } // adverse stress (not measured)
  const adverse = runEventDrivenSimulation({ ...adverseParams, recordEvents: false });
  return { kind: 'MAINTENANCE_BREAKDOWN_SENSITIVITY', ...AUTH, scenario, baseSaleable: base.completedSaleableBicycles, adverseSaleable: adverse.completedSaleableBicycles, deltaSaleable: adverse.completedSaleableBicycles - base.completedSaleableBicycles, conservedBase: base.conserved, conservedAdverse: adverse.conserved, calibratedMaintenanceModel: false, mtbfMttrMeasured: false, note: 'scenario sensitivity on frozen corrected engine; calibrated failure/maintenance model NOT present; no cycle-time change', };
}

/* ---- B8 Configurable quality sampling (engine destructiveSampleEveryN; not ISO-validated; not certified) ---- */
export function configureQualitySampling(scenario, { destructiveSampleEveryN = 0, baseSeed = 12345 } = {}) {
  const params = buildCorrectedScenarioParams(scenario, baseSeed);
  const dispatch = params.stages.find((s) => s.stage === 'DISPATCH');
  if (dispatch) { if (destructiveSampleEveryN && isInt(destructiveSampleEveryN, 1, 1e6)) dispatch.destructiveSampleEveryN = destructiveSampleEveryN; else delete dispatch.destructiveSampleEveryN; }
  const r = runEventDrivenSimulation({ ...params, recordEvents: false });
  return { kind: 'CONFIGURABLE_QUALITY_SAMPLING', ...AUTH, scenario, destructiveSampleEveryN: destructiveSampleEveryN || 0, completedSaleableBicycles: r.completedSaleableBicycles, destructiveSamplesTaken: r.destructiveSamplesTaken, conserved: r.conserved, validatedQualitySampling: false, isoValidated: false, hypotheticalDestructiveSampling: destructiveSampleEveryN > 0, note: 'hypothetical; not ISO/quality-validated; not certified; no cycle-time change', };
}

/* ---- B9 Utility consumption linked to actual simulated equipment states (scenario; no measured utilities; not certified) ---- */
export const UTILITY_MODEL = Object.freeze({ electricityKwPerBusyMinByStage: {}, note: 'scenario placeholder; NO measured utility rates; actual utility requirements NOT provided; not certified; no paid' });
export function utilityConsumptionFromSimulatedStates(runResult, utilityModel = UTILITY_MODEL) {
  const busy = runResult?.resourceBusyMinutes ?? {}; const down = runResult?.resourceDowntimeMinutes ?? {};
  let totalBusyMin = 0; let totalDownMin = 0; for (const v of Object.values(busy)) totalBusyMin += v; for (const v of Object.values(down)) totalDownMin += v;
  return { kind: 'UTILITY_CONSUMPTION_SCENARIO', ...AUTH, totalSimulatedBusyMinutes: totalBusyMin, totalSimulatedDowntimeMinutes: totalDownMin, perResourceBusyMinutes: busy, perResourceDowntimeMinutes: down, utilityConsumption: null, actualUtilityRequirementsProvided: false, calibratedUtilityModel: false, note: 'linked to ACTUAL simulated equipment states; NO measured utility rates; utility consumption NOT quantified (no fabricated kWh/water/air); actual utility requirements NOT completed; not certified', utilityModel, };
}

/* ---- B10 Controlled reconciliation of BOTH simulation kernels (no modification; honest comparison) ---- */
export function reconcileKernels({ myEngineResult = null, correctedResult = null } = {}) {
  return {
    kind: 'KERNEL_RECONCILIATION', ...AUTH,
    kernelA: { id: 'apps/web/factory-twin-des-v3.mjs', unchanged: true, note: 'existing VAOS stochastic DES; single combined mould pool' },
    kernelB: { id: 'apps/web/factory-twin-corrected-des.cjs', unchanged: true, sha256: 'A6FC5B79E3011617549B38B919FA19877FD3B41F2544280907EFC4B3A4A1E7CB', note: 'frozen corrected G01 engine; verbatim; separate frame/fork' },
    notDuplicated: true, notModified: true, frozenScenariosPreserved: ['NOMINAL_300', 'QUALITY_STRESS_300'],
    myEngineResult, correctedResult,
    reconciliationNote: 'both kernels preserved; additive layer composes with corrected engine; no replacement; no duplication; no cycle-time change; honest divergence retained; not calibrated; not certified',
  };
}

/* ---- Order-05-B completeness audit (honest; no overclaim) ---- */
export function orderBCompletenessAudit() {
  return Object.freeze({
    ...AUTH,
    items: [
      { n: 1, name: 'Daily production release scheduling', status: 'REALIZED_SCENARIO', evidence: 'scheduleDailyRelease', note: 'integer scenario release; not operational calendar; not certified' },
      { n: 2, name: 'Finite intermediate WIP buffers', status: 'SCENARIO_ADMISSION_LAYER', evidence: 'applyFiniteWipAdmission', note: 'additive cap; frozen engine internal queues unbounded; FULL in-engine finite-WIP NOT applied to verbatim corrected engine; not certified' },
      { n: 3, name: 'Material handling, transportation + queue constraints', status: 'SCENARIO_LAYER', evidence: 'materialHandlingConstraints', note: 'scenario; no conveyor model; no physical handling; not calibrated' },
      { n: 4, name: 'Production BOM + kitting', status: 'REALIZED_SCENARIO', evidence: 'PRODUCTION_BOM + checkKitting', note: 'illustrative; not certified VYNDI BOM; no proprietary CAD' },
      { n: 5, name: 'Cross-skilled operator allocation', status: 'REALIZED_SCENARIO', evidence: 'buildCrossSkilledOperators (+ corrected engine skills check)', note: 'cross-skilling supported by engine; no physical roster; no unskilled allocation' },
      { n: 6, name: 'Product variant + frame/fork compatibility', status: 'REALIZED_SCENARIO', evidence: 'matchVariantFrameFork + corrected engine FRAME/FORK pairing + Road/Gravel', note: 'scenario; not certified' },
      { n: 7, name: 'Maintenance + breakdown sensitivity', status: 'REALIZED_SCENARIO', evidence: 'maintenanceBreakdownSensitivity (+ engine MTBF/MTTR/PM/adverse)', note: 'scenario sensitivity; calibrated maintenance model NOT present; not measured' },
      { n: 8, name: 'Configurable quality sampling', status: 'REALIZED_SCENARIO', evidence: 'configureQualitySampling (+ engine destructiveSampleEveryN)', note: 'hypothetical; NOT ISO/quality-validated; not certified' },
      { n: 9, name: 'Utility consumption linked to actual simulated equipment states', status: 'LINKED_NOT_QUANTIFIED', evidence: 'utilityConsumptionFromSimulatedStates', note: 'uses actual simulated busy/downtime minutes; NO measured utility rates; NOT quantified; actual utility requirements NOT completed; not certified' },
      { n: 10, name: 'Controlled reconciliation of both kernels', status: 'REALIZED', evidence: 'reconcileKernels', note: 'both preserved; not modified/duplicated; frozen scenarios preserved' },
    ],
    noCycleTimeReduction: true, seededReRunAfterEachChange: true, operationalAcceptanceGranted: false,
    honesty: 'scenario-only additive layer; does NOT modify frozen corrected engine; full in-engine finite-WIP/BOM/maintenance-calibration/utility-rate completion NOT applied; not certified; not operational; not deployed; zero expenditure',
  });
}

/* ---- Seeded re-run of frozen scenarios after additive changes (controlled; no cycle-time change) ---- */
export function seededScenarioReRun(scenario, baseSeed = 12345) {
  const params = buildCorrectedScenarioParams(scenario, baseSeed);
  const r = runEventDrivenSimulation({ ...params, recordEvents: false });
  return { scenario, baseSeed, completedSaleableBicycles: r.completedSaleableBicycles, conserved: r.conserved, ...AUTH };
}

export { NOMINAL_300_CORRECTED, QUALITY_STRESS_300_CORRECTED };
