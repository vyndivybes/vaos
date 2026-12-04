/**
 * VAOS Factory Twin - production capacity balancing (A08 extension).
 *
 * NON-DESTRUCTIVE wrapper around the existing stochastic discrete-event kernel
 * `simulateStochasticFactoryDes` (apps/web/factory-twin-des-v3.mjs). It does NOT
 * reimplement or duplicate the engine, and it does NOT reuse any "Gemini G01"
 * candidate. ChatGPT/JARVIS stated a corrected candidate exists as
 * `vaos-correction-audit.zip`; the corrected `corrected-des.cjs` is integrated separately
 * in `factory-twin-corrected-des-scenario.mjs`. This module independently measures empirical
 * probability from the EXISTING VAOS kernel and existing cycle-time
 * distributions.
 *
 * Honesty contract:
 *  - Never fabricates cycle times. Stage means/CVs stay at DEFAULT_DES_STAGES;
 *    only RESOURCE COUNTS and SCHEDULING knobs exposed by the engine are swept.
 *  - Everything is scenario-only. calibratedToPlant=false,
 *    productionWriteAuthorized=false, actionAuthorized=false,
 *    physicalFactoryVerified=false. P(>=target) is an EMPIRICAL estimate from
 *    seeded hypothetical distributions, NOT a production guarantee.
 *  - Original task baseline: target 300 saleable bicycles/month, 22 working
 *    days, 8h shift, 75% effective availability, 95% cumulative yield,
 *    316 minimum production starts. kitsPerShift is integer (integer batch
 *    scheduling); ceil(316/22)=15 scheduled starts/shift => 330 >= 316.
 */

import { simulateStochasticFactoryDes } from './factory-twin-des-v3.mjs';

export const CAPACITY_BALANCE_SCHEMA = 'VAOS_FACTORY_CAPACITY_BALANCE_V1';
export const MONTHLY_TARGET_SALEABLE = 300;
export const WORKING_DAYS_PER_MONTH = 22;
export const SHIFT_HOURS = 8;
export const REQUIRED_PROBABILITY = 0.95;
export const ORIGINAL_TASK_MIN_STARTS = 316;
export const ORIGINAL_TASK_CUMULATIVE_YIELD = 0.95;
export const ORIGINAL_TASK_AVAILABILITY = 0.75;
export const MAX_SAFE_SEED = 2147483647;

const AUTHORITY = Object.freeze({
  status: 'SCENARIO',
  calibratedToPlant: false,
  physicalFactoryVerified: false,
  productionWriteAuthorized: false,
  actionAuthorized: false,
  productionReleaseAllowed: false,
  purchaseIssueAllowed: false,
  externalCommunicationAllowed: false,
});

const isInt = (v, lo, hi) => Number.isSafeInteger(v) && v >= lo && v <= hi;
const isNum = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

/** kitsPerShift to hit `minStarts` total starts over `workingDays`, integer-rounded up. */
export function integerKitsPerShift(minStarts, workingDays = WORKING_DAYS_PER_MONTH) {
  if (!isInt(minStarts, 0, 100000) || !isInt(workingDays, 1, 366)) return 0;
  return Math.ceil(minStarts / workingDays);
}

/**
 * Baseline configuration mapped from the original task baseline onto the
 * EXISTING engine knobs. No cycle times are invented; everything not listed
 * falls back to the engine defaults (DEFAULT_DES_STAGES, firstPassYield etc.).
 */
export function originalTaskBaseline() {
  const kitsPerShift = integerKitsPerShift(ORIGINAL_TASK_MIN_STARTS, WORKING_DAYS_PER_MONTH);
  return Object.freeze({
    shifts: WORKING_DAYS_PER_MONTH,        // measured over a 22-day month (set internally; do not override)
    warmupShifts: 0,                       // measured window; engine warmup handled inside engine
    shiftHours: SHIFT_HOURS,
    utilizationPercent: ORIGINAL_TASK_AVAILABILITY * 100, // 75% effective availability
    kitsPerShift,                          // integer scheduling: 15/shift => 330 starts >= 316
    firstPassYield: ORIGINAL_TASK_CUMULATIVE_YIELD,       // 95% yield hypothesis
    productMixAlternation: true,           // Road / Gravel product variant matching (existing)
    provenance: 'ORIGINAL_TASK_BASELINE_ONTO_EXISTING_VAOS_DES_V3_KNOBS_NO_FABRICATED_CYCLE_TIMES',
  });
}

/** VAOS engine's own defaults (documented; not the original-task baseline). */
export function vaosEngineDefaults() {
  return Object.freeze({
    shifts: WORKING_DAYS_PER_MONTH, warmupShifts: 0, shiftHours: SHIFT_HOURS, utilizationPercent: 85,
    kitsPerShift: 12, firstPassYield: 0.94, reworkRecoveryProb: 0.8, maxReworkPasses: 1,
    productMixAlternation: true, provenance: 'VAOS_DES_V3_BUILTIN_DEFAULTS',
  });
}

function seedFor(baseSeed, i) {
  const s = (baseSeed + i * 2654435761) % MAX_SAFE_SEED;
  return (s >>> 0) || 1;
}

function monthlyGood(config, seed) {
  const r = simulateStochasticFactoryDes({ ...config, shifts: WORKING_DAYS_PER_MONTH, warmupShifts: 0, replications: 1, seed });
  return r && typeof r.projectedMonthlyGoodP50 === 'number' ? r.projectedMonthlyGoodP50 : NaN;
}

function percentile(sorted, p) {
  if (!sorted.length) return null;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))];
}

/**
 * Empirical probability of `target` saleable units/month from `n` seeded
 * single-replication runs of the EXISTING kernel. `replications` inside the
 * engine is fixed to 1; independence comes from distinct seeds. Monthly output
 * uses the engine's own `projectedMonthlyGoodP50` (steady good/shift * 22).
 */
export function sampleMonthlyGood(config, n, baseSeed) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('INVALID_CONFIG');
  if (!isInt(n, 1, 100000) || !isInt(baseSeed, 1, MAX_SAFE_SEED)) throw new Error('INVALID_SAMPLING');
  const samples = [];
  for (let i = 0; i < n; i++) {
    const m = monthlyGood(config, seedFor(baseSeed, i));
    if (Number.isFinite(m)) samples.push(m);
  }
  samples.sort((a, b) => a - b);
  return samples;
}

export function evaluateCapacityBalance(rawConfig = {}, options = {}) {
  const target = options.target ?? MONTHLY_TARGET_SALEABLE;
  const n = options.n ?? 200;
  const baseSeed = options.baseSeed ?? 20261128;
  const requiredProbability = options.requiredProbability ?? REQUIRED_PROBABILITY;
  if (!isInt(n, 1, 100000) || !isInt(baseSeed, 1, MAX_SAFE_SEED)) {
    return { kind: 'CAPACITY_BALANCE', ...AUTHORITY, status: 'HOLD', reason: 'INVALID_SAMPLING' };
  }
  if (!isNum(target, 1, 1000000) || !isNum(requiredProbability, 0, 1)) {
    return { kind: 'CAPACITY_BALANCE', ...AUTHORITY, status: 'HOLD', reason: 'INVALID_TARGET' };
  }
  // Strip caller attempts to override the measured window / inject unknowns.
  const { shifts, warmupShifts, replications, seed, ...rest } = rawConfig;
  const samples = sampleMonthlyGood(rest, n, baseSeed);
  const pAtLeast = samples.length ? samples.filter((m) => m >= target).length / samples.length : 0;
  const mean = samples.length ? Math.round(samples.reduce((a, b) => a + b, 0) / samples.length) : null;
  // Production conservation: run the engine once with replications to read its own material balance.
  const conservation = simulateStochasticFactoryDes({ ...rest, shifts: WORKING_DAYS_PER_MONTH, warmupShifts: 0, replications: Math.min(50, n), seed: baseSeed });
  return {
    kind: 'CAPACITY_BALANCE',
    schemaVersion: CAPACITY_BALANCE_SCHEMA,
    ...AUTHORITY,
    target, workingDaysPerMonth: WORKING_DAYS_PER_MONTH, n, validN: samples.length, baseSeed,
    requiredProbability,
    pAtLeastTarget: Number(pAtLeast.toFixed(4)),
    meetsRequiredProbability: pAtLeast >= requiredProbability,
    percentiles: { p10: percentile(samples, 0.1), p50: percentile(samples, 0.5), p90: percentile(samples, 0.9) },
    meanMonthlyGood: mean,
    minMonthlyGood: samples.length ? samples[0] : null,
    maxMonthlyGood: samples.length ? samples[samples.length - 1] : null,
    productionConservationVerified: conservation?.materialBalanceVerified === true,
    primaryConstraint: conservation?.primaryConstraint ?? null,
    bottleneckStageName: conservation?.stages?.length
      ? [...conservation.stages].sort((a, b) => b.meanUtilizationPercent - a.meanUtilizationPercent)[0].name
      : null,
    stages: conservation?.stages ?? [],
    // Honest scope: these assigned features are NOT yet present in the engine kernel.
    featureSupport: Object.freeze({
      finiteMouldPoolBlocking: true,          // existing engine
      finiteWipBuffersBetweenStages: false,   // NOT in kernel; not added here
      materialHandlingConstraints: 'kitting-in-flow-only', // factory-twin-flow kitting; not inside this DES
      productionBomKitting: false,            // NOT in kernel; not added here
      maintenanceCalibration: false,          // effective availability via utilizationPercent only; not calibrated
      productVariantMatching: 'Road-Gravel-alternation-only', // existing; not full BOM variant matching
      integerBatchScheduling: true,           // kitsPerShift integer + cureBatchSize integer
    }),
    correctedGeminiCandidateApplied: false,   // my-engine; corrected engine integrated in factory-twin-corrected-des-scenario.mjs
    caveat: 'Empirical P(>=target) from seeded hypothetical lognormal distributions of the EXISTING VAOS kernel; cycle times require stopwatch/MES calibration; NOT a production guarantee; scenario-only.',
  };
}

/**
 * Sweep additional production resources + scheduling alternatives. `variations`
 * is a list of partial configs merged onto `base`. Cycle times are never
 * altered. Ranked by measured pAtLeastTarget, then p50. Each entry keeps
 * scenario-only authority.
 */
export function sweepCapacityBalance(base = {}, variations = [], options = {}) {
  const results = variations.map((v, idx) => {
    const r = evaluateCapacityBalance({ ...base, ...v }, options);
    return { variationIndex: idx, variation: v, ...r };
  });
  results.sort((a, b) => (b.pAtLeastTarget - a.pAtLeastTarget) || ((b.percentiles?.p50 ?? 0) - (a.percentiles?.p50 ?? 0)));
  const best = results[0] ?? null;
  return {
    kind: 'CAPACITY_SWEEP', schemaVersion: CAPACITY_BALANCE_SCHEMA, ...AUTHORITY,
    target: options.target ?? MONTHLY_TARGET_SALEABLE,
    requiredProbability: options.requiredProbability ?? REQUIRED_PROBABILITY,
    variationsTested: results.length,
    anyMeetsRequiredProbability: results.some((r) => r.meetsRequiredProbability),
    best: best ? { variationIndex: best.variationIndex, variation: best.variation, pAtLeastTarget: best.pAtLeastTarget, percentiles: best.percentiles, primaryConstraint: best.primaryConstraint, bottleneckStageName: best.bottleneckStageName } : null,
    results,
    correctedGeminiCandidateApplied: false,
    caveat: 'Sweep varies resource counts/scheduling only; no cycle times fabricated; not calibrated; scenario-only.',
  };
}

/**
 * Honest self-report of which assigned features are completed vs missing.
 */
export function capacityFeatureAudit() {
  return Object.freeze({
    completedInExistingEngine: [
      'multi-shift stochastic DES', 'empirical cycle-time variance', 'inter-shift WIP carryover',
      'finite mould-pool blocking + mould turnaround', 'batch autoclave curing with effectiveBatchSize=min(batch,moulds)',
      'setup/changeover penalties', 'probabilistic QA first-pass + rework + scrap + maxReworkPasses',
      'integer kits scheduling', 'Road/Gravel productMixAlternation', 'seeded Monte Carlo percentiles', 'production material-balance check',
      'effective availability via utilizationPercent', 'scenario-only authority flags',
    ],
    addedByThisModule: ['empirical P(>=target) via seed-sweep of existing kernel', 'capacity-balancing sweep', 'non-destructive baseline mapping', 'integer kitsPerShift derivation'],
    missing: [
      'corrected engine integrated separately (factory-twin-corrected-des-scenario.mjs); THIS my-engine wrapper does not consume it',
      'finite WIP buffer caps between stages NOT in kernel',
      'production BOM kitting constraints NOT in kernel',
      'maintenance calibration NOT present (effective availability only; uncalibrated)',
      'full product-variant matching NOT present (Road/Gravel alternation only)',
      'cycle-time calibration to plant NOT present (calibratedToPlant=false)',
      '95% probability NOT achieved by baseline; see measured evidence',
    ],
  });
}

// ---------------------------------------------------------------------------
// CAPACITY OPTIMIZATION - INTEGRATION UPDATE (scenario configs only)
//
// ChatGPT/JARVIS reports it independently executed Gemini's capacity proposals
// and provides `vaos-capacity-optimization-evidence.zip`. That package IS
// present in ~/Downloads and is verified separately in
// `factory-twin-corrected-des-scenario.mjs` (verbatim corrected engine). The
// claims are reproduced on THAT corrected engine, NOT on this VAOS kernel; my
// measurements on `factory-twin-des-v3` are reported separately and honestly.
// Scenario-only; not certified. The original 8-hour production baseline
// (originalTaskBaseline, shiftHours=8) is PRESERVED for comparison. The two
// scenarios below are additive, configurable, SCENARIO-ONLY. NOT certified
// production capacity. Cycle times are NOT reduced artificially. No new
// dependency; no architecture reopened; no research repeated.
// ---------------------------------------------------------------------------

export const CAPACITY_OPTIMIZATION_EVIDENCE_PACKAGE = 'vaos-capacity-optimization-evidence.zip'; // PRESENT in ~/Downloads; verified (scenario-only; not certified)
export const ORIGINAL_BASELINE_SHIFT_HOURS = SHIFT_HOURS; // 8h preserved for comparison
export const NOMINAL_300_ID = 'NOMINAL_300';
export const QUALITY_STRESS_300_ID = 'QUALITY_STRESS_300';
export const CAPACITY_OPT_SCENARIO_REPORTED_SOURCE = 'ChatGPT/JARVIS-independent-execution-of-Gemini-capacity-proposals';

/** Features that must be completed before OPERATIONAL ACCEPTANCE. None implies acceptance. */
export const OPERATIONAL_ACCEPTANCE_REQUIREMENTS = Object.freeze([
  'daily production release scheduling',
  'finite WIP buffers',
  'material-handling constraints',
  'operator allocation',
  'actual utility requirements',
  'validated quality sampling',
]);
/** Why operational acceptance is NOT granted here. */
export const NOT_OPERATIONALLY_ACCEPTED = Object.freeze({
  accepted: false, status: 'SCENARIO', calibratedToPlant: false, physicalFactoryVerified: false,
  productionReleaseAllowed: false, productionWriteAuthorized: false, actionAuthorized: false,
  reason: 'scenario configuration only; see OPERATIONAL_ACCEPTANCE_REQUIREMENTS + reported-claim verification status; evidence package verified locally; see factory-twin-corrected-des-scenario.mjs reproduction',
});

function kitsForGrossStarts(grossStartsPerMonth, workingDays = WORKING_DAYS_PER_MONTH) {
  if (!isInt(grossStartsPerMonth, 0, 100000) || !isInt(workingDays, 1, 366)) return 0;
  return Math.ceil(grossStartsPerMonth / workingDays);
}

/**
 * NOMINAL_300 scenario. Scenario-only; not certified.
 * Honest engine mapping + what is NOT modelled.
 */
export const NOMINAL_300 = Object.freeze({
  id: NOMINAL_300_ID,
  kind: 'SCENARIO',
  ...NOT_OPERATIONALLY_ACCEPTED,
  targetSaleablePerMonth: MONTHLY_TARGET_SALEABLE,
  // Preserve original 8h baseline separately; this scenario is a distinct 9h configuration.
  shiftHours: 9,
  grossStartsPerMonth: 336,
  kitsPerShift: kitsForGrossStarts(336, WORKING_DAYS_PER_MONTH), // integer scheduling -> see scheduledGrossStarts
  scheduledGrossStarts: kitsForGrossStarts(336, WORKING_DAYS_PER_MONTH) * WORKING_DAYS_PER_MONTH, // 352 >= 336; 336 not divisible by 22
  integerBatchScheduling: true,
  // Independent frame + fork production lines (original task); separate pools NOT inside this DES kernel.
  frameMoulds: 5,
  forkMoulds: 3,
  independentFrameForkLines: true, // intent; engine has a single combined mould pool
  mouldModelNote: 'existing engine uses ONE combined mouldCount; separate frameMoulds/forkMoulds pools NOT modelled inside kernel; recorded for completeness; NOT claimed',
  majorEquipmentQuantities: 'existing VAOS major equipment quantities; no added/changed OEM; nothing purchased',
  // Reported by ChatGPT/JARVIS; NOT reproduced/verified locally.
  reportedReliabilityPercentUnderAssumedDowntime: 99.5,
  reportedReliabilityNote: 'observed SIMULATED reliability under ASSUMED downtime; NOT plant-measured MTBF/MTTR; NOT certified; not reproduced on THIS VAOS kernel; reproduced on corrected engine (factory-twin-corrected-des-scenario.mjs); not certified',
  cycleTimesReduced: false,
  missingBeforeOperationalAcceptance: OPERATIONAL_ACCEPTANCE_REQUIREMENTS,
  source: CAPACITY_OPT_SCENARIO_REPORTED_SOURCE,
  evidencePackage: CAPACITY_OPTIMIZATION_EVIDENCE_PACKAGE,
});

/** QUALITY_STRESS_300 scenario. Scenario-only; hypothetical destructive sampling + adverse MTBF/MTTR. */
export const QUALITY_STRESS_300 = Object.freeze({
  id: QUALITY_STRESS_300_ID,
  kind: 'SCENARIO',
  ...NOT_OPERATIONALLY_ACCEPTED,
  targetSaleablePerMonth: MONTHLY_TARGET_SALEABLE,
  shiftHours: 9.5,
  grossStartsPerMonth: 350,
  kitsPerShift: kitsForGrossStarts(350, WORKING_DAYS_PER_MONTH), // integer -> see scheduledGrossStarts
  scheduledGrossStarts: kitsForGrossStarts(350, WORKING_DAYS_PER_MONTH) * WORKING_DAYS_PER_MONTH, // 352 >= 350
  integerBatchScheduling: true,
  frameMoulds: 5,
  forkMoulds: 3,
  independentFrameForkLines: true,
  majorEquipmentQuantities: 'same major equipment as NOMINAL_300; nothing purchased',
  mouldModelNote: 'existing engine uses ONE combined mouldCount; separate frame/fork pools NOT modelled; NOT claimed',
  // Hypothetical stress; NOT plant-measured.
  hypotheticalDestructiveSampling: true,
  adverseMtbfMttr: true,
  validatedQualitySampling: false, // NOT validated here
  // Reported by ChatGPT/JARVIS; NOT reproduced/verified locally.
  reportedTargetAttainmentPercent: 100,
  reportedTargetAttainmentNote: '100% OBSERVED target attainment across 200 runs in ChatGPT/JARVIS execution; NOT reproduced on THIS VAOS kernel; reproduced on corrected engine (factory-twin-corrected-des-scenario.mjs); NOT a production guarantee; not certified',
  replicationsReported: 200,
  cycleTimesReduced: false,
  missingBeforeOperationalAcceptance: OPERATIONAL_ACCEPTANCE_REQUIREMENTS,
  source: CAPACITY_OPT_SCENARIO_REPORTED_SOURCE,
  evidencePackage: CAPACITY_OPTIMIZATION_EVIDENCE_PACKAGE,
});

export const CAPACITY_OPTIMIZATION_SCENARIOS = Object.freeze({ [NOMINAL_300_ID]: NOMINAL_300, [QUALITY_STRESS_300_ID]: QUALITY_STRESS_300 });

/** Best-effort, honest mapping of a scenario onto EXISTING engine knobs (no cycle-time changes). */
export function scenarioToEngineConfig(scenario = {}) {
  const kitsPerShift = isInt(scenario.kitsPerShift, 0, 200) ? scenario.kitsPerShift : undefined;
  const shiftHours = isNum(scenario.shiftHours, 1, 24) ? scenario.shiftHours : undefined;
  // Engine has a single combined mould pool; map combined frame+fork honestly; separate pools not modelled.
  const combinedMoulds = (isInt(scenario.frameMoulds, 1, 200) ? scenario.frameMoulds : 0) + (isInt(scenario.forkMoulds, 1, 200) ? scenario.forkMoulds : 0);
  const mouldCount = combinedMoulds > 0 ? combinedMoulds : undefined;
  const out = {};
  if (kitsPerShift !== undefined) out.kitsPerShift = kitsPerShift;
  if (shiftHours !== undefined) out.shiftHours = shiftHours;
  if (mouldCount !== undefined) out.mouldCount = mouldCount;
  return out; // reliability/MTBF/MTTR/WIP/BOM/operator/utility/quality NOT mapped (not in kernel); cycle times untouched
}

/** Evaluate a named scenario additively; baseline preserved; NOT operational acceptance. */
export function evaluateCapacityOptimizationScenario(scenarioId, options = {}) {
  const scenario = CAPACITY_OPTIMIZATION_SCENARIOS[scenarioId];
  if (!scenario) return { kind: 'CAPACITY_OPTIMIZATION_SCENARIO', ...NOT_OPERATIONALLY_ACCEPTED, status: 'HOLD', reason: 'UNKNOWN_SCENARIO', knownScenarios: Object.keys(CAPACITY_OPTIMIZATION_SCENARIOS) };
  const base = originalTaskBaseline(); // preserves original 8h baseline as the comparison base
  const engineConfig = scenarioToEngineConfig(scenario);
  const measured = evaluateCapacityBalance({ ...base, ...engineConfig }, { target: scenario.targetSaleablePerMonth ?? MONTHLY_TARGET_SALEABLE, n: options.n ?? 200, baseSeed: options.baseSeed ?? 20261128, requiredProbability: options.requiredProbability ?? REQUIRED_PROBABILITY });
  return {
    kind: 'CAPACITY_OPTIMIZATION_SCENARIO',
    schemaVersion: CAPACITY_BALANCE_SCHEMA,
    ...NOT_OPERATIONALLY_ACCEPTED,
    scenario,
    originalBaselineShiftHours: ORIGINAL_BASELINE_SHIFT_HOURS,
    scenarioShiftHours: scenario.shiftHours,
    engineMapping: engineConfig,
    engineMappingNote: 'best-effort onto EXISTING kernel knobs; separate frame/fork pools, reliability/MTBF-MTTR, finite-WIP, material-handling, operator, utility, validated-quality NOT mapped; cycle times unchanged',
    // My own real measured evidence on this engine; NOT ChatGPT/JARVIS's reported claims.
    measuredOnThisEngine: measured,
    reportedClaimsVerifiedLocally: false,
    evidencePackagePresent: true,
    evidencePackage: CAPACITY_OPTIMIZATION_EVIDENCE_PACKAGE,
    operationalAcceptanceRequirements: OPERATIONAL_ACCEPTANCE_REQUIREMENTS,
    operationalAcceptanceGranted: false,
  };
}

/** Honest readiness check for operational acceptance; never returns accepted=true here. */
export function assessOperationalAcceptance(scenarioId) {
  const s = CAPACITY_OPTIMIZATION_SCENARIOS[scenarioId] ?? null;
  return {
    scenarioId: scenarioId ?? null, scenarioKnown: Boolean(s),
    accepted: false, status: 'SCENARIO', ...NOT_OPERATIONALLY_ACCEPTED,
    requirements: OPERATIONAL_ACCEPTANCE_REQUIREMENTS.map((name) => ({ name, completed: false, evidence: null })),
    note: 'operational acceptance NOT granted; all requirements remain to be completed + independently verified; evidence package verified locally; see factory-twin-corrected-des-scenario.mjs reproduction',
  };
}

