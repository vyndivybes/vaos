/**
 * Product twin viewer state (Order 08 Task D; Issue #777 P4 spec 2.1-2.5).
 * Fail-closed rules: no invented material data, ply overlay locked without
 * a valid schedule, NO_APPROVED_SOLVER_DATA without a verified solver
 * receipt, CLT engine injected (PR #779 package) or explicit unavailable.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createProductViewerState,
  validatePlySchedule,
} from './factory-twin-product-viewer.mjs';

const PLY = (over = {}) => ({
  angleDeg: 0,
  thicknessMm: 0.25,
  material: { name: 'TEST-MATERIAL', E1: 135e9, E2: 10e9, G12: 5e9, nu12: 0.3 },
  ...over,
});
const SCHEDULE = { revision: 'SYNTHETIC-TEST-REV-0', plies: [PLY(), PLY({ angleDeg: 90 }), PLY()] };
const LOADS = { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 };
// ^ Mxy intentionally absent-named below in one case; full set used in valid case:
const FULL_LOADS = { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 };

test('ply schedule validation rejects missing material data (no invented defaults)', () => {
  assert.equal(validatePlySchedule(SCHEDULE).ok, true);
  const missingNu = { plies: [{ angleDeg: 0, thicknessMm: 0.25, material: { E1: 1, E2: 1, G12: 1 } }] };
  const r = validatePlySchedule(missingNu);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some(e => e.includes('nu12')));
  assert.equal(validatePlySchedule({ plies: [] }).ok, false);
  assert.equal(validatePlySchedule(null).ok, false);
  assert.equal(validatePlySchedule({ plies: [PLY({ thicknessMm: -1 })] }).ok, false);
});

test('view modes: sectional requires a clip plane first', () => {
  const v = createProductViewerState({ components: [{ id: 'frame' }, { id: 'fork' }] });
  assert.equal(v.getState().mode, 'solid');
  assert.equal(v.setMode('wireframe').ok, true);
  assert.equal(v.setMode('transparent').ok, true);
  assert.equal(v.setMode('sectional').ok, false);
  assert.equal(v.setClipPlane({ axis: 'x', offsetM: 0.5 }).ok, true);
  assert.equal(v.setMode('sectional').ok, true);
  assert.equal(v.setMode('x-ray').ok, false);
  assert.equal(v.setClipPlane({ axis: 'diagonal', offsetM: 0 }).ok, false);
});

test('component and ply selection are bounded; ply overlay locked without valid schedule', () => {
  const v = createProductViewerState({ components: [{ id: 'frame' }, { id: 'fork' }], schedule: SCHEDULE });
  assert.equal(v.selectComponent('fork').ok, true);
  assert.equal(v.selectComponent('wheel').ok, false);
  assert.equal(v.selectPly(1).ok, true);
  assert.equal(v.selectPly(99).ok, false);

  const locked = createProductViewerState({ components: [{ id: 'frame' }] });
  assert.equal(locked.selectPly(0).ok, false);
  assert.equal(locked.getState().plyOverlay, 'LOCKED_NO_VALID_SCHEDULE');
});

test('CLT delegation: unavailable without engine, passthrough with injected engine (test double)', () => {
  const noEngine = createProductViewerState({ schedule: SCHEDULE });
  const r1 = noEngine.computeLaminate(SCHEDULE, FULL_LOADS);
  assert.equal(r1.status, 'ENGINE_UNAVAILABLE');

  const calls = [];
  const stubEngine = {
    analyzeLaminate(input) {
      calls.push(input);
      return { abd: { A: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], B: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], D: [[2, 0, 0], [0, 2, 0], [0, 0, 2]] }, plyStresses: [] };
    },
  };
  const v = createProductViewerState({ schedule: SCHEDULE, laminateEngine: stubEngine });
  const r2 = v.computeLaminate(SCHEDULE, FULL_LOADS);
  assert.equal(r2.status, 'OK');
  assert.equal(r2.abd.D[0][0], 2);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].plies[0].thickness, 0.00025); // mm converted to m for engine
  assert.deepEqual(calls[0].loads, FULL_LOADS);

  const badLoads = v.computeLaminate(SCHEDULE, { Nx: 1 });
  assert.equal(badLoads.status, 'INVALID_LOADS');
  const badSchedule = v.computeLaminate({ plies: [{ angleDeg: 0 }] }, FULL_LOADS);
  assert.equal(badSchedule.status, 'INVALID_SCHEDULE');
});

test('stress view fails closed without verified solver evidence', () => {
  const v = createProductViewerState({});
  assert.equal(v.stressView().status, 'NO_APPROVED_SOLVER_DATA');
  const withSolver = createProductViewerState({
    solverEvidence: { solver: 'CalculiX', version: '2.20', loadCaseId: 'ISO4210-STATIC-01', timestampIso: '2026-12-08T00:00:00Z', units: 'MPa' },
  });
  const s = withSolver.stressView();
  assert.equal(s.status, 'OK');
  assert.equal(s.units, 'MPa');
  assert.equal(LOADS.Nx, FULL_LOADS.Nx); // sanity: fixtures consistent
});


test('shared canvas reference geometry filters components, clips triangles and admits only bounded ply overlays',async()=>{
 const {buildReferenceProductGeometry:g}=await import('./factory-twin-product-viewer.mjs');
 assert.equal(g().length,13);
 assert.equal(g({component:'frame'}).length,8);
 assert.equal(g({component:'fork'}).length,3);
 const clipped=g({section:.2,ply:3});
 assert.ok(clipped.some(m=>m.kind==='ply-3'));
 assert.ok(clipped.every(m=>m.positions.every((v,i)=>Number.isFinite(v)&&(i%3!==0||v<=.200000001))&&m.indices.every(i=>i>=0&&i<m.positions.length/3)));
 assert.ok(!g({ply:99}).some(m=>m.kind.startsWith('ply-')));
});
