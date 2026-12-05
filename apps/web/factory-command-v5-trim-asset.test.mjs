import { readTrimReferenceMotion } from './factory-command-v5-simulation.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Box3, Vector3 } from './vendor/three.module.min.js';
import { getCommandFacility } from './factory-command-v5-facilities.mjs';
import { parseTrimAsset, trimClipTime, TRIM_ASSET_URL } from './factory-command-v5-trim-asset.mjs';

test('TRIM-01 uses the validated representative geometry at its native scale', async () => {
  const bytes = await readFile(TRIM_ASSET_URL);
  const model = await parseTrimAsset(new Uint8Array(bytes).buffer);
  const size = new Box3().setFromObject(model.scene).getSize(new Vector3());
  const room = getCommandFacility('frame-dressing');
  assert.ok(size.x > 0 && size.x <= room.w - .2);
  assert.ok(size.y > 0);
  assert.ok(size.z > 0 && size.z <= room.d - .2);
  assert.deepEqual(model.animations.map(clip => clip.name).sort(), ['SPINDLE_SPIN', 'TABLE_SLIDE']);
});

test('TRIM-01 rejects an invalid asset', async () => {
  await assert.rejects(parseTrimAsset(new ArrayBuffer(8)), /Invalid TRIM-01 geometry/);
});

test('the reference cycle holds the table position and animates only the active mechanism', () => {
  const positioning = readTrimReferenceMotion(7);
  const machining = readTrimReferenceMotion(12);
  const unloading = readTrimReferenceMotion(29);
  assert.equal(readTrimReferenceMotion(32).phase, 'Idle');
  assert.equal(readTrimReferenceMotion(-1), null);
  assert.equal(trimClipTime(positioning, 'TABLE_SLIDE', 2), .5);
  assert.equal(trimClipTime(positioning, 'SPINDLE_SPIN', 1.5), 0);
  assert.equal(trimClipTime(machining, 'TABLE_SLIDE', 2), 1);
  assert.equal(trimClipTime(machining, 'SPINDLE_SPIN', 1.5), .5);
  assert.equal(trimClipTime(unloading, 'TABLE_SLIDE', 2), 1.5);
});
