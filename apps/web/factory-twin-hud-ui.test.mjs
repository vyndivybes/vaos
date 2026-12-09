import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildFactoryHud} from './factory-twin-hud-model.mjs';
import {simulateMultiStageFactory} from './factory-twin-flow.mjs';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
test('factory command HUD contains accessible scenario and running overlay controls',async()=>{
 const html=await read('./factory-twin.html');
 for(const id of ['ft-play','ft-run-clock','ft-hud-finished','ft-hud-kits','ft-hud-wip',
  'ft-hud-constraint','ft-side-finished','ft-hud-alerts','ft-hud-stages','ft-hud-trend'])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/SIMULATION/);
 assert.doesNotMatch(html,/[0-9]{3} \/ 480 plan|98\\.3%|81\\.7%/);
});
test('factory remains authenticated and static screen uses only vendored Three.js',async()=>{
 const js=await read('./factory-twin.mjs');
 assert.match(js,/import\s*\{[^}]*requireTwinSession[^}]*\}\s*from\s*'\.\/twin-session\.mjs'/);
 assert.match(js,/await requireTwinSession\(\)/);
 const session=await read('./twin-session.mjs');
 assert.match(session,/\/api\/session/);
 assert.match(js,/import\('\.\/vendor\/three\.module\.min\.js'\)/);
 assert.match(js,/buildIndustrialFactory/);
 assert.match(js,/performance\.now\(\)/);
 assert.doesNotMatch(js,/robot\.move\(|plc\.write\(|fetch\('https?:/);
});
test('industrial decorations and 3D overlay are scene geometry, not physical machine status',async()=>{
 const js=await read('./factory-twin-industrial-scene.mjs');
 assert.match(js,/CNC|cure vessel|Carbon composite/i);
 assert.match(js,/buildIndustrialFactory/);
 assert.doesNotMatch(js,/fetch\(|WebSocket|MQTT/);
});
test('HUD honors zero finished units from material shortage',()=>{
 const r=simulateMultiStageFactory({materialStock:{frames:0}});
 const hud=buildFactoryHud(r);
 assert.equal(hud.completed,0);assert.equal(hud.liveVerified,false);
});
