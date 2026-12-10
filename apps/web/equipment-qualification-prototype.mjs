// VAOS Fork Press — qualification prototype (P0/P1 correction).
// Loads the real Blender-generated GLB, validates it as glTF 2.0, verifies geometry
// bounds and animation channels, and maps DES events onto a canonical state machine.
// Provenance: PROTOTYPE_REFERENCE_ONLY (not production-authorized, not actuation-enabled).

import { validateOfflineGltfAsset } from './factory-twin-metric-cad.mjs';

export const PROTOTYPE_REFERENCE_ONLY = 'PROTOTYPE_REFERENCE_ONLY';
export const PRODUCTION_AUTHORIZED = false;

// Canonical equipment states: idle, loading, active cycle, paused, unloading,
// maintenance, fault and recovery.
export const EQUIPMENT_STATES = Object.freeze([
  'IDLE',
  'LOADING',
  'ACTIVE_CYCLE',
  'PAUSED',
  'UNLOADING',
  'MAINTENANCE',
  'FAULT_HOLD',
  'RECOVERY',
]);

// Canonical DES -> equipment animation state mapping.
// STAGE_PAUSE is PAUSED (not LOADING). PM_START is MAINTENANCE (not a machine failure).
export const DES_EVENT_TO_EQUIPMENT_STATE = Object.freeze({
  STAGE_START: 'LOADING',
  STAGE_RESUME: 'ACTIVE_CYCLE',
  STAGE_PAUSE: 'PAUSED',
  STAGE_COMPLETE: 'UNLOADING',
  MACHINE_FAILURE: 'FAULT_HOLD',
  PM_START: 'MAINTENANCE',
  PM_COMPLETE: 'RECOVERY',
  REPAIR_COMPLETE: 'RECOVERY',
});

/**
 * Controlled transition table. Only declared transitions are allowed; an illegal or
 * unknown event is rejected and the current state is PRESERVED (never silently reset
 * to IDLE).
 */
export const EQUIPMENT_TRANSITIONS = Object.freeze({
  IDLE: { STAGE_START: 'LOADING', PM_START: 'MAINTENANCE', MACHINE_FAILURE: 'FAULT_HOLD' },
  LOADING: { STAGE_START: 'ACTIVE_CYCLE', STAGE_PAUSE: 'PAUSED', STAGE_COMPLETE: 'UNLOADING', MACHINE_FAILURE: 'FAULT_HOLD', PM_START: 'MAINTENANCE' },
  ACTIVE_CYCLE: { STAGE_PAUSE: 'PAUSED', STAGE_COMPLETE: 'UNLOADING', MACHINE_FAILURE: 'FAULT_HOLD', PM_START: 'MAINTENANCE' },
  PAUSED: { STAGE_RESUME: 'ACTIVE_CYCLE', STAGE_COMPLETE: 'UNLOADING', MACHINE_FAILURE: 'FAULT_HOLD', PM_START: 'MAINTENANCE' },
  UNLOADING: { STAGE_COMPLETE: 'IDLE', MACHINE_FAILURE: 'FAULT_HOLD', PM_START: 'MAINTENANCE' },
  MAINTENANCE: { PM_COMPLETE: 'RECOVERY', MACHINE_FAILURE: 'FAULT_HOLD' },
  FAULT_HOLD: { REPAIR_COMPLETE: 'RECOVERY' },
  RECOVERY: { REPAIR_COMPLETE: 'IDLE', PM_COMPLETE: 'IDLE' },
});

export function transitionEquipmentState(currentState, eventKind) {
  if (!EQUIPMENT_STATES.includes(currentState)) return { state: currentState, accepted: false, reason: 'UNKNOWN_CURRENT_STATE' };
  const allowed = EQUIPMENT_TRANSITIONS[currentState] ?? {};
  if (!Object.hasOwn(allowed, eventKind)) {
    return { state: currentState, accepted: false, reason: 'ILLEGAL_OR_UNKNOWN_EVENT', event: eventKind };
  }
  return { state: allowed[eventKind], accepted: true, reason: 'OK' };
}

/**
 * Deterministic event replay. Unknown events do not reset the machine to IDLE; they
 * are recorded as rejected and the state is preserved.
 */
export function replayEquipmentEvents(initialState, events) {
  let state = initialState;
  const log = events.map(({ event, at }, index) => {
    const from = state;
    const result = transitionEquipmentState(state, event);
    if (result.accepted) state = result.state;
    return { index, at, event, accepted: result.accepted, reason: result.reason, from, to: state };
  });
  return { finalState: state, log };
}

/**
 * Unknown events are rejected and preserve state; they must never map to IDLE.
 */
export function mapDesEventToEquipmentState(desEventKind) {
  if (!Object.hasOwn(DES_EVENT_TO_EQUIPMENT_STATE, desEventKind)) return null;
  return DES_EVENT_TO_EQUIPMENT_STATE[desEventKind];
}

function readGlbJson(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error('Not a GLB (bad magic)');
  if (view.getUint32(4, true) !== 2) throw new Error('Unsupported glTF version');
  if (view.getUint32(8, true) !== bytes.byteLength) throw new Error('GLB length mismatch');
  const jsonLen = view.getUint32(12, true);
  const chunkType = view.getUint32(16, true);
  if (chunkType !== 0x4e4f534a) throw new Error('Missing JSON chunk');
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(20, 20 + jsonLen)));
}

// Compose a column-major 4x4 from TRS (glTF convention) and transform a point.
function composeMatrix(node) {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) {
    return Float32Array.from(node.matrix);
  }
  const q = node.rotation ?? [0, 0, 0, 1];
  const [x, y, z, w] = q;
  const sx = node.scale?.[0] ?? 1, sy = node.scale?.[1] ?? 1, sz = node.scale?.[2] ?? 1;
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const xx = x * x, yy = y * y, zz = z * z;
  const xy = x * y, xz = x * z, yz = y * z;
  const wx = w * x, wy = w * y, wz = w * z;
  const m = new Float32Array(16);
  m[0] = (1 - 2 * (yy + zz)) * sx; m[4] = (2 * (xy - wz)) * sy; m[8] = (2 * (xz + wy)) * sz;
  m[1] = (2 * (xy + wz)) * sx; m[5] = (1 - 2 * (xx + zz)) * sy; m[9] = (2 * (yz - wx)) * sz;
  m[2] = (2 * (xz - wy)) * sx; m[6] = (2 * (yz + wx)) * sy; m[10] = (1 - 2 * (xx + yy)) * sz;
  m[12] = tx; m[13] = ty; m[14] = tz; m[15] = 1;
  return m;
}

function multiply(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}

function applyPoint(m, p) {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

function computeWorldMatrices(json) {
  const nodes = json.nodes ?? [];
  const world = new Array(nodes.length).fill(null);
  const hasParent = new Array(nodes.length).fill(false);
  for (const n of nodes) for (const c of n.children ?? []) hasParent[c] = true;
  const visit = (i, parentWorld = null) => {
    if (world[i]) return;
    const local = composeMatrix(nodes[i]);
    const w = parentWorld ? multiply(parentWorld, local) : local;
    world[i] = w;
    for (const c of nodes[i].children ?? []) visit(c, w);
  };
  for (let i = 0; i < nodes.length; i++) if (!hasParent[i]) visit(i, null);
  for (let i = 0; i < nodes.length; i++) if (!world[i]) visit(i, null);
  return world;
}

/**
 * Verify geometry dimensions from mesh world-space bounds (node transform * accessor min/max).
 */
export function extractGeometryEvidence(json) {
  const world = computeWorldMatrices(json);
  const parts = [];
  json.nodes.forEach((node, nodeIndex) => {
    if (node.mesh === undefined) return;
    const mesh = json.meshes[node.mesh];
    const corners = [];
    for (const prim of mesh.primitives ?? []) {
      const posAcc = json.accessors[prim.attributes?.POSITION];
      if (!posAcc?.min || !posAcc?.max) continue;
      for (const x of [posAcc.min[0], posAcc.max[0]])
        for (const y of [posAcc.min[1], posAcc.max[1]])
          for (const z of [posAcc.min[2], posAcc.max[2]])
            corners.push(applyPoint(world[nodeIndex], [x, y, z]));
    }
    if (corners.length === 0) return;
    const min = [0, 1, 2].map((k) => Math.min(...corners.map((c) => c[k])));
    const max = [0, 1, 2].map((k) => Math.max(...corners.map((c) => c[k])));
    parts.push({
      node: node.name ?? `node_${nodeIndex}`,
      mesh: mesh.name ?? `mesh_${node.mesh}`,
      minMeters: min.map((v) => Number(v.toFixed(4))),
      maxMeters: max.map((v) => Number(v.toFixed(4))),
      sizeMeters: [0, 1, 2].map((k) => Number((max[k] - min[k]).toFixed(4))),
    });
  });
  const flatMin = parts.length ? [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.minMeters[k]))) : [0, 0, 0];
  const flatMax = parts.length ? [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.maxMeters[k]))) : [0, 0, 0];
  return {
    parts,
    assemblyMinMeters: flatMin.map((v) => Number(v.toFixed(4))),
    assemblyMaxMeters: flatMax.map((v) => Number(v.toFixed(4))),
    assemblySizeMeters: [0, 1, 2].map((k) => Number((flatMax[k] - flatMin[k]).toFixed(4))),
  };
}

/**
 * Verify animation channels, samplers, accessors and buffers are present and well-formed.
 */
export function extractAnimationEvidence(json) {
  const animations = (json.animations ?? []).map((anim, ai) => {
    const channels = (anim.channels ?? []).map((ch) => {
      const sampler = anim.samplers[ch.sampler];
      const input = json.accessors[sampler.input];
      const output = json.accessors[sampler.output];
      return {
        node: json.nodes[ch.target.node]?.name ?? `node_${ch.target.node}`,
        path: ch.target.path,
        inputKeys: input?.count ?? 0,
        outputComponents: output?.type ?? 'unknown',
        interpolation: sampler.interpolation ?? 'LINEAR',
      };
    });
    return {
      index: ai,
      name: anim.name ?? `animation_${ai}`,
      channelCount: channels.length,
      samplerCount: (anim.samplers ?? []).length,
      channels,
      hasMotion: channels.length > 0 && channels.every((c) => c.inputKeys > 1),
    };
  });
  const allSamplers = animations.every((a) => a.samplerCount > 0);
  const allChannels = animations.every((a) => a.channels.length > 0 && a.channels.every((c) => c.inputKeys > 1));
  return {
    animations,
    animationCount: animations.length,
    totalChannels: animations.reduce((sum, a) => sum + a.channelCount, 0),
    allSamplersPresent: allSamplers,
    allChannelsHaveMotion: allChannels,
    hasValidAnimationSet: animations.length > 0 && allSamplers && allChannels,
    buffers: (json.buffers ?? []).map((b) => ({ byteLength: b.byteLength, uri: b.uri ?? null })),
  };
}

export function extractMaterialsEvidence(json) {
  return (json.materials ?? []).map((m, i) => ({
    name: m.name ?? `material_${i}`,
    pbrMetallicRoughness: Boolean(m.pbrMetallicRoughness),
    metallicFactor: m.pbrMetallicRoughness?.metallicFactor ?? null,
    roughnessFactor: m.pbrMetallicRoughness?.roughnessFactor ?? null,
    baseColorFactor: m.pbrMetallicRoughness?.baseColorFactor ?? null,
  }));
}

/**
 * Load and validate the real Fork Press GLB. Returns the parsed scene plus evidence.
 * Throws if the asset is not a valid, self-contained, animated glTF 2.0 asset.
 */
export function loadForkPressQualificationAsset(bytes, { assetId = 'FORK_PRESS' } = {}) {
  if (!(bytes instanceof Uint8Array)) throw new Error('Fork Press asset must be a Uint8Array GLB');
  const validation = validateOfflineGltfAsset(bytes, { expectedAssetId: assetId });
  if (validation.status !== 'SCENARIO') {
    throw new Error(`Fork Press asset rejected: ${validation.reason ?? 'validation failed'}`);
  }
  const json = readGlbJson(bytes);
  const geometry = extractGeometryEvidence(json);
  const animation = extractAnimationEvidence(json);
  const materials = extractMaterialsEvidence(json);
  const hasMeshes = json.meshes.length > 0;
  const hasNamedMovingParts = animation.animations.every((a) => a.channels.every((c) => c.node && c.path));
  if (!hasMeshes) throw new Error('Fork Press asset has no meshes');
  if (!animation.hasValidAnimationSet) throw new Error('Fork Press asset has incomplete animation channels/samplers');
  if (!hasNamedMovingParts) throw new Error('Fork Press animation targets are not named nodes');
  return {
    provenance: PROTOTYPE_REFERENCE_ONLY,
    productionAuthorized: PRODUCTION_AUTHORIZED,
    assetId,
    byteLength: bytes.byteLength,
    validation,
    meshCount: json.meshes.length,
    nodeCount: json.nodes.length,
    geometry,
    animation,
    materials,
    isAnimatedMachinery: json.meshes.length > 0 && animation.hasValidAnimationSet,
  };
}

export const FORK_PRESS_ASSET_URL = new URL('./assets/vaos-fork-press.glb', import.meta.url);

export async function loadForkPressAsset() {
  const response = await fetch(FORK_PRESS_ASSET_URL, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Fork Press geometry unavailable');
  return loadForkPressQualificationAsset(new Uint8Array(await response.arrayBuffer()));
}
