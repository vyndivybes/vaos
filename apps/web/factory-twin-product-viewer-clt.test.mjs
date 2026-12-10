/**
 * Integration: product-viewer adapter wired to the REAL PR #779 CLT
 * engine (packages/composite-laminate). Fixture material values below
 * are a labelled synthetic test fixture (SYNTHETIC_TEST_FIXTURE),
 * not VYNDI/VAVE material data and not an approved layup.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProductViewerState } from './factory-twin-product-viewer.mjs';
import { analyzeLaminate } from '../../packages/composite-laminate/index.mjs';

const MAT = { name: 'SYNTHETIC_TEST_FIXTURE', E1: 135e9, E2: 10e9, G12: 5e9, nu12: 0.3 };
const SCHEDULE = {
  revision: 'SYNTHETIC-TEST-REV-0',
  plies: [0, 90, 90, 0].map(angleDeg => ({ angleDeg, thicknessMm: 0.25, material: MAT })),
};
const LOADS = { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 };

test('real CLT engine through adapter: symmetric layup gives B ~ 0 and positive A/D', () => {
  const viewer = createProductViewerState({ schedule: SCHEDULE, laminateEngine: { analyzeLaminate } });
  const r = viewer.computeLaminate(SCHEDULE, LOADS);
  assert.equal(r.status, 'OK', JSON.stringify(r));
  assert.equal(r.analysisKind, 'ANALYTICAL_CLT');
  assert.equal(r.certification, false);
  assert.equal(r.physicalValidation, false);
  const { A, B, D } = r.abd;
  const maxA = Math.max(...A.flat().map(Math.abs));
  for (const row of B) for (const v of row) assert.ok(Math.abs(v) <= 1e-9 * maxA + 1e-6, `B must vanish for symmetric layup, got ${v}`);
  // Balanced 2+2 [0/90]s: equal 0/90 thickness -> A11 ~= A22, both positive.
  assert.ok(Math.abs(A[0][0] - A[1][1]) <= 1e-9 * maxA && A[1][1] > 0, `A11~=A22>0 expected, got ${A[0][0]} vs ${A[1][1]}`);
  assert.ok(D[0][0] > 0 && D[1][1] > 0 && D[2][2] > 0, 'D diag positive');
});

test('adapter mm->m conversion matches direct engine call', () => {
  const viewer = createProductViewerState({ schedule: SCHEDULE, laminateEngine: { analyzeLaminate } });
  const viaAdapter = viewer.computeLaminate(SCHEDULE, LOADS);
  const direct = analyzeLaminate({
    plies: SCHEDULE.plies.map(p => ({ angleDeg: p.angleDeg, thickness: p.thicknessMm / 1000, E1: MAT.E1, E2: MAT.E2, G12: MAT.G12, nu12: MAT.nu12 })),
    loads: { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    assert.ok(Math.abs(viaAdapter.abd.A[i][j] - direct.A[i][j]) <= 1e-9 * Math.max(1, Math.abs(direct.A[i][j])), `A[${i}][${j}] mismatch`);
  }
});


test('browser CLT distribution is byte-equivalent to the canonical analytical engine', async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('../../packages/composite-laminate/laminate.mjs',import.meta.url),'utf8');
 const browser=await readFile(new URL('./factory-twin-clt-engine.mjs',import.meta.url),'utf8');
 assert.equal(browser.replace(/\r\n/g,'\n'),source.replace(/\r\n/g,'\n'));
 const engine=await import('./factory-twin-clt-engine.mjs');
 assert.equal(typeof engine.analyzeLaminate,'function');
});
