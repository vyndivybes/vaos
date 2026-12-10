/**
 * Order 08B P4 validation numbers: analytical assumptions vs corrected DES.
 * Runs the frozen corrected engine (verbatim) at n=50 seeds for a quick
 * validation pass; historical n=200 evidence remains in the register.
 * Output: factory-twin/evidence/order08b-des-validation.json
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildCorrectedScenarioParams,
  runEventDrivenSimulation,
  runCorrectedScenarioMonteCarlo,
} from '../../apps/web/factory-twin-corrected-des-scenario.mjs';
import { verifyProductionAssumptions } from '../../apps/web/factory-twin-assumptions.mjs';
import { buildTransportModel } from '../../apps/web/factory-twin-transport.mjs';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../evidence/order08b-des-validation.json');
const RUNS = 50;
const pct = (xs, q) => xs[Math.floor(q * (xs.length - 1))];

// Baseline (defaults): 8h shift scenario params from the corrected engine defaults
const baselineResults = [];
for (let i = 0; i < RUNS; i++) {
  const p = buildCorrectedScenarioParams(undefined, 12345 + i * 104729);
  // engine gross-starts default is applied inside runEventDrivenSimulation when unset;
  // force the founder baseline explicitly for a defined experiment:
  p.grossStarts = 316;
  baselineResults.push(runEventDrivenSimulation({ ...p, recordEvents: false }));
}
const saleable = baselineResults.map(r => r.completedSaleableBicycles).sort((a, b) => a - b);
const baseline = {
  grossStarts: 316,
  runs: RUNS,
  conservedAll: baselineResults.every(r => r.conserved),
  p10Saleable: pct(saleable, 0.1),
  p50Saleable: pct(saleable, 0.5),
  p90Saleable: pct(saleable, 0.9),
  probAtLeast300: saleable.filter(x => x >= 300).length / RUNS,
};

const nominal = runCorrectedScenarioMonteCarlo('NOMINAL_300', { runs: RUNS });
const assumptions = verifyProductionAssumptions();
const transport = buildTransportModel({ grossStartsPerMonth: 316 });

const evidence = {
  kind: 'ORDER08B_DES_VALIDATION',
  status: 'SCENARIO',
  calibratedToPlant: false,
  note: 'Quick validation pass n=50 per scenario; historical n=200 evidence retained in A01-A15 register. Analytical capacity (assumptions module) is a cross-check, not a DES result.',
  analytical: {
    bottleneck: assumptions.bottleneck,
    monthlyGrossCapacity: assumptions.monthlyGrossCapacity,
    acceptedFromBaseline: assumptions.acceptedFromBaseline,
    consistent: assumptions.consistent,
    checks: assumptions.checks,
  },
  desBaseline316: baseline,
  desNominal300: nominal,
  transport: {
    legs: transport.legs.length,
    totalTransferMinPerUnit: transport.totalTransferMinPerUnit,
    workloadMinPerDay: transport.workloadMinPerDay,
    requiredTransporters: transport.requiredTransporters,
    assumptions: transport.assumptions,
  },
};
writeFileSync(out, JSON.stringify(evidence, null, 2));
console.log('BASELINE', JSON.stringify(baseline));
console.log('NOMINAL keys:', Object.keys(nominal), JSON.stringify(nominal).slice(0, 400));
console.log('ANALYTICAL consistent=', assumptions.consistent, 'monthlyGross=', assumptions.monthlyGrossCapacity, 'accepted=', assumptions.acceptedFromBaseline);
console.log('TRANSPORT legs=', transport.legs.length, 'required=', transport.requiredTransporters);
console.log('WROTE', out);
