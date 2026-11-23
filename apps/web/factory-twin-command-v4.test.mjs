import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DEPARTMENTS_V4,WORKSPACES_V4,JARVIS_SIGNALS_V4,describeDepartmentV4,summarizeEnterpriseReadV4} from './factory-twin-command-v4.mjs';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
test('eight departments map safely to six conceptual factory zones',()=>{
 assert.equal(DEPARTMENTS_V4.length,8);
 assert.deepEqual(DEPARTMENTS_V4.map(d=>d.id),['receiving','store01','carbon','assembly','quality','finished','maintenance','utilities']);
 assert.equal(DEPARTMENTS_V4.filter(d=>d.zoneId===null).length,2);
 assert.equal(describeDepartmentV4('carbon').zoneId,'production');
 assert.equal(describeDepartmentV4('maintenance').zoneId,null);
 assert.equal(describeDepartmentV4('unknown'),null);
});
test('five workspace groups expose 18 honest view entrypoints',()=>{
 assert.equal(WORKSPACES_V4.length,5);
 const views=WORKSPACES_V4.flatMap(w=>w.views);
 assert.equal(views.length,18);
 assert.equal(new Set(views.map(v=>v.id)).size,18);
 assert.ok(views.every(v=>v.title&&v.summary&&v.source));
 assert.ok(views.every(v=>['RELATED_TOOL','ROADMAP'].includes(v.availability)));
 assert.ok(views.filter(v=>v.availability==='ROADMAP').every(v=>v.href===null));
 assert.ok(views.filter(v=>v.availability==='RELATED_TOOL').every(v=>/^\/(factory-twin|engineering-viewer|spatial-command)\.html(?:#[-\w]+)?$/.test(v.href)));
});
test('AI status panel never marks unverified agents green',()=>{
 assert.equal(JARVIS_SIGNALS_V4.length,8);
 assert.ok(JARVIS_SIGNALS_V4.every(s=>s.status==='UNVERIFIED'));
 assert.ok(JARVIS_SIGNALS_V4.some(s=>/semantic memory/i.test(s.name)));
 assert.ok(JARVIS_SIGNALS_V4.some(s=>/multimodal/i.test(s.name)));
});
test('enterprise aggregate reads do not imply physical or autonomous qualification',()=>{
 assert.deepEqual(summarizeEnterpriseReadV4(null),{status:'HOLD',observed:0,expected:0,physicalVerified:false,aiVerified:false,writesAuthorized:false});
 const data=summarizeEnterpriseReadV4({status:'OBSERVED',observedFamilies:5,expectedFamilies:8,physicalFactoryVerified:true,productionWriteAuthorized:true});
 assert.equal(data.status,'OBSERVED');assert.equal(data.observed,5);
 assert.equal(data.physicalVerified,false);assert.equal(data.aiVerified,false);assert.equal(data.writesAuthorized,false);
});
test('Factory Twin wires the V4 navigation and source-aware panels',async()=>{
 const [html,script,css]=await Promise.all([read('./factory-twin.html'),read('./factory-twin.mjs'),read('./factory-twin.css')]);
 for(const id of ['ft-v4-departments','ft-v4-department-detail','ft-v4-workspaces','ft-v4-view-list','ft-v4-view-detail','ft-v4-ai-signals','ft-v4-source-refresh','ft-v4-source-summary'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(script,/setupFactoryCommandV4\(/);
 assert.match(script,/onSelectZone:\s*choose/);
 assert.match(css,/\.ft-v4-department-grid/);
 assert.match(html,/Simulation only/);
});
