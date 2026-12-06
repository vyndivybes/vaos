/**
 * VAOS Factory Twin — corrected event-driven scenario integration (A08).
 *
 * Reuses ChatGPT/JARVIS's independently-corrected, standalone engine
 * `factory-twin-corrected-des.cjs` (VERBATIM copy; `vaos-capacity-optimization-
 * evidence.zip`; `corrected-des.cjs`; SHA-256 recorded in evidence). It is a
 * separate scenario engine; it does NOT duplicate or modify VAOS's existing
 * `factory-twin-des-v3` kernel, nor my `factory-twin-capacity-balance` wrapper.
 * Nothing is reimplemented; nothing reduces cycle times; no VAOS source
 * replaced. CommonJS engine loaded from native ESM via `createRequire`; all VAOS
 * code stays native ESM + `node:test`. No production integration / no live OT.
 *
 * PROVENANCE/HONESTY (engine itself states): "Isolated correction candidate. No
 * production integration or live OT actions." Process + resource assumptions are
 * NOT OEM-qualified; `assumptions.provenance='SCENARIO'`; `availabilityModel`
 * NOT measured; `calibratedToPlant=false`. 200 seeded illustrative runs; NOT a
 * certified production forecast; NOT approval for expenditure. NOT operational
 * acceptance. Original 8h baseline preserved separately. NOT deployed. ₹0.
 */

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const corrected = require('./factory-twin-corrected-des.cjs');

export const runEventDrivenSimulation = corrected.runEventDrivenSimulation;
export const runSeededMonteCarlo = corrected.runSeededMonteCarlo;
export const isWithinShift = corrected.isWithinShift;
export const CORRECTED_DES_SOURCE = 'VAOS_G01_Engineering_Handover.zip::vaos-correction-audit.zip::corrected-des.cjs AND vaos-capacity-optimization-evidence.zip::corrected-des.cjs (verbatim; identical SHA-256 A6FC5B79E3011617549B38B919FA19877FD3B41F2544280907EFC4B3A4A1E7CB); G01 NOT merge-ready; scenario-only';

import {buildCorrectedScenarioParams} from './factory-twin-corrected-des-params.mjs';
export {buildCorrectedScenarioParams,SCENARIO_STAGE_DEFINITIONS,NOMINAL_300_CORRECTED,QUALITY_STRESS_300_CORRECTED} from './factory-twin-corrected-des-params.mjs';

/** Seeded Monte Carlo on the corrected engine. Conservation enforced by engine; throws on non-conserved. */
export function runCorrectedScenarioMonteCarlo(scenario, { runs = 200, baseSeed = 12345, target = 300 } = {}) {
  const results = Array.from({ length: runs }, (_, i) => runEventDrivenSimulation({ ...buildCorrectedScenarioParams(scenario, baseSeed + i * 104729), recordEvents: false }));
  if (results.some((r) => !r.conserved)) throw new Error('Conservation failure');
  const xs = results.map((r) => r.completedSaleableBicycles).sort((a, b) => a - b);
  const pct = (q) => xs[Math.floor(q * (xs.length - 1))];
  const hits = xs.filter((x) => x >= target).length;
  return {
    kind: 'CORRECTED_DES_SCENARIO', schemaVersion: 'VAOS_CORRECTED_DES_SCENARIO_V1', scenario,
    status: 'SCENARIO', calibratedToPlant: false, physicalFactoryVerified: false, productionWriteAuthorized: false, actionAuthorized: false, productionReleaseAllowed: false, accepted: false,
    runs, p10Saleable: pct(0.1), p50Saleable: pct(0.5), p90Saleable: pct(0.9), hits, probabilityMeetingTargetPct: (100 * hits) / runs,
    meetsProposed95PctObjective: hits / runs >= 0.95, conserved: true,
    source: CORRECTED_DES_SOURCE,
    honesty: 'reproduces recorded package evidence on this engine; scenario-only; not certified; not measured; no cycle-time reduction; not operational acceptance',
    operationalAcceptanceRequirementsNotCompleted: [
      'daily production release scheduling', 'finite WIP buffer caps (package itself notes NO finite intermediate WIP; meanWip is residual not true WIP)',
      'material-handling constraints (package notes NO material handling; kitting present but not physical handling)', 'operator allocation completion / no cross-skilling tested',
      'actual utility requirements', 'validated quality sampling (hypothetical destructive sampling; NOT ISO-validated)', 'physical commissioning / calibration', 'package NOTE: no daily release control; no physical validation',
    ],
  };
}
