/**
 * Geometry-driven ply zone mapping & draping screening for the V28 EK75 frame
 * and FK75 fork against Rev-1 composite ply schedules.
 *
 * Pure analytical screening module (deterministic, dependency-free, SI-internal
 * for CLT):
 *   - Maps all 10 Rev-1 structural zones (7 frame + 3 fork) onto real V28
 *     surface nodal coordinates from V28_FRAME_FORK_NODAL_STRESS_FIELD.json.
 *   - Computes per-zone peak & P95 screening Von Mises stress, local surface
 *     curvature & kinematic draping shear angle indicator, spatial ply drop-off
 *     transition flags, and CLT screening reserve factor.
 *   - Fails closed on missing/unverified stress fields or invalid ply
 *     definitions.
 *   - Always stamps status: 'GEOMETRY_DRAPING_SCREENING_NOT_MANUFACTURING_RELEASE'
 *     and manufacturingAuthorized: false.
 */
import { analyzeLaminate, LaminateError } from './laminate.mjs';
import {
  EVIDENCE_CLASS,
  checkAbdInvariants,
  reconcileTorayDatasheets,
} from './toray-rev1-reconciliation.mjs';

export const GEOMETRY_DRAPING_STATUS = 'GEOMETRY_DRAPING_SCREENING_NOT_MANUFACTURING_RELEASE';
export const REQUIRED_STRESS_FIELD_SCHEMA = 'v28-calculix-nodal-stress-field/v1';
export const ACCEPTED_STRESS_FIELD_STATUSES = Object.freeze([
  'SCREENING_SOLVED_NOT_ISO4210_CERTIFIED',
]);

export const FRAME_ZONE_IDS = Object.freeze(['DT', 'TT', 'ST', 'CSR', 'CSL', 'SS', 'BB']);
export const FORK_ZONE_IDS = Object.freeze(['FS', 'FC', 'FB']);
export const REV1_ZONE_IDS = Object.freeze([...FRAME_ZONE_IDS, ...FORK_ZONE_IDS]);

export const DEFAULT_SCREENING_TRANSVERSE_OVERRIDES = Object.freeze({
  E2Pa: 10e9,
  G12Pa: 5e9,
  nu12: 0.3,
});

export const DEFAULT_DRAPING_SCREENING_CONFIG = Object.freeze({
  kNeighbors: 10,
  gaugeLengthMm: 15,
  adjacencyRadiusMm: 25,
  dropOffSlopeRatio: 20,
  warningShearDeg: 15,
  lockAngleDeg: 35,
});

// V28 EK75 frame centerline landmarks (mm, right-handed ISO bicycle frame:
// +X forward, +Y left / non-drive-side, +Z up, origin at BB center).
const V28_FRAME_LANDMARKS = Object.freeze({
  bbRadiusXZMm: 46,
  stStart: Object.freeze([0, 0, 0]),
  stEnd: Object.freeze([-145, 0, 475]),
  ttStart: Object.freeze([-142, 0, 462]),
  ttEnd: Object.freeze([408, 0, 550]),
  dtStart: Object.freeze([0, 0, 0]),
  dtEnd: Object.freeze([415, 0, 465]),
  cslStart: Object.freeze([-25, 36, 5]),
  cslEnd: Object.freeze([-423, 75, 75]),
  csrStart: Object.freeze([-25, -36, 5]),
  csrEnd: Object.freeze([-423, -75, 75]),
  ssLeftStart: Object.freeze([-423, 75, 75]),
  ssLeftEnd: Object.freeze([-128, 15, 385]),
  ssRightStart: Object.freeze([-423, -75, 75]),
  ssRightEnd: Object.freeze([-128, -15, 385]),
});

// V28 FK75 fork axial Z-bands (mm). The V28 solid-OML fork mesh spans
// z in [60.5, 448.72] mm: blades below z=395, crown arch in [395, 435),
// and steerer-interface base at z>=435.
const V28_FORK_Z_BANDS = Object.freeze({
  crownStartZMm: 395,
  steererInterfaceStartZMm: 435,
});

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function gradeForSpec(specId) {
  if (!isNonEmptyString(specId)) {
    throw new LaminateError('INVALID_PLY_SPEC', `Ply spec ID must be a non-empty string, received ${String(specId)}`);
  }
  if (/T700S/i.test(specId)) return 'T700S';
  if (/T800[SH]/i.test(specId)) return 'T800H';
  if (/T300/i.test(specId)) return 'T300';
  if (/M40J|MJ40/i.test(specId)) return 'M40J';
  throw new LaminateError('UNMAPPED_PLY_SPEC', `Cannot map Rev-1 spec "${specId}" to a canonical Toray grade`, {
    specId,
  });
}

function percentileSorted(sortedAsc, p) {
  if (sortedAsc.length === 0) return null;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const idx = Math.max(0, Math.min(sortedAsc.length - 1, Math.floor(p * (sortedAsc.length - 1))));
  return sortedAsc[idx];
}

function distPointToSeg3D(p, a, b) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const vz = b[2] - a[2];
  const wx = p[0] - a[0];
  const wy = p[1] - a[1];
  const wz = p[2] - a[2];
  const len2 = vx * vx + vy * vy + vz * vz;
  let t = len2 > 0 ? (wx * vx + wy * vy + wz * vz) / len2 : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const dx = p[0] - (a[0] + t * vx);
  const dy = p[1] - (a[1] + t * vy);
  const dz = p[2] - (a[2] + t * vz);
  return Math.hypot(dx, dy, dz);
}

/**
 * Deterministic Jacobi eigensolver for a 3x3 real symmetric matrix.
 * Returns eigenvalues sorted ascending (lambda_0 <= lambda_1 <= lambda_2)
 * and matching unit eigenvectors.
 */
function eigenSymmetric3x3(mat) {
  const A = [
    [mat[0][0], mat[0][1], mat[0][2]],
    [mat[1][0], mat[1][1], mat[1][2]],
    [mat[2][0], mat[2][1], mat[2][2]],
  ];
  const V = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  for (let iter = 0; iter < 30; iter += 1) {
    let p = 0;
    let q = 1;
    let maxOff = Math.abs(A[0][1]);
    if (Math.abs(A[0][2]) > maxOff) {
      p = 0;
      q = 2;
      maxOff = Math.abs(A[0][2]);
    }
    if (Math.abs(A[1][2]) > maxOff) {
      p = 1;
      q = 2;
      maxOff = Math.abs(A[1][2]);
    }
    if (maxOff <= 1e-13) break;

    const app = A[p][p];
    const aqq = A[q][q];
    const apq = A[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    A[p][p] = app - t * apq;
    A[q][q] = aqq + t * apq;
    A[p][q] = 0;
    A[q][p] = 0;

    for (let r = 0; r < 3; r += 1) {
      if (r !== p && r !== q) {
        const arp = A[r][p];
        const arq = A[r][q];
        A[r][p] = c * arp - s * arq;
        A[p][r] = A[r][p];
        A[r][q] = s * arp + c * arq;
        A[q][r] = A[r][q];
      }
      const vrp = V[r][p];
      const vrq = V[r][q];
      V[r][p] = c * vrp - s * vrq;
      V[r][q] = s * vrp + c * vrq;
    }
  }

  const pairs = [0, 1, 2].map((col) => {
    const vec = [V[0][col], V[1][col], V[2][col]];
    const norm = Math.hypot(vec[0], vec[1], vec[2]) || 1;
    return {
      value: A[col][col],
      vector: [vec[0] / norm, vec[1] / norm, vec[2] / norm],
    };
  });
  pairs.sort((a, b) => a.value - b.value);
  return {
    values: pairs.map((p) => p.value),
    vectors: pairs.map((p) => p.vector),
  };
}

/**
 * Solve a 3x3 linear system M*x = rhs via Gaussian elimination with partial pivoting.
 * Returns null if singular or ill-conditioned.
 */
function solve3x3(M, rhs) {
  const a = [
    [M[0][0], M[0][1], M[0][2], rhs[0]],
    [M[1][0], M[1][1], M[1][2], rhs[1]],
    [M[2][0], M[2][1], M[2][2], rhs[2]],
  ];
  const scale = Math.max(
    1,
    Math.abs(a[0][0]), Math.abs(a[0][1]), Math.abs(a[0][2]),
    Math.abs(a[1][0]), Math.abs(a[1][1]), Math.abs(a[1][2]),
    Math.abs(a[2][0]), Math.abs(a[2][1]), Math.abs(a[2][2]),
  );

  for (let col = 0; col < 3; col += 1) {
    let piv = col;
    for (let r = col + 1; r < 3; r += 1) {
      if (Math.abs(a[r][col]) > Math.abs(a[piv][col])) piv = r;
    }
    if (Math.abs(a[piv][col]) <= 1e-12 * scale) return null;
    if (piv !== col) [a[piv], a[col]] = [a[col], a[piv]];
    for (let r = col + 1; r < 3; r += 1) {
      const f = a[r][col] / a[col][col];
      for (let k = col; k < 4; k += 1) a[r][k] -= f * a[col][k];
    }
  }

  const x = [0, 0, 0];
  for (let i = 2; i >= 0; i -= 1) {
    let sum = a[i][3];
    for (let k = i + 1; k < 3; k += 1) sum -= a[i][k] * x[k];
    x[i] = sum / a[i][i];
  }
  return x.every(isFiniteNumber) ? x : null;
}

/**
 * Fail-closed validation of the V28 CalculiX nodal stress field dataset.
 */
export function validateStressField(stressField) {
  if (!stressField || typeof stressField !== 'object') {
    throw new LaminateError('MISSING_STRESS_FIELD', 'V28 nodal stress field object is required');
  }
  if (stressField.schema_version !== REQUIRED_STRESS_FIELD_SCHEMA) {
    throw new LaminateError(
      'UNVERIFIED_STRESS_FIELD',
      `Stress field schema_version must be "${REQUIRED_STRESS_FIELD_SCHEMA}", received "${String(stressField.schema_version)}"`,
      { schemaVersion: stressField.schema_version },
    );
  }
  if (!ACCEPTED_STRESS_FIELD_STATUSES.includes(stressField.scope_banner)) {
    throw new LaminateError(
      'UNVERIFIED_STRESS_FIELD',
      `Stress field scope_banner "${String(stressField.scope_banner)}" is not an accepted verified screening status`,
      { scopeBanner: stressField.scope_banner },
    );
  }

  for (const partName of ['frame', 'fork']) {
    const part = stressField[partName];
    if (!part || typeof part !== 'object') {
      throw new LaminateError('MISSING_STRESS_FIELD_PART', `Stress field is missing "${partName}" component data`, {
        part: partName,
      });
    }
    if (!ACCEPTED_STRESS_FIELD_STATUSES.includes(part.status)) {
      throw new LaminateError(
        'UNVERIFIED_STRESS_FIELD',
        `Stress field "${partName}.status" must be verified screening status, received "${String(part.status)}"`,
        { part: partName, status: part.status },
      );
    }
    for (const hashField of ['step_sha256', 'frd_sha256', 'inp_sha256']) {
      if (!isNonEmptyString(part[hashField])) {
        throw new LaminateError(
          'UNVERIFIED_STRESS_FIELD_PROVENANCE',
          `Stress field "${partName}.${hashField}" is required for provenance verification`,
          { part: partName, field: hashField },
        );
      }
    }
    if (!Array.isArray(part.nodes) || part.nodes.length === 0) {
      throw new LaminateError(
        'INVALID_STRESS_FIELD_NODES',
        `Stress field "${partName}.nodes" must be a non-empty array of [x, y, z, von_mises_mpa] tuples`,
        { part: partName },
      );
    }
    for (let i = 0; i < part.nodes.length; i += 1) {
      const tuple = part.nodes[i];
      if (!Array.isArray(tuple) || tuple.length < 4) {
        throw new LaminateError(
          'INVALID_STRESS_FIELD_NODES',
          `Stress field "${partName}.nodes[${i}]" must be a 4-element [x, y, z, vm] tuple`,
          { part: partName, index: i },
        );
      }
      const [x, y, z, vm] = tuple;
      if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(z) || !isFiniteNumber(vm) || vm < 0) {
        throw new LaminateError(
          'INVALID_STRESS_FIELD_NODES',
          `Stress field "${partName}.nodes[${i}]" contains non-finite coordinates or negative Von Mises stress`,
          { part: partName, index: i, tuple },
        );
      }
    }
  }
}

/**
 * Fail-closed validation of Rev-1 zones, ply material specs, Toray datasheets,
 * transverse screening overrides, and draping thresholds.
 */
export function validateZonePlyDefinitions({
  zones,
  plyMaterials,
  datasheets,
  screeningTransverseOverrides = DEFAULT_SCREENING_TRANSVERSE_OVERRIDES,
  drapingConfig = DEFAULT_DRAPING_SCREENING_CONFIG,
}) {
  if (!zones || typeof zones !== 'object') {
    throw new LaminateError('INVALID_ZONES', 'Rev-1 structural zones object is required');
  }
  if (!plyMaterials || typeof plyMaterials !== 'object') {
    throw new LaminateError('INVALID_PLY_MATERIALS', 'Rev-1 plyMaterials object is required');
  }
  reconcileTorayDatasheets(datasheets);

  if (!screeningTransverseOverrides || typeof screeningTransverseOverrides !== 'object') {
    throw new LaminateError('INVALID_TRANSVERSE_OVERRIDES', 'screeningTransverseOverrides object is required');
  }
  const { E2Pa, G12Pa, nu12 } = screeningTransverseOverrides;
  if (!isFiniteNumber(E2Pa) || E2Pa <= 0 || !isFiniteNumber(G12Pa) || G12Pa <= 0 || !isFiniteNumber(nu12) || nu12 < 0 || nu12 >= 1) {
    throw new LaminateError(
      'INVALID_TRANSVERSE_OVERRIDES',
      'screeningTransverseOverrides must supply positive finite E2Pa, G12Pa and nu12 in [0, 1)',
    );
  }

  const cfg = { ...DEFAULT_DRAPING_SCREENING_CONFIG, ...drapingConfig };
  if (
    !Number.isInteger(cfg.kNeighbors) || cfg.kNeighbors < 3
    || !isFiniteNumber(cfg.gaugeLengthMm) || cfg.gaugeLengthMm <= 0
    || !isFiniteNumber(cfg.adjacencyRadiusMm) || cfg.adjacencyRadiusMm <= 0
    || !isFiniteNumber(cfg.dropOffSlopeRatio) || cfg.dropOffSlopeRatio <= 0
    || !isFiniteNumber(cfg.warningShearDeg) || cfg.warningShearDeg <= 0
    || !isFiniteNumber(cfg.lockAngleDeg) || cfg.lockAngleDeg <= cfg.warningShearDeg || cfg.lockAngleDeg >= 90
  ) {
    throw new LaminateError('INVALID_DRAPING_CONFIG', 'Invalid draping screening configuration thresholds', {
      drapingConfig: cfg,
    });
  }

  for (const zoneId of REV1_ZONE_IDS) {
    const zoneDef = zones[zoneId];
    if (!zoneDef || typeof zoneDef !== 'object') {
      throw new LaminateError('MISSING_REV1_ZONE', `Missing required Rev-1 structural zone "${zoneId}"`, { zoneId });
    }
    const expectedComponent = FRAME_ZONE_IDS.includes(zoneId) ? 'frame' : 'fork';
    if (zoneDef.component !== expectedComponent) {
      throw new LaminateError(
        'INVALID_ZONE_COMPONENT',
        `Zone "${zoneId}" must belong to component "${expectedComponent}", received "${String(zoneDef.component)}"`,
        { zoneId, component: zoneDef.component, expectedComponent },
      );
    }
    if (!Array.isArray(zoneDef.anglesDeg) || zoneDef.anglesDeg.length === 0) {
      throw new LaminateError('INVALID_ZONE_LAYUP', `Zone "${zoneId}" must define a non-empty anglesDeg array`, {
        zoneId,
      });
    }
    for (let i = 0; i < zoneDef.anglesDeg.length; i += 1) {
      if (!isFiniteNumber(zoneDef.anglesDeg[i])) {
        throw new LaminateError(
          'INVALID_ZONE_LAYUP',
          `Zone "${zoneId}" ply ${i} angle must be a finite number`,
          { zoneId, plyIndex: i, angle: zoneDef.anglesDeg[i] },
        );
      }
    }
    const defaultSpec = plyMaterials[zoneDef.defaultSpec];
    if (!defaultSpec || typeof defaultSpec !== 'object') {
      throw new LaminateError(
        'MISSING_PLY_MATERIAL',
        `Zone "${zoneId}" references unknown ply material "${String(zoneDef.defaultSpec)}"`,
        { zoneId, specId: zoneDef.defaultSpec },
      );
    }
    if (!isFiniteNumber(defaultSpec.thicknessMm) || defaultSpec.thicknessMm <= 0 || !isFiniteNumber(defaultSpec.fawGsm) || defaultSpec.fawGsm <= 0) {
      throw new LaminateError(
        'INVALID_PLY_SPEC',
        `Ply material "${zoneDef.defaultSpec}" must have positive finite thicknessMm and fawGsm`,
        { specId: zoneDef.defaultSpec },
      );
    }
    gradeForSpec(zoneDef.defaultSpec);

    if (zoneDef.wovenPlies !== undefined) {
      if (!Array.isArray(zoneDef.wovenPlies)) {
        throw new LaminateError('INVALID_WOVEN_PLIES', `Zone "${zoneId}" wovenPlies must be an array`, { zoneId });
      }
      const wovSpec = plyMaterials['WOV-T800S-TW200'];
      if (zoneDef.wovenPlies.length > 0 && (!wovSpec || !isFiniteNumber(wovSpec.thicknessMm) || wovSpec.thicknessMm <= 0)) {
        throw new LaminateError(
          'MISSING_PLY_MATERIAL',
          `Zone "${zoneId}" specifies wovenPlies but "WOV-T800S-TW200" is missing or invalid in plyMaterials`,
          { zoneId },
        );
      }
      for (const idx of zoneDef.wovenPlies) {
        if (!Number.isInteger(idx) || idx < 0 || idx >= zoneDef.anglesDeg.length) {
          throw new LaminateError(
            'INVALID_WOVEN_PLIES',
            `Zone "${zoneId}" wovenPly index ${String(idx)} out of bounds [0, ${zoneDef.anglesDeg.length - 1}]`,
            { zoneId, idx },
          );
        }
      }
    }
  }

  return cfg;
}

/**
 * Classify a single V28 EK75 frame surface node [x, y, z, ...] into its
 * canonical Rev-1 frame structural zone (BB, DT, TT, ST, CSR, CSL, SS).
 */
export function classifyFrameNodeZone(node) {
  const [x, y, z] = node;
  if (Math.hypot(x, z) <= V28_FRAME_LANDMARKS.bbRadiusXZMm) {
    return 'BB';
  }
  const p = [x, y, z];
  const candidates = [
    ['ST', distPointToSeg3D(p, V28_FRAME_LANDMARKS.stStart, V28_FRAME_LANDMARKS.stEnd)],
    ['TT', distPointToSeg3D(p, V28_FRAME_LANDMARKS.ttStart, V28_FRAME_LANDMARKS.ttEnd)],
    ['DT', distPointToSeg3D(p, V28_FRAME_LANDMARKS.dtStart, V28_FRAME_LANDMARKS.dtEnd)],
    [
      'SS',
      Math.min(
        distPointToSeg3D(p, V28_FRAME_LANDMARKS.ssLeftStart, V28_FRAME_LANDMARKS.ssLeftEnd),
        distPointToSeg3D(p, V28_FRAME_LANDMARKS.ssRightStart, V28_FRAME_LANDMARKS.ssRightEnd),
      ),
    ],
  ];
  if (y >= 0) {
    candidates.push(['CSL', distPointToSeg3D(p, V28_FRAME_LANDMARKS.cslStart, V28_FRAME_LANDMARKS.cslEnd)]);
  } else {
    candidates.push(['CSR', distPointToSeg3D(p, V28_FRAME_LANDMARKS.csrStart, V28_FRAME_LANDMARKS.csrEnd)]);
  }
  candidates.sort((a, b) => a[1] - b[1]);
  return candidates[0][0];
}

/**
 * Classify a single V28 FK75 fork surface node [x, y, z, ...] into its
 * canonical Rev-1 fork structural zone (FS, FC, FB).
 */
export function classifyForkNodeZone(node) {
  const z = node[2];
  if (z >= V28_FORK_Z_BANDS.steererInterfaceStartZMm) return 'FS';
  if (z >= V28_FORK_Z_BANDS.crownStartZMm) return 'FC';
  return 'FB';
}

/**
 * Assign every surface node of a component ('frame' or 'fork') to its
 * canonical Rev-1 structural zone.
 */
export function assignNodesToZones(component, nodes) {
  if (component !== 'frame' && component !== 'fork') {
    throw new LaminateError('INVALID_COMPONENT', `Component must be "frame" or "fork", received "${String(component)}"`);
  }
  const classifier = component === 'frame' ? classifyFrameNodeZone : classifyForkNodeZone;
  const expectedZones = component === 'frame' ? FRAME_ZONE_IDS : FORK_ZONE_IDS;
  const zoneNodeIndices = Object.fromEntries(expectedZones.map((id) => [id, []]));
  const nodeZones = new Array(nodes.length);

  for (let i = 0; i < nodes.length; i += 1) {
    const zoneId = classifier(nodes[i]);
    nodeZones[i] = zoneId;
    zoneNodeIndices[zoneId].push(i);
  }
  return { nodeZones, zoneNodeIndices };
}

/**
 * Estimate local surface normals, Weingarten principal curvatures (k1, k2),
 * mean curvature H (1/mm), Gaussian curvature |K| (1/mm^2), effective minimum
 * radius of curvature (mm), and kinematic draping shear angle indicator (deg)
 * for every surface node in a component point cloud.
 */
export function estimateComponentSurfaceCurvature(
  nodes,
  { kNeighbors = DEFAULT_DRAPING_SCREENING_CONFIG.kNeighbors, gaugeLengthMm = DEFAULT_DRAPING_SCREENING_CONFIG.gaugeLengthMm } = {},
) {
  const n = nodes.length;
  const k = Math.max(3, Math.min(kNeighbors, n - 1));
  const neighborLists = new Array(n);
  const normals = new Array(n);
  const tangents1 = new Array(n);
  const tangents2 = new Array(n);

  // Pass 1: k-NN search + local PCA normal & tangent basis at every node.
  for (let i = 0; i < n; i += 1) {
    const xi = nodes[i][0];
    const yi = nodes[i][1];
    const zi = nodes[i][2];

    const bestIdx = new Array(k).fill(-1);
    const bestD2 = new Array(k).fill(Infinity);
    let worstSlot = 0;

    for (let j = 0; j < n; j += 1) {
      if (j === i) continue;
      const dx = nodes[j][0] - xi;
      const dy = nodes[j][1] - yi;
      const dz = nodes[j][2] - zi;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2[worstSlot]) {
        bestD2[worstSlot] = d2;
        bestIdx[worstSlot] = j;
        let maxD = -1;
        for (let s = 0; s < k; s += 1) {
          if (bestD2[s] > maxD) {
            maxD = bestD2[s];
            worstSlot = s;
          }
        }
      }
    }

    const neighbors = [];
    for (let s = 0; s < k; s += 1) {
      if (bestIdx[s] >= 0) neighbors.push(bestIdx[s]);
    }
    neighborLists[i] = neighbors;

    // Mean of neighborhood including node i
    let mx = xi;
    let my = yi;
    let mz = zi;
    for (const j of neighbors) {
      mx += nodes[j][0];
      my += nodes[j][1];
      mz += nodes[j][2];
    }
    const cnt = neighbors.length + 1;
    mx /= cnt;
    my /= cnt;
    mz /= cnt;

    // 3x3 covariance matrix
    let cxx = (xi - mx) * (xi - mx);
    let cxy = (xi - mx) * (yi - my);
    let cxz = (xi - mx) * (zi - mz);
    let cyy = (yi - my) * (yi - my);
    let cyz = (yi - my) * (zi - mz);
    let czz = (zi - mz) * (zi - mz);
    for (const j of neighbors) {
      const dx = nodes[j][0] - mx;
      const dy = nodes[j][1] - my;
      const dz = nodes[j][2] - mz;
      cxx += dx * dx;
      cxy += dx * dy;
      cxz += dx * dz;
      cyy += dy * dy;
      cyz += dy * dz;
      czz += dz * dz;
    }
    const invCnt = 1 / cnt;
    const eig = eigenSymmetric3x3([
      [cxx * invCnt, cxy * invCnt, cxz * invCnt],
      [cxy * invCnt, cyy * invCnt, cyz * invCnt],
      [cxz * invCnt, cyz * invCnt, czz * invCnt],
    ]);
    normals[i] = eig.vectors[0];
    tangents1[i] = eig.vectors[1];
    tangents2[i] = eig.vectors[2];
  }

  // Pass 2: Weingarten shape operator least-squares fit on tangent plane ->
  // principal curvatures (k1, k2), mean curvature H, Gaussian |K|, and
  // kinematic draping shear angle indicator (degrees).
  const metrics = new Array(n);
  const L2 = gaugeLengthMm * gaugeLengthMm;

  for (let i = 0; i < n; i += 1) {
    const ni = normals[i];
    const e1 = tangents1[i];
    const e2 = tangents2[i];
    const [xi, yi, zi] = nodes[i];

    let sUU = 0;
    let sUV = 0;
    let sVV = 0;
    let r0 = 0;
    let r1 = 0;
    let r2 = 0;

    for (const j of neighborLists[i]) {
      const njRaw = normals[j];
      const dotN = ni[0] * njRaw[0] + ni[1] * njRaw[1] + ni[2] * njRaw[2];
      const sign = dotN >= 0 ? 1 : -1;
      const dnx = sign * njRaw[0] - ni[0];
      const dny = sign * njRaw[1] - ni[1];
      const dnz = sign * njRaw[2] - ni[2];

      const dpx = nodes[j][0] - xi;
      const dpy = nodes[j][1] - yi;
      const dpz = nodes[j][2] - zi;

      const u = dpx * e1[0] + dpy * e1[1] + dpz * e1[2];
      const v = dpx * e2[0] + dpy * e2[1] + dpz * e2[2];
      const du = dnx * e1[0] + dny * e1[1] + dnz * e1[2];
      const dv = dnx * e2[0] + dny * e2[1] + dnz * e2[2];

      sUU += u * u;
      sUV += u * v;
      sVV += v * v;
      r0 += u * du;
      r1 += v * du + u * dv;
      r2 += v * dv;
    }

    const sol = solve3x3(
      [
        [sUU, sUV, 0],
        [sUV, sUU + sVV, sUV],
        [0, sUV, sVV],
      ],
      [r0, r1, r2],
    );

    let k1 = 0;
    let k2 = 0;
    if (sol) {
      const [a, b, c] = sol;
      const tr = a + c;
      const disc = Math.sqrt(Math.max(0, (a - c) * (a - c) + 4 * b * b));
      k1 = (tr + disc) / 2;
      k2 = (tr - disc) / 2;
    }

    const meanCurvaturePerMm = (Math.abs(k1) + Math.abs(k2)) / 2;
    const gaussianCurvatureMagPerMm2 = Math.abs(k1 * k2);
    const maxPrincipalCurvaturePerMm = Math.max(Math.abs(k1), Math.abs(k2));
    const effectiveMinRadiusMm = maxPrincipalCurvaturePerMm > 1e-6 ? 1 / maxPrincipalCurvaturePerMm : null;

    // Kinematic pin-jointed-net draping shear angle indicator (degrees):
    // double-curvature solid-angle deficit (|K|*L^2) plus tight-bend geodesic
    // conformability term (0.08*H*L), bounded below 85 deg.
    const rawShearRad = Math.atan(gaussianCurvatureMagPerMm2 * L2 + 0.08 * meanCurvaturePerMm * gaugeLengthMm);
    const drapingShearAngleDeg = Math.min(85, (rawShearRad * 180) / Math.PI);

    metrics[i] = {
      meanCurvaturePerMm,
      gaussianCurvatureMagPerMm2,
      maxPrincipalCurvaturePerMm,
      effectiveMinRadiusMm,
      drapingShearAngleDeg,
    };
  }

  return metrics;
}

/**
 * Detect active spatial zone-to-zone boundaries on the 3D surface mesh and
 * flag ply drop-off transitions, thickness steps, material transitions, and
 * minimum 1:20 ramp lengths.
 */
export function detectZoneDropOffTransitions({
  component,
  nodes,
  nodeZones,
  zoneStacks,
  adjacencyRadiusMm = DEFAULT_DRAPING_SCREENING_CONFIG.adjacencyRadiusMm,
  dropOffSlopeRatio = DEFAULT_DRAPING_SCREENING_CONFIG.dropOffSlopeRatio,
}) {
  const r2 = adjacencyRadiusMm * adjacencyRadiusMm;
  const edgeMap = new Map();

  for (let i = 0; i < nodes.length; i += 1) {
    const zA = nodeZones[i];
    const [xi, yi, zi] = nodes[i];
    for (let j = i + 1; j < nodes.length; j += 1) {
      const zB = nodeZones[j];
      if (zA === zB) continue;
      const dx = nodes[j][0] - xi;
      const dy = nodes[j][1] - yi;
      const dz = nodes[j][2] - zi;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 <= r2) {
        const [first, second] = zA < zB ? [zA, zB] : [zB, zA];
        const key = `${first}__${second}`;
        let entry = edgeMap.get(key);
        if (!entry) {
          entry = {
            zoneA: first,
            zoneB: second,
            boundaryPairCount: 0,
            minDistanceMm: Infinity,
          };
          edgeMap.set(key, entry);
        }
        entry.boundaryPairCount += 1;
        const dist = Math.sqrt(d2);
        if (dist < entry.minDistanceMm) entry.minDistanceMm = dist;
      }
    }
  }

  const transitions = [];
  for (const edge of edgeMap.values()) {
    const sA = zoneStacks[edge.zoneA];
    const sB = zoneStacks[edge.zoneB];
    const plyCountDelta = Math.abs(sA.plyCount - sB.plyCount);
    const thicknessDeltaMm = Math.abs(sA.totalThicknessMm - sB.totalThicknessMm);
    const materialTransition = sA.defaultSpec !== sB.defaultSpec;
    const wovenTransition = (sA.wovenPlyCount > 0) !== (sB.wovenPlyCount > 0);
    const plyDropOffRequired = plyCountDelta > 0 || thicknessDeltaMm > 0.05;
    const steepDropOffRisk = plyCountDelta >= 3 || thicknessDeltaMm >= 0.6;
    const minRampLengthMm = plyDropOffRequired ? thicknessDeltaMm * dropOffSlopeRatio : 0;

    transitions.push({
      component,
      zoneA: edge.zoneA,
      zoneB: edge.zoneB,
      boundaryPairCount: edge.boundaryPairCount,
      minDistanceMm: Number(edge.minDistanceMm.toFixed(3)),
      plyCountA: sA.plyCount,
      plyCountB: sB.plyCount,
      plyCountDelta,
      thicknessMmA: Number(sA.totalThicknessMm.toFixed(4)),
      thicknessMmB: Number(sB.totalThicknessMm.toFixed(4)),
      thicknessDeltaMm: Number(thicknessDeltaMm.toFixed(4)),
      materialTransition,
      wovenTransition,
      plyDropOffRequired,
      steepDropOffRisk,
      dropOffSlopeRatio,
      minRampLengthMm: Number(minRampLengthMm.toFixed(2)),
    });
  }

  transitions.sort((a, b) => `${a.zoneA}:${a.zoneB}`.localeCompare(`${b.zoneA}:${b.zoneB}`));
  return transitions;
}

/**
 * Evaluate per-zone CLT stiffness, ABD invariants, and Tsai-Hill screening
 * reserve factor against the zone's peak and P95 screening Von Mises stresses.
 */
export function evaluateZoneCltScreening({
  zoneId,
  zoneDef,
  plyMaterials,
  datasheets,
  screeningTransverseOverrides = DEFAULT_SCREENING_TRANSVERSE_OVERRIDES,
  peakVonMisesMPa,
  p95VonMisesMPa,
}) {
  const wovenSet = new Set(zoneDef.wovenPlies || []);
  const baseGrade = gradeForSpec(zoneDef.defaultSpec);
  const baseTds = datasheets[baseGrade];

  const rawPlies = zoneDef.anglesDeg.map((angleDeg, idx) => {
    const woven = wovenSet.has(idx);
    const specId = woven ? 'WOV-T800S-TW200' : zoneDef.defaultSpec;
    const spec = plyMaterials[specId];
    const grade = gradeForSpec(specId);
    const tds = datasheets[grade];
    return {
      E1: tds.composite.E1Pa,
      E2: screeningTransverseOverrides.E2Pa,
      G12: screeningTransverseOverrides.G12Pa,
      nu12: screeningTransverseOverrides.nu12,
      thickness: spec.thicknessMm * 1e-3,
      angleDeg,
      materialId: specId,
      strengths: {
        Xt: tds.composite.XtPa,
        Xc: tds.composite.XcPa,
        S12: tds.composite.inPlaneShearPa,
        source: `${tds.document} (${tds.revision ?? 'TDS'}, lot-average screening only; UNVERIFIED_COUPON_ALLOWABLES_HOLD)`,
        reference: `${grade}:${specId}`,
      },
    };
  });

  // Baseline unit membrane run to obtain totalThickness and ABD invariants
  const baselineClt = analyzeLaminate({
    units: { length: 'm', stress: 'Pa' },
    plies: rawPlies,
    loads: { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 },
  });
  const invariants = checkAbdInvariants(baselineClt, rawPlies);
  const totalThicknessM = baselineClt.totalThickness;
  const totalThicknessMm = totalThicknessM * 1e3;

  // Evaluate screening reserve factor under equivalent membrane load resultant
  // N_eq = sigma_vm * t_total across tension (+Nx), compression (-Nx), and
  // Von Mises equivalent pure shear (Nxy = N_eq / sqrt(3)).
  const evaluateStressLevel = (stressMPa) => {
    if (!isFiniteNumber(stressMPa) || stressMPa <= 0) {
      return {
        unloadedBoundaryRegion: true,
        governingLoadCase: null,
        governingFailureMode: null,
        governingPlyIndex: null,
        maxTsaiHillIndex: 0,
        reserveFactor: null,
      };
    }
    const nEq = stressMPa * 1e6 * totalThicknessM;
    const cases = [
      { name: 'uniaxial_tension_Nx', loads: { Nx: nEq, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 } },
      { name: 'uniaxial_compression_Nx', loads: { Nx: -nEq, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 } },
      { name: 'equivalent_pure_shear_Nxy', loads: { Nx: 0, Ny: 0, Nxy: nEq / Math.sqrt(3), Mx: 0, My: 0, Mxy: 0 } },
    ];
    let worst = null;
    for (const c of cases) {
      const res = analyzeLaminate({
        units: { length: 'm', stress: 'Pa' },
        plies: rawPlies,
        loads: c.loads,
        failure: { criteria: ['tsaiHill'] },
      });
      if (!worst || res.maxFailureIndex > worst.maxFailureIndex) {
        worst = {
          name: c.name,
          maxFailureIndex: res.maxFailureIndex,
          firstPly: res.firstPly,
        };
      }
    }
    const rf = worst.maxFailureIndex > 0 ? 1 / Math.sqrt(worst.maxFailureIndex) : null;
    return {
      unloadedBoundaryRegion: false,
      governingLoadCase: worst.name,
      governingFailureMode: worst.firstPly?.failureMode ?? 'intact',
      governingPlyIndex: worst.firstPly?.ply ?? null,
      maxTsaiHillIndex: worst.maxFailureIndex,
      reserveFactor: rf,
    };
  };

  const peakEval = evaluateStressLevel(peakVonMisesMPa);
  const p95Eval = evaluateStressLevel(p95VonMisesMPa);

  return {
    zoneId,
    label: zoneDef.label ?? zoneId,
    component: zoneDef.component,
    defaultSpec: zoneDef.defaultSpec,
    mappedTorayGrade: baseGrade,
    mappedTdsDocument: baseTds.document ?? null,
    plyCount: rawPlies.length,
    wovenPlyIndices: [...wovenSet],
    wovenPlyCount: wovenSet.size,
    totalThicknessMm,
    stiffnessSummary: {
      A11_NPerM: baselineClt.A[0][0],
      A22_NPerM: baselineClt.A[1][1],
      A66_NPerM: baselineClt.A[2][2],
      D11_Nm: baselineClt.D[0][0],
      D22_Nm: baselineClt.D[1][1],
      D66_Nm: baselineClt.D[2][2],
      reciprocalConditionEstimate: baselineClt.reciprocalConditionEstimate,
    },
    invariants,
    cltScreening: {
      evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
      allowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
      unloadedBoundaryRegion: peakEval.unloadedBoundaryRegion,
      governingLoadCase: peakEval.governingLoadCase,
      governingFailureMode: peakEval.governingFailureMode,
      governingPlyIndex: peakEval.governingPlyIndex,
      peakTsaiHillIndex: peakEval.maxTsaiHillIndex,
      peakScreeningReserveFactor: peakEval.reserveFactor,
      p95TsaiHillIndex: p95Eval.maxTsaiHillIndex,
      p95ScreeningReserveFactor: p95Eval.reserveFactor,
      note:
        'Solid-OML linear-isotropic screening Von Mises stress mapped to equivalent CLT membrane resultant; '
        + 'hollow monocoque shell stresses will exceed solid-OML screening values and Toray TDS allowables remain unverified.',
    },
  };
}

/**
 * Map all 10 Rev-1 structural zones onto the V28 EK75 frame & FK75 fork nodal
 * stress field, computing per-zone screening Von Mises statistics, local
 * curvature & draping shear angle indicators, spatial ply drop-off transition
 * flags, and CLT screening reserve factors.
 */
export function mapGeometryPlyZonesAndDraping({
  stressField,
  zones,
  plyMaterials,
  datasheets,
  screeningTransverseOverrides = DEFAULT_SCREENING_TRANSVERSE_OVERRIDES,
  drapingConfig = DEFAULT_DRAPING_SCREENING_CONFIG,
}) {
  validateStressField(stressField);
  const cfg = validateZonePlyDefinitions({
    zones,
    plyMaterials,
    datasheets,
    screeningTransverseOverrides,
    drapingConfig,
  });

  const componentAssignments = {};
  const componentCurvature = {};
  for (const component of ['frame', 'fork']) {
    const nodes = stressField[component].nodes;
    componentAssignments[component] = assignNodesToZones(component, nodes);
    componentCurvature[component] = estimateComponentSurfaceCurvature(nodes, {
      kNeighbors: cfg.kNeighbors,
      gaugeLengthMm: cfg.gaugeLengthMm,
    });
  }

  // First compute per-zone stress, curvature/draping, and CLT screening
  const zoneResults = {};
  const zoneStacks = {};

  for (const zoneId of REV1_ZONE_IDS) {
    const zoneDef = zones[zoneId];
    const component = zoneDef.component;
    const nodes = stressField[component].nodes;
    const indices = componentAssignments[component].zoneNodeIndices[zoneId];
    const curvatures = componentCurvature[component];

    if (indices.length === 0) {
      throw new LaminateError(
        'UNMAPPED_REV1_ZONE',
        `Rev-1 structural zone "${zoneId}" received 0 surface nodes from "${component}" geometry`,
        { zoneId, component },
      );
    }

    const vmValues = [];
    const shearValues = [];
    const meanCurvValues = [];
    const gaussCurvValues = [];
    const radiusValues = [];

    let peakVm = -Infinity;
    let peakLoc = null;
    let sumVm = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    for (const idx of indices) {
      const [x, y, z, vm] = nodes[idx];
      vmValues.push(vm);
      sumVm += vm;
      if (vm > peakVm) {
        peakVm = vm;
        peakLoc = [x, y, z];
      }
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;

      const c = curvatures[idx];
      shearValues.push(c.drapingShearAngleDeg);
      meanCurvValues.push(c.meanCurvaturePerMm);
      gaussCurvValues.push(c.gaussianCurvatureMagPerMm2);
      if (c.effectiveMinRadiusMm !== null) radiusValues.push(c.effectiveMinRadiusMm);
    }

    vmValues.sort((a, b) => a - b);
    shearValues.sort((a, b) => a - b);
    meanCurvValues.sort((a, b) => a - b);
    gaussCurvValues.sort((a, b) => a - b);
    radiusValues.sort((a, b) => a - b);

    const p95VonMisesMPa = percentileSorted(vmValues, 0.95);
    const p50VonMisesMPa = percentileSorted(vmValues, 0.50);
    const meanVonMisesMPa = sumVm / indices.length;

    const p95ShearDeg = percentileSorted(shearValues, 0.95);
    const peakShearDeg = shearValues[shearValues.length - 1];
    const p50ShearDeg = percentileSorted(shearValues, 0.50);

    let drapingRiskLevel = 'LOW';
    if (p95ShearDeg >= cfg.lockAngleDeg) {
      drapingRiskLevel = 'HIGH_SHEAR_LOCK_RISK';
    } else if (p95ShearDeg >= cfg.warningShearDeg) {
      drapingRiskLevel = 'MODERATE_DARTS_RECOMMENDED';
    }

    const cltZone = evaluateZoneCltScreening({
      zoneId,
      zoneDef,
      plyMaterials,
      datasheets,
      screeningTransverseOverrides,
      peakVonMisesMPa: peakVm,
      p95VonMisesMPa,
    });

    zoneStacks[zoneId] = {
      plyCount: cltZone.plyCount,
      totalThicknessMm: cltZone.totalThicknessMm,
      defaultSpec: cltZone.defaultSpec,
      wovenPlyCount: cltZone.wovenPlyCount,
    };

    zoneResults[zoneId] = {
      ...cltZone,
      nodeCount: indices.length,
      bboxMm: {
        min: [Number(minX.toFixed(2)), Number(minY.toFixed(2)), Number(minZ.toFixed(2))],
        max: [Number(maxX.toFixed(2)), Number(maxY.toFixed(2)), Number(maxZ.toFixed(2))],
      },
      stressScreening: {
        peakVonMisesMPa: Number(peakVm.toFixed(4)),
        p95VonMisesMPa: Number(p95VonMisesMPa.toFixed(4)),
        p50VonMisesMPa: Number(p50VonMisesMPa.toFixed(4)),
        meanVonMisesMPa: Number(meanVonMisesMPa.toFixed(4)),
        peakStressLocationMm: peakLoc,
      },
      drapingScreening: {
        p95MeanCurvaturePerMm: Number(percentileSorted(meanCurvValues, 0.95).toFixed(6)),
        p95GaussianCurvaturePerMm2: Number(percentileSorted(gaussCurvValues, 0.95).toFixed(6)),
        p05EffectiveRadiusMm: radiusValues.length > 0 ? Number(percentileSorted(radiusValues, 0.05).toFixed(2)) : null,
        p50DrapingShearAngleDeg: Number(p50ShearDeg.toFixed(2)),
        p95DrapingShearAngleDeg: Number(p95ShearDeg.toFixed(2)),
        peakDrapingShearAngleDeg: Number(peakShearDeg.toFixed(2)),
        drapingRiskLevel,
        dartsOrReliefCutsFlag: p95ShearDeg >= cfg.warningShearDeg,
        shearLockFlag: p95ShearDeg >= cfg.lockAngleDeg,
      },
      plyDropOffFlags: {
        adjacentZones: [],
        hasPlyDropOffTransition: false,
        hasSteepDropOffRisk: false,
        maxAdjacentPlyDelta: 0,
        maxAdjacentThicknessDeltaMm: 0,
        maxRequiredRampLengthMm: 0,
      },
      gates: {
        manufacturingAuthorized: false,
        physicalReleaseAuthorized: false,
        productionWriteAuthorized: false,
        complianceCertified: false,
        couponAllowablesVerified: false,
      },
    };
  }

  // Detect spatial zone-to-zone ply drop-off transitions on frame and fork
  const transitions = [
    ...detectZoneDropOffTransitions({
      component: 'frame',
      nodes: stressField.frame.nodes,
      nodeZones: componentAssignments.frame.nodeZones,
      zoneStacks,
      adjacencyRadiusMm: cfg.adjacencyRadiusMm,
      dropOffSlopeRatio: cfg.dropOffSlopeRatio,
    }),
    ...detectZoneDropOffTransitions({
      component: 'fork',
      nodes: stressField.fork.nodes,
      nodeZones: componentAssignments.fork.nodeZones,
      zoneStacks,
      adjacencyRadiusMm: cfg.adjacencyRadiusMm,
      dropOffSlopeRatio: cfg.dropOffSlopeRatio,
    }),
  ];

  // Attach per-zone drop-off transition flags
  for (const tr of transitions) {
    for (const [selfId, otherId] of [
      [tr.zoneA, tr.zoneB],
      [tr.zoneB, tr.zoneA],
    ]) {
      const flags = zoneResults[selfId].plyDropOffFlags;
      if (!flags.adjacentZones.includes(otherId)) {
        flags.adjacentZones.push(otherId);
      }
      if (tr.plyDropOffRequired) {
        flags.hasPlyDropOffTransition = true;
      }
      if (tr.steepDropOffRisk) {
        flags.hasSteepDropOffRisk = true;
      }
      if (tr.plyCountDelta > flags.maxAdjacentPlyDelta) {
        flags.maxAdjacentPlyDelta = tr.plyCountDelta;
      }
      if (tr.thicknessDeltaMm > flags.maxAdjacentThicknessDeltaMm) {
        flags.maxAdjacentThicknessDeltaMm = tr.thicknessDeltaMm;
      }
      if (tr.minRampLengthMm > flags.maxRequiredRampLengthMm) {
        flags.maxRequiredRampLengthMm = tr.minRampLengthMm;
      }
    }
  }
  for (const z of Object.values(zoneResults)) {
    z.plyDropOffFlags.adjacentZones.sort();
  }

  const allZoneEntries = Object.values(zoneResults);
  const frameAssignedNodes = FRAME_ZONE_IDS.reduce((acc, id) => acc + zoneResults[id].nodeCount, 0);
  const forkAssignedNodes = FORK_ZONE_IDS.reduce((acc, id) => acc + zoneResults[id].nodeCount, 0);

  const loadedZonesWithRf = allZoneEntries.filter((z) => z.cltScreening.peakScreeningReserveFactor !== null);
  const minPeakReserveFactorZone = loadedZonesWithRf.reduce(
    (best, z) => (
      best === null || z.cltScreening.peakScreeningReserveFactor < best.cltScreening.peakScreeningReserveFactor
        ? z
        : best
    ),
    null,
  );

  return {
    schema: 'vaos.composite-laminate.geometry-ply-mapping.v1',
    status: GEOMETRY_DRAPING_STATUS,
    manufacturingAuthorized: false,
    evidenceClass: EVIDENCE_CLASS.CALCULATED_CLT_SCREENING,
    allowablesStatus: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
    sourceStressField: {
      schemaVersion: stressField.schema_version,
      scopeBanner: stressField.scope_banner,
      generatedFromReceipt: stressField.generated_from_receipt ?? null,
      frame: {
        component: stressField.frame.component,
        stepFile: stressField.frame.step_file ?? null,
        stepSha256: stressField.frame.step_sha256,
        frdSha256: stressField.frame.frd_sha256,
        inpSha256: stressField.frame.inp_sha256,
        totalSurfaceNodesMapped: frameAssignedNodes,
        expectedSurfaceNodes: stressField.frame.nodes.length,
        completeCoverage: frameAssignedNodes === stressField.frame.nodes.length,
      },
      fork: {
        component: stressField.fork.component,
        stepFile: stressField.fork.step_file ?? null,
        stepSha256: stressField.fork.step_sha256,
        frdSha256: stressField.fork.frd_sha256,
        inpSha256: stressField.fork.inp_sha256,
        totalSurfaceNodesMapped: forkAssignedNodes,
        expectedSurfaceNodes: stressField.fork.nodes.length,
        completeCoverage: forkAssignedNodes === stressField.fork.nodes.length,
      },
    },
    drapingConfig: cfg,
    screeningTransverseOverrides: {
      ...screeningTransverseOverrides,
      status: EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD,
    },
    summary: {
      zonesMapped: allZoneEntries.length,
      frameZonesMapped: FRAME_ZONE_IDS.length,
      forkZonesMapped: FORK_ZONE_IDS.length,
      totalNodesMapped: frameAssignedNodes + forkAssignedNodes,
      allCltInvariantsPassed: allZoneEntries.every((z) => z.invariants.allInvariantsPassed),
      zonesFlaggedForDartsOrRelief: allZoneEntries
        .filter((z) => z.drapingScreening.dartsOrReliefCutsFlag)
        .map((z) => z.zoneId),
      zonesFlaggedForShearLock: allZoneEntries
        .filter((z) => z.drapingScreening.shearLockFlag)
        .map((z) => z.zoneId),
      plyDropOffTransitionCount: transitions.filter((t) => t.plyDropOffRequired).length,
      steepDropOffTransitionCount: transitions.filter((t) => t.steepDropOffRisk).length,
      lowestPeakScreeningReserveFactor: minPeakReserveFactorZone
        ? {
            zoneId: minPeakReserveFactorZone.zoneId,
            reserveFactor: minPeakReserveFactorZone.cltScreening.peakScreeningReserveFactor,
            peakVonMisesMPa: minPeakReserveFactorZone.stressScreening.peakVonMisesMPa,
          }
        : null,
    },
    zones: zoneResults,
    plyDropOffTransitions: transitions,
    bounds: {
      manufacturingAuthorized: false,
      physicalReleaseAuthorized: false,
      productionWriteAuthorized: false,
      complianceCertified: false,
      productCertification: false,
      couponAllowablesVerified: false,
    },
    caveat:
      'Geometry-driven ply zone mapping and kinematic draping screening only '
      + '(GEOMETRY_DRAPING_SCREENING_NOT_MANUFACTURING_RELEASE). '
      + 'Solid-OML linear-isotropic CalculiX screening stresses underpredict hollow monocoque composite shell stresses, '
      + 'and Toray TDS allowables remain under UNVERIFIED_COUPON_ALLOWABLES_HOLD. Not authorized for manufacturing release.',
  };
}
