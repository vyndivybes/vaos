// Pure-JS CalculiX nodal stress-field parser, fail-closed validator, and Babylon.js vertex-color contour mapper.
// Zero Node-only dependencies so this module runs identically in browser Babylon.js and Node test suites.

export const SCOPE_BANNER = 'SCREENING_SOLVED_NOT_ISO4210_CERTIFIED';
export const DEFAULT_SCOPE_NOTE =
  'Solid outer-mold-line (OML) linear-isotropic-equivalent screening solve in Gmsh + CalculiX. ' +
  'Hollow monocoque composite shell stresses and deflections will exceed solid-OML screening values. ' +
  'Not orthotropic ply-level or ISO 4210 physical certification.';

const SHA256_HEX_RE = /^[a-f0-9]{64}$/;
const ALLOWED_SOLVED_STATUSES = new Set([SCOPE_BANNER, 'VERIFIED']);
const FORBIDDEN_SOURCES = new Set(['synthetic', 'coupon', 'coupon_only', 'mock', 'placeholder', 'demo']);

// 5-stop perceptual engineering stress ramp (low -> high): deep navy -> cyan -> emerald -> amber -> crimson
const COLOR_STOPS = [
  { t: 0.0, r: 0.11, g: 0.25, b: 0.62, hex: '#1c409e' },
  { t: 0.25, r: 0.12, g: 0.68, b: 0.85, hex: '#1fade0' },
  { t: 0.5, r: 0.22, g: 0.82, b: 0.45, hex: '#38d173' },
  { t: 0.75, r: 0.96, g: 0.72, b: 0.18, hex: '#f5b82e' },
  { t: 1.0, r: 0.92, g: 0.18, b: 0.22, hex: '#eb2e38' }
];

function roundTo(value, decimals) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return value <= 0 ? 0 : value >= 1 ? 1 : value;
}

function toHexChannel(c) {
  return Math.round(clamp01(c) * 255).toString(16).padStart(2, '0');
}

export function rgbaToHex(r, g, b) {
  return '#' + toHexChannel(r) + toHexChannel(g) + toHexChannel(b);
}

/**
 * Compute Von Mises equivalent stress from the 6 symmetric Cauchy stress tensor components.
 */
export function computeVonMises(sxx, syy, szz, sxy, syz, szx) {
  const d1 = sxx - syy;
  const d2 = syy - szz;
  const d3 = szz - sxx;
  const inner = 0.5 * (d1 * d1 + d2 * d2 + d3 * d3 + 6 * (sxy * sxy + syz * syz + szx * szx));
  return inner > 0 ? Math.sqrt(inner) : 0;
}

function percentileSorted(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

/**
 * Deterministically parse a CalculiX ASCII `.frd` result file (nodes, C3D4 elements, STRESS, DISP).
 * Identifies exterior surface nodes from C3D4 tetrahedral boundary faces.
 */
export function parseCalculixFrd(frdText) {
  if (typeof frdText !== 'string' || !frdText.length) {
    throw new Error('FRD text must be a non-empty string');
  }
  const lines = frdText.split(/\r?\n/);
  const coordsById = new Map();
  const stressById = new Map();
  const dispById = new Map();
  const faceCounts = new Map();

  let section = null;
  let resultBlock = null;
  let elementCount = 0;
  let pendingElemType = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    if (line.startsWith('    2C') || /^\s*2C\b/.test(line)) {
      section = 'NODES';
      resultBlock = null;
      continue;
    }
    if (line.startsWith('    3C') || /^\s*3C\b/.test(line)) {
      section = 'ELEMENTS';
      resultBlock = null;
      pendingElemType = null;
      continue;
    }
    if (line.startsWith('  100C') || /^\s*100C/.test(line)) {
      section = 'RESULTS';
      resultBlock = null;
      continue;
    }
    if (line.startsWith(' -3')) {
      section = null;
      resultBlock = null;
      pendingElemType = null;
      continue;
    }

    if (section === 'NODES' && line.startsWith(' -1')) {
      const id = Number.parseInt(line.slice(3, 13), 10);
      const x = Number.parseFloat(line.slice(13, 25));
      const y = Number.parseFloat(line.slice(25, 37));
      const z = Number.parseFloat(line.slice(37, 49));
      if (Number.isInteger(id) && Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        coordsById.set(id, [x, y, z]);
      }
      continue;
    }

    if (section === 'ELEMENTS') {
      if (line.startsWith(' -1')) {
        const parts = line.slice(3).trim().split(/\s+/);
        pendingElemType = Number.parseInt(parts[1], 10);
        elementCount++;
      } else if (line.startsWith(' -2') && pendingElemType === 3) {
        // C3D4 4-node tetrahedron
        const ids = line.slice(3).trim().split(/\s+/).map(n => Number.parseInt(n, 10));
        if (ids.length >= 4 && ids.every(Number.isInteger)) {
          const [n0, n1, n2, n3] = ids;
          const faces = [
            [n0, n1, n2],
            [n0, n1, n3],
            [n0, n2, n3],
            [n1, n2, n3]
          ];
          for (let f = 0; f < 4; f++) {
            const tri = faces[f];
            tri.sort((a, b) => a - b);
            const key = tri[0] + ':' + tri[1] + ':' + tri[2];
            faceCounts.set(key, (faceCounts.get(key) || 0) + 1);
          }
        }
      }
      continue;
    }

    if (section === 'RESULTS') {
      if (line.startsWith(' -4')) {
        const blockName = line.slice(3).trim().split(/\s+/)[0];
        if (blockName === 'STRESS' || blockName === 'DISP') {
          resultBlock = blockName;
        } else {
          resultBlock = null;
        }
        continue;
      }
      if (resultBlock === 'STRESS' && line.startsWith(' -1')) {
        const id = Number.parseInt(line.slice(3, 13), 10);
        const sxx = Number.parseFloat(line.slice(13, 25));
        const syy = Number.parseFloat(line.slice(25, 37));
        const szz = Number.parseFloat(line.slice(37, 49));
        const sxy = Number.parseFloat(line.slice(49, 61));
        const syz = Number.parseFloat(line.slice(61, 73));
        const szx = Number.parseFloat(line.slice(73, 85));
        if (
          Number.isInteger(id) &&
          Number.isFinite(sxx) && Number.isFinite(syy) && Number.isFinite(szz) &&
          Number.isFinite(sxy) && Number.isFinite(syz) && Number.isFinite(szx)
        ) {
          stressById.set(id, computeVonMises(sxx, syy, szz, sxy, syz, szx));
        }
        continue;
      }
      if (resultBlock === 'DISP' && line.startsWith(' -1')) {
        const id = Number.parseInt(line.slice(3, 13), 10);
        const dx = Number.parseFloat(line.slice(13, 25));
        const dy = Number.parseFloat(line.slice(25, 37));
        const dz = Number.parseFloat(line.slice(37, 49));
        if (Number.isInteger(id) && Number.isFinite(dx) && Number.isFinite(dy) && Number.isFinite(dz)) {
          dispById.set(id, Math.hypot(dx, dy, dz));
        }
      }
    }
  }

  const surfaceNodeIds = new Set();
  for (const [key, count] of faceCounts) {
    if (count === 1) {
      const parts = key.split(':');
      surfaceNodeIds.add(Number(parts[0]));
      surfaceNodeIds.add(Number(parts[1]));
      surfaceNodeIds.add(Number(parts[2]));
    }
  }

  const nodes = [];
  const vmValues = [];
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let peakVm = -1;
  let peakLoc = [0, 0, 0];
  let maxDisp = 0;

  for (const [id, coord] of coordsById) {
    const vm = stressById.get(id);
    if (vm === undefined || !Number.isFinite(vm)) continue;
    const [x, y, z] = coord;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
    if (vm > peakVm) {
      peakVm = vm;
      peakLoc = [x, y, z];
    }
    const d = dispById.get(id);
    if (d !== undefined && d > maxDisp) maxDisp = d;
    vmValues.push(vm);
    nodes.push({
      id,
      x,
      y,
      z,
      vm,
      surface: surfaceNodeIds.size === 0 || surfaceNodeIds.has(id)
    });
  }

  vmValues.sort((a, b) => a - b);

  return {
    nodeCount: coordsById.size,
    stressedNodeCount: nodes.length,
    elementCount,
    surfaceNodeCount: surfaceNodeIds.size,
    peakVonMisesMpa: peakVm >= 0 ? peakVm : 0,
    p99VonMisesMpa: percentileSorted(vmValues, 0.99),
    p95VonMisesMpa: percentileSorted(vmValues, 0.95),
    medianVonMisesMpa: percentileSorted(vmValues, 0.5),
    minVonMisesMpa: vmValues.length ? vmValues[0] : 0,
    peakStressLocationMm: peakLoc,
    maxDisplacementMm: maxDisp,
    bboxMm: {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ]
    },
    nodes
  };
}

/**
 * Deterministically decimate a parsed CalculiX nodal stress field to `targetCount` representative
 * surface/envelope nodes, always preserving the peak stress node and high-stress tail plus
 * spatially stratified voxel-envelope coverage across the full OML bounding box.
 */
export function decimateNodalStressField(parsed, options = {}) {
  const targetCount = Math.max(16, Math.floor(options.targetCount ?? 1600));
  const hotspotReserve = Math.min(Math.floor(targetCount * 0.04), Math.max(8, Math.floor(options.hotspotReserve ?? 32)));
  const surfaceOnly = options.surfaceOnly !== false;

  const pool = surfaceOnly
    ? parsed.nodes.filter(n => n.surface)
    : parsed.nodes.slice();
  const candidates = pool.length >= targetCount ? pool : parsed.nodes.slice();

  if (candidates.length <= targetCount) {
    return candidates
      .slice()
      .sort((a, b) => a.id - b.id)
      .map(n => [roundTo(n.x, 2), roundTo(n.y, 2), roundTo(n.z, 2), roundTo(n.vm, 3)]);
  }

  // 1. Always preserve the global peak node (even if interior) + top surface hotspots
  const selectedIds = new Set();
  const selected = [];

  const allByVmDesc = parsed.nodes.slice().sort((a, b) => (b.vm - a.vm) || (a.id - b.id));
  if (allByVmDesc.length) {
    selectedIds.add(allByVmDesc[0].id);
    selected.push(allByVmDesc[0]);
  }

  const candByVmDesc = candidates.slice().sort((a, b) => (b.vm - a.vm) || (a.id - b.id));
  for (let i = 0; i < candByVmDesc.length && selected.length < hotspotReserve; i++) {
    const n = candByVmDesc[i];
    if (!selectedIds.has(n.id)) {
      selectedIds.add(n.id);
      selected.push(n);
    }
  }

  // 2. Spatially stratified voxel-envelope sampling of remaining surface candidates
  const remaining = candidates.filter(n => !selectedIds.has(n.id));
  const budget = targetCount - selected.length;
  const [minX, minY, minZ] = parsed.bboxMm.min;
  const [maxX, maxY, maxZ] = parsed.bboxMm.max;
  const spanX = Math.max(maxX - minX, 1e-3);
  const spanY = Math.max(maxY - minY, 1e-3);
  const spanZ = Math.max(maxZ - minZ, 1e-3);
  const maxSpan = Math.max(spanX, spanY, spanZ);

  function sampleAtCellSize(cellSize) {
    const buckets = new Map();
    for (let i = 0; i < remaining.length; i++) {
      const n = remaining[i];
      const ix = Math.floor((n.x - minX) / cellSize);
      const iy = Math.floor((n.y - minY) / cellSize);
      const iz = Math.floor((n.z - minZ) / cellSize);
      const key = ix + ',' + iy + ',' + iz;
      const prev = buckets.get(key);
      // Keep the envelope (maximum Von Mises) node per voxel; break ties by node id for determinism
      if (!prev || n.vm > prev.vm || (n.vm === prev.vm && n.id < prev.id)) {
        buckets.set(key, n);
      }
    }
    return buckets;
  }

  // Binary search cellSize so occupied voxel count is close to >= budget
  let lo = maxSpan / 400;
  let hi = maxSpan / 4;
  let bestBuckets = sampleAtCellSize((lo + hi) / 2);
  for (let iter = 0; iter < 16; iter++) {
    const mid = (lo + hi) / 2;
    const b = sampleAtCellSize(mid);
    bestBuckets = b;
    if (b.size > budget) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  let reps = Array.from(bestBuckets.values()).sort((a, b) => a.id - b.id);
  if (reps.length > budget) {
    // Deterministic uniform stride across spatially ordered representatives
    reps.sort((a, b) => (a.x - b.x) || (a.y - b.y) || (a.z - b.z) || (a.id - b.id));
    const step = reps.length / budget;
    const picked = [];
    for (let i = 0; i < budget; i++) {
      picked.push(reps[Math.floor(i * step)]);
    }
    reps = picked;
  } else if (reps.length < budget) {
    const repIds = new Set(reps.map(n => n.id));
    const leftover = remaining
      .filter(n => !repIds.has(n.id))
      .sort((a, b) => (b.vm - a.vm) || (a.id - b.id));
    const need = budget - reps.length;
    for (let i = 0; i < need && i < leftover.length; i++) {
      reps.push(leftover[i]);
    }
  }

  for (const n of reps) {
    selected.push(n);
  }

  return selected
    .sort((a, b) => a.id - b.id)
    .map(n => [roundTo(n.x, 2), roundTo(n.y, 2), roundTo(n.z, 2), roundTo(n.vm, 3)]);
}

function normalizeNodeEntry(entry) {
  if (Array.isArray(entry) && entry.length >= 4) {
    return [Number(entry[0]), Number(entry[1]), Number(entry[2]), Number(entry[3])];
  }
  if (entry && typeof entry === 'object') {
    const vm = entry.vm ?? entry.vonMisesMpa ?? entry.von_mises_mpa;
    return [Number(entry.x), Number(entry.y), Number(entry.z), Number(vm)];
  }
  return null;
}

/**
 * Fail-closed validator for CalculiX nodal stress fields.
 * Rejects synthetic, coupon-only, non-CalculiX, missing/invalid frd_sha256, or non-finite nodal data.
 */
export function validateNodalStressField(field, expected = {}) {
  const errors = [];
  const fail = reason => ({
    valid: false,
    reason,
    errors: errors.length ? errors : [reason],
    scopeBanner: null,
    normalized: null,
    holdMessage: `HOLD — ${reason}. No product contour available.`
  });

  if (!field || typeof field !== 'object') {
    return fail('missing nodal stress field');
  }
  if (field.synthetic === true || field.couponOnly === true || field.coupon_only === true) {
    return fail('synthetic or coupon-only field rejected');
  }
  if (typeof field.source === 'string' && FORBIDDEN_SOURCES.has(field.source.toLowerCase())) {
    return fail(`disallowed stress field source "${field.source}"`);
  }
  if (typeof field.contourScope === 'string' && field.contourScope.toUpperCase() === 'COUPON_ONLY') {
    return fail('coupon-only contour scope rejected');
  }
  if (field.solver !== 'CalculiX') {
    return fail(`solver must be "CalculiX" (received "${String(field.solver ?? '')}")`);
  }
  const frdSha = typeof field.frd_sha256 === 'string' ? field.frd_sha256.trim().toLowerCase() : '';
  if (!SHA256_HEX_RE.test(frdSha)) {
    return fail('valid 64-hex frd_sha256 provenance required');
  }
  if (expected.frd_sha256 && frdSha !== String(expected.frd_sha256).trim().toLowerCase()) {
    return fail('frd_sha256 provenance mismatch');
  }
  if (expected.component && field.component !== expected.component) {
    return fail(`component mismatch (expected "${expected.component}", received "${String(field.component ?? '')}")`);
  }
  const status = typeof field.status === 'string' ? field.status : '';
  if (!ALLOWED_SOLVED_STATUSES.has(status)) {
    return fail(`unverified or disallowed status "${status}"`);
  }

  const rawNodes = field.nodes;
  const minNodes = Number.isInteger(expected.minNodes) ? Math.max(1, expected.minNodes) : 4;
  if (!Array.isArray(rawNodes) || rawNodes.length < minNodes) {
    return fail(`nodal stress field must contain at least ${minNodes} valid nodes`);
  }

  const count = rawNodes.length;
  const coords = new Float64Array(count * 3);
  const vm = new Float64Array(count);
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let minVm = Infinity, maxVm = -Infinity;

  for (let i = 0; i < count; i++) {
    const parsed = normalizeNodeEntry(rawNodes[i]);
    if (!parsed) {
      errors.push(`node[${i}] malformed`);
      return fail(`malformed nodal stress entry at index ${i}`);
    }
    const [x, y, z, s] = parsed;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(s) || s < 0) {
      errors.push(`node[${i}] has non-finite coordinate or invalid Von Mises stress`);
      return fail(`non-finite coordinate or negative Von Mises MPa at node ${i}`);
    }
    coords[i * 3] = x;
    coords[i * 3 + 1] = y;
    coords[i * 3 + 2] = z;
    vm[i] = s;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
    if (s < minVm) minVm = s;
    if (s > maxVm) maxVm = s;
  }

  if (field.peak_von_mises_mpa !== undefined) {
    const claimedPeak = Number(field.peak_von_mises_mpa);
    if (!Number.isFinite(claimedPeak) || claimedPeak < 0) {
      return fail('non-finite or negative peak_von_mises_mpa');
    }
    // Allow tiny rounding difference between 3-decimal rounded peak and nodal max
    if (claimedPeak + 0.05 < maxVm) {
      return fail('peak_von_mises_mpa is lower than observed nodal Von Mises maximum');
    }
  }

  return {
    valid: true,
    reason: null,
    errors: [],
    scopeBanner: SCOPE_BANNER,
    scopeNote: typeof field.scope_note === 'string' && field.scope_note.trim() ? field.scope_note : DEFAULT_SCOPE_NOTE,
    normalized: {
      component: typeof field.component === 'string' ? field.component : 'unknown',
      solver: 'CalculiX',
      frd_sha256: frdSha,
      status,
      nodeCount: count,
      coords,
      vm,
      minVm,
      maxVm,
      peakVonMisesMpa: Number.isFinite(Number(field.peak_von_mises_mpa)) ? Number(field.peak_von_mises_mpa) : maxVm,
      p99VonMisesMpa: Number.isFinite(Number(field.p99_von_mises_mpa)) ? Number(field.p99_von_mises_mpa) : maxVm,
      bbox: {
        min: [minX, minY, minZ],
        max: [maxX, maxY, maxZ]
      }
    }
  };
}

/**
 * Map a Von Mises MPa value into an RGBA tuple [r, g, b, a] in [0, 1].
 */
export function vonMisesToRgba(mpa, minMpa, maxMpa, alpha = 1) {
  const span = maxMpa - minMpa;
  const t = span > 1e-12 ? clamp01((mpa - minMpa) / span) : 0;
  for (let i = 0; i < COLOR_STOPS.length - 1; i++) {
    const a = COLOR_STOPS[i];
    const b = COLOR_STOPS[i + 1];
    if (t <= b.t || i === COLOR_STOPS.length - 2) {
      const localT = b.t > a.t ? clamp01((t - a.t) / (b.t - a.t)) : 0;
      const r = a.r + (b.r - a.r) * localT;
      const g = a.g + (b.g - a.g) * localT;
      const bl = a.b + (b.b - a.b) * localT;
      return [r, g, bl, clamp01(alpha)];
    }
  }
  const last = COLOR_STOPS[COLOR_STOPS.length - 1];
  return [last.r, last.g, last.b, clamp01(alpha)];
}

/**
 * Build deterministic stress contour legend bands covering [minMpa, maxMpa].
 */
export function buildStressLegend(minMpa, maxMpa, bandCount = 5) {
  const bands = Math.max(2, Math.min(10, Math.floor(bandCount)));
  const lo = Number.isFinite(minMpa) ? minMpa : 0;
  const hi = Number.isFinite(maxMpa) && maxMpa >= lo ? maxMpa : lo;
  const step = (hi - lo) / bands;
  const result = [];
  for (let i = 0; i < bands; i++) {
    const bandMin = lo + i * step;
    const bandMax = i === bands - 1 ? hi : lo + (i + 1) * step;
    const mid = 0.5 * (bandMin + bandMax);
    const rgba = vonMisesToRgba(mid, lo, hi, 1);
    result.push({
      index: i,
      minMpa: roundTo(bandMin, 3),
      maxMpa: roundTo(bandMax, 3),
      label: `${bandMin.toFixed(2)}–${bandMax.toFixed(2)} MPa`,
      hex: rgbaToHex(rgba[0], rgba[1], rgba[2]),
      rgba
    });
  }
  return result;
}

class SpatialHashGrid {
  constructor(coords, count, bbox) {
    this.coords = coords;
    this.count = count;
    this.minX = bbox.min[0];
    this.minY = bbox.min[1];
    this.minZ = bbox.min[2];
    const spanX = Math.max(bbox.max[0] - bbox.min[0], 1e-3);
    const spanY = Math.max(bbox.max[1] - bbox.min[1], 1e-3);
    const spanZ = Math.max(bbox.max[2] - bbox.min[2], 1e-3);
    const volume = spanX * spanY * spanZ;
    // Target ~4 nodes per occupied cell for fast local neighborhood queries
    const estCell = Math.cbrt((volume * 4) / Math.max(count, 1));
    this.cellSize = Math.max(estCell, Math.max(spanX, spanY, spanZ) / 64, 1e-3);
    this.cells = new Map();
    for (let i = 0; i < count; i++) {
      const ix = Math.floor((coords[i * 3] - this.minX) / this.cellSize);
      const iy = Math.floor((coords[i * 3 + 1] - this.minY) / this.cellSize);
      const iz = Math.floor((coords[i * 3 + 2] - this.minZ) / this.cellSize);
      const key = `${ix},${iy},${iz}`;
      let list = this.cells.get(key);
      if (!list) {
        list = [];
        this.cells.set(key, list);
      }
      list.push(i);
    }
  }

  /**
   * Find up to k nearest node indices + squared distances for query point (qx, qy, qz).
   */
  findKNearest(qx, qy, qz, k) {
    const cx = Math.floor((qx - this.minX) / this.cellSize);
    const cy = Math.floor((qy - this.minY) / this.cellSize);
    const cz = Math.floor((qz - this.minZ) / this.cellSize);

    const bestIdx = new Int32Array(k);
    const bestD2 = new Float64Array(k);
    bestD2.fill(Infinity);
    let found = 0;

    const consider = idx => {
      const dx = this.coords[idx * 3] - qx;
      const dy = this.coords[idx * 3 + 1] - qy;
      const dz = this.coords[idx * 3 + 2] - qz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= bestD2[k - 1]) return;
      let pos = k - 1;
      while (pos > 0 && d2 < bestD2[pos - 1]) {
        bestD2[pos] = bestD2[pos - 1];
        bestIdx[pos] = bestIdx[pos - 1];
        pos--;
      }
      bestD2[pos] = d2;
      bestIdx[pos] = idx;
      if (found < k) found++;
    };

    // Expand shells up to radius 3; if still fewer than k found, fall back to exact linear scan
    for (let r = 0; r <= 3; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dz = -r; dz <= r; dz++) {
            if (r > 0 && Math.abs(dx) < r && Math.abs(dy) < r && Math.abs(dz) < r) continue;
            const list = this.cells.get(`${cx + dx},${cy + dy},${cz + dz}`);
            if (!list) continue;
            for (let j = 0; j < list.length; j++) {
              consider(list[j]);
            }
          }
        }
      }
      if (found >= k) {
        const minShellDist = Math.max(0, r) * this.cellSize;
        if (bestD2[k - 1] <= minShellDist * minShellDist) {
          return { indices: bestIdx, distSq: bestD2, count: found };
        }
      }
    }

    if (found < k || bestD2[k - 1] > (3 * this.cellSize) ** 2) {
      bestD2.fill(Infinity);
      found = 0;
      for (let i = 0; i < this.count; i++) {
        consider(i);
      }
    }
    return { indices: bestIdx, distSq: bestD2, count: found };
  }
}

/**
 * Map a verified CalculiX nodal Von Mises stress field onto mesh vertex positions (flat [x,y,z,...])
 * to produce Babylon.js RGBA vertex colors, interpolated per-vertex MPa values, legend bands,
 * and an honest scope banner.
 */
export function mapNodalStressToMeshColors(positions, field, options = {}) {
  const validation = validateNodalStressField(field, options.expected);
  if (!validation.valid) {
    return {
      ok: false,
      reason: validation.reason,
      errors: validation.errors,
      holdMessage: validation.holdMessage,
      colors: null,
      vertexStressMpa: null,
      legend: null,
      scopeBanner: null,
      provenance: null
    };
  }

  if (!positions || typeof positions.length !== 'number' || positions.length === 0 || positions.length % 3 !== 0) {
    return {
      ok: false,
      reason: 'invalid mesh vertex positions array',
      errors: ['positions must be a non-empty array with length divisible by 3'],
      holdMessage: 'HOLD — invalid mesh vertex positions. No product contour available.',
      colors: null,
      vertexStressMpa: null,
      legend: null,
      scopeBanner: null,
      provenance: null
    };
  }

  const norm = validation.normalized;
  const vertexCount = positions.length / 3;
  const method = options.method === 'nearest' ? 'nearest' : 'idw';
  const k = method === 'nearest' ? 1 : Math.max(1, Math.min(8, Math.floor(options.k ?? 4), norm.nodeCount));
  const power = Number.isFinite(options.power) && options.power > 0 ? options.power : 2;
  const positionScale = Number.isFinite(options.positionScale) && options.positionScale > 0 ? options.positionScale : 1;
  const alpha = Number.isFinite(options.alpha) ? clamp01(options.alpha) : 1;
  const scaleMinMpa = Number.isFinite(options.minMpa) ? options.minMpa : 0;
  const scaleMaxMpa = Number.isFinite(options.maxMpa) && options.maxMpa > scaleMinMpa
    ? options.maxMpa
    : Math.max(norm.peakVonMisesMpa, norm.maxVm, scaleMinMpa + 1e-6);

  const grid = new SpatialHashGrid(norm.coords, norm.nodeCount, norm.bbox);
  const colors = new Float32Array(vertexCount * 4);
  const vertexStressMpa = new Float32Array(vertexCount);
  let mappedMin = Infinity;
  let mappedMax = -Infinity;

  for (let v = 0; v < vertexCount; v++) {
    const vx = positions[v * 3] * positionScale;
    const vy = positions[v * 3 + 1] * positionScale;
    const vz = positions[v * 3 + 2] * positionScale;
    if (!Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(vz)) {
      return {
        ok: false,
        reason: `non-finite mesh vertex coordinate at vertex ${v}`,
        errors: [`vertex ${v} has non-finite position`],
        holdMessage: 'HOLD — non-finite mesh vertex coordinate. No product contour available.',
        colors: null,
        vertexStressMpa: null,
        legend: null,
        scopeBanner: null,
        provenance: null
      };
    }

    const { indices, distSq, count } = grid.findKNearest(vx, vy, vz, k);
    let stressVal = 0;
    if (count === 1 || method === 'nearest' || distSq[0] <= 1e-12) {
      stressVal = norm.vm[indices[0]];
    } else {
      let num = 0;
      let den = 0;
      for (let j = 0; j < count; j++) {
        const d2 = distSq[j];
        if (d2 <= 1e-12) {
          num = norm.vm[indices[j]];
          den = 1;
          break;
        }
        const w = power === 2 ? 1 / d2 : 1 / Math.pow(Math.sqrt(d2), power);
        num += w * norm.vm[indices[j]];
        den += w;
      }
      stressVal = den > 0 ? num / den : norm.vm[indices[0]];
    }

    vertexStressMpa[v] = stressVal;
    if (stressVal < mappedMin) mappedMin = stressVal;
    if (stressVal > mappedMax) mappedMax = stressVal;

    const rgba = vonMisesToRgba(stressVal, scaleMinMpa, scaleMaxMpa, alpha);
    colors[v * 4] = rgba[0];
    colors[v * 4 + 1] = rgba[1];
    colors[v * 4 + 2] = rgba[2];
    colors[v * 4 + 3] = rgba[3];
  }

  const legend = buildStressLegend(scaleMinMpa, scaleMaxMpa, options.legendBands ?? 5);

  return {
    ok: true,
    reason: null,
    errors: [],
    holdMessage: null,
    colors,
    vertexStressMpa,
    legend,
    scopeBanner: validation.scopeBanner,
    scopeNote: validation.scopeNote,
    provenance: {
      component: norm.component,
      solver: norm.solver,
      frd_sha256: norm.frd_sha256,
      status: norm.status,
      sourceNodeCount: norm.nodeCount,
      mappedVertexCount: vertexCount,
      method,
      k,
      peakVonMisesMpa: roundTo(norm.peakVonMisesMpa, 3),
      mappedMinMpa: roundTo(mappedMin, 3),
      mappedMaxMpa: roundTo(mappedMax, 3)
    }
  };
}

/**
 * Apply a verified CalculiX nodal stress contour directly onto a Babylon.js mesh.
 * Fails closed without mutating the mesh if the field is invalid, synthetic, or coupon-only.
 */
export function applyContourToBabylonMesh(mesh, field, options = {}) {
  if (!mesh || typeof mesh.getVerticesData !== 'function' || typeof mesh.setVerticesData !== 'function') {
    return {
      ok: false,
      reason: 'invalid Babylon mesh target',
      holdMessage: 'HOLD — invalid Babylon mesh target. No product contour available.'
    };
  }
  const positions = mesh.getVerticesData('position');
  const mapped = mapNodalStressToMeshColors(positions, field, options);
  if (!mapped.ok) return mapped;

  mesh.setVerticesData('color', mapped.colors, false);
  mesh.useVertexColors = true;
  if (mesh.material && mesh.material.albedoColor && typeof mesh.material.albedoColor.set === 'function') {
    mesh.material.albedoColor.set(1, 1, 1);
  }
  return mapped;
}
