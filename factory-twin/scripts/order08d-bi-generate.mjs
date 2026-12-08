/**
 * Order 08D P4: generate the BI dashboard data module from persisted
 * DES evidence (no invented values). Output:
 * apps/web/factory-command-v5-bi-data.mjs (browser-safe, no imports).
 * Re-run after regenerating evidence JSON files.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTransportModel } from '../../apps/web/factory-twin-transport.mjs';
import { buildCorrectedScenarioParams } from '../../apps/web/factory-twin-corrected-des-scenario.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const scen = JSON.parse(readFileSync(join(root, 'factory-twin/evidence/order08d-scenario-validation.json'), 'utf8'));
const loss = JSON.parse(readFileSync(join(root, 'factory-twin/evidence/order08c-loss-decomposition.json'), 'utf8'));
const byLabel = (arr, label) => arr.find(v => v.variant === label || v.label === label);
const transport = buildTransportModel({ grossStartsPerMonth: 330 });
const operators = buildCorrectedScenarioParams().operators.length;

const baselineVar = byLabel(loss.variants, 'BASELINE_316_8h_moulds4_2');
const data = {
  generatedFrom: ['factory-twin/evidence/order08d-scenario-validation.json', 'factory-twin/evidence/order08c-loss-decomposition.json'],
  status: 'SCENARIO',
  planned: {
    grossBaseline: 316, grossCeiling: 330, acceptedTarget: 300,
    preferredCase: scen.preferredCase,
    contingency: { shiftHours: 9, grossStarts: 330 },
    baselinePreserved: scen.baselinePreserved,
  },
  simulated: {
    baseline316: { p50: baselineVar.p50Saleable, probAtLeast300: baselineVar.probAtLeast300, runs: baselineVar.runs },
    preferredAvail85: { p50: byLabel(scen.variants, 'PREFERRED_AVAIL85_G330_BULK_n100')?.p50, probAtLeast300: byLabel(scen.variants, 'PREFERRED_AVAIL85_G330_BULK_n100')?.probAtLeast300, runs: 100 },
    preferredControlledRelease: { p50: byLabel(scen.variants, 'PREFERRED_AVAIL85_G330_CONTROLLED_n100')?.p50 },
    downtimeStress: { p50: byLabel(scen.variants, 'PREFERRED_AVAIL85_DOWNTIME_STRESS_n50')?.p50 },
    shift9Contingency: { p50: byLabel(scen.variants, 'CONTINGENCY_SHIFT9_G330_AVAIL75_n50')?.p50 },
    rollingMonth2DispatchCompletions: scen.rolling44Day.dispatchCompletionsMonth2,
  },
  actual: { status: 'UNAVAILABLE_NO_SOURCED_ACTUALS', note: 'No measured production actuals exist in this workspace; actual lane is intentionally empty.' },
  losses: baselineVar.medianDecomposition,
  bottleneck: { stage: 'FRAME_LAYUP', utilisation: loss.baselineDetail.frameLayupUtilMedian },
  oeeProxy: {
    status: 'SCENARIO_PROXY_NOT_MEASURED',
    formula: 'availability x bottleneck utilisation x (1 - dispatch scrap rate)',
    preferred: Number((0.85 * loss.baselineDetail.frameLayupUtilMedian * 0.95).toFixed(4)),
    baseline: Number((0.75 * loss.baselineDetail.frameLayupUtilMedian * 0.95).toFixed(4)),
  },
  labour: { operatorsInScenarioParams: operators },
  transport: { legs: transport.legs.length, minPerUnit: Number(transport.totalTransferMinPerUnit.toFixed(2)), requiredTransporters: transport.requiredTransporters },
  finance: {
    status: 'UNAVAILABLE_NO_SOURCED_FINANCIAL_INPUTS',
    note: 'Existing advisory modules (business-planning-cycle, startup-support-brief) hold no sourced CAPEX/OPEX/cash-flow figures. No values invented.',
  },
};
const out = join(root, 'apps/web/factory-command-v5-bi-data.mjs');
const body = `/**\n * GENERATED from DES evidence — do not edit by hand.\n * Generator: factory-twin/scripts/order08d-bi-generate.mjs\n * Sources: ${data.generatedFrom.join(', ')}\n * All values SCENARIO unless labelled. Actuals/finance lanes are explicit UNAVAILABLE (no sourced data in repo).\n */\nexport const BI_DATA = Object.freeze(${JSON.stringify(data, null, 2)});\n`;
writeFileSync(out, body);
console.log('WROTE', out);
console.log('simulated preferred p50=', data.simulated.preferredAvail85.p50, 'baseline p50=', data.simulated.baseline316.p50, 'oeeProxy preferred=', data.oeeProxy.preferred);
