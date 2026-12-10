import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  EQUIPMENT_STATES,
  DES_EVENT_TO_EQUIPMENT_STATE,
  EQUIPMENT_TRANSITIONS,
  mapDesEventToEquipmentState,
  transitionEquipmentState,
  replayEquipmentEvents,
  loadForkPressQualificationAsset,
} from './equipment-qualification-prototype.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const GLB_PATH = join(__dirname, 'assets', 'vaos-fork-press.glb');

function loadRealAsset() {
  const bytes = new Uint8Array(readFileSync(GLB_PATH));
  return loadForkPressQualificationAsset(bytes, { assetId: 'FORK_PRESS' });
}

test('P0 prototype loads the real Blender GLB (not an empty container)', () => {
  const asset = loadRealAsset();
  assert.equal(asset.provenance, 'PROTOTYPE_REFERENCE_ONLY');
  assert.equal(asset.productionAuthorized, false);
  assert.ok(asset.byteLength > 50000, `expected a substantial real GLB, got ${asset.byteLength}`);
  assert.equal(asset.validation.status, 'SCENARIO');
  assert.equal(asset.validation.selfContainedVerified, true);
  assert.equal(asset.validation.gltfVersion, '2.0');
  assert.ok(asset.meshCount >= 15, `expected real mesh geometry, got ${asset.meshCount}`);
  assert.ok(asset.nodeCount >= 15);
  assert.equal(asset.isAnimatedMachinery, true);
});

test('P0 geometry has real world-space bounds, not an empty unit box', () => {
  const { geometry } = loadRealAsset();
  assert.ok(geometry.parts.length >= 15, `expected named mesh parts, got ${geometry.parts.length}`);
  for (const part of geometry.parts) {
    assert.ok(part.node, 'every part must have a named node');
    assert.ok(part.mesh, 'every part must have a named mesh');
    for (const k of [0, 1, 2]) {
      assert.ok(Number.isFinite(part.sizeMeters[k]), 'size must be finite');
      assert.ok(part.sizeMeters[k] > 0.01, `part ${part.node} dimension ${k} too small`);
    }
  }
  const [w, h, d] = geometry.assemblySizeMeters;
  assert.ok(w > 1.0 && h > 1.5 && d > 1.0, `assembly should be a real press-scale machine, got ${w}x${h}x${d}`);
  // Sanity: a 1.95 x 2.005 x 1.76 m assembly from the Blender build (true glTF T*R*S).
  assert.ok(Math.abs(w - 1.95) < 0.05, `width mismatch: ${w}`);
  assert.ok(Math.abs(h - 2.005) < 0.05, `height mismatch: ${h}`);
  assert.ok(Math.abs(d - 1.76) < 0.05, `depth mismatch: ${d}`);
});

test('P0 asset applies PBR materials to the meshes', () => {
  const { materials } = loadRealAsset();
  assert.ok(materials.length >= 3, `expected PBR materials, got ${materials.length}`);
  for (const m of materials) {
    assert.equal(m.pbrMetallicRoughness, true, `${m.name} must use PBR metallic-roughness`);
    assert.ok(m.metallicFactor !== null && m.metallicFactor >= 0 && m.metallicFactor <= 1);
    assert.ok(m.roughnessFactor !== null && m.roughnessFactor >= 0 && m.roughnessFactor <= 1);
  }
});

test('P0 animation contains real channels, samplers, accessors and buffers with keyframes', () => {
  const { animation } = loadRealAsset();
  assert.ok(animation.animationCount >= 5, `expected multiple animations, got ${animation.animationCount}`);
  assert.ok(animation.totalChannels >= 5);
  assert.equal(animation.allSamplersPresent, true);
  assert.equal(animation.allChannelsHaveMotion, true);
  assert.equal(animation.hasValidAnimationSet, true);
  assert.ok(animation.buffers.length >= 1, 'must include a buffer');
  const moving = animation.animations.flatMap((a) => a.channels.map((c) => c.node));
  for (const name of ['CylinderRod', 'Fork_Prong_L', 'Fork_Prong_R', 'PressRam', 'UpperPlaten']) {
    assert.ok(moving.includes(name), `named moving component ${name} must be animated`);
  }
  for (const a of animation.animations) {
    assert.ok(a.channels.every((c) => c.inputKeys > 1), `${a.name} must have real key motion`);
    assert.ok(a.channels.every((c) => c.interpolation === 'LINEAR'), `${a.name} should use LINEAR interpolation`);
  }
});

test('P1 DES_PAUSE maps to PAUSED, never LOADING', () => {
  assert.equal(mapDesEventToEquipmentState('STAGE_PAUSE'), 'PAUSED');
  assert.notEqual(mapDesEventToEquipmentState('STAGE_PAUSE'), 'LOADING');
});

test('P1 PM_START maps to MAINTENANCE, never a machine failure', () => {
  assert.equal(mapDesEventToEquipmentState('PM_START'), 'MAINTENANCE');
  assert.notEqual(mapDesEventToEquipmentState('PM_START'), 'FAULT_HOLD');
  assert.notEqual(mapDesEventToEquipmentState('PM_START'), 'IDLE');
});

test('P1 canonical mapping and controlled transitions', () => {
  assert.deepEqual(mapDesEventToEquipmentState('STAGE_START'), 'LOADING');
  assert.deepEqual(mapDesEventToEquipmentState('STAGE_RESUME'), 'ACTIVE_CYCLE');
  assert.deepEqual(mapDesEventToEquipmentState('STAGE_COMPLETE'), 'UNLOADING');
  assert.deepEqual(mapDesEventToEquipmentState('MACHINE_FAILURE'), 'FAULT_HOLD');
  assert.deepEqual(mapDesEventToEquipmentState('PM_COMPLETE'), 'RECOVERY');
  assert.deepEqual(mapDesEventToEquipmentState('REPAIR_COMPLETE'), 'RECOVERY');

  // Every declared transition is legal and lands in a canonical state.
  for (const [from, events] of Object.entries(EQUIPMENT_TRANSITIONS)) {
    for (const [event, to] of Object.entries(events)) {
      assert.ok(EQUIPMENT_STATES.includes(from), `bad from ${from}`);
      assert.ok(EQUIPMENT_STATES.includes(to), `bad to ${to} for ${from}/${event}`);
      const r = transitionEquipmentState(from, event);
      assert.equal(r.accepted, true, `${from}/${event} should be accepted`);
      assert.equal(r.state, to);
    }
  }
});

test('P1 unknown events do not reset equipment to IDLE', () => {
  // From every state, an unknown event must be rejected and preserve state.
  for (const state of EQUIPMENT_STATES) {
    const r = transitionEquipmentState(state, 'TOTALLY_UNKNOWN_EVENT');
    assert.equal(r.accepted, false, `${state}/UNKNOWN must be rejected`);
    assert.equal(r.state, state, `${state}/UNKNOWN must preserve state, not IDLE`);
    assert.equal(r.reason, 'ILLEGAL_OR_UNKNOWN_EVENT');
  }
  // Even from IDLE it must not "reset" (it stays IDLE but is not a reset to a different state).
  const r = transitionEquipmentState('ACTIVE_CYCLE', 'UNKNOWN');
  assert.equal(r.state, 'ACTIVE_CYCLE');
});

test('P1 full lifecycle reaches recovery and returns to idle', () => {
  const { finalState, log } = replayEquipmentEvents('IDLE', [
    { event: 'STAGE_START', at: 0 },      // IDLE -> LOADING
    { event: 'STAGE_START', at: 1 },      // LOADING -> ACTIVE_CYCLE
    { event: 'STAGE_PAUSE', at: 2 },      // ACTIVE_CYCLE -> PAUSED
    { event: 'STAGE_RESUME', at: 3 },     // PAUSED -> ACTIVE_CYCLE
    { event: 'STAGE_COMPLETE', at: 4 },   // ACTIVE_CYCLE -> UNLOADING
    { event: 'STAGE_COMPLETE', at: 5 },   // UNLOADING -> IDLE
    { event: 'MACHINE_FAILURE', at: 6 },  // IDLE -> FAULT_HOLD
    { event: 'REPAIR_COMPLETE', at: 7 },  // FAULT_HOLD -> RECOVERY
    { event: 'REPAIR_COMPLETE', at: 8 },  // RECOVERY -> IDLE
  ]);
  assert.equal(finalState, 'IDLE');
  assert.equal(log.every((e) => e.accepted), true, 'all lifecycle events accepted');
});

test('P1 unknown event mid-cycle preserves active state rather than dropping to idle', () => {
  const { finalState, log } = replayEquipmentEvents('IDLE', [
    { event: 'STAGE_START', at: 0 },   // IDLE -> LOADING
    { event: 'STAGE_START', at: 1 },   // LOADING -> ACTIVE_CYCLE
    { event: 'SOMETHING_ELSE', at: 2 },
  ]);
  assert.equal(finalState, 'ACTIVE_CYCLE');
  const rejected = log.find((e) => e.event === 'SOMETHING_ELSE');
  assert.equal(rejected.accepted, false);
  assert.equal(rejected.reason, 'ILLEGAL_OR_UNKNOWN_EVENT');
  assert.equal(rejected.from, 'ACTIVE_CYCLE');
  assert.equal(rejected.to, 'ACTIVE_CYCLE');
});

test('P1 maintenance PM_START does not enter FAULT_HOLD', () => {
  const { finalState, log } = replayEquipmentEvents('IDLE', [
    { event: 'PM_START', at: 0 },
    { event: 'PM_COMPLETE', at: 1 },
    { event: 'PM_COMPLETE', at: 2 },
  ]);
  assert.equal(finalState, 'IDLE');
  // PM path must never pass through FAULT_HOLD
  assert.equal(log.some((e) => e.to === 'FAULT_HOLD'), false);
  assert.equal(log[0].event, 'PM_START');
  assert.equal(log[0].to, 'MAINTENANCE');
  assert.equal(log[1].to, 'RECOVERY');
  assert.equal(log[2].to, 'IDLE');
});

test('P1 deterministic replay is order-sensitive and reproducible', () => {
  const events = [
    { event: 'STAGE_START', at: 0 },    // IDLE -> LOADING
    { event: 'STAGE_PAUSE', at: 1 },    // LOADING -> PAUSED
    { event: 'STAGE_RESUME', at: 2 },   // PAUSED -> ACTIVE_CYCLE
    { event: 'STAGE_COMPLETE', at: 3 }, // ACTIVE_CYCLE -> UNLOADING
    { event: 'STAGE_COMPLETE', at: 4 }, // UNLOADING -> IDLE
  ];
  const a = replayEquipmentEvents('IDLE', events);
  const b = replayEquipmentEvents('IDLE', events);
  assert.deepEqual(a, b);
  assert.equal(a.finalState, 'IDLE');
  // A stage start while unloading is illegal and preserves state.
  const illegal = replayEquipmentEvents('UNLOADING', [{ event: 'STAGE_START', at: 0 }]);
  assert.equal(illegal.finalState, 'UNLOADING');
  assert.equal(illegal.log[0].accepted, false);
});
