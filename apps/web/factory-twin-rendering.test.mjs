import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FACTORY_ZONES} from './factory-twin-model.mjs';
const source=()=>readFile(new URL('./factory-twin.mjs',import.meta.url),'utf8');
test('immutable factory ontology is never mutated by Three.js renderer',async()=>{
 const script=await source();
 assert.ok(FACTORY_ZONES.every(Object.isFrozen));
 assert.doesNotMatch(script,/\bzone\.group\s*=/);
 assert.match(script,/sceneZones\s*=\s*FACTORY_ZONES\.map\(/);
 assert.match(script,/buildIndustrialFactory\(\{THREE,add,scene,zones:sceneZones\}\)/);
});
test('scene-group mapping remains local and relocation uses scene objects',async()=>{
 const script=await source();
 assert.match(script,/for\s*\(const zone of sceneZones\)/);
 assert.match(script,/sceneZones\.find\(item=>item\.id===z\.id\)/);
 assert.doesNotMatch(script,/FACTORY_ZONES\.find\(item=>item\.id===z\.id\)/);
});
test('3D error status surfaces diagnosis without asserting that WebGL is functional',async()=>{
 const script=await source();
 assert.match(script,/3D unavailable/);
 assert.match(script,/console\.error\(/);
});
