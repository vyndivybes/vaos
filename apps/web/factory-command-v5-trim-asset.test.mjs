import { readTrimReferenceMotion } from './factory-command-v5-simulation.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { validateOfflineGltfAsset } from './factory-twin-metric-cad.mjs';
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

test('Inventory Antigravity candidate GLBs without replacing qualified machinery',async()=>{
 const candidates=['vaos-prepreg-cutter.glb','vaos-fork-press.glb','vaos-autoclave-representative.glb','vaos-cnc-trimmer.glb'];
 const evidence=[];
 for(const name of candidates){
  const bytes=await readFile(new URL('./assets/'+name,import.meta.url));
  const gate=validateOfflineGltfAsset(new Uint8Array(bytes));
  const gltf=gate.selfContainedVerified?JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12))):null;
  evidence.push({name,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,
    containerStatus:gate.status,containerReason:gate.reason??null,meshCount:gate.meshCount??null,
    materialCount:gltf?.materials?.length??null,clips:(gltf?.animations??[]).map(a=>a.name??'unnamed'),
    status:'HOLD_VISUAL_PROVENANCE_AND_PLACEMENT',productionAuthorized:false});
 }
 assert.equal(evidence.length,4);
 assert.equal(new Set(evidence.map(e=>e.sha256)).size,4);
 // Inventory is not geometric/visual acceptance. Even structurally valid GLB
 // candidates remain HOLD until independent provenance, geometry, placement
 // and animation checks; do not override the existing CNC or generated models.
 console.log('VAOS_CANDIDATE_GLB_INVENTORY '+JSON.stringify(evidence));
});
