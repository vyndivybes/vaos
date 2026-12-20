/**
 * Single Source of Truth (SSOT) spatial parity contract for the VAOS Factory Twin.
 *
 * Bridges the conceptual 2D operational plan (`COMMAND_OPERATIONAL_PLAN`) and
 * 3D scene consumers (Babylon.js / Three.js) so layout coordinates, footprints,
 * and material-flow routing cannot silently drift between 2D and 3D views.
 *
 * Dimensions remain tagged as planning/conceptual until physically surveyed.
 */
import {
 COMMAND_FACILITIES,
 COMMAND_AISLES,
 COMMAND_MATERIAL_FLOW,
 COMMAND_OPERATIONAL_PLAN,
 COMMAND_ISO_TEST_STATIONS
} from './factory-command-v5-facilities.mjs';

export const FACILITY_BASELINE_METRES = Object.freeze({
 width: 44,
 depth: 28,
 surveyed: false,
 source: 'historical-baseline'
});

const boundsOf = ({x, z, w, d}) => Object.freeze({
 minX: x - w / 2,
 maxX: x + w / 2,
 minZ: z - d / 2,
 maxZ: z + d / 2
});

export const FACTORY_TWIN_SSOT = Object.freeze({
 version: 1,
 baseline: FACILITY_BASELINE_METRES,
 modelBounds: Object.freeze({
  minX: Math.min(...COMMAND_FACILITIES.map(r => r.x - r.w / 2)),
  maxX: Math.max(...COMMAND_FACILITIES.map(r => r.x + r.w / 2)),
  minZ: Math.min(...COMMAND_FACILITIES.map(r => r.z - r.d / 2)),
  maxZ: Math.max(...COMMAND_FACILITIES.map(r => r.z + r.d / 2))
 }),
 aisles: Object.freeze([...COMMAND_AISLES]),
 route: Object.freeze([...COMMAND_MATERIAL_FLOW]),
 rooms: Object.freeze(
  COMMAND_FACILITIES.map(room => Object.freeze({
   id: room.id,
   name: room.name,
   label: room.label,
   wing: room.wing,
   group: room.group,
   x: room.x,
   z: room.z,
   w: room.w,
   d: room.d,
   bounds: boundsOf(room)
  }))
 ),
 accessPoints: COMMAND_OPERATIONAL_PLAN.accessPoints
});

export function getSsotRoom(id) {
 return FACTORY_TWIN_SSOT.rooms.find(room => room.id === id) || null;
}

/**
 * Verifies strict 1:1 coordinate and footprint parity between the 2D SSOT
 * and a list of 3D scene stations/rooms.
 */
export function validateSsotParity(sceneRooms, {tolerance = 1e-6} = {}) {
 if (!Array.isArray(sceneRooms)) {
  return Object.freeze({ok: false, reason: 'sceneRooms must be an array', mismatches: []});
 }
 const ssotById = new Map(FACTORY_TWIN_SSOT.rooms.map(r => [r.id, r]));
 const seen = new Set();
 const mismatches = [];

 for (const s of sceneRooms) {
  if (!s || typeof s.id !== 'string' || !ssotById.has(s.id)) {
   mismatches.push({id: s?.id ?? null, error: 'UNKNOWN_OR_MISSING_ID'});
   continue;
  }
  if (seen.has(s.id)) {
   mismatches.push({id: s.id, error: 'DUPLICATE_ID'});
   continue;
  }
  seen.add(s.id);
  const ref = ssotById.get(s.id);
  for (const key of ['x', 'z', 'w', 'd']) {
   const actual = s[key];
   if (!Number.isFinite(actual) || Math.abs(actual - ref[key]) > tolerance) {
    mismatches.push({id: s.id, field: key, expected: ref[key], actual});
   }
  }
 }

 for (const id of ssotById.keys()) {
  if (!seen.has(id)) {
   mismatches.push({id, error: 'MISSING_IN_SCENE'});
  }
 }

 return Object.freeze({
  ok: mismatches.length === 0,
  checked: ssotById.size,
  mismatches: Object.freeze(mismatches)
 });
}

/**
 * Canonical camera presets for the single Babylon.js scene.
 * Switching between 'perspective3d' and 'ortho2d' guarantees 100% identical
 * 2D/3D layout because both views project the exact same SSOT geometry.
 */
export const CAMERA_MODES = Object.freeze({
 PERSPECTIVE_3D: 'perspective3d',
 ORTHO_2D: 'ortho2d'
});

export function getSsotCameraPreset(mode = CAMERA_MODES.PERSPECTIVE_3D) {
 const {minX, maxX, minZ, maxZ} = FACTORY_TWIN_SSOT.modelBounds;
 const spanX = maxX - minX;
 const spanZ = maxZ - minZ;
 const center = Object.freeze([(minX + maxX) / 2, 0, (minZ + maxZ) / 2]);
 if (mode === CAMERA_MODES.ORTHO_2D) {
  return Object.freeze({
   mode: CAMERA_MODES.ORTHO_2D,
   projection: 'ORTHOGRAPHIC',
   alpha: -Math.PI / 2,
   beta: 0.001,
   radius: Math.max(spanX, spanZ) * 1.15,
   target: center,
   halfWidth: spanX * 0.56,
   halfHeight: spanZ * 0.62
  });
 }
 return Object.freeze({
  mode: CAMERA_MODES.PERSPECTIVE_3D,
  projection: 'PERSPECTIVE',
  alpha: -Math.PI / 3.2,
  beta: 1.05,
  radius: Math.hypot(spanX, spanZ) * 0.92,
  target: center
 });
}

/**
 * Canonical 12-asset registry from docs/VAOS_CARBON_FACTORY_HARDWARE_REFERENCE.md.
 * Descriptive IDs only (never supplier SKUs or physical actuation authority).
 */
export const ASSET_REGISTRY = Object.freeze([
 Object.freeze({id: 'CUT-01', role: 'cutting', roomId: 'prepreg-laser'}),
 Object.freeze({id: 'LAY-01', role: 'layup', roomId: 'jigs-moulds'}),
 Object.freeze({id: 'CURE-01', role: 'cure tooling', roomId: 'curing'}),
 Object.freeze({id: 'TRIM-01', role: 'extraction-controlled CNC trim', roomId: 'frame-dressing'}),
 Object.freeze({id: 'NDT-01', role: 'ultrasonic/visual', roomId: 'frame-qa'}),
 Object.freeze({id: 'QC-01', role: 'dimension', roomId: 'quality'}),
 Object.freeze({id: 'BOND-01', role: 'bonding', roomId: 'jigs-moulds'}),
 Object.freeze({id: 'PAINT-01', role: 'finishing', roomId: 'paint-booth'}),
 Object.freeze({id: 'ASSY-01', role: 'assembly torque', roomId: 'production'}),
 Object.freeze({id: 'TEST-01', role: 'mechanical test', roomId: 'iso-lab'}),
 Object.freeze({id: 'FG-01', role: 'finished product storage', roomId: 'finished'}),
 Object.freeze({id: 'ENV-01', role: 'environmental monitoring', roomId: 'tool-booth'})
]);

export const ISO_4210_RIGS = Object.freeze(
 COMMAND_ISO_TEST_STATIONS.map(([standard, scope, fixtures]) =>
  Object.freeze({standard, scope, fixtures, roomId: 'iso-lab'})
 )
);

/**
 * Simulated ISO 10218-1/-2:2025 robot workcells (read-only visualization).
 * Physical actuation is strictly prohibited from VAOS.
 */
export const ROBOT_WORKCELLS = Object.freeze([
 Object.freeze({id: 'ROB-01', name: 'Ply Pick & Layup Cobot', roomId: 'jigs-moulds', reachMetres: 2.0, simulationOnly: true}),
 Object.freeze({id: 'ROB-02', name: 'TRIM-01 CNC Tender Arm', roomId: 'frame-dressing', reachMetres: 2.1, simulationOnly: true}),
 Object.freeze({id: 'ROB-03', name: 'PAINT-01 Spray Arm', roomId: 'paint-booth', reachMetres: 2.2, simulationOnly: true})
]);

/**
 * Lightweight glTF/GLB asset manifest following the NVIDIA Omniverse
 * `aif-pipeline-samples` metadata convention (id, format, roomId, status,
 * connectionPoints, simulationOnly). Only assets marked `shipped` exist on disk.
 */
export const ASSET_GLB_MANIFEST = Object.freeze([
 Object.freeze({
  id: 'STUDIO-PANELS',
  roomId: 'tool-booth',
  uri: '/assets/factory-studio/vaos_studio_panels.glb',
  format: 'glb',
  status: 'shipped',
  bytes: 1589124,
  connectionPoints: Object.freeze(['electrical-3phase', 'ot-ethernet']),
  simulationOnly: true
 }),
 Object.freeze({id: 'CURE-01', roomId: 'curing', uri: '/assets/factory-studio/cure-01.glb', format: 'glb', status: 'shipped', bytes: 21584, connectionPoints: Object.freeze(['electrical-3phase', 'vacuum', 'compressed-air', 'plc']), simulationOnly: true}),
 Object.freeze({id: 'CUT-01', roomId: 'prepreg-laser', uri: '/assets/factory-studio/cut-01.glb', format: 'glb', status: 'shipped', bytes: 12824, connectionPoints: Object.freeze(['electrical-3phase', 'extraction', 'plc']), simulationOnly: true}),
 Object.freeze({id: 'TRIM-01', roomId: 'frame-dressing', uri: '/assets/factory-studio/trim-01.glb', format: 'glb', status: 'shipped', bytes: 9732, connectionPoints: Object.freeze(['electrical-3phase', 'dust-extraction', 'compressed-air', 'plc']), simulationOnly: true}),
 Object.freeze({id: 'PAINT-01', roomId: 'paint-booth', uri: '/assets/factory-studio/paint-01.glb', format: 'glb', status: 'shipped', bytes: 11128, connectionPoints: Object.freeze(['electrical-3phase', 'exhaust-scrubber', 'dry-air']), simulationOnly: true}),
 Object.freeze({id: 'QC-01', roomId: 'quality', uri: '/assets/factory-studio/qc-01.glb', format: 'glb', status: 'shipped', bytes: 5912, connectionPoints: Object.freeze(['ups-230v', 'ot-ethernet']), simulationOnly: true}),
 Object.freeze({id: 'ROB-01', roomId: 'jigs-moulds', uri: '/assets/factory-studio/rob-01.glb', format: 'glb', status: 'shipped', bytes: 15672, connectionPoints: Object.freeze(['electrical-230v', 'plc', 'iso-10218-estop']), simulationOnly: true}),
 Object.freeze({id: 'ROB-02', roomId: 'frame-dressing', uri: '/assets/factory-studio/rob-02.glb', format: 'glb', status: 'shipped', bytes: 15656, connectionPoints: Object.freeze(['electrical-230v', 'plc', 'iso-10218-estop']), simulationOnly: true}),
 Object.freeze({id: 'ROB-03', roomId: 'paint-booth', uri: '/assets/factory-studio/rob-03.glb', format: 'glb', status: 'shipped', bytes: 15684, connectionPoints: Object.freeze(['electrical-230v', 'plc', 'iso-10218-estop']), simulationOnly: true}),
 Object.freeze({id: 'LAY-01', roomId: 'jigs-moulds', uri: '/assets/factory-studio/lay-01.glb', format: 'glb', status: 'shipped', bytes: 5868, connectionPoints: Object.freeze(['electrical-230v', 'vacuum']), simulationOnly: true}),
 Object.freeze({id: 'BOND-01', roomId: 'jigs-moulds', uri: '/assets/factory-studio/bond-01.glb', format: 'glb', status: 'shipped', bytes: 9728, connectionPoints: Object.freeze(['electrical-230v', 'compressed-air']), simulationOnly: true}),
 Object.freeze({id: 'NDT-01', roomId: 'frame-qa', uri: '/assets/factory-studio/ndt-01.glb', format: 'glb', status: 'shipped', bytes: 8800, connectionPoints: Object.freeze(['ups-230v', 'ot-ethernet']), simulationOnly: true}),
 Object.freeze({id: 'ASSY-01', roomId: 'production', uri: '/assets/factory-studio/assy-01.glb', format: 'glb', status: 'shipped', bytes: 20168, connectionPoints: Object.freeze(['electrical-230v', 'compressed-air', 'ot-ethernet']), simulationOnly: true}),
 Object.freeze({id: 'TEST-01', roomId: 'iso-lab', uri: '/assets/factory-studio/test-01.glb', format: 'glb', status: 'shipped', bytes: 11848, connectionPoints: Object.freeze(['electrical-3phase', 'compressed-air', 'daq']), simulationOnly: true}),
 Object.freeze({id: 'FG-01', roomId: 'finished', uri: '/assets/factory-studio/fg-01.glb', format: 'glb', status: 'shipped', bytes: 7244, connectionPoints: Object.freeze(['barcode-ot']), simulationOnly: true}),
 Object.freeze({id: 'ENV-01', roomId: 'tool-booth', uri: '/assets/factory-studio/env-01.glb', format: 'glb', status: 'shipped', bytes: 6880, connectionPoints: Object.freeze(['ups-230v', 'ot-ethernet']), simulationOnly: true}),
 Object.freeze({id: 'COLD-STORE-RACK', roomId: 'prepreg-storage', uri: '/assets/factory-studio/cold-store-rack.glb', format: 'glb', status: 'shipped', bytes: 11100, connectionPoints: Object.freeze(['cold-room-hvac', 'temp-rh-sensor']), simulationOnly: true}),
 Object.freeze({id: 'DOCK-PALLET', roomId: 'receiving', uri: '/assets/factory-studio/dock-pallet.glb', format: 'glb', status: 'shipped', bytes: 5836, connectionPoints: Object.freeze(['electrical-230v', 'barcode-ot']), simulationOnly: true}),
 Object.freeze({id: 'PREP-BENCH', roomId: 'preparation', uri: '/assets/factory-studio/prep-bench.glb', format: 'glb', status: 'shipped', bytes: 5936, connectionPoints: Object.freeze(['esd-ground', 'filtered-air']), simulationOnly: true}),
 Object.freeze({id: 'STORE-RACK', roomId: 'store01', uri: '/assets/factory-studio/store-rack.glb', format: 'glb', status: 'shipped', bytes: 7296, connectionPoints: Object.freeze(['fire-sensor']), simulationOnly: true}),
 Object.freeze({id: 'OFFICE-DESK', roomId: 'office-room', uri: '/assets/factory-studio/office-desk.glb', format: 'glb', status: 'shipped', bytes: 5936, connectionPoints: Object.freeze(['ups-230v', 'lan']), simulationOnly: true}),
 Object.freeze({id: 'MCC-TOOL-BOOTH', roomId: 'tool-booth', uri: '/assets/factory-studio/mcc-tool-booth.glb', format: 'glb', status: 'shipped', bytes: 4424, connectionPoints: Object.freeze(['main-415v-mcc', 'ot-switch', 'air-header']), simulationOnly: true})
]);



