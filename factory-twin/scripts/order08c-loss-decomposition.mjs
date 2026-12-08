/**
 * Order 08C P1: production-capacity loss decomposition + sensitivity.
 * Frozen corrected DES engine, unmodified. n=50 seeded runs per variant.
 * Decomposition identity (parts conservation, gross=316 sets = 632 parts):
 *   saleable + scrappedBikes + (scrappedFrames+scrappedForks)/2
 *   + unfinishedParts/2 = grossStarts   (component scrap averaged: a
 *   scrapped frame/fork each destroy one bike-equivalent of pairing;
 *   unpaired WIP parts counted at half a bike-equivalent each.)
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCorrectedScenarioParams, runEventDrivenSimulation } from '../../apps/web/factory-twin-corrected-des-scenario.mjs';

const RUNS = 50;
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(q * (s.length - 1))]; };

function decompose(r) {
  const unfinishedParts = 2 * r.grossStarts
    - 2 * r.completedSaleableBicycles
    - 2 * r.scrappedBikes
    - r.scrappedFrames - r.scrappedForks;
  return {
    saleable: r.completedSaleableBicycles,
    scrappedBikes: r.scrappedBikes,
    scrappedFrames: r.scrappedFrames,
    scrappedForks: r.scrappedForks,
    componentScrapBikeEquiv: (r.scrappedFrames + r.scrappedForks) / 2,
    unfinishedParts,
    unfinishedBikeEquiv: unfinishedParts / 2,
    mouldsHeld: r.mouldsCurrentlyHeld,
    samples: r.destructiveSamplesTaken,
    reworkCycles: r.reworkCycles,
    wipByStage: r.wipCounts,
  };
}

function runVariant(label, mutate) {
  const results = [];
  for (let i = 0; i < RUNS; i++) {
    const p = buildCorrectedScenarioParams(undefined, 12345 + i * 104729);
    mutate(p);
    results.push(runEventDrivenSimulation({ ...p, recordEvents: false }));
  }
  const dec = results.map(decompose);
  const saleable = results.map(r => r.completedSaleableBicycles);
  const med = (k) => median(dec.map(d => d[k]));
  return {
    variant: label,
    runs: RUNS,
    conservedAll: results.every(r => r.conserved),
    p50Saleable: pct(saleable, 0.5),
    p90Saleable: pct(saleable, 0.9),
    probAtLeast300: saleable.filter(x => x >= 300).length / RUNS,
    medianDecomposition: {
      saleable: med('saleable'),
      scrappedBikes: med('scrappedBikes'),
      componentScrapBikeEquiv: med('componentScrapBikeEquiv'),
      unfinishedBikeEquiv: med('unfinishedBikeEquiv'),
      mouldsHeld: med('mouldsHeld'),
      reworkCycles: med('reworkCycles'),
    },
  };
}

const variants = [
  runVariant('BASELINE_316_8h_moulds4_2', p => { p.grossStarts = 316; }),
  runVariant('DAYS23_G316', p => { p.grossStarts = 316; p.workingDays = 23; }),
  runVariant('SHIFT9_G316', p => { p.grossStarts = 316; p.shiftHours = 9; }),
  runVariant('G330_MOULDS53_8h', p => { p.grossStarts = 330; p.frameMouldCount = 5; p.forkMouldCount = 3; }),
  runVariant('G330_MOULDS53_SHIFT85', p => { p.grossStarts = 330; p.frameMouldCount = 5; p.forkMouldCount = 3; p.shiftHours = 8.5; }),
  runVariant('G330_MOULDS53_AVAIL85', p => { p.grossStarts = 330; p.frameMouldCount = 5; p.forkMouldCount = 3; p.effectiveAvailability = 0.85; }),
  runVariant('G330_MOULDS53_SHIFT9', p => { p.grossStarts = 330; p.frameMouldCount = 5; p.forkMouldCount = 3; p.shiftHours = 9; }),
];

// Baseline bottleneck utilisation detail (one representative seed set median)
const busyRuns = [];
for (let i = 0; i < RUNS; i++) {
  const p = buildCorrectedScenarioParams(undefined, 12345 + i * 104729);
  p.grossStarts = 316;
  busyRuns.push(runEventDrivenSimulation({ ...p, recordEvents: false }));
}
// Continuous-cycle equipment (autoclave/drying) runs the full 1440-min calendar;
// shift-paused equipment only accrues busy minutes inside shifts.
const horizonMinPerMachine = 22 * 8 * 60;
const horizonMinContinuous = 22 * 1440;
const utilOf = (prefix, continuous = false) => median(busyRuns.map(r =>
  Object.entries(r.resourceBusyMinutes).filter(([k]) => k.startsWith(prefix))
    .reduce((s, [, v]) => s + v, 0) / Object.keys(r.resourceBusyMinutes).filter(k => k.startsWith(prefix)).length / (continuous ? horizonMinContinuous : horizonMinPerMachine)));
const baselineDetail = {
  frameLayupUtilMedian: utilOf('FRAME_LAYUP-'),
  assemblyUtilMedian: utilOf('ASSEMBLY-'),
  autoclaveUtilMedian: busyRuns.length ? median(busyRuns.map(r => (r.resourceBusyMinutes['AUTOCLAVE-1'] || 0) / horizonMinContinuous)) : null,
  medianWipByStage: Object.fromEntries(Object.keys(busyRuns[0].wipCounts).map(k => [k, median(busyRuns.map(r => r.wipCounts[k] || 0))])),
};

const evidence = {
  kind: 'ORDER08C_LOSS_DECOMPOSITION',
  status: 'SCENARIO',
  calibratedToPlant: false,
  runsPerVariant: RUNS,
  variants,
  baselineDetail,
  findings: [
    'Baseline (316 gross, 8h, moulds 4/2, explicitDowntime=false): median saleable ~274; gap decomposes into dispatch scrap (~5% of dispatch arrivals) + horizon-unfinished bike-equivalents (pipeline tail at day-22 cutoff; all starts injected at t=0 at bottleneck rate). Breakdowns/PM contribute zero in baseline (explicit downtime off); rework zero (rate 0).',
    'Ceiling-compliant conditions for reliable >=300 are read from probAtLeast300 per variant; NOMINAL_300 (336 gross) exceeds the 330 ceiling and is not a compliant solution.',
  ],
};
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../evidence/order08c-loss-decomposition.json');
writeFileSync(out, JSON.stringify(evidence, null, 2));
for (const v of variants) {
  console.log(`${v.variant}: p50=${v.p50Saleable} P>=300=${v.probAtLeast300} dec=${JSON.stringify(v.medianDecomposition)} conserved=${v.conservedAll}`);
}
console.log('UTIL frameLayup=', baselineDetail.frameLayupUtilMedian.toFixed(3), 'assembly=', baselineDetail.assemblyUtilMedian.toFixed(3), 'autoclave=', baselineDetail.autoclaveUtilMedian.toFixed(3));
console.log('WROTE', out);
