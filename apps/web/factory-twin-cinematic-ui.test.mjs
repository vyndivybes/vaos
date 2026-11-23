import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
test('3D cockpit exposes labeled accessible camera and performance presets',async()=>{
 const html=await read('./factory-twin.html');
 for(const id of ['ft-camera-overview','ft-camera-top','ft-camera-production','ft-camera-quality','ft-render-quality'])
  assert.ok(html.includes('id="'+id+'"'));
 assert.match(html,/Factory view/);
 assert.match(html,/Balanced/);
 assert.match(html,/Eco/);
});
test('renderer integrates motion primitives and keeps fallback, WebGL context handling and local Three.js',async()=>{
 const s=await read('./factory-twin.mjs');
 for(const fragment of ['stepFactoryCamera(','CAMERA_PRESETS','webglcontextlost','webglcontextrestored','requestDraw()'])
  assert.ok(s.includes(fragment),fragment);
 assert.match(s,/\.\/vendor\/three\.module\.min\.js/);
 assert.match(s,/ft-screen-fallback/);
});
test('scene uses discernible curing, manufacturing and safety elements without remote 3D assets',async()=>{
 const s=(await read('./factory-twin-industrial-scene.mjs'))+(await read('./factory-twin-scene-details.mjs'));
 for(const fragment of ['addBicycle','CNC','cure vessel','workcell','safety','floor'])
  assert.match(s,new RegExp(fragment,'i'));
 assert.doesNotMatch(s,/fetch\(|https:\/\//);
});
