/**
 * Wave 3 — Metric 1:1 Facility Layout (1 unit = 1.000 m), Safe glTF 2.0 / GLB Asset Validator,
 * and 6-DOF Workcell Kinematics + Biomechanical RULA Ergonomics Engine.
 * Enforces zero external URI fetches (no SSRF/untrusted texture loads) and strict ISO 10218 non-actuation.
 */

import { COMMAND_FACILITIES } from './factory-command-v5-facilities.mjs';

const AUTHORITY = Object.freeze({
  physicalFactoryVerified: false,
  productionWriteAuthorized: false,
  actuationEnabled: false,
  surveyCertified: false,
});

const hold = (reason) => Object.freeze({
  status: 'HOLD',
  reason,
  ...AUTHORITY,
});

/**
 * Conversion scale from V5 visual layout units to proposed 1:1 metric hall coordinates (metres).
 * Visual hall ~29.4 x 13.3 units -> 44.1 m x 20.0 m hall (scale = 1.50 m per visual unit).
 */
export const METRIC_SCALE_M_PER_UNIT = 1.5;
export const MIN_MAIN_AISLE_WIDTH_M = 2.0;
export const MIN_EQUIPMENT_CLEARANCE_M = 0.9;
export const MAX_GLB_BYTES = 25 * 1024 * 1024;
const GLB_MAGIC = 0x46546c67; // 'glTF'
const GLB_JSON_CHUNK = 0x4e4f534a; // 'JSON'

export function projectMetricFacilityPlan(scaleMPerUnit = METRIC_SCALE_M_PER_UNIT) {
  if (typeof scaleMPerUnit !== 'number' || !Number.isFinite(scaleMPerUnit) || scaleMPerUnit < 0.5 || scaleMPerUnit > 10) {
    return hold('INVALID_METRIC_SCALE');
  }
  const rooms = COMMAND_FACILITIES.map((r) => {
    const widthM = Number((r.w * scaleMPerUnit).toFixed(2));
    const depthM = Number((r.d * scaleMPerUnit).toFixed(2));
    const centerXM = Number((r.x * scaleMPerUnit).toFixed(2));
    const centerZM = Number((r.z * scaleMPerUnit).toFixed(2));
    const areaM2 = Number((widthM * depthM).toFixed(2));
    const pressureRegime = ['prepreg-storage', 'prepreg-laser', 'preparation'].includes(r.id)
      ? 'POSITIVE_CLEANROOM_PA'
      : ['frame-dressing', 'paint-booth'].includes(r.id)
        ? 'NEGATIVE_EXTRACTION_PA'
        : 'AMBIENT_HALL';
    return Object.freeze({
      id: r.id,
      name: r.name,
      wing: r.wing,
      centerXM,
      centerZM,
      widthM,
      depthM,
      clearHeightM: 4.2,
      areaM2,
      pressureRegime,
    });
  });

  const aisleWidthM = Number((1.35 * scaleMPerUnit).toFixed(2));
  const totalRoomAreaM2 = Number(rooms.reduce((s, r) => s + r.areaM2, 0).toFixed(2));
  const aisleCompliant = aisleWidthM >= MIN_MAIN_AISLE_WIDTH_M;

  return Object.freeze({
    kind: 'METRIC_FACILITY_PLAN_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    unit: 'metres',
    scaleMPerUnit,
    hallLengthM: Number((29.4 * scaleMPerUnit).toFixed(2)),
    hallWidthM: Number((13.3 * scaleMPerUnit).toFixed(2)),
    mainAisleWidthM: aisleWidthM,
    aisleClearancePass: aisleCompliant,
    totalModeledZoneAreaM2: totalRoomAreaM2,
    rooms: Object.freeze(rooms),
    caveat: 'Proposed metric architectural projection; requires licensed civil/MEP site survey and local fire-egress sign-off.',
  });
}

/**
 * Validates an offline glTF 2.0 JSON or binary GLB buffer before allowing Three.js scene import.
 * Blocks external HTTP/HTTPS/file URIs so CAD assets are strictly self-contained.
 */
export function validateOfflineGltfAsset(input, { expectedAssetId = null } = {}) {
  if (expectedAssetId !== null && (typeof expectedAssetId !== 'string' || !/^[A-Z0-9_-]{2,40}$/.test(expectedAssetId))) {
    return hold('INVALID_ASSET_ID');
  }

  let json;
  let byteLength = 0;

  if (input instanceof Uint8Array || input instanceof ArrayBuffer) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    byteLength = bytes.byteLength;
    if (byteLength < 20 || byteLength > MAX_GLB_BYTES) return hold('GLB_SIZE_OUT_OF_BOUNDS');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.getUint32(0, true) !== GLB_MAGIC) return hold('GLB_MAGIC_INVALID');
    if (view.getUint32(4, true) !== 2) return hold('GLTF_VERSION_UNSUPPORTED');
    if (view.getUint32(8, true) !== byteLength) return hold('GLB_LENGTH_MISMATCH');
    const chunkLen = view.getUint32(12, true);
    const chunkType = view.getUint32(16, true);
    if (chunkType !== GLB_JSON_CHUNK || 20 + chunkLen > byteLength) return hold('GLB_JSON_CHUNK_INVALID');
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(20, 20 + chunkLen));
      json = JSON.parse(text);
    } catch {
      return hold('GLB_JSON_PARSE_ERROR');
    }
  } else if (typeof input === 'string') {
    byteLength = new TextEncoder().encode(input).byteLength;
    if (byteLength === 0 || byteLength > MAX_GLB_BYTES) return hold('GLTF_SIZE_OUT_OF_BOUNDS');
    try {
      json = JSON.parse(input);
    } catch {
      return hold('GLTF_JSON_PARSE_ERROR');
    }
  } else {
    return hold('UNSUPPORTED_ASSET_CONTAINER');
  }

  if (!json || typeof json !== 'object' || json.asset?.version !== '2.0') {
    return hold('GLTF_2_0_REQUIRED');
  }

  // Security gate: forbid external network/filesystem URIs in buffers and images
  for (const list of [json.buffers, json.images]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (item?.uri !== undefined) {
        if (typeof item.uri !== 'string' || !/^data:application\/octet-stream;base64,|^data:image\/(?:png|jpeg|webp);base64,/i.test(item.uri)) {
          return hold('EXTERNAL_URI_FORBIDDEN');
        }
      }
    }
  }

  const meshes = Array.isArray(json.meshes) ? json.meshes.length : 0;
  const nodes = Array.isArray(json.nodes) ? json.nodes.length : 0;
  if (meshes === 0 || meshes > 2000 || nodes > 5000) {
    return hold('GLTF_COMPLEXITY_OUT_OF_BOUNDS');
  }

  return Object.freeze({
    kind: 'VALIDATED_OFFLINE_GLTF_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    assetId: expectedAssetId,
    byteLength,
    gltfVersion: '2.0',
    meshCount: meshes,
    nodeCount: nodes,
    selfContainedVerified: true,
  });
}

/**
 * Evaluates 3-link spatial workcell reach, AABB fixture/guard clearance, and RULA operator ergonomics.
 */
export function evaluateWorkcellKinematicsAndErgonomics({
  cellId = 'TRIM-01',
  linkLengthsMm = [420, 380, 160],
  jointAnglesDeg = [25, 35, -20],
  targetPointMm = [580, 120, 340],
  keepoutBoxMm = { min: [760, -300, 0], max: [1100, 300, 900] },
  ergonomics = { trunkFlexDeg: 15, shoulderElevDeg: 25, wristTwist: false, loadKg: 2.2, repsPerMinute: 2 },
} = {}) {
  if (
    typeof cellId !== 'string' || !/^[A-Z0-9_-]{3,24}$/.test(cellId) ||
    !Array.isArray(linkLengthsMm) || linkLengthsMm.length !== 3 || linkLengthsMm.some((v) => typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > 3000) ||
    !Array.isArray(jointAnglesDeg) || jointAnglesDeg.length !== 3 || jointAnglesDeg.some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < -180 || v > 180) ||
    !Array.isArray(targetPointMm) || targetPointMm.length !== 3 || targetPointMm.some((v) => typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 5000)
  ) {
    return hold('INVALID_KINEMATIC_INPUT');
  }

  const [l1, l2, l3] = linkLengthsMm;
  const [q0, q1, q2] = jointAnglesDeg.map((d) => (d * Math.PI) / 180);

  // Base yaw q0, shoulder pitch q1, elbow pitch q2 (spatial RRR articulated arm)
  const r1 = l1 * Math.cos(q1);
  const z1 = l1 * Math.sin(q1) + 250; // 250 mm pedestal height
  const r2 = r1 + l2 * Math.cos(q1 + q2);
  const z2 = z1 + l2 * Math.sin(q1 + q2);
  const r3 = r2 + l3 * Math.cos(q1 + q2);
  const z3 = z2 + l3 * Math.sin(q1 + q2);

  const jointsMm = [
    [0, 0, 250],
    [r1 * Math.cos(q0), r1 * Math.sin(q0), z1],
    [r2 * Math.cos(q0), r2 * Math.sin(q0), z2],
    [r3 * Math.cos(q0), r3 * Math.sin(q0), z3],
  ];

  const tcp = jointsMm[3];
  const maxReachMm = l1 + l2 + l3;
  const targetDistFromShoulderMm = Math.hypot(targetPointMm[0], targetPointMm[1], targetPointMm[2] - 250);
  const reachFeasible = targetDistFromShoulderMm <= maxReachMm * 0.98;
  const tcpPositionErrorMm = Number(
    Math.hypot(tcp[0] - targetPointMm[0], tcp[1] - targetPointMm[1], tcp[2] - targetPointMm[2]).toFixed(2),
  );

  // Check joint points and midpoints against keepout AABB
  let collisionDetected = false;
  if (keepoutBoxMm?.min?.length === 3 && keepoutBoxMm?.max?.length === 3) {
    const inside = (pt) =>
      pt[0] >= keepoutBoxMm.min[0] && pt[0] <= keepoutBoxMm.max[0] &&
      pt[1] >= keepoutBoxMm.min[1] && pt[1] <= keepoutBoxMm.max[1] &&
      pt[2] >= keepoutBoxMm.min[2] && pt[2] <= keepoutBoxMm.max[2];
    for (let i = 0; i < jointsMm.length; i++) {
      if (inside(jointsMm[i])) collisionDetected = true;
      if (i > 0) {
        const mid = jointsMm[i].map((v, k) => 0.5 * (v + jointsMm[i - 1][k]));
        if (inside(mid)) collisionDetected = true;
      }
    }
  }

  // RULA-inspired biomechanical posture score (1 = acceptable .. 7 = immediate redesign required)
  const e = ergonomics ?? {};
  if (
    typeof e.trunkFlexDeg !== 'number' || !Number.isFinite(e.trunkFlexDeg) || e.trunkFlexDeg < 0 || e.trunkFlexDeg > 120 ||
    typeof e.shoulderElevDeg !== 'number' || !Number.isFinite(e.shoulderElevDeg) || e.shoulderElevDeg < 0 || e.shoulderElevDeg > 180 ||
    typeof e.loadKg !== 'number' || !Number.isFinite(e.loadKg) || e.loadKg < 0 || e.loadKg > 100 ||
    typeof e.repsPerMinute !== 'number' || !Number.isFinite(e.repsPerMinute) || e.repsPerMinute < 0 || e.repsPerMinute > 120
  ) {
    return hold('INVALID_ERGONOMICS_INPUT');
  }

  let rula = 1;
  if (e.trunkFlexDeg > 20) rula += e.trunkFlexDeg > 60 ? 3 : 2;
  else if (e.trunkFlexDeg > 5) rula += 1;
  if (e.shoulderElevDeg > 45) rula += e.shoulderElevDeg > 90 ? 2 : 1;
  if (e.wristTwist === true) rula += 1;
  if (e.loadKg > 2) rula += e.loadKg > 10 ? 2 : 1;
  if (e.repsPerMinute > 4) rula += 1;
  rula = Math.min(7, Math.max(1, rula));

  const rulaActionLevel = rula <= 2
    ? 'ACCEPTABLE_POSTURE'
    : rula <= 4
      ? 'INVESTIGATE_WORKSTATION_HEIGHT'
      : rula <= 6
        ? 'CHANGE_SOON_ASSIST_FIXTURE'
        : 'IMMEDIATE_ERGONOMIC_HOLD';

  return Object.freeze({
    kind: 'WORKCELL_KINEMATICS_ERGONOMICS_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    cellId,
    maxReachMm,
    reachFeasible,
    tcpMm: Object.freeze(tcp.map((v) => Number(v.toFixed(1)))),
    tcpPositionErrorMm,
    collisionDetected,
    rulaScore: rula,
    rulaActionLevel,
    cellSafeInScenario: reachFeasible && !collisionDetected && rula <= 4,
    caveat: 'Offline geometric kinematic & posture check; ISO 10218-2 safeguarding and physical E-stop verification remain mandatory.',
  });
}

const GLB_BIN_CHUNK = 0x004e4942; // 'BIN\0'

function decodeDataUriBytes(uri) {
  const m = typeof uri === 'string' && uri.match(/^data:application\/octet-stream;base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) return null;
  try {
    const raw = atob(m[1]);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Extracts validated, self-contained POSITION (+ optional indices) geometry from a .glb or embedded .gltf
 * for safe offline Three.js workcell preview mounting (zero external network fetches).
 */
export function extractOfflineGlbGeometry(input, { expectedAssetId = 'CAD-01' } = {}) {
  const checked = validateOfflineGltfAsset(input, { expectedAssetId });
  if (checked.status !== 'SCENARIO') return checked;

  let json = null;
  let binChunk = null;

  if (input instanceof Uint8Array || input instanceof ArrayBuffer) {
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const jsonLen = view.getUint32(12, true);
    json = JSON.parse(new TextDecoder('utf-8').decode(bytes.subarray(20, 20 + jsonLen)));
    const binHeaderOffset = 20 + jsonLen;
    if (binHeaderOffset + 8 <= bytes.byteLength) {
      const binLen = view.getUint32(binHeaderOffset, true);
      const binType = view.getUint32(binHeaderOffset + 4, true);
      if (binType !== GLB_BIN_CHUNK || binHeaderOffset + 8 + binLen > bytes.byteLength) {
        return hold('GLB_BIN_CHUNK_INVALID');
      }
      binChunk = bytes.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binLen);
    }
  } else {
    json = JSON.parse(input);
    if (Array.isArray(json.buffers) && json.buffers[0]?.uri) {
      binChunk = decodeDataUriBytes(json.buffers[0].uri);
    }
  }

  if (!binChunk || binChunk.byteLength === 0) {
    return hold('GLTF_BINARY_BUFFER_MISSING');
  }

  const prim = json.meshes?.[0]?.primitives?.[0];
  const posAccessorIdx = prim?.attributes?.POSITION;
  if (!Number.isInteger(posAccessorIdx) || !Array.isArray(json.accessors) || !Array.isArray(json.bufferViews)) {
    return hold('GLTF_POSITION_ACCESSOR_MISSING');
  }

  const posAcc = json.accessors[posAccessorIdx];
  const posView = json.bufferViews[posAcc?.bufferView];
  if (
    !posAcc || !posView ||
    posAcc.componentType !== 5126 || posAcc.type !== 'VEC3' ||
    !Number.isInteger(posAcc.count) || posAcc.count < 3 || posAcc.count > 250000
  ) {
    return hold('GLTF_POSITION_FORMAT_UNSUPPORTED');
  }

  const posByteOffset = (posView.byteOffset ?? 0) + (posAcc.byteOffset ?? 0);
  const posByteLength = posAcc.count * 12;
  if (posByteOffset < 0 || posByteOffset + posByteLength > binChunk.byteLength) {
    return hold('GLTF_BUFFER_OUT_OF_BOUNDS');
  }

  const positions = new Float32Array(posAcc.count * 3);
  const dataView = new DataView(binChunk.buffer, binChunk.byteOffset, binChunk.byteLength);
  const stride = posView.byteStride ? posView.byteStride : 12;
  if (stride < 12 || posByteOffset + (posAcc.count - 1) * stride + 12 > binChunk.byteLength) {
    return hold('GLTF_STRIDE_OUT_OF_BOUNDS');
  }

  const minM = [Infinity, Infinity, Infinity];
  const maxM = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < posAcc.count; i++) {
    const base = posByteOffset + i * stride;
    const x = dataView.getFloat32(base, true);
    const y = dataView.getFloat32(base + 4, true);
    const z = dataView.getFloat32(base + 8, true);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      return hold('GLTF_NONFINITE_VERTEX');
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    if (x < minM[0]) minM[0] = x;
    if (y < minM[1]) minM[1] = y;
    if (z < minM[2]) minM[2] = z;
    if (x > maxM[0]) maxM[0] = x;
    if (y > maxM[1]) maxM[1] = y;
    if (z > maxM[2]) maxM[2] = z;
  }

  let indices = null;
  if (Number.isInteger(prim.indices)) {
    const idxAcc = json.accessors[prim.indices];
    const idxView = json.bufferViews[idxAcc?.bufferView];
    if (!idxAcc || !idxView || idxAcc.type !== 'SCALAR' || !Number.isInteger(idxAcc.count) || idxAcc.count < 3 || idxAcc.count > 750000) {
      return hold('GLTF_INDEX_ACCESSOR_INVALID');
    }
    const bpe = idxAcc.componentType === 5121 ? 1 : idxAcc.componentType === 5123 ? 2 : idxAcc.componentType === 5125 ? 4 : 0;
    if (!bpe) return hold('GLTF_INDEX_COMPONENT_UNSUPPORTED');
    const idxOffset = (idxView.byteOffset ?? 0) + (idxAcc.byteOffset ?? 0);
    if (idxOffset < 0 || idxOffset + idxAcc.count * bpe > binChunk.byteLength) {
      return hold('GLTF_INDEX_BUFFER_OUT_OF_BOUNDS');
    }
    indices = bpe === 4 ? new Uint32Array(idxAcc.count) : new Uint16Array(idxAcc.count);
    for (let i = 0; i < idxAcc.count; i++) {
      const off = idxOffset + i * bpe;
      const v = bpe === 1 ? dataView.getUint8(off) : bpe === 2 ? dataView.getUint16(off, true) : dataView.getUint32(off, true);
      if (v >= posAcc.count) return hold('GLTF_INDEX_VERTEX_OUT_OF_RANGE');
      indices[i] = v;
    }
  }

  const triangleCount = Math.floor((indices ? indices.length : posAcc.count) / 3);
  const dimensionsM = Object.freeze([
    Number((maxM[0] - minM[0]).toFixed(4)),
    Number((maxM[1] - minM[1]).toFixed(4)),
    Number((maxM[2] - minM[2]).toFixed(4)),
  ]);

  return Object.freeze({
    kind: 'EXTRACTED_OFFLINE_GLTF_MESH_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    assetId: expectedAssetId,
    vertexCount: posAcc.count,
    triangleCount,
    dimensionsM,
    positions,
    indices,
    selfContainedVerified: true,
  });
}
