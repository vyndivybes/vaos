/**
 * Order 08D P1: preferred planning-case qualification.
 * Preferred = 85% availability, 8h shift, gross 330 (ceiling), moulds 5F/3K.
 * Baseline (316/8h/75%/4-2) and 9h contingency retained for comparison.
 * Independent seed base (999000+) — not the tuning seeds. n=100 preferred,
 * n=50 stress/comparisons. Rolling 44-day run: controlled release paced
 * over 44 days; month split from DISPATCH completion traces (pre-scrap).
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCorrectedScenarioParams, runEventDrivenSimulation } from '../../apps/web/factory-twin-corrected-des-scenario.mjs';
import { runDesV2 } from '../../apps/web/factory-twin-corrected-des-v2.mjs';
import { buildTransportModel } from '../../apps/web/factory-twin-transport.mjs';

const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(q * (s.length - 1))]; };
function summarize(label, results) {
  const xs = results.map(r => r.completedSaleableBicycles);
  return {
    label, runs: results.length,
    conservedAll: results.every(r => r.conserved),
    p10: pct(xs, 0.1), p50: pct(xs, 0.5), p90: pct(xs, 0.9),
    probAtLeast300: xs.filter(x => x >= 300).length / xs.length,
  };
}
function runSet(label, n, baseSeed, mutate, v2opts = {}) {
  const results = [];
  for (let i = 0; i < n; i++) {
    const p = buildCorrectedScenarioParams(undefined, baseSeed + i * 104729);
    p.recordEvents = false;
    mutate(p);
    results.push(v2opts.v2
      ? runDesV2({ seed: baseSeed + i * 104729, grossStarts: p.grossStarts, controlledRelease: p.controlledRelease, releaseWindowDays: p.releaseWindowDays, transporterCount: p.transporterCount, transportTimesMin: p.transportTimesMin, stageBufferCaps: p.stageBufferCaps, overrides: { shiftHours: p.shiftHours, effectiveAvailability: p.effectiveAvailability, workingDays: p.workingDays, frameMouldCount: p.frameMouldCount, forkMouldCount: p.forkMouldCount, explicitDowntime: p.explicitDowntime, equipment: p.equipment, operators: p.operators, stages: p.stages } })
      : runEventDrivenSimulation(p));
  }
  return summarize(label, results);
}

const preferred = (p) => { p.grossStarts = 330; p.frameMouldCount = 5; p.forkMouldCount = 3; p.effectiveAvailability = 0.85; p.shiftHours = 8; };
const variants = [
  runSet('PREFERRED_AVAIL85_G330_BULK_n100', 100, 999000, preferred),
  runSet('PREFERRED_AVAIL85_G330_CONTROLLED_n100', 100, 999000, p => { preferred(p); p.controlledRelease = true; p.releaseWindowDays = 22; }, { v2: true }),
  runSet('PREFERRED_AVAIL85_DOWNTIME_STRESS_n50', 50, 555000, p => {
    preferred(p); p.explicitDowntime = true;
    for (const e of p.equipment) { e.mtbfHours *= 0.75; e.mttrMinutes *= 1.25; }
  }),
  runSet('CONTINGENCY_SHIFT9_G330_AVAIL75_n50', 50, 777000, p => { p.grossStarts = 330; p.frameMouldCount = 5; p.forkMouldCount = 3; p.shiftHours = 9; }),
  runSet('BASELINE_316_RECHECK_n50', 50, 999000, p => { p.grossStarts = 316; }),
];

// Rolling 44-day steady-state probe (single seeded run, eventLog month split)
const rollParams = buildCorrectedScenarioParams(undefined, 424242);
Object.assign(rollParams, {
  grossStarts: 660, workingDays: 44, shiftHours: 8, effectiveAvailability: 0.85,
  frameMouldCount: 5, forkMouldCount: 3, controlledRelease: true, releaseWindowDays: 44, recordEvents: true,
});
const roll = runDesV2({ seed: 424242, grossStarts: 660, controlledRelease: true, releaseWindowDays: 44, overrides: { workingDays: 44, shiftHours: 8, effectiveAvailability: 0.85, frameMouldCount: 5, forkMouldCount: 3, recordEvents: true } });
const monthMs = 22 * 1440;
const dispatchEvents = (roll.eventLog || []).filter(e => e.kind === 'STAGE_COMPLETE' && e.stage === 'DISPATCH');
const rolling = {
  horizonDays: 44,
  grossStarts: 660,
  saleableAtDay44: roll.completedSaleableBicycles,
  conserved: roll.conserved,
  dispatchCompletionsMonth1: dispatchEvents.filter(e => e.timeMin < monthMs).length,
  dispatchCompletionsMonth2: dispatchEvents.filter(e => e.timeMin >= monthMs).length,
  note: 'Dispatch completions are pre-scrap traces; saleable = completions minus 5% dispatch scrap (engine result at day 44). Steady-state month-2 rate is the carryover-corrected planning figure.',
};

const transport = buildTransportModel({ grossStartsPerMonth: 330 });
const evidence = {
  kind: 'ORDER08D_SCENARIO_VALIDATION',
  status: 'SCENARIO',
  calibratedToPlant: false,
  baselinePreserved: '316 gross / 8h / 75% / moulds 4F2K remains the approved baseline; preferred case is an explicit planning scenario, not a silent replacement.',
  preferredCase: { effectiveAvailability: 0.85, shiftHours: 8, grossStarts: 330, frameMoulds: 5, forkMoulds: 3 },
  variants,
  rolling44Day: rolling,
  labour: { operatorsInParams: buildCorrectedScenarioParams().operators.length },
  transportAt330: {
    legs: transport.legs.length,
    totalTransferMinPerUnit: transport.totalTransferMinPerUnit,
    requiredTransporters: transport.requiredTransporters,
  },
  energyNote: 'No measured energy data exists in this workspace; transport minutes and machine busy minutes (DES results) are the only energy drivers reported. No kWh figures invented.',
};
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../evidence/order08d-scenario-validation.json');
writeFileSync(out, JSON.stringify(evidence, null, 2));
for (const v of variants) console.log(`${v.label}: p50=${v.p50} P>=300=${v.probAtLeast300} conserved=${v.conservedAll}`);
console.log('ROLLING44:', JSON.stringify(rolling));
console.log('WROTE', out);
