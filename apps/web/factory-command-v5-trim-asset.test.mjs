import { readTrimReferenceMotion } from './factory-command-v5-simulation.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { trimClipTime, TRIM_ASSET_URL, validateTrimAsset } from './factory-command-v5-trim-asset.mjs';

test('TRIM-01 packages a validated single-file GLB with both authored clips', async () => {
  const original = await readFile(TRIM_ASSET_URL);
  const bytes = validateTrimAsset(new Uint8Array(original));
  assert.equal(bytes.length, 67588);
  const model = JSON.parse(original.toString('utf8', 20, 20 + original.readUInt32LE(12)));
  assert.deepEqual(model.animations.map(clip => clip.name).sort(), ['SPINDLE_SPIN', 'TABLE_SLIDE']);
});

test('TRIM-01 rejects an invalid asset', () => {
  assert.throws(() => validateTrimAsset(new Uint8Array(8)), /Invalid TRIM-01 geometry/);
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
