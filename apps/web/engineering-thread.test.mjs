import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createDefinition,sealDefinition,verifyDefinition,patchSchedule,manufacturingProjection,parseMaterial,parseLayup,compareDefinitions} from './engineering-thread.mjs';
import {analyzeLaminate} from './factory-twin-clt-engine.mjs';
const mat={E1MPa:135000,E2MPa:9000,G12MPa:5000,nu12:0.3};
const source=()=>({configurationId:'ALTITUDE-M',revision:'R1',size:'M',cadSha256:'a'.repeat(64),plyBook:{schema:'VYNDI_PLY_BOOK_V1',configurationId:'ALTITUDE-M',revision:'R1',plies:[{id:'P1',patchId:'DT',materialId:'UD',orientationDeg:45,thicknessMm:0.2,quantity:2,side:'BOTH',surface:'OML',layupOrder:1},{id:'P2',patchId:'DT',materialId:'UD',orientationDeg:0,thicknessMm:0.2,quantity:1,side:'BOTH',surface:'IML',layupOrder:2}]},materialCards:{UD:{...mat}},bom:{items:[{id:'FRAME',qty:1,massG:null}]},patchAreas:{DT:40000},materialDensity:{UD:1.5}});
test('explicit modulus units and all elastic constants are required; never inherit a test card',()=>{
 assert.equal(parseMaterial(mat).E1,135e9);
 for(const x of [{E1:135,E2:9,G12:5,nu12:.3},{E1MPa:135000,nu12:.3},{...mat,E1Pa:123},{...mat,nu12:''},{...mat,E2MPa:0}])assert.throws(()=>parseMaterial(x));
 assert.equal(parseMaterial(mat).isTestOnly,true);
});
test('missing angle, thickness, quantity and material cannot be silently repaired',()=>{
 for(const x of [{thicknessMm:.2,materialId:'UD'},{angleDeg:0,materialId:'UD'},{angleDeg:0,thicknessMm:.2},{angleDeg:'',thicknessMm:.2,materialId:'UD'}])assert.throws(()=>parseLayup([x],{UD:parseMaterial(mat)}));
 assert.throws(()=>parseLayup([{angleDeg:0,thicknessMm:.2,materialId:'UNKNOWN'}],{UD:parseMaterial(mat)}));
});
test('configuration/revision mismatch and malformed physical ply rows fail closed',()=>{
 const s=source();s.plyBook.revision='old';assert.throws(()=>createDefinition(s));
 const q=source();q.plyBook.plies[0].quantity=1.5;assert.throws(()=>createDefinition(q));
 const p=source();delete p.plyBook.plies[0].orientationDeg;assert.throws(()=>createDefinition(p));
});
test('snapshot digest is checked and never confers authority',async()=>{
 const packet=await sealDefinition(createDefinition(source()));const d=await verifyDefinition(packet);
 assert.equal(d.productionAuthorized,false);assert.equal(d.releaseAuthorized,false);
 const tampered=structuredClone(packet);tampered.definition.plies[0].thicknessMm=.3;await assert.rejects(verifyDefinition(tampered));
 const promoted=structuredClone(packet);promoted.definition.productionAuthorized=true;await assert.rejects(verifyDefinition(promoted));
});
test('physical patch-side stacking is explicit and shared with existing CLT engine',()=>{
 const d=createDefinition(source());const r=patchSchedule(d,'DT','LEFT');
 assert.equal(r.status,'DEVELOPMENT');assert.equal(r.plies.length,3);assert.ok(Math.abs(r.thicknessMm-.6)<1e-9);
 const result=analyzeLaminate({units:{length:'mm',stress:'Pa'},plies:r.plies.map(p=>({...p.material,angleDeg:p.angleDeg,thickness:p.thicknessMm})),loads:{Nx:1000,Ny:0,Nxy:0,Mx:0,My:0,Mxy:0}});
 assert.ok(result);assert.equal(patchSchedule(d,'DT','RIGHT').plies.length,3);
 assert.equal(patchSchedule(d,'TT','LEFT').status,'HOLD');
 const s=source();s.plyBook.plies[1].layupOrder=1;assert.equal(patchSchedule(createDefinition(s),'DT','LEFT').status,'HOLD');
});
test('material mass uses explicit per-side area and no inferred patch size, gross consumption or released BOM',()=>{
 const d=createDefinition(source());assert.equal(manufacturingProjection(d).netCuredMassG,null);
 const p=manufacturingProjection(d,{areasMm2:{'DT:LEFT':40000,'DT:RIGHT':40000},trimWastePct:10,starts:316});
 assert.ok(Math.abs(p.netCuredMassG-72)<1e-9);assert.equal(p.grossPrepregKg,null);assert.equal(p.bomMassG,null);assert.equal(p.productionAuthorized,false);
});
test('comparison reports thickness deltas and invalidates downstream evidence for changed revisions',()=>{
 const a=createDefinition(source());const s=source();s.revision=s.plyBook.revision='R2';s.plyBook.plies[0].quantity=3;
 const diff=compareDefinitions(a,createDefinition(s));assert.equal(diff.changed,true);assert.ok(diff.invalidates.includes('CLT'));assert.ok(diff.invalidates.includes('DES'));assert.ok(Math.abs(diff.patches.find(x=>x.patchId==='DT'&&x.side==='LEFT').deltaThicknessMm-.2)<1e-9);
});
test('live factory runtime no longer supplies silent material or ply defaults',()=>{
 const runtime=readFileSync(new URL('./factory-command-v5.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(runtime,/r\.angleDeg\?\?r\.angle\?\?0|r\.thicknessMm\?\?r\.thickness\?\?0\.229|n<1e4\?n\*1e9:n/);
 assert.match(runtime,/initFactoryThread/);
 const ui=readFileSync(new URL('./engineering-thread-ui.mjs',import.meta.url),'utf8');assert.match(ui,/patchSchedule/);
});
