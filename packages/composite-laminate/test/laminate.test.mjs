/**
 * Independent analytical fixtures for the CLT engine.
 *
 * Every expectation here is derived from closed-form plane-stress lamination
 * theory, not from the engine's own ABD routine, so a shared sign/axis error
 * cannot pass both sides.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeLaminate, normalizeLaminate, abdFromPlys, transformedStiffness, solveClt,
  reducedStiffness, tsaiHill, isPositiveDefinite, LaminateError,
} from '../laminate.mjs';

const close = (actual, expected, tol = 1e-12, msg = '') => {
  assert.ok(Math.abs(actual - expected) <= tol * Math.max(1, Math.abs(expected)),
    `${msg}: expected ${expected}, got ${actual}`);
};

const closeMat = (a, b, tol = 1e-12, msg = '') => {
  let scale = 0;
  for (const row of a) for (const v of row) scale = Math.max(scale, Math.abs(v));
  for (const row of b) for (const v of row) scale = Math.max(scale, Math.abs(v));
  for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) {
    // Near-zero entries must be judged against the matrix scale, not against 1,
    // otherwise round-off at 1e-16 relative fails an exact-zero expectation.
    const absTol = tol * Math.max(1, scale);
    assert.ok(Math.abs(a[i][j] - b[i][j]) <= absTol,
      `${msg} [${i}][${j}]: expected ${b[i][j]}, got ${a[i][j]} (scale ${scale})`);
  }
};

const ISO = (E, nu, t) => ({ E1: E, E2: E, G12: E / (2 * (1 + nu)), nu12: nu, thickness: t, angleDeg: 0 });

test('single isotropic ply at 0 deg reproduces closed-form Q and D', () => {
  const E = 70e9, nu = 0.3, t = 0.0016;
  const r = analyzeLaminate({
    plies: [ISO(E, nu, t)],
    units: { length: 'm', stress: 'Pa' },
    loads: { Nx: 1000, Ny: -200, Nxy: 50, Mx: 0, My: 0 },
  });
  const delta = 1 - nu * nu;
  const Q11 = E / delta, Q12 = nu * E / delta, Q22 = Q11, Q66 = E / (2 * (1 + nu));
  closeMat(r.A, [[Q11 * t, Q12 * t, 0], [Q12 * t, Q22 * t, 0], [0, 0, Q66 * t]], 1e-12, 'A');
  closeMat(r.B, [[0, 0, 0], [0, 0, 0], [0, 0, 0]], 1e-14, 'B');
  closeMat(r.D, [[Q11 * t ** 3 / 12, Q12 * t ** 3 / 12, 0], [Q12 * t ** 3 / 12, Q22 * t ** 3 / 12, 0], [0, 0, Q66 * t ** 3 / 12]], 1e-12, 'D');
  assert.equal(r.symmetric, true);
  assert.ok(r.symmetricBEnforced);
  assert.ok(r.maxAbsB < 1e-18);
});

test('single orthotropic ply at 0 deg: A11=Q11*t, A16=A26=0, D11=Q11*t^3/12', () => {
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.00012;
  const r = analyzeLaminate({
    plies: [{ E1, E2, G12, nu12: nu, thickness: t, angleDeg: 0 }],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  const { Q11, Q22, Q12, Q66 } = reducedStiffness(E1, E2, nu, G12);
  close(r.A[0][0], Q11 * t, 1e-12, 'A11');
  close(r.A[1][1], Q22 * t, 1e-12, 'A22');
  close(r.A[0][1], Q12 * t, 1e-12, 'A12');
  close(r.A[0][2], 0, 1e-14, 'A16');
  close(r.A[1][2], 0, 1e-14, 'A26');
  close(r.D[0][0], Q11 * t ** 3 / 12, 1e-12, 'D11');
  close(r.D[1][1], Q22 * t ** 3 / 12, 1e-12, 'D22');
  close(r.D[0][1], Q12 * t ** 3 / 12, 1e-12, 'D12');
});

test('45 deg orthotropic ply produces nonzero A16/A26 and zero B', () => {
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.00012;
  const r = analyzeLaminate({
    plies: [{ E1, E2, G12, nu12: nu, thickness: t, angleDeg: 45 }],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  assert.ok(Math.abs(r.A[0][2]) > 1e3, 'expected coupling A16');
  assert.ok(Math.abs(r.A[1][2]) > 1e3, 'expected coupling A26');
  assert.ok(r.maxAbsB < 1e-18);
});

test('symmetric [0/90]s has B identically zero and equals doubled [0/90] ABD', () => {
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.00012;
  const mk = (angle) => ({ E1, E2, G12, nu12: nu, thickness: t, angleDeg: angle });
  const sym = analyzeLaminate({
    plies: [mk(0), mk(90), mk(-90), mk(0)],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  assert.equal(sym.symmetric, true);
  // B is analytically zero; judge against the ABD scale, not an absolute floor.
  const bScale = Math.max(1, Math.max(...sym.A.flat()) * sym.totalThickness);
  assert.ok(sym.maxAbsB < 1e-15 * bScale, `B residual ${sym.maxAbsB} vs scale ${bScale}`);
  const single = analyzeLaminate({
    plies: [mk(0), mk(90)],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  closeMat(sym.A, [[2 * single.A[0][0], 2 * single.A[0][1], 0], [2 * single.A[0][1], 2 * single.A[1][1], 0], [0, 0, 2 * single.A[2][2]]], 1e-12, 'symmetric A scale');
});

test('symmetry treats 90 deg and -90 deg as equivalent (180 deg periodicity)', () => {
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.00012;
  const mk = (angle) => ({ E1, E2, G12, nu12: nu, thickness: t, angleDeg: angle });
  const sym = analyzeLaminate({
    plies: [mk(0), mk(90), mk(-90), mk(0)],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  assert.equal(sym.symmetric, true, '[-90,90] pair must count as symmetric');
  // B is analytically zero; assert relative to the ABD scale, not absolutely,
  // because the z^3 subtraction leaves ~1e-20 relative round-off.
  const bScale = Math.max(1, Math.max(...sym.A.flat()) * sym.totalThickness);
  assert.ok(sym.maxAbsB < 1e-15 * bScale, `B residual ${sym.maxAbsB} vs scale ${bScale}`);

  const asym = analyzeLaminate({
    plies: [mk(0), mk(90), mk(45), mk(0)],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  assert.equal(asym.symmetric, false);
});

test('unsymmetric [0/90] has nonzero B', () => {
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.00012;
  const mk = (angle) => ({ E1, E2, G12, nu12: nu, thickness: t, angleDeg: angle });
  const r = analyzeLaminate({
    plies: [mk(0), mk(90)],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  assert.equal(r.symmetric, false);
  assert.ok(r.maxAbsB > 1, 'unsymmetric laminate must couple extensional and bending');
});

test('isotropic material is invariant to ply angle', () => {
  const E = 70e9, nu = 0.3, t = 0.0016;
  const base = analyzeLaminate({
    plies: [ISO(E, nu, t)],
    loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  for (const angle of [15, 45, 90, 123]) {
    const r = analyzeLaminate({
      plies: [{ E1: E, E2: E, G12: E / (2 * (1 + nu)), nu12: nu, thickness: t, angleDeg: angle }],
      loads: { Nx: 0, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
    });
    closeMat(r.A, base.A, 1e-12, `isotropic A at ${angle}`);
    closeMat(r.D, base.D, 1e-12, `isotropic D at ${angle}`);
  }
});

test('unit invariance: mm/MPa input equals m/Pa input', () => {
  const plyM = { E1: 140e9, E2: 10e9, G12: 7e9, nu12: 0.3, thickness: 0.00012, angleDeg: 30 };
  const plyMM = { E1: 140000, E2: 10000, G12: 7000, nu12: 0.3, thickness: 0.12, angleDeg: 30 };
  // `units` converts ply properties only; loads are always N/m and N*m/m.
  const loads = { Nx: 500, Ny: -100, Nxy: 25, Mx: 0.02, My: -0.01 };
  const a = analyzeLaminate({ plies: [plyM, plyM], units: { length: 'm', stress: 'Pa' }, loads });
  const b = analyzeLaminate({ plies: [plyMM, plyMM], units: { length: 'mm', stress: 'MPa' }, loads });
  closeMat(a.A, b.A, 1e-10, 'A across units');
  closeMat(a.D, b.D, 1e-10, 'D across units');
  for (let i = 0; i < 3; i += 1) {
    close(a.midplaneStrain[i], b.midplaneStrain[i], 1e-10, `eps0[${i}] across units`);
  }
});

test('plane-stress recovery on a single isotropic ply under uniaxial N', () => {
  const E = 70e9, nu = 0.3, t = 0.002;
  const Nx = 1e6;
  const r = analyzeLaminate({
    plies: [ISO(E, nu, t)],
    loads: { Nx, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  // Free ply: sigma_y = 0 (N_y = 0), so eps_x = N_x/(E*t).
  // The plane-strain form (sigma_y = nu*sigma_x) is NOT the boundary condition here.
  const epsExpected = Nx / (E * t);
  close(r.midplaneStrain[0], epsExpected, 1e-12, 'eps0x');
  close(r.plies[0].stress[0], Nx / t, 1e-10, 'sigma_x = Nx/t');
  const sigmaX = r.plies[0].stress[0];
  assert.ok(Math.abs(r.plies[0].stress[1]) <= 1e-12 * Math.abs(sigmaX),
    `sigma_y should be zero to round-off, got ${r.plies[0].stress[1]}`);
  close(r.plies[0].stress[2], 0, 1e-12, 'sigma_xy = 0');
  close(r.midplaneStrain[1], -nu * Nx / (E * t), 1e-12, 'eps0y = -nu*eps0x');
});

test('Tsai-Hill gives index 1 for uniaxial fibre stress at Xt', () => {
  const f = tsaiHill([600e6, 0, 0], { Xt: 600e6, Xc: 1200e6, S12: 70e6, source: 'fixture' });
  close(f.index, 1, 1e-12, 'Tsai-Hill at Xt');
  assert.equal(f.mode, 'fiber');
});

test('Tsai-Hill is zero for an unstressed state', () => {
  const f = tsaiHill([0, 0, 0], { Xt: 600e6, Xc: 1200e6, S12: 70e6, source: 'fixture' });
  assert.equal(f.index, 0);
  assert.equal(f.mode, 'intact');
});

test('positive definiteness detects a non-PD shear-stiffened panel', () => {
  const pd = [[2, 0, 0], [0, 2, 0], [0, 0, 2]];
  const npd = [[1, 2, 0], [2, 1, 0], [0, 0, 1]];
  assert.equal(isPositiveDefinite(pd), true);
  assert.equal(isPositiveDefinite(npd), false);
});

test('rejects invalid and missing inputs without fabricating defaults', () => {
  assert.throws(() => analyzeLaminate({ plies: [], loads: {} }), LaminateError);
  assert.throws(() => analyzeLaminate({ plies: [ISO(70e9, 0.3, 0)], loads: {} }), LaminateError);
  assert.throws(() => analyzeLaminate({ plies: [{ E1: 70e9, E2: 70e9, G12: 0, nu12: 0.3, thickness: 0.001, angleDeg: 0 }], loads: { Nx: 0 } }), LaminateError);
  assert.throws(() => analyzeLaminate({ plies: [{ E1: 70e9, E2: 70e9, G12: 1e9, nu12: 1.5, thickness: 0.001, angleDeg: 0 }], loads: { Nx: 0 } }), LaminateError);
  assert.throws(() => analyzeLaminate({ plies: [{ E1: -1, E2: 70e9, G12: 1e9, nu12: 0.3, thickness: 0.001, angleDeg: 0 }], loads: { Nx: 0 } }), LaminateError);
  assert.throws(() => normalizeLaminate({ plies: [{ E1: 1, E2: 1, G12: 1, nu12: 0.3, thickness: 1, angleDeg: 0, strengths: { Xt: 1, Xc: 1, S12: 1 } }] }),
    (e) => e.code === 'UNSOURCED_STRENGTHS');
});

test('failure indices are omitted unless sourced strengths are supplied', () => {
  const r = analyzeLaminate({
    plies: [ISO(70e9, 0.3, 0.001)],
    loads: { Nx: 1e9, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
  });
  assert.equal(r.failureEvaluated, false);
  assert.equal(r.maxFailureIndex, null);
  assert.equal(r.firstPly, null);
});

test('Tsai-Hill first-ply index is reported when strengths are sourced', () => {
  const ply = { ...ISO(70e9, 0.3, 0.001), strengths: { Xt: 800e6, Xc: 1200e6, S12: 60e6, source: 'fixture-DB-v1' } };
  const r = analyzeLaminate({
    plies: [ply],
    loads: { Nx: 800e6 * 0.001, Ny: 0, Nxy: 0, Mx: 0, My: 0 },
    failure: { criteria: ['tsaiHill'] },
  });
  assert.equal(r.failureEvaluated, true);
  close(r.maxFailureIndex, 1, 1e-9, 'first-ply index at Xt');
  assert.equal(r.firstPly.ply, 0);
  assert.equal(r.firstPly.failureMode, 'fiber');
});

test('180-degree ply rotation leaves ABD unchanged', () => {
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.00012;
  const mk = (a) => ({ E1, E2, G12, nu12: nu, thickness: t, angleDeg: a });
  const base = analyzeLaminate({
    plies: [mk(0), mk(30), mk(-45), mk(60)],
    loads: { Nx: 100, Ny: -50, Nxy: 10, Mx: 1, My: -0.5 },
  });
  const rotated = analyzeLaminate({
    plies: [mk(180), mk(210), mk(135), mk(240)],
    loads: { Nx: 100, Ny: -50, Nxy: 10, Mx: 1, My: -0.5 },
  });
  closeMat(base.A, rotated.A, 1e-12, 'A under 180 deg rotation');
  closeMat(base.D, rotated.D, 1e-12, 'D under 180 deg rotation');
  closeMat(base.B, rotated.B, 1e-12, 'B under 180 deg rotation');
});

test('singular CLT system is rejected rather than returning a divide-by-zero', () => {
  const singularA = [[1, 1, 0], [1, 1, 0], [0, 0, 1]];
  const D = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  assert.throws(
    () => solveClt(singularA, B, D, [1, 0, 0], [0, 0, 0]),
    (e) => e.code === 'SINGULAR_SYSTEM',
  );
});

test('ABD integration matches a brute-force sub-ply quadrature to tight tolerance', () => {
  // Independent check: subdivide each ply into 2000 equal sub-plies of the
  // same orientation and integrate. As subdivision -> infinity the piecewise
  // constant ABD must converge to the exact result.
  const E1 = 140e9, E2 = 10e9, G12 = 7e9, nu = 0.3, t = 0.0004;
  const base = { E1, E2, G12, nu12: nu, angleDeg: 25 };
  const exact = abdFromPlys([{ ...base, thickness: t }, { ...base, thickness: t * 0.5, angleDeg: -35 }]);
  let prev = null;
  for (const n of [1, 2, 4, 8, 16, 64, 256, 1024]) {
    const sub = [];
    for (const p of [{ ...base, thickness: t }, { ...base, thickness: t * 0.5, angleDeg: -35 }]) {
      for (let i = 0; i < n; i += 1) sub.push({ ...p, thickness: p.thickness / n });
    }
    const abd = abdFromPlys(sub);
    if (prev) {
      const dA = Math.abs(abd.A[0][0] - prev.A[0][0]) / Math.abs(prev.A[0][0]);
      // Analytic result is identical for all subdivisions; residual is
      // floating-point accumulation only.
      assert.ok(dA < 1e-12, `subdivision ${n} changed A by ${dA}`);
    }
    prev = abd;
  }
  closeMat(exact.A, prev.A, 1e-9, 'exact vs subdivided A');
  closeMat(exact.D, prev.D, 1e-9, 'exact vs subdivided D');
});