import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FACTORY_ZONES} from './factory-twin-model.mjs';
const source=()=>readFile(new URL('./factory-twin.mjs',import.meta.url),'utf8');
test('renderer does not attach scene objects to the shared factory zone array',async()=>{
 const script=await source();
 assert.ok(Object.isFrozen(FACTORY_ZONES));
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

test('3D scene initializes before optional factory subsystem setup can block it',async()=>{
 const js=await source();
 assert.match(js,/await mountFactory3D\(\)/);
 assert.ok(js.indexOf('await mountFactory3D()')<js.lastIndexOf('setupFutureFactorySystems()'));
 assert.match(js,/ft-screen-fallback/);
});
