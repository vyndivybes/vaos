/**
 * Order 08E P3: finite-buffer + transport-pool effect quantification
 * on the preferred planning case (AVAIL85/G330/moulds5-3), n=30/variant.
 * Frozen v1 untouched; DES v2 opt-in mechanisms only.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDesV2 } from '../../apps/web/factory-twin-corrected-des-v2.mjs';

const RUNS = 30;
const pct = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(q * (s.length - 1))]; };
const base = { grossStarts: 330, controlledRelease: false };
const pref = (extra) => ({ seed: 2025000, overrides: { effectiveAvailability: 0.85, shiftHours: 8, frameMouldCount: 5, forkMouldCount: 3 }, ...extra });

function run(label, optsFactory) {
  const results = [];
  for (let i = 0; i < RUNS; i++) {
    const opts = optsFactory(2025000 + i * 104729);
    results.push(runDesV2({ ...opts, grossStarts: 330 }));
  }
  const xs = results.map(r => r.completedSaleableBicycles);
  const blocked = results.map(r => Object.values(r.resourceBlockedMinutes || {}).reduce((s, v) => s + v, 0));
  const med = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  return {
    label, runs: RUNS, conservedAll: results.every(r => r.conserved),
    p50Saleable: pct(xs, 0.5), probAtLeast300: xs.filter(x => x >= 300).length / RUNS,
    medianBlockedMinutesTotal: med(blocked),
    medianTransportLegs: med(results.map(r => r.transportCompletedLegs || 0)),
  };
}

const TIMES = { 'FRAME_LAYUP>FRAME_MOULDING': 2, 'DEMOULDING>AUTOCLAVE': 6, 'DEMOULDING>MACHINING': 3, 'ASSEMBLY>DISPATCH': 2, 'KITTING>FRAME_LAYUP': 2, 'KITTING>FORK_LAYUP': 2 };
const variants = [
  run('PREFERRED_NOCAPS_NOTRANSPORT', (seed) => pref({ seed })),
  run('PREFERRED_GENEROUSCAPS', (seed) => pref({ seed, stageBufferCaps: { FRAME_LAYUP: 100000, AUTOCLAVE: 100000 } })),
  run('PREFERRED_TIGHTCAPS', (seed) => pref({ seed, stageBufferCaps: { FRAME_LAYUP: 4, FRAME_MOULDING: 4, AUTOCLAVE: 8, ASSEMBLY: 6 } })),
  run('PREFERRED_TRANSPORT_POOL999', (seed) => pref({ seed, transporterCount: 999, transportTimesMin: TIMES })),
  run('PREFERRED_TRANSPORT_POOL1', (seed) => pref({ seed, transporterCount: 1, transportTimesMin: TIMES })),
  run('PREFERRED_CONTROLLED_RELEASE', (seed) => pref({ seed, controlledRelease: true, releaseWindowDays: 22 })),
];
const evidence = {
  kind: 'ORDER08E_BUFFER_TRANSPORT_EFFECTS', status: 'SCENARIO', calibratedToPlant: false, runsPerVariant: RUNS,
  note: 'Preferred case = AVAIL85/8h/G330/moulds5-3. Caps-off/generous must match; tight caps and pool=1 quantify blocking/contention cost. Frozen v1 untouched.',
  variants,
};
const out = resolve(dirname(fileURLToPath(import.meta.url)), '../evidence/order08e-buffer-effects.json');
writeFileSync(out, JSON.stringify(evidence, null, 2));
for (const v of variants) console.log(`${v.label}: p50=${v.p50Saleable} P>=300=${v.probAtLeast300} blockedMed=${Math.round(v.medianBlockedMinutesTotal)} legsMed=${v.medianTransportLegs} conserved=${v.conservedAll}`);
console.log('WROTE', out);
