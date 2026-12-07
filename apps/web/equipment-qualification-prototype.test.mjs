import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EQUIPMENT_ANIMATION_STATES,
  mapDesEventToAnimationState,
  buildForkPressQualificationPrototype,
} from './equipment-qualification-prototype.mjs';

test('P0 qualification prototype builds valid GLB with named animation states and provenance', () => {
  const { glb, gltf } = buildForkPressQualificationPrototype();
  assert.equal(glb.subarray(0, 4).toString('ascii'), 'glTF');
  assert.equal(glb.readUInt32LE(4), 2);
  assert.equal(glb.readUInt32LE(8), glb.length);
  assert.equal(gltf.asset.extras.provenance, 'PROTOTYPE_REFERENCE_ONLY');
  assert.equal(gltf.asset.extras.productionAuthorized, false);
  assert.deepEqual(
    gltf.animations.map((a) => a.name),
    EQUIPMENT_ANIMATION_STATES
  );
});

test('DES event kinds map deterministically to named equipment animation states', () => {
  assert.equal(mapDesEventToAnimationState('STAGE_START'), 'ACTIVE_CYCLE');
  assert.equal(mapDesEventToAnimationState('STAGE_PAUSE'), 'LOADING');
  assert.equal(mapDesEventToAnimationState('STAGE_COMPLETE'), 'IDLE');
  assert.equal(mapDesEventToAnimationState('MACHINE_FAILURE'), 'FAULT_HOLD');
  assert.equal(mapDesEventToAnimationState('UNKNOWN_EVENT'), 'IDLE');
});
