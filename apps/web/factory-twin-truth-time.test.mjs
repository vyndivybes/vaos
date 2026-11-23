import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {makeTruthTrustTimeSnapshot} from './factory-twin-truth-time.mjs';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const NOW=Date.parse('2026-11-23T09:00:00Z');
test('Truth / Trust / Time fails closed without source evidence',()=>{
 const x=makeTruthTrustTimeSnapshot(null,{now:NOW});
 assert.equal(x.truth.code,'SCENARIO');
 assert.equal(x.trust.code,'UNVERIFIED');
 assert.equal(x.time.code,'NOT_CHECKED');
 assert.equal(x.enterprise.code,'HOLD');
 assert.equal(x.physicalFactoryVerified,false);
 assert.equal(x.agentHealthVerified,false);
 assert.equal(x.productionWriteAuthorized,false);
});
test('recent enterprise aggregate observation is never certified as machine telemetry',()=>{
 const x=makeTruthTrustTimeSnapshot({
  status:'OBSERVED',observedFamilies:4,expectedFamilies:8,observedAt:'2026-11-23T08:55:00Z',
  physicalFactoryVerified:true,liveMesVerified:true,productionWriteAuthorized:true
 },{now:NOW,checkedAt:NOW-30_000});
 assert.equal(x.enterprise.code,'AGGREGATE_OBSERVED');
 assert.equal(x.enterprise.observedFamilies,4);
 assert.equal(x.trust.code,'UNVERIFIED');
 assert.equal(x.time.code,'RECENT_CHECK');
 assert.equal(x.physicalFactoryVerified,false);
 assert.equal(x.agentHealthVerified,false);
 assert.equal(x.productionWriteAuthorized,false);
});
test('stale, missing and future-dated observations cannot appear live',()=>{
 const stale=makeTruthTrustTimeSnapshot({status:'OBSERVED',observedFamilies:2,expectedFamilies:3,
  observedAt:'2026-11-23T06:00:00Z'},{now:NOW,checkedAt:NOW-1000});
 assert.equal(stale.enterprise.code,'STALE_AGGREGATE');
 const missing=makeTruthTrustTimeSnapshot({status:'OBSERVED',observedFamilies:2,expectedFamilies:3},
  {now:NOW,checkedAt:NOW-1000});
 assert.equal(missing.enterprise.code,'TIME_UNKNOWN');
 const future=makeTruthTrustTimeSnapshot({status:'OBSERVED',observedFamilies:2,
  observedAt:'2026-11-23T10:00:00Z'},{now:NOW,checkedAt:NOW-1000});
 assert.equal(future.enterprise.code,'TIME_UNKNOWN');
 const overdue=makeTruthTrustTimeSnapshot(null,{now:NOW,checkedAt:NOW-600_000});
 assert.equal(overdue.time.code,'STALE_CHECK');
});
test('3D immersive controls, evidence strip and reduced-motion support remain accessible',async()=>{
 const [html,script,css,camera]=await Promise.all([
  read('./factory-twin.html'),read('./factory-twin.mjs'),read('./factory-twin.css'),
  read('./factory-twin-cinematic.mjs')]);
 for(const id of ['ft-ttt-truth','ft-ttt-trust','ft-ttt-time','ft-ttt-source',
  'ft-ttt-evidence','ft-ttt-refresh','ft-ttt-clock','ft-camera-walkthrough',
  'ft-scene-lighting','ft-immersive','ft-scene-focus-label'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(script,/setupTruthTrustTime\(/);
 assert.match(script,/makeFactoryAtmosphere\(/);
 assert.match(script,/ft-immersive-mode/);
 assert.match(script,/ft-scene-lighting/);
 assert.match(css,/\.ft-ttt-grid/);
 assert.match(css,/prefers-reduced-motion:\s*reduce/);
 assert.match(camera,/walkthrough:\s*Object\.freeze/);
 assert.match(html,/SIMULATION ONLY/);
});

test('renderer releases GPU and input handlers when initial WebGL frame fails',async()=>{
 const script=await read('./factory-twin.mjs');
 assert.match(script,/const cleanup=\(\)=>\{/);
 assert.match(script,/catch\(error\)\{cleanup\(\);throw error\}/);
 assert.match(script,/renderer\.forceContextLoss\?\.\(\)/);
 assert.match(script,/ft-screen-fallback/);
});
