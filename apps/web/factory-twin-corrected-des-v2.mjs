/**
 * V2 corrected DES wrapper (Order 08C P3): finite stage buffers.
 * Loads factory-twin-corrected-des-v2.cjs (versioned copy of the frozen
 * v1 engine with opt-in p.stageBufferCaps blocking). The frozen v1
 * engine file and its recorded SHA-256 are preserved untouched.
 * With no caps, v2 behaviour is identical to v1 (tested equivalence).
 */
import { createRequire } from 'node:module';
import { buildCorrectedScenarioParams } from './factory-twin-corrected-des-scenario.mjs';

const require = createRequire(import.meta.url);
const v2 = require('./factory-twin-corrected-des-v2.cjs');

export const runEventDrivenSimulationV2 = v2.runEventDrivenSimulation;
export const CORRECTED_DES_V2_SOURCE = 'factory-twin-corrected-des-v2.cjs (v2 of verbatim corrected-des.cjs A6FC5B79E3011617549B38B919FA19877FD3B41F2544280907EFC4B3A4A1E7CB; opt-in stageBufferCaps blocking; caps-off identical to v1)';

/** Build v1 scenario params, then apply optional caps/gross overrides. */
export function buildV2Params({ scenario, seed = 12345, grossStarts, stageBufferCaps, controlledRelease, releaseWindowDays, transporterCount, transportTimesMin, overrides } = {}) {
  const p = buildCorrectedScenarioParams(scenario, seed);
  if (grossStarts !== undefined) p.grossStarts = grossStarts;
  if (stageBufferCaps !== undefined) p.stageBufferCaps = stageBufferCaps;
  if (controlledRelease !== undefined) p.controlledRelease = controlledRelease;
  if (releaseWindowDays !== undefined) p.releaseWindowDays = releaseWindowDays;
  if (transporterCount !== undefined) p.transporterCount = transporterCount;
  if (transportTimesMin !== undefined) p.transportTimesMin = transportTimesMin;
  if (overrides) Object.assign(p, overrides);
  return p;
}

export function runDesV2(opts = {}) {
  return runEventDrivenSimulationV2(buildV2Params(opts));
}
