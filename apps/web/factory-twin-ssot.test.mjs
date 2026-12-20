import test from 'node:test';
import assert from 'node:assert/strict';
import {
 ASSET_GLB_MANIFEST,
 ASSET_REGISTRY,
 CAMERA_MODES,
 FACILITY_BASELINE_METRES,
 FACTORY_TWIN_SSOT,
 ISO_4210_RIGS,
 ROBOT_WORKCELLS,
 getSsotCameraPreset,
 getSsotRoom,
 validateSsotParity
} from './factory-twin-ssot.mjs';
import {
 COMMAND_FACILITIES,
 COMMAND_OPERATIONAL_PLAN
} from './factory-command-v5-facilities.mjs';

test('SSOT matches 2D operational plan 1:1 with zero missing or shifted rooms', () => {
 assert.equal(FACTORY_TWIN_SSOT.rooms.length, COMMAND_FACILITIES.length);
 const parity = validateSsotParity(COMMAND_OPERATIONAL_PLAN.departments);
 assert.equal(parity.ok, true);
 assert.equal(parity.checked, COMMAND_FACILITIES.length);
 assert.deepEqual(parity.mismatches, []);
});

test('SSOT records 44x28m baseline metadata as unsured planning geometry', () => {
 assert.equal(FACILITY_BASELINE_METRES.width, 44);
 assert.equal(FACILITY_BASELINE_METRES.depth, 28);
 assert.equal(FACILITY_BASELINE_METRES.surveyed, false);
});

test('SSOT material flow route references only valid rooms', () => {
 assert.ok(FACTORY_TWIN_SSOT.route.length >= 2);
 for (const id of FACTORY_TWIN_SSOT.route) {
  assert.ok(getSsotRoom(id), `route references unknown room: ${id}`);
 }
});

test('validateSsotParity catches 2D/3D coordinate drift and missing rooms', () => {
 const drifted = COMMAND_OPERATIONAL_PLAN.departments.map(d =>
  d.id === 'curing' ? {...d, x: d.x + 1.5} : d
 );
 const res = validateSsotParity(drifted);
 assert.equal(res.ok, false);
 assert.ok(res.mismatches.some(m => m.id === 'curing' && m.field === 'x'));

 const missing = COMMAND_OPERATIONAL_PLAN.departments.filter(d => d.id !== 'paint-booth');
 const res2 = validateSsotParity(missing);
 assert.equal(res2.ok, false);
 assert.ok(res2.mismatches.some(m => m.id === 'paint-booth' && m.error === 'MISSING_IN_SCENE'));
});

test('2D orthographic and 3D perspective camera presets target the identical SSOT center', () => {
 const p3d = getSsotCameraPreset(CAMERA_MODES.PERSPECTIVE_3D);
 const p2d = getSsotCameraPreset(CAMERA_MODES.ORTHO_2D);
 assert.equal(p3d.projection, 'PERSPECTIVE');
 assert.equal(p2d.projection, 'ORTHOGRAPHIC');
 assert.deepEqual(p3d.target, p2d.target);
 assert.ok(p2d.halfWidth > 0 && p2d.halfHeight > 0);
});

test('all 12 canonical asset IDs, 7 ISO 4210 rigs, and 3 simulation-only robots map to valid rooms', () => {
 assert.equal(ASSET_REGISTRY.length, 12);
 for (const asset of ASSET_REGISTRY) {
  assert.ok(getSsotRoom(asset.roomId), `asset ${asset.id} references unknown room ${asset.roomId}`);
 }
 assert.equal(ISO_4210_RIGS.length, 7);
 for (const rig of ISO_4210_RIGS) {
  assert.equal(rig.roomId, 'iso-lab');
  assert.ok(getSsotRoom(rig.roomId));
 }
 assert.equal(ROBOT_WORKCELLS.length, 3);
 for (const robot of ROBOT_WORKCELLS) {
  assert.equal(robot.simulationOnly, true);
  assert.ok(robot.reachMetres > 0);
  assert.ok(getSsotRoom(robot.roomId), `robot ${robot.id} references unknown room ${robot.roomId}`);
 }
});

test('GLB asset manifest follows Omniverse-style metadata and only marks existing files shipped', async () => {
 const {existsSync} = await import('node:fs');
 assert.ok(ASSET_GLB_MANIFEST.length >= 9);
 const shipped = ASSET_GLB_MANIFEST.filter(a => a.status === 'shipped');
 assert.ok(shipped.length >= 1);
 for (const asset of ASSET_GLB_MANIFEST) {
  assert.equal(asset.format, 'glb');
  assert.equal(asset.simulationOnly, true);
  assert.ok(Array.isArray(asset.connectionPoints) && asset.connectionPoints.length > 0);
  assert.ok(getSsotRoom(asset.roomId), `GLB asset ${asset.id} references unknown room ${asset.roomId}`);
  if (asset.status === 'shipped') {
   assert.ok(existsSync(new URL('.' + asset.uri, import.meta.url)), `Missing shipped GLB: ${asset.uri}`);
  }
 }
});
