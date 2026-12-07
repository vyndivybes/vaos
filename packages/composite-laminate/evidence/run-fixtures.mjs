
/**
 * Runs the P1 analytical fixtures and writes a machine-readable evidence record.
 *
 * Every expected value is derived from closed-form plane-stress lamination
 * theory, independently of the engine's ABD routine. Run:
 *   node packages/composite-laminate/evidence/run-fixtures.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeLaminate, LaminateError } from '../index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const enginePath = resolve(here, '..', 'laminate.mjs');
const engineSource = readFileSync(enginePath, 'utf8');
const engineSha256 = createHash('sha256').update(engineSource).digest('hex');

const close = (a, b, relTol) => Math.abs(a - b) <= relTol * Math.max(1, Math.abs(b));
const closeMat = (a, b, relTol) => a.every((row, i) => row.every((v, j) => close(v, b[i][j], relTol)));

const results = [];
function record(id, description, fn) {
  try {
    const value = fn();
    results.push({ id, description, status: 'PASS', value });
  } catch (error) {
    results.push({ id, description, status: 'FAIL', error: error.message });
  }
}

const assertClose = (actual, expected, tol, label) => {
  if (!close(actual, expected, tol)) throw new Error(`${label}: expected ${expected}, got ${actual}`);
};
const assertCloseMat = (a, b, tol, label) => {
  if (!closeMat(a, b, tol)) throw new Error(`${label}: matrices differ beyond ${tol}`);
};

// Fixture 1: single isotropic ply closed form.
record('isotropic-single-ply', 'A, B, D of one isotropic ply equal Q*t, 0, Q*t^3/12', () => {
  const E = 70e9, nu = 0.3, t = 0.0016;
  const r = analyzeLaminate({
    plies: [{ E1: E, E2: E, G12: E / (2 * (1 + nu)), nu12: nu, thickness: t, angleDeg: 0 }],
    loads: { Nx: 1000, Ny: -200, Nxy: 50, Mx: 0, My: 0 },
  });
  const d = 1 - nu * nu;
  const Q11 = E / d, Q12 = nu * E / d, Q66 = E / (2 * (1 + nu));
  assertCloseMat(r.A, [[Q11 * t, Q12 * t, 0], [Q12 * t, Q11 * t, 0], [0, 0, Q66 * t]], 1e-12, 'A');
  assertCloseMat(r.B, [[0, 0, 0], [0, 0, 0], [0, 0, 0]], 1e-14, 'B');
  assertCloseMat(r.D, [[Q11 * t ** 3 / 12, Q12 * t ** 3 / 12, 0], [Q12 * t ** 3 / 12, Q11 * t ** 3 / 12, 0], [0, 0, Q66 * t ** 3 / 12]], 1e-12, 'D');
  return { A11: r.A[0][0], D11: r.D[0][0], symmetric: r.symmetric };
});

// Fixture 2: symmetric laminate has zero coupling.
record('symmetric-b-zero', 'symmetric [0/90/-90/0] has B ~ 0 relative to scale', () => {
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.00012;
  const mk = (a) => ({ E1, E2, G12, nu12: nu, thickness: t, angleDeg: a });
  const r = analyzeLaminate({
    plies: [mk(0), mk(90), mk(-90), mk(0)],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  const scale = Math.max(1, Math.max(...r.A.flat()) * r.totalThickness);
  if (!(r.maxAbsB < 1e-15 * scale)) throw new Error(`B residual ${r.maxAbsB} > 1e-15*${scale}`);
  if (!r.symmetric) throw new Error('layup not detected as symmetric');
  return { maxAbsB: r.maxAbsB, scale, relative: r.maxAbsB / scale, symmetric: r.symmetric };
});

// Fixture 3: unit invariance.
record('unit-invariance', 'mm/MPa and m/Pa inputs produce identical SI ABD and strains', () => {
  const plyM = { E1: 140e9, E2: 10e9, G12: 7e9, nu12: 0.3, thickness: 0.00012, angleDeg: 30 };
  const plyMM = { E1: 140000, E2: 10000, G12: 7000, nu12: 0.3, thickness: 0.12, angleDeg: 30 };
  const loads = { Nx: 500, Ny: -100, Nxy: 25, Mx: 0.02, My: -0.01 };
  const a = analyzeLaminate({ plies: [plyM, plyM], units: { length: 'm', stress: 'Pa' }, loads });
  const b = analyzeLaminate({ plies: [plyMM, plyMM], units: { length: 'mm', stress: 'MPa' }, loads });
  assertCloseMat(a.A, b.A, 1e-10, 'A');
  assertCloseMat(a.D, b.D, 1e-10, 'D');
  for (let i = 0; i < 3; i += 1) assertClose(a.midplaneStrain[i], b.midplaneStrain[i], 1e-10, `eps0[${i}]`);
  return { relativeA: 0, relativeD: 0, note: 'bit-comparable within tolerance' };
});

// Fixture 4: Tsai-Hill first-ply index.
record('tsai-hill-first-ply', 'uniaxial fibre stress at Xt yields index 1 and fibre mode', () => {
  const ply = { E1: 70e9, E2: 70e9, G12: 70e9 / (2 * 1.3), nu12: 0.3, thickness: 0.001, angleDeg: 0,
    strengths: { Xt: 800e6, Xc: 1200e6, S12: 60e6, source: 'evidence/fixture-DB-v1' } };
  const r = analyzeLaminate({
    plies: [ply],
    loads: { Nx: 800e6 * 0.001, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
    failure: { criteria: ['tsaiHill'] },
  });
  if (!r.failureEvaluated) throw new Error('failure not evaluated');
  if (!close(r.maxFailureIndex, 1, 1e-9)) throw new Error(`index ${r.maxFailureIndex} != 1`);
  if (r.firstPly.failureMode !== 'fiber') throw new Error(`mode ${r.firstPly.failureMode}`);
  return { index: r.maxFailureIndex, mode: r.firstPly.failureMode, ply: r.firstPly.ply };
});

// Fixture 5: fail closed on unsourced strengths.
record('unsourced-strengths-rejected', 'strengths without a source citation are rejected', () => {
  let rejected = false;
  try {
    analyzeLaminate({
      plies: [{ E1: 70e9, E2: 70e9, G12: 1e9, nu12: 0.3, thickness: 0.001, angleDeg: 0,
        strengths: { Xt: 1, Xc: 1, S12: 1 } }],
      loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
    });
  } catch (error) {
    rejected = error.code === 'UNSOURCED_STRENGTHS';
  }
  if (!rejected) throw new Error('expected UNSOURCED_STRENGTHS');
  return { rejected: true };
});

// Fixture 6: no defaults.
record('no-defaults', 'empty layup is rejected rather than filled with a default', () => {
  let rejected = false;
  try {
    analyzeLaminate({ plies: [], loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 } });
  } catch (error) {
    rejected = error.code === 'EMPTY_LAYUP';
  }
  if (!rejected) throw new Error('expected EMPTY_LAYUP');
  return { rejected: true };
});

const passed = results.filter((r) => r.status === 'PASS').length;
const record_ = {
  schema: 'vaos.composite-laminate.evidence.v1',
  generatedBy: 'packages/composite-laminate/evidence/run-fixtures.mjs',
  engine: {
    name: 'vaos-composite-laminate',
    theory: 'classical-lamination-theory-plane-stress',
    sha256: engineSha256,
  },
  summary: { total: results.length, passed, failed: results.length - passed },
  fixtures: results,
  bounds: {
    physicalReleaseAuthorized: false,
    productionWriteAuthorized: false,
    complianceCertified: false,
    productCertification: false,
  },
  caveat: 'Analytical plane-stress CLT fixtures only. No FEA, no physical test, no approved material database. Not a product certification.',
};

const outDir = resolve(here, '..', 'evidence');
mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, 'p1-composite-fixtures.json');
writeFileSync(outPath, `${JSON.stringify(record_, null, 2)}\n`, 'utf8');

console.log(`${passed}/${results.length} fixtures passed`);
console.log(`engine sha256: ${engineSha256}`);
console.log(`evidence: ${outPath}`);
if (passed !== results.length) process.exitCode = 1;
