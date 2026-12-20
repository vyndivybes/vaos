import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {WORKSPACES, resolveWorkspace, workspaceHash, workspaceForHash, VAEA_VIEWS} from './v8-workspace-navigation.mjs';
import {V8_DRAWER_MODULES} from './v8-live-runtime.mjs';
import {factoryDestination} from './v8-factory-redirect.mjs';
import {VAEA_ROUTES, selectVaeaView} from './vaea-workbench/workspace-navigation.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('each engineering function has a unique deep link and a real workbench control',()=>{
 const html=read('./vaea-workbench/index.html');
 assert.equal(VAEA_VIEWS.length,8);
 for(const v of VAEA_VIEWS){
  const entry=resolveWorkspace(v.href);
  assert.equal(entry.id,v.id);
  assert.equal(workspaceForHash(workspaceHash(v.id)).id,v.id);
  assert.ok(VAEA_ROUTES[v.view]);
  for(const id of VAEA_ROUTES[v.view].ids) assert.ok(html.includes('id="'+id+'"'),id);
 }
 assert.equal(new Set(VAEA_VIEWS.map(v=>v.href)).size,8);
});
test('all original specialist modules resolve to allowed same-origin routes and shipped assets',()=>{
 for(const g of V8_DRAWER_MODULES)for(const v of g.items){
  const route=resolveWorkspace(v.href);assert.ok(route,v.href);
  if(route.href){const p=route.href.split('#')[0];assert.ok(existsSync(new URL('.'+p,import.meta.url)),p);}
 }
});
test('legacy links point to matching V8 domains rather than a generic homepage',()=>{
 assert.equal(resolveWorkspace('/v3/#engineering').hash,'#factory/5');
 assert.equal(resolveWorkspace('/visual-command.html').hash,'#tool/visual-intelligence');
 assert.equal(resolveWorkspace('/spatial-command.html').hash,'#factory/6');
 for(const path of ['/factory-twin.html','/factory-twin','/factory-command-v5.html','/factory-command-v5']){
  assert.equal(workspaceHash(resolveWorkspace(path).id),'#factory/0',path);
 }
 assert.equal(resolveWorkspace('/factory-command-v5.html#command-dispatch-trial').hash,'#factory/6/dispatch');
 assert.equal(workspaceForHash('#tool/factory-utilities').slotAnchor,'command-utility-spine-panel');
 assert.equal(resolveWorkspace('/product-twin.html').id,'vaea-cad');
 assert.equal(resolveWorkspace('/workspace.html?legacy=1'),null);
 for(const bad of ['https://evil.example/product-twin.html','//evil.example','/unknown.html','/vaea-workbench/index.html#bad'])assert.equal(resolveWorkspace(bad),null);
});

test('legacy integrated operations bookmark resolves to the native control room',()=>{
 const legacy='/factory-command-v5.html#command-integrated-ops';
 const target=factoryDestination('#command-integrated-ops');
 assert.equal(target,'/v8#tool/factory-ops');
 assert.equal(resolveWorkspace(legacy).id,'factory-ops');
 assert.equal(workspaceForHash(new URL(target,'http://localhost').hash).href,legacy);
});
test('VAEA view selection opens the appropriate existing controls without solving or executing',()=>{
 const clicks=[],scrolls=[],nodes=new Map();
 for(const route of Object.values(VAEA_ROUTES))for(const id of route.ids)nodes.set(id,{hidden:false,click(){clicks.push(id)},closest(){return null},scrollIntoView(){scrolls.push(id)},setAttribute(){}});
 const doc={getElementById:id=>nodes.get(id)||null,querySelector:s=>({click(){clicks.push(s)}})};
 assert.equal(selectVaeaView(doc,'ply-architecture'),true);
 assert.ok(clicks.includes('openPlyArchitectureStudio'));
 assert.equal(selectVaeaView(doc,'components'),true);
 assert.equal(nodes.get('freecadComponentStudio').open,true);
 assert.equal(selectVaeaView(doc,'unknown'),false);
 assert.ok(!clicks.some(x=>/AssembleVariant|AnalyseLaminate|SimRun|PushEvidence/.test(x)));
});
test('V8 workspace navigation remains in the main shell and metric inspectors stay data-first',()=>{
 const runtime=read('./v8-live-runtime.mjs'), source=read('./v8-workspace-navigation.mjs');
 assert.match(runtime,/mountV8WorkspaceNavigation/);
 assert.match(source,/v8-workspace-host/);
 assert.match(source,/v8-vaea-designstudio/);
 assert.match(source,/v8-domain-tools/);
 assert.match(runtime,/v8InspectorKind === 'metric'/);
 assert.match(read('./vaea-workbench/index.html'),/workspace-navigation\.mjs/);
});

test('Product Engineering is a V8-native overview with explicit source gates and specialist deep links',()=>{
 const source=read('./v8-workspace-navigation.mjs');
 assert.ok(WORKSPACES.some(w=>w.id==='product-engineering'&&w.domain==='product'));
 assert.equal(workspaceHash('product-engineering'),'#tool/product-engineering');
 assert.match(source,/mountV8ProductEngineering/);
 const module=read('./v8-product-engineering.mjs');
 assert.match(module,/NO_APPROVED_SOLVER_DATA/);
 assert.match(module,/productionAuthorized:false/);
 assert.match(module,/onOpen\(link\.id\)/);
});
