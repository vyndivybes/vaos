import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SLOT_ROUTES,GENERIC_ROUTES,slotRoute,slotHash,focusNativeSlot} from './v8-specialist-routes.mjs';
import {WORKSPACES,workspaceForHash} from './v8-workspace-navigation.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const html=read('./vaos-v8.html');
test('every reserved inventory slot is explicitly classified and links to real existing controls',()=>{
 const start=html.indexOf('const lockedSlots=')+'const lockedSlots='.length,end=html.indexOf(';\nconst lockedSources=',start);
 const groups=JSON.parse(html.slice(start,end));const keys=Object.values(groups).flat().map(row=>row[2]);
 assert.equal(keys.length,63);assert.deepEqual(Object.keys(SLOT_ROUTES).sort(),keys.sort());
 for(const key of keys){
  const r=slotRoute(key);
  assert.ok(['native','workspace','hold'].includes(r.kind),key);
  if(r.kind==='native'){assert.match(r.hash,/^#[a-z]+\/\d+$/);assert.ok(html.includes(r.sourcePattern||r.anchor),key+' '+r.anchor);}
  if(r.kind==='workspace'){
   const w=WORKSPACES.find(w=>w.id===r.tool);assert.ok(w,key);
   if(r.anchor)assert.ok(read('.'+w.href.split('#')[0]).includes('id="'+r.anchor+'"'),key+' '+r.anchor);
   assert.equal(workspaceForHash(slotHash(key)).id,r.tool);
   if(r.view){const v=read('./vaea-workbench/workspace-navigation.mjs');assert.ok(v.includes(r.view+':'),key);assert.ok(workspaceForHash(slotHash(key)).href.endsWith('#'+r.view));}
  }
  if(r.kind==='hold')assert.ok(r.reason,key);
 }
});
test('engineering generic tiles resolve to their distinct VAEA views, not reference pages',()=>{
 for(const [key,id] of [['ply','vaea-architecture'],['clt','vaea-clt'],['materials','vaea-clt'],['fea','vaea-analysis']]){
  assert.equal(slotRoute(key).tool,id);assert.equal(workspaceForHash(slotHash(key)).id,id);
 }
 assert.equal(slotRoute('unknown'),null);
 assert.equal(slotHash('unknown'),null);
});
test('native focus never dispatches an action or promotes a record',()=>{
 let focused=0,scrolled=0,executed=0;
 const target={scrollIntoView(){scrolled++},focus(){focused++},setAttribute(){},click(){executed++}};
 const doc={getElementById:id=>id==='m34-scenario'?target:null,querySelectorAll:()=>[]};
 assert.equal(focusNativeSlot(doc,slotRoute('locked-factory-05')),true);
 assert.equal(scrolled,1);assert.equal(focused,1);assert.equal(executed,0);
 assert.equal(focusNativeSlot(doc,slotRoute('unknown')),false);
});

test('every generic tile is classified, not silently routed to a fallback',()=>{
 const start=html.indexOf('const generic='),end=html.indexOf(';\nfunction bike()',start);
 assert.ok(start>=0&&end>start);
 const keys=[...html.slice(start,end).matchAll(/\['[^']*','[^']*','([^']+)'\]/g)].map(m=>m[1]).filter(k=>!k.includes(':'));
 assert.ok(keys.length>50);
 for(const key of keys)assert.ok(slotRoute(key),key);
});


test('factory workflow tiles prefer verified native V8 controls over legacy document embeds',()=>{
 for(const [key,hash,anchor] of [['cure','#factory/7','m5-fault'],['hmi','#factory/7','m5-board'],['robot','#factory/7','Robotics · three offline cells'],['maintenance','#factory/6','v8-maintenance-planning'],['locked-factory-08','#factory/6','v8-maintenance-planning']]){
  const r=slotRoute(key);assert.equal(r.kind,'native',key);assert.equal(r.hash,hash);assert.equal(r.anchor,anchor);assert.equal(slotHash(key),hash+'/'+key);
 }
});


test('utility and schedule tiles reach native V8 planning rather than legacy iframe',()=>{
 for(const [key,anchor] of [['locked-factory-02','v8-utility-planning'],['schedule','v8-schedule-planning']]){
  const r=slotRoute(key);assert.equal(r.kind,'native');assert.equal(r.anchor,anchor);assert.equal(slotHash(key),'#factory/6/'+key);
 }
});
