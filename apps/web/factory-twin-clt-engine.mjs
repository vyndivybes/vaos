/**
 * VAOS composite laminate plane-stress engine (CLT).
 *
 * Deterministic, dependency-free, SI-internal. No material defaults, no layup
 * defaults: every ply property and strength must be supplied by the caller.
 *
 * Scope is classical lamination theory under plane stress only. It is an
 * engineering analysis aid, not a product certification and not a substitute
 * for a validated FEA solver or physical test.
 *
 * Conventions
 *   - Ply angles are degrees, 0 = fibre along global +X, positive counter-clockwise.
 *   - Layup order is top (first ply) to bottom (last ply).
 *   - N is in N/m, M in N*m/m, ABD in SI derived from the declared input units.
 */

export class LaminateError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'LaminateError';
    this.code = code;
    this.details = details;
  }
}

const LENGTH_TO_M = Object.freeze({ m: 1, mm: 1e-3, cm: 1e-2, um: 1e-6 });
const STRESS_TO_PA = Object.freeze({ Pa: 1, kPa: 1e3, MPa: 1e6, GPa: 1e9 });

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

function requireFinite(value, name, index) {
  if (!isFiniteNumber(value)) {
    throw new LaminateError('NON_FINITE_INPUT',
      `Ply ${index}: "${name}" must be a finite number, received ${String(value)}`, { ply: index, field: name });
  }
  return value;
}

function requirePositive(value, name, index) {
  const v = requireFinite(value, name, index);
  if (v <= 0) throw new LaminateError('NON_POSITIVE_INPUT',
    `Ply ${index}: "${name}" must be > 0, received ${v}`, { ply: index, field: name, value: v });
  return v;
}

/**
 * Validate and normalise ply properties into SI.
 * Accepts an explicit unit declaration; never guesses a material.
 */
export function normalizePly(raw, index, units) {
  if (!raw || typeof raw !== 'object') {
    throw new LaminateError('INVALID_PLY', `Ply ${index}: ply must be an object`, { ply: index });
  }
  const lengthFactor = LENGTH_TO_M[units.length];
  const stressFactor = STRESS_TO_PA[units.stress];
  if (!lengthFactor || !stressFactor) {
    throw new LaminateError('UNSUPPORTED_UNITS',
      `Unsupported units ${JSON.stringify(units)}; length one of ${Object.keys(LENGTH_TO_M)}, stress one of ${Object.keys(STRESS_TO_PA)}`,
      { units });
  }

  const E1 = requirePositive(raw.E1, 'E1', index) * stressFactor;
  const E2 = requirePositive(raw.E2, 'E2', index) * stressFactor;
  const G12 = requirePositive(raw.G12, 'G12', index) * stressFactor;
  const nu12 = requireFinite(raw.nu12, 'nu12', index);
  const thickness = requirePositive(raw.thickness, 'thickness', index) * lengthFactor;
  const angleDeg = requireFinite(raw.angleDeg, 'angleDeg', index);

  if (nu12 < 0 || nu12 >= 1) {
    throw new LaminateError('INVALID_POISSON', `Ply ${index}: nu12 must be in [0,1), received ${nu12}`,
      { ply: index, field: 'nu12', value: nu12 });
  }
  const nu21 = nu12 * E2 / E1;
  if (nu21 < 0 || nu21 >= 1) {
    throw new LaminateError('INVALID_POISSON_CHAIN',
      `Ply ${index}: implied nu21 = nu12*E2/E1 must be in [0,1), received ${nu21}`, { ply: index, nu21 });
  }

  const ply = {
    E1, E2, G12, nu12, nu21, thickness, angleDeg,
    materialId: raw.materialId ?? null,
    strengths: raw.strengths ?? null,
  };

  if (raw.strengths !== null && raw.strengths !== undefined) {
    const s = raw.strengths;
    for (const key of ['Xt', 'Xc', 'S12']) {
      if (!isFiniteNumber(s[key]) || s[key] <= 0) {
        throw new LaminateError('INVALID_STRENGTH',
          `Ply ${index}: strength "${key}" must be a finite number > 0 when failure analysis is requested`,
          { ply: index, field: key });
      }
    }
    if (typeof s.source !== 'string' || s.source.trim().length === 0) {
      throw new LaminateError('UNSOURCED_STRENGTHS',
        `Ply ${index}: failure strengths require a non-empty "source" citation`,
        { ply: index, field: 'source' });
    }
    ply.strengths = {
      Xt: s.Xt * stressFactor,
      Xc: s.Xc * stressFactor,
      S12: s.S12 * stressFactor,
      source: s.source,
      reference: s.reference ?? null,
    };
  }

  return ply;
}

export function normalizeLaminate(input) {
  if (!input || typeof input !== 'object') {
    throw new LaminateError('INVALID_INPUT', 'Laminate input must be an object');
  }
  const units = input.units ?? { length: 'm', stress: 'Pa' };
  if (!LENGTH_TO_M[units.length] || !STRESS_TO_PA[units.stress]) {
    throw new LaminateError('UNSUPPORTED_UNITS',
      `Unsupported units ${JSON.stringify(units)}`, { units });
  }
  if (!Array.isArray(input.plies) || input.plies.length === 0) {
    throw new LaminateError('EMPTY_LAYUP', 'At least one ply is required; no default layup is supplied');
  }
  if (input.plies.length > 256) {
    throw new LaminateError('LAYUP_TOO_LARGE', 'Layup exceeds the 256-ply analysis limit',
      { count: input.plies.length });
  }
  const plies = input.plies.map((p, i) => normalizePly(p, i, units));
  return { plies, units: { ...units } };
}

export function reducedCompliance(E1, E2, nu12, G12) {
  const nu21 = nu12 * E2 / E1;
  const delta = 1 - nu12 * nu21;
  if (!Number.isFinite(delta) || delta <= 0) {
    throw new LaminateError('NON_POSITIVE_COMPLIANCE', 'Plane-stress compliance is not positive definite');
  }
  return {
    S11: E1 / delta, S22: E2 / delta, S12: -nu12 / delta, S66: 1 / G12, nu21, delta,
  };
}

export function reducedStiffness(E1, E2, nu12, G12) {
  const { nu21, delta } = reducedCompliance(E1, E2, nu12, G12);
  return {
    Q11: E1 / delta, Q22: E2 / delta, Q12: nu12 * E2 / delta, Q66: G12, nu21, delta,
  };
}

export function transformedStiffness(Q, thetaDeg) {
  const t = (thetaDeg * Math.PI) / 180;
  const { c, s } = { c: Math.cos(t), s: Math.sin(t) };
  const c2v = c * c, s2v = s * s, c4 = c2v * c2v, s4 = s2v * s2v, c2s2 = c2v * s2v;
  const c3 = c2v * c, s3 = s2v * s;
  const { Q11, Q22, Q12, Q66 } = Q;
  return {
    Qbar11: Q11 * c4 + 2 * (Q12 + 2 * Q66) * c2s2 + Q22 * s4,
    Qbar22: Q11 * s4 + 2 * (Q12 + 2 * Q66) * c2s2 + Q22 * c4,
    Qbar12: (Q11 + Q22 - 4 * Q66) * c2s2 + Q12 * (c4 + s4),
    // Shear-extension terms need c^3 s and c s^3, not c^2 s.
    Qbar16: (Q11 - Q12 - 2 * Q66) * c3 * s - (Q22 - Q12 - 2 * Q66) * c * s3,
    Qbar26: (Q11 - Q12 - 2 * Q66) * c * s3 - (Q22 - Q12 - 2 * Q66) * c3 * s,
    Qbar66: (Q11 + Q22 - 2 * Q12 - 2 * Q66) * c2s2 + Q66 * (c4 + s4),
  };
}

export const QBAR_TO_MATRIX = (qb) => [
  [qb.Qbar11, qb.Qbar12, qb.Qbar16],
  [qb.Qbar12, qb.Qbar22, qb.Qbar26],
  [qb.Qbar16, qb.Qbar26, qb.Qbar66],
];

function mat3Mul(a, b) {
  const out = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i += 1) for (let k = 0; k < 3; k += 1) {
    if (a[i][k] === 0) continue;
    for (let j = 0; j < 3; j += 1) out[i][j] += a[i][k] * b[k][j];
  }
  return out;
}

function mat3Scale(a, k) { return a.map((row) => row.map((v) => v * k)); }
function mat3Add(a, b) { return a.map((row, i) => row.map((v, j) => v + b[i][j])); }

/**
 * ABD by exact piecewise integration. Returns {A,B,D, totalThickness, interfaces}.
 */
export function abdFromPlys(plies) {
  let total = 0;
  const interfaces = [0];
  for (const p of plies) { total += p.thickness; interfaces.push(total); }
  const half = total / 2;

  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const D = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

  const integrated = plies.map((p, i) => {
    const zTop = half - (interfaces[i] - interfaces[0]);
    const zBot = zTop - p.thickness;
    const qb = transformedStiffness(reducedStiffness(p.E1, p.E2, p.nu12, p.G12), p.angleDeg);
    const Q = QBAR_TO_MATRIX(qb);
    const t = p.thickness;
    const a = mat3Scale(Q, t);
    const b = mat3Scale(Q, (zTop * zTop - zBot * zBot) / 2);
    const d = mat3Scale(Q, (zTop ** 3 - zBot ** 3) / 3);
    for (let r = 0; r < 3; r += 1) for (let cIdx = 0; cIdx < 3; cIdx += 1) {
      A[r][cIdx] += a[r][cIdx];
      B[r][cIdx] += b[r][cIdx];
      D[r][cIdx] += d[r][cIdx];
    }
    return { Q, zTop, zBot, zCentroid: (zTop + zBot) / 2, thickness: t };
  });

  return { A, B, D, totalThickness: total, interfaces, integrated };
}

function det3(m) {
  return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
    - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
    + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
}

function isSymmetric3(m, tol) {
  for (let i = 0; i < 3; i += 1) for (let j = i + 1; j < 3; j += 1) {
    if (Math.abs(m[i][j] - m[j][i]) > tol) return false;
  }
  return true;
}

/** Cholesky-style leading principal minor check for positive definiteness. */
export function isPositiveDefinite(m, tol = 0) {
  if (!isSymmetric3(m, 1e-12 * Math.max(1, scaleOf(m)))) return false;
  const n = 3;
  const L = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = m[i][j];
      for (let k = 0; k < j; k += 1) sum -= L[i][k] * L[j][k];
      if (i === j) {
        if (sum <= tol) return false;
        L[i][j] = Math.sqrt(sum);
      } else {
        L[i][j] = sum / L[j][j];
      }
    }
  }
  return true;
}

function scaleOf(m) {
  let s = 0;
  for (const row of m) for (const v of row) s = Math.max(s, Math.abs(v));
  return s;
}

export function isSymmetricLayup(plies, tol = 1e-12) {
  const n = plies.length;
  for (let i = 0; i < Math.floor(n / 2); i += 1) {
    const a = plies[i], b = plies[n - 1 - i];
    if (Math.abs(a.thickness - b.thickness) > tol * Math.max(1, a.thickness)) return false;
    // Equal angles and thickness do not imply symmetry for dissimilar materials.
    for (const key of ['E1', 'E2', 'G12', 'nu12']) {
      if (Math.abs(a[key] - b[key]) > tol * Math.max(1, Math.abs(a[key]), Math.abs(b[key]))) return false;
    }
    // 90 deg and -90 deg are the same fibre direction (differ by 180 deg),
    // so symmetry must be assessed modulo 180, not modulo 360.
    let delta = Math.abs(a.angleDeg - b.angleDeg) % 180;
    if (delta > 90) delta = 180 - delta;
    if (delta > 1e-9) return false;
  }
  return true;
}

/**
 * Solve the 6x6 CLT system [A B; B D]{eps0;kappa} = {N;M} by
 * Gaussian elimination with partial pivoting. Returns solution and a
 * reciprocal condition estimate from the pivot growth-free ratio.
 */
export function solveClt(A, B, D, N, M) {
  const n = 6;
  const mat = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < 3; i += 1) {
    for (let k = 0; k < 3; k += 1) {
      mat[i][k] = A[i][k];
      mat[i][3 + k] = B[i][k];
      mat[3 + i][k] = B[i][k];
      mat[3 + i][3 + k] = D[i][k];
    }
  }
  const rhs = new Array(n).fill(0);
  for (let i = 0; i < 3; i += 1) {
    rhs[i] = N[i];
    rhs[3 + i] = M[i];
  }

  const maxAbs = Math.max(1, ...mat.flat().map(Math.abs), ...rhs.map(Math.abs));
  let minPivot = Infinity;
  for (let col = 0; col < n; col += 1) {
    let piv = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(mat[r][col]) > Math.abs(mat[piv][col])) piv = r;
    if (Math.abs(mat[piv][col]) <= Number.EPSILON * maxAbs * n) {
      throw new LaminateError('SINGULAR_SYSTEM',
        'CLT system is singular or numerically rank-deficient; check ply layup and load case',
        { column: col });
    }
    if (piv !== col) [mat[piv], mat[col]] = [mat[col], mat[piv]];
    for (let r = col + 1; r < n; r += 1) {
      const f = mat[r][col] / mat[col][col];
      if (f === 0) continue;
      for (let k = col; k < n; k += 1) mat[r][k] -= f * mat[col][k];
      rhs[r] -= f * rhs[col];
    }
    minPivot = Math.min(minPivot, Math.abs(mat[col][col]));
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = rhs[i];
    for (let k = i + 1; k < n; k += 1) sum -= mat[i][k] * x[k];
    x[i] = sum / mat[i][i];
  }

  return {
    eps0: x.slice(0, 3),
    kappa: x.slice(3),
    reciprocalConditionEstimate: minPivot / maxAbs,
  };
}

/**
 * Full plane-stress analysis.
 *
 * input: { plies: [...], units?: {length, stress}, loads: {Nx,Ny,Nxy,Mx,My,Mxy},
 *          failure?: { criteria?: ['tsaiHill'] } }
 */
export function analyzeLaminate(input) {
  const normalized = normalizeLaminate(input);
  const { plies, units } = normalized;

  if (!input.loads || typeof input.loads !== 'object') {
    throw new LaminateError('MISSING_LOADS', 'loads {Nx,Ny,Nxy,Mx,My} are required; omitted legacy Mxy means zero twist');
  }
  const loads = {};
  for (const key of ['Nx', 'Ny', 'Nxy', 'Mx', 'My']) {
    if (!isFiniteNumber(input.loads[key])) {
      throw new LaminateError('NON_FINITE_LOAD', `loads.${key} must be a finite number`, { field: key });
    }
    loads[key] = input.loads[key];
  }

  // Legacy five-resultant callers assume zero twist; explicit invalid values are rejected.
  const twistingMoment = Object.hasOwn(input.loads, 'Mxy') ? input.loads.Mxy : 0;
  if (!isFiniteNumber(twistingMoment)) {
    throw new LaminateError('NON_FINITE_LOAD', 'loads.Mxy must be a finite number', { field: 'Mxy' });
  }
  loads.Mxy = twistingMoment;

  const { A, B, D, totalThickness, interfaces, integrated } = abdFromPlys(plies);
  const symmetric = isSymmetricLayup(plies);
  const maxAbsB = scaleOf(B) === 0 ? 0 : flatMax(B);
  const symmetricBEnforced = symmetric && maxAbsB <= 1e-9 * Math.max(1, scaleOf(A) * totalThickness);

  const Aok = isPositiveDefinite(A);
  const Dok = isPositiveDefinite(D);
  if (!Aok) throw new LaminateError('NOT_POSITIVE_DEFINITE_A',
    'Extensional stiffness A is not positive definite for this layup', { matrix: A });
  if (!Dok) throw new LaminateError('NOT_POSITIVE_DEFINITE_D',
    'Bending stiffness D is not positive definite for this layup', { matrix: D });

  const N = [loads.Nx, loads.Ny, loads.Nxy];
  const M = [loads.Mx, loads.My, loads.Mxy];
  const solution = solveClt(A, B, D, N, M);

  const plyResults = integrated.map((p, i) => {
    const eps0 = solution.eps0;
    const kappa = solution.kappa;
    const strain = [
      eps0[0] + p.zCentroid * kappa[0],
      eps0[1] + p.zCentroid * kappa[1],
      eps0[2] + p.zCentroid * kappa[2],
    ];
    const sigma = mat3Vec(p.Q, strain);
    const result = {
      ply: i,
      materialId: p.materialId,
      thickness: p.thickness,
      angleDeg: plies[i].angleDeg,
      zCentroid: p.zCentroid,
      strain,
      stress: sigma,
    };
    if (plies[i].strengths && input.failure) {
      const f = tsaiHill(sigma, plies[i].strengths);
      result.failureIndex = f.index;
      result.failureMode = f.mode;
    }
    return result;
  });

  const evaluatedFailure = plyResults.some((p) => p.failureIndex !== undefined);
  const maxFailureIndex = evaluatedFailure ? Math.max(...plyResults.map((p) => p.failureIndex)) : null;
  const firstPly = evaluatedFailure
    ? plyResults.reduce((worst, p) => (p.failureIndex > (worst?.failureIndex ?? -Infinity) ? p : worst), null)
    : null;

  return {
    kind: 'COMPOSITE_LAMINATE_CLT',
    status: 'ANALYTICAL',
    units: { length: 'm', stress: 'Pa', inputLength: units.length, inputStress: units.stress },
    inputUnits: units,
    totalThickness,
    symmetric,
    symmetricBEnforced,
    maxAbsB,
    A, B, D,
    midplaneStrain: solution.eps0,
    curvature: solution.kappa,
    reciprocalConditionEstimate: solution.reciprocalConditionEstimate,
    plies: plyResults,
    maxFailureIndex,
    firstPly,
    failureEvaluated: evaluatedFailure,
    loads,
    physicalReleaseAuthorized: false,
    productionWriteAuthorized: false,
    complianceCertified: false,
    caveat: 'Classical plane-stress CLT only; no transverse shear, head-to-tail inhomogeneity, curing shrinkage or physicial validation. Not a product certification.',
  };
}

function flatMax(m) {
  let mx = 0;
  for (const row of m) for (const v of row) mx = Math.max(mx, Math.abs(v));
  return mx;
}

function mat3Vec(Q, v) {
  return [
    Q[0][0] * v[0] + Q[0][1] * v[1] + Q[0][2] * v[2],
    Q[1][0] * v[0] + Q[1][1] * v[1] + Q[1][2] * v[2],
    Q[2][0] * v[0] + Q[2][1] * v[1] + Q[2][2] * v[2],
  ];
}

/**
 * Tsai-Hill first-ply index. Requires sourced Xt, Xc, S12 (MPa or Pa consistent
 * with the ply). index >= 1 indicates first-ply failure under the applied load.
 */
export function tsaiHill(sigma, strengths) {
  const [s1, s2, t12] = sigma;
  const { Xt, Xc, S12 } = strengths;
  const a1 = s1 >= 0 ? Xt : Xc;
  const a2 = s2 >= 0 ? Xt : Xc;
  const f1 = s1 / a1;
  const f2 = s2 / a2;
  const interaction = (s1 * s2) / (Xt * Xc);
  const index = f1 * f1 - interaction + f2 * f2 + (t12 / S12) ** 2;
  let mode = 'intact';
  if (index >= 1) {
    if (f1 ** 2 >= f2 ** 2 && f1 ** 2 >= (t12 / S12) ** 2) mode = 'fiber';
    else if (f2 ** 2 >= (t12 / S12) ** 2) mode = 'matrix';
    else mode = 'interlaminar-shear';
  }
  return { index, mode };
}
