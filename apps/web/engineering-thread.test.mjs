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

test('ply and geometry revisions remain distinct and require explicit scope binding',()=>{
 const s=source();s.plyBook.revision='PLY-REV-7';
 assert.throws(()=>createDefinition(s));s.scopeConfirmed=true;
 const d=createDefinition(s);assert.equal(d.revision,'R1');assert.equal(d.plyRevision,'PLY-REV-7');
 assert.equal(d.scopeConfirmed,true);assert.equal(d.releaseAuthorized,false);
});
test('revision-sensitive DES uses the same original engine and changes only the explicit layup duration',async()=>{
 const {runDesignChangeScenario}=await import('./engineering-thread-impact.mjs');
 const old=createDefinition(source()),s=source();s.revision=s.plyBook.revision='R2';s.plyBook.plies[0].quantity=3;
 const next=createDefinition(s);
 assert.equal(runDesignChangeScenario(old,next,{grossStarts:316,minutesPerPly:2,component:'FRAME'}).status,'HOLD');
 const r=runDesignChangeScenario(old,next,{grossStarts:316,minutesPerPly:2,component:'FRAME',scopeConfirmed:true,seed:912345});
 assert.equal(r.status,'SCENARIO');assert.equal(r.baselineLayupMinutes,90);assert.equal(r.candidateLayupMinutes,94);
 assert.equal(r.baseline.conserved,true);assert.equal(r.candidate.conserved,true);
 assert.equal(r.productionAuthorized,false);assert.equal(r.workingDays,22);assert.equal(r.shiftHours,8);
 const mismatch=source();mismatch.size='L';assert.equal(runDesignChangeScenario(old,createDefinition(mismatch),{grossStarts:316,minutesPerPly:2,component:'FRAME',scopeConfirmed:true,seed:912345}).status,'HOLD');
});
test('manufacturing work instructions preserve missing cut/datum/sequence evidence rather than inventing it',async()=>{
 const {projectWorkInstructions}=await import('./engineering-thread-impact.mjs');
 const d=createDefinition(source()),r=projectWorkInstructions(d);
 assert.equal(r.rows.length,4);assert.equal(r.rows[0].plyId,'P1');
 assert.equal(r.status,'INCOMPLETE');assert.ok(r.rows[0].missing.includes('plyCutId'));assert.equal(r.releaseAuthorized,false);
});

test('both CLT engines honor explicit twisting moment and reject non-finite Mxy',async()=>{
 const {analyzeLaminate:packageAnalyze}=await import('../../packages/composite-laminate/laminate.mjs');
 const E=70e9,nu=.3,G=E/(2*(1+nu)),t=.002,Mxy=2;
 const input={units:{length:'m',stress:'Pa'},plies:[{E1:E,E2:E,G12:G,nu12:nu,thickness:t,angleDeg:0}],loads:{Nx:0,Ny:0,Nxy:0,Mx:0,My:0,Mxy}};
 for(const analyze of [analyzeLaminate,packageAnalyze]){
  const result=analyze(input);
  const expected=Mxy/(G*t**3/12);
  assert.ok(Math.abs(result.curvature[2]-expected)<1e-12*Math.max(1,Math.abs(expected)), 'pure twisting curvature must equal Mxy/D66');
  assert.equal(result.loads.Mxy,Mxy);
  const zero=analyze({...input,loads:{...input.loads,Mxy:0}});
  assert.equal(zero.curvature[2],0);
  assert.throws(()=>analyze({...input,loads:{...input.loads,Mxy:Infinity}}),e=>e.code==='NON_FINITE_LOAD');
  assert.throws(()=>analyze({...input,loads:{...input.loads,Mxy:null}}),e=>e.code==='NON_FINITE_LOAD');
  const {Mxy:omitted,...legacy}=input.loads;
  assert.equal(analyze({...input,loads:legacy}).curvature[2],0);
 }
});
test('both CLT engines distinguish equal-angle mixed-stiffness plies from symmetric laminate',async()=>{
 const {analyzeLaminate:packageAnalyze}=await import('../../packages/composite-laminate/laminate.mjs');
 const p={E1:140e9,E2:10e9,G12:5e9,nu12:.3,thickness:.0002,angleDeg:0};
 const input={units:{length:'m',stress:'Pa'},plies:[p,{...p,E1:70e9}],loads:{Nx:0,Ny:0,Nxy:0,Mx:0,My:0,Mxy:0}};
 for(const analyze of [analyzeLaminate,packageAnalyze]){
  const r=analyze(input);assert.equal(r.symmetric,false);assert.ok(Math.abs(r.B[0][0])>1);
  const s=analyze({...input,plies:[p,{...p}]});assert.equal(s.symmetric,true);assert.ok(s.maxAbsB<1e-9);
 }
});

test('three development tiers use supplier grade-specific cards, preserve source rows and bind the selected STEP digest',async()=>{
 const {buildTorayTierSource,deriveCandidatePly}=await import('./engineering-thread-variants.mjs');
 const raw=source();raw.plyBook.revision='Rev-1 Issue A';raw.plyBook.plies=[{...raw.plyBook.plies[0],id:'BASE',materialId:'UD-T700S'},{...raw.plyBook.plies[1],id:'AXIAL',materialId:'UD-T800S'},{...raw.plyBook.plies[1],id:'AXIAL2',patchId:'TT',materialId:'UD-T800S'}];
 const before=structuredClone(raw),basis={fawGm2:150,resinMassFraction:.35,matrixDensityGcm3:1.2};
 const e=buildTorayTierSource(raw,{tier:'economical',basis,secondaryPlyIds:['BASE']});
 const p=buildTorayTierSource(raw,{tier:'premium',basis});
 const pro=buildTorayTierSource(raw,{tier:'pro',basis,highModulusPlyIds:['AXIAL']});
 assert.deepEqual(raw,before);
 assert.deepEqual(e.plyBook.plies.map(x=>x.materialId),['T300','T700S','T700S']);
 assert.deepEqual(p.plyBook.plies.map(x=>x.materialId),['T700S','T800H','T800H']);
 assert.deepEqual(pro.plyBook.plies.map(x=>x.materialId),['T700S','M40J','T800H']);
 assert.equal(pro.plyBook.plies[1].orientationDeg,0);
 assert.equal(pro.plyBook.plies[0].quantity,2);
 assert.equal(pro.materialCards.M40J.E1MPa,226000);
 assert.equal(pro.materialCards.M40J.resinSystem,null);
 assert.ok(Math.abs(deriveCandidatePly('T700S',basis).thicknessMm-.15064102564102566)<1e-12);
 assert.deepEqual(pro.patchAreas,{});
 assert.equal(pro.bom.items[0].massG,null);
 const d=createDefinition(pro);assert.equal(d.cadSha256,raw.cadSha256);assert.equal(d.productionAuthorized,false);assert.equal(d.releaseAuthorized,false);
 const changed=buildTorayTierSource({...raw,cadSha256:'b'.repeat(64)},{tier:'premium',basis});
 assert.ok(compareDefinitions(createDefinition(p),createDefinition(changed)).invalidates.includes('FEA'));
 assert.notEqual((await sealDefinition(createDefinition(p))).sha256,(await sealDefinition(createDefinition(pro))).sha256);
});
test('tier selection rejects stale or missing geometry, wrong ply revision and unsupported substitutions',async()=>{
 const {buildTorayTierSource}=await import('./engineering-thread-variants.mjs');
 const raw=source();raw.plyBook.revision='Rev-1 Issue A';raw.plyBook.plies=[{...raw.plyBook.plies[0],id:'BASE',materialId:'UD-T700S'},{...raw.plyBook.plies[1],id:'AXIAL',materialId:'UD-T800S'}];
 const basis={fawGm2:150,resinMassFraction:.35,matrixDensityGcm3:1.2};
 assert.throws(()=>buildTorayTierSource({...raw,cadSha256:null},{tier:'premium',basis}),/STEP/);
 assert.throws(()=>buildTorayTierSource({...raw,plyBook:{...raw.plyBook,revision:'Rev-0.1'}},{tier:'premium',basis}),/Rev-1/);
 assert.throws(()=>buildTorayTierSource(raw,{tier:'pro',basis,highModulusPlyIds:['BASE']}),/axial/);
 assert.throws(()=>buildTorayTierSource(raw,{tier:'economical',basis,secondaryPlyIds:['missing']}),/Unknown/);
 assert.throws(()=>buildTorayTierSource(raw,{tier:'premium',basis,secondaryPlyIds:['BASE']}),/tier/);
 assert.throws(()=>buildTorayTierSource(raw,{tier:'premium',basis:{...basis,resinMassFraction:1}}));
 const woven={...raw,plyBook:{...raw.plyBook,plies:[...raw.plyBook.plies,{...raw.plyBook.plies[1],id:'WOV',patchId:'BB',materialId:'WOV-T800S-TW200'}]}};
 const d=buildTorayTierSource(woven,{tier:'premium',basis});assert.equal(d.plyBook.plies.at(-1).materialId,'WOV-T800S-TW200');assert.equal(createDefinition(d).materials['WOV-T800S-TW200'].elastic,null);
});
