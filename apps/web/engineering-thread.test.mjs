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

test('prepreg geometry derives CPT and density from explicit FAW, resin fraction and constituent densities',async()=>{
 const {derivePrepreg}=await import('./engineering-thread-prepreg.mjs');
 const x=derivePrepreg({fawGm2:150,resinMassPct:35,fiberDensityGcm3:1.8,resinDensityGcm3:1.2});
 assert.ok(Math.abs(x.curedPlyThicknessMm-0.15064102564102566)<1e-12);
 assert.ok(Math.abs(x.prepregArealMassGm2-230.76923076923077)<1e-9);
 assert.ok(Math.abs(x.densityGcm3-1.531914893617021)<1e-12);
 assert.equal(derivePrepreg({fawGm2:150}).curedPlyThicknessMm,null);
 assert.equal(derivePrepreg({fawGm2:150,resinMassPct:100,fiberDensityGcm3:1.8,resinDensityGcm3:1.2}).curedPlyThicknessMm,null);
});
test('three editable tier snapshots preserve source rows, explicit assignments and CAD hash; no silent woven substitution',async()=>{
 const {buildPrepregVariant}=await import('./engineering-thread-prepreg.mjs');
 const s=source(),cards={T700S:{E1GPa:134,E2GPa:16,G12GPa:4.5,nu12:.26,fawGm2:150,resinMassPct:35,fiberDensityGcm3:1.8,resinDensityGcm3:1.2,source:'test reference'},T800H:{E1GPa:168,E2GPa:10,G12GPa:5,nu12:.3,curedPlyThicknessMm:.12,source:'test reference'}};
 const a=buildPrepregVariant(s,{tier:'economical',cards,assignments:{P1:'T700S',P2:'T700S'}});
 const b=buildPrepregVariant(s,{tier:'premium',cards,assignments:{P1:'T700S',P2:'T800H'}});
 assert.notEqual(a.configurationId,b.configurationId);
 assert.equal(a.cadSha256,s.cadSha256);assert.equal(b.plyBook.plies[1].orientationDeg,s.plyBook.plies[1].orientationDeg);
 assert.equal(a.plyBook.plies[0].quantity,s.plyBook.plies[0].quantity);
 assert.equal(b.plyBook.plies[1].materialId,'T800H');assert.equal(s.plyBook.plies[1].materialId,'UD');
 assert.throws(()=>buildPrepregVariant(s,{tier:'pro',cards,assignments:{P1:'T700S'}}),/explicit/i);
 const w=source();w.plyBook.plies[0].materialId='WOV-T800S';assert.throws(()=>buildPrepregVariant(w,{tier:'premium',cards,assignments:{P1:'T800H',P2:'T700S'}}),/woven/i);
 assert.throws(()=>buildPrepregVariant(s,{tier:'economical',cards,assignments:{P1:'T800H',P2:'T700S'}}),/tier/i);
 const replaced={...s,cadSha256:'b'.repeat(64)};assert.notEqual(buildPrepregVariant(replaced,{tier:'economical',cards,assignments:{P1:'T700S',P2:'T700S'}}).cadSha256,a.cadSha256);
});
test('new material attachment invalidates numerical card until independently transcribed; bad JSON is rejected',async()=>{
 const {validatePrepregCards,replaceDatasheet}=await import('./engineering-thread-prepreg.mjs');
 const x=replaceDatasheet({E1GPa:134,source:'old'},'new.pdf','f'.repeat(64));
 assert.equal(x.E1GPa,null);assert.equal(x.datasheetSha256,'f'.repeat(64));
 assert.throws(()=>validatePrepregCards({schema:'VAOS_PREPREG_CARDS_V1',cards:{T700S:{E1GPa:'134'}}}));
 assert.throws(()=>validatePrepregCards({schema:'VAOS_PREPREG_CARDS_V1',cards:{T700S:{E1GPa:-1}}}));
});

test('reference bundle verifies actual STEP bytes and material cards before browser admission',async()=>{
 const {admitReferenceBundle}=await import('./engineering-thread-prepreg.mjs');
 const bytes=new TextEncoder().encode('ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;\n');
 const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const b={schema:'VAOS_ENGINEERING_INPUT_BUNDLE_V1',cad:{filename:'model.step',sha256:sha,contentBase64:btoa(String.fromCharCode(...bytes))},materialCards:{schema:'VAOS_PREPREG_CARDS_V1',cards:{T700S:{E1GPa:134,source:'reference'}}}};
 const x=await admitReferenceBundle(b);assert.equal(x.sha256,sha);assert.deepEqual(x.bytes,bytes);assert.equal(x.cards.T700S.E1GPa,134);
 await assert.rejects(admitReferenceBundle({...b,cad:{...b.cad,sha256:'0'.repeat(64)}}),/hash/i);
 await assert.rejects(admitReferenceBundle({...b,cad:{...b.cad,filename:'test.exe'}}),/STEP/i);
});
test('live input invalidation rejects withdrawn session snapshots, while standalone imports remain explicit',async()=>{
 const {checkThreadSnapshot}=await import('./engineering-thread.mjs');
 const p=await sealDefinition(createDefinition(source()));
 assert.equal(checkThreadSnapshot(null,p,true),false);
 assert.equal(checkThreadSnapshot(null,p,false),true);
 assert.equal(checkThreadSnapshot('{',p,false),false);
 assert.equal(checkThreadSnapshot(JSON.stringify({...p,sha256:'b'.repeat(64)}),p,false),false);
 assert.equal(checkThreadSnapshot(JSON.stringify(p),p,true),true);
});

test('reference source sheets remain incomplete source evidence without inventing side, order or stack',async()=>{
 const {validateReferencePlySheet}=await import('./engineering-thread-prepreg.mjs');
 const sheet={source:'Rev-1 source extract',revision:'Rev-1 Issue A',sha256:'a'.repeat(64),rows:[{id:'M-DT-P2',size:'M',patchId:'DT',materialId:'UD-T800S',orientationDeg:0,thicknessMm:.229,quantity:1,sourceSide:'Center',sourceSurface:'IML',sourceStatus:'Defined'}]};
 const x=validateReferencePlySheet(sheet);assert.equal(x.rows[0].sourceSide,'Center');assert.equal(x.rows[0].layupOrder,undefined);assert.equal(x.productionAuthorized,false);
 assert.throws(()=>validateReferencePlySheet({...sheet,rows:[sheet.rows[0],sheet.rows[0]]}),/duplicate/i);
 assert.throws(()=>validateReferencePlySheet({...sheet,rows:[{...sheet.rows[0],thicknessMm:'0.229'}]}));
});

test('development variants require current CAD and Rev-1, preserve source topology and clear stale BOM mass',async()=>{
 const {buildPrepregVariant}=await import('./engineering-thread-prepreg.mjs');
 const s=source();s.plyBook.revision='Rev-1 Issue A';s.plyBook.plies[1].materialId='UD-T800S';s.bom.items[0].massG=900;
 const cards={T700S:{curedPlyThicknessMm:.15,source:'test reference'},M40J:{curedPlyThicknessMm:.12,source:'test reference'}};
 const opts={tier:'pro',cards,assignments:{P1:'T700S',P2:'M40J'}};
 assert.throws(()=>buildPrepregVariant({...s,cadSha256:null},opts),/STEP/i);
 assert.throws(()=>buildPrepregVariant({...s,plyBook:{...s.plyBook,revision:'Rev-0'}},opts),/Rev-1/i);
 assert.throws(()=>buildPrepregVariant(s,{...opts,assignments:{P1:'M40J',P2:'M40J'}}),/axial/i);
 assert.throws(()=>buildPrepregVariant(s,{...opts,assignments:{...opts.assignments,UNKNOWN:'T700S'}}),/unknown/i);
 const v=buildPrepregVariant(s,opts);
 assert.equal(v.bom.items[0].massG,null);assert.equal(s.bom.items[0].massG,900);
 assert.equal(v.plyBook.plies[1].layupOrder,s.plyBook.plies[1].layupOrder);
 assert.equal(v.releaseAuthorized,false);
});

test('pro development classification requires an explicitly selected M40J axial T800 ply',async()=>{
 const {buildPrepregVariant}=await import('./engineering-thread-prepreg.mjs');
 const s=source();s.plyBook.revision='Rev-1 Issue A';s.plyBook.plies[1].materialId='UD-T800S';
 const cards={T700S:{curedPlyThicknessMm:.15,source:'test reference'},M40J:{curedPlyThicknessMm:.12,source:'test reference'}};
 assert.throws(()=>buildPrepregVariant(s,{tier:'pro',cards,assignments:{P1:'T700S',P2:'T700S'}}),/M40J/i);
 const pro=buildPrepregVariant(s,{tier:'pro',cards,assignments:{P1:'T700S',P2:'M40J'}});
 assert.equal(pro.plyBook.plies[1].materialId,'M40J');
 assert.equal(pro.productionAuthorized,false);
});
test('variant cannot silently overwrite a retained source material card sharing its grade identity',async()=>{
 const {buildPrepregVariant}=await import('./engineering-thread-prepreg.mjs');
 const s=source();s.plyBook.plies[0].materialId='T700S';s.materialCards.T700S={...mat,source:'original material'};
 const cards={T700S:{curedPlyThicknessMm:.15,source:'replacement material'}};
 assert.throws(()=>buildPrepregVariant(s,{tier:'economical',cards,assignments:{P1:'SOURCE',P2:'T700S'}}),/source material/i);
 assert.equal(s.materialCards.T700S.source,'original material');
});

import {identifyCad,diagnosticStep,productionReview,lookupSerial} from './engineering-thread-review.mjs';
test('candidate CAD requires exact bytes, bounded size and a declared digest',async()=>{
 const blob=new Blob(['abc']);
 const sha='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
 assert.deepEqual(await identifyCad(blob,sha),{status:'MATCHED_BYTES',sha256:sha,bytes:3,geometryApproved:false});
 await assert.rejects(identifyCad(blob,'0'.repeat(64)),/differs/);
 await assert.rejects(identifyCad(blob,null),/no CAD/);
 await assert.rejects(identifyCad({size:201*1024*1024},sha),/200 MiB/);
 const manifest=JSON.parse(readFileSync(new URL('../../digital-thread/reviews/r56-v29/V29_configuration_manifest.json',import.meta.url)));
 assert.equal(manifest.files.find(f=>f.name.endsWith('.step')).sha256,diagnosticStep);
});
test('paired DES runs preserve serial genealogy, planning limits and component material cost',async()=>{
 const {runDesignChangeScenario}=await import('./engineering-thread-impact.mjs');
 const s=source();s.materialCards.UD.prepregArealMassGm2=200;
 const baseline=createDefinition(s);
 s.revision=s.plyBook.revision='R2';s.plyBook.plies[0].quantity=3;
 const candidate=createDefinition(s);
 const des=runDesignChangeScenario(baseline,candidate,{grossStarts:316,minutesPerPly:2,component:'FRAME',scopeConfirmed:true,seed:912345});
 const m=manufacturingProjection(candidate,{areasMm2:{'DT:LEFT':40000,'DT:RIGHT':40000},starts:316,trimWastePct:10,pricePerKg:6000});
 const plan=productionReview(des,m);
 assert.equal(plan.basis,'BASELINE');assert.equal(plan.grossStartCeiling,330);
 assert.equal(plan.acceptedTargetMonthly,300);assert.equal(plan.actualsVerified,false);
 assert.ok(plan.completed>0&&m.monthlyMaterialCostInr>0);
 assert.equal(plan.componentMaterialInrPerSaleable,m.monthlyMaterialCostInr/plan.completed);
 assert.equal(des.candidate.finishedGenealogy.length,plan.completed);
 assert.equal(new Set(des.candidate.finishedGenealogy.map(g=>g.serial)).size,plan.completed);
 assert.ok(des.candidate.finishedGenealogy.every(g=>g.components.length===2));
 assert.ok(des.candidate.busiest[1]>0);
 assert.throws(()=>productionReview({...des,targetSaleable:316},m),/planning/);
 des.candidate.grossStarts=des.baseline.grossStarts=350;
 assert.equal(productionReview(des,{}).basis,'EXPERIMENT_ABOVE_CEILING');
 assert.equal(productionReview(des,{}).componentMaterialInrPerSaleable,null);
});
test('serial comparison never admits scenario, partial, missing or unrelated receipts',async()=>{
 const frame={serial:'FRAME-1',lotId:'LOT-1',sourceReceipt:'test-only',sourceMode:'VERIFIED_LIVE',stage:'Inspection'};
 const packet={status:'SOURCE_RECORD',authority:'VYNDI_OS',truncated:false,frames:[frame]};
 assert.match(await lookupSerial(frame.serial,async q=>{assert.equal(q.mode,'VERIFIED_LIVE');return packet;}),/LOT-1/);
 for(const patch of [{frames:[]},{frames:[{...frame,serial:'FRAME-2'}]},{truncated:true},{status:'SCENARIO'},{frames:[{...frame,sourceReceipt:null}]}]){
  await assert.rejects(lookupSerial(frame.serial,async()=>({...packet,...patch})));
 }
});
