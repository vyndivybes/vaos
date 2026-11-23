import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=()=>readFile(new URL('./factory-twin-scene-details.mjs',import.meta.url),'utf8');
test('industrial details provide visible grounded machine and factory shape categories',async()=>{
 const s=await source();
 for(const element of ['buildSceneDetails','CURE-01','CUT-01','LAY-01','NDT-01','ASSY-01','safety','floor','lighting'])assert.match(s,new RegExp(element,'i'));
});
test('detail layer is self-contained and does not call APIs or use external 3D assets',async()=>{
 const s=await source();
 assert.doesNotMatch(s,/fetch\(|https?:\/\/|WebSocket|PLC_WRITE/);
 assert.match(s,/function buildSceneDetails/);
});
