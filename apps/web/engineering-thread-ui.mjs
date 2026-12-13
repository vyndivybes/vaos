import {mountReview,productionReview} from './engineering-thread-review.mjs';
import {THREAD_KEY,createDefinition,sealDefinition,verifyDefinition,patchInventory,patchSchedule,manufacturingProjection,compareDefinitions,checkThreadSnapshot} from './engineering-thread.mjs';
import {initPrepregControls} from './engineering-thread-prepreg-ui.mjs';
import {runDesignChangeScenario,projectWorkInstructions} from './engineering-thread-impact.mjs';
import {analyzeLaminate} from './factory-twin-clt-engine.mjs';
import {simulateCfrpCureCycle} from './factory-twin-cure-physics.mjs';
const by=(doc,id)=>doc.getElementById(id);
const number=el=>el&&el.value.trim()!==''?Number(el.value):null;
const format=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('en-IN',{maximumFractionDigits:4}):'—';
const store=()=>globalThis.sessionStorage;
async function loadStored(){const raw=store().getItem(THREAD_KEY);if(!raw)return null;if(raw.length>2_000_000)throw Error('Snapshot exceeds size limit');const packet=JSON.parse(raw);await verifyDefinition(packet);return packet;}
function saveFile(doc,packet){const url=URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='VYNDI_engineering_definition.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function initDesignThread(getSource,doc=document){
 const button=by(doc,'engineeringThreadPublish'),download=by(doc,'engineeringThreadDownload'),status=by(doc,'engineeringThreadStatus');
 if(!button||!download||!status)return;
 let current=null,publishRevision=0;
 const canonicalSource=()=>{
  const source=getSource();
  const cards=Object.fromEntries(Object.entries(source.materialCards||{}).map(([id,m])=>[id,{
   E1MPa:m?.E1,E2MPa:m?.E2,G12MPa:m?.G12,nu12:m?.v12,
   prepregArealMassGm2:m?.prepregArealMassGm2,resinSystem:m?.resinSystem,
   source:m?.provenance?.datasheetRef||m?.supplierCertificate||null
  }]));
  return {...source,materialCards:cards};
 };
 const prepreg=initPrepregControls(canonicalSource,{doc,onInvalidate:message=>{
  ++publishRevision;current=null;download.disabled=true;try{store().removeItem(THREAD_KEY);}catch{}
  status.textContent=message+' · previous session snapshot withdrawn.';
 }});
 button.addEventListener('click',async()=>{
  button.disabled=true;download.disabled=true;current=null;const epoch=++publishRevision;
  try{
   const source=prepreg.resolveSource();
   if(by(doc,'engineeringThreadScope')?.checked!==true)throw Error('Confirm geometry revision, ply revision and size scope first');
   const packet=await sealDefinition(createDefinition({...source,scopeConfirmed:true}));
   let previous=null;try{previous=await loadStored()}catch{}
   if(epoch!==publishRevision)throw Error('Design inputs changed during publication');
   const diff=previous?compareDefinitions(previous.definition,packet.definition):null;
   // Explicit publication in this tab only; no enterprise or network write.
   store().setItem(THREAD_KEY,JSON.stringify(packet));current=packet;download.disabled=false;
   status.textContent='DEVELOPMENT snapshot '+packet.definition.configurationId+' / '+packet.definition.revision+' · Ply '+packet.definition.plyRevision+' / '+packet.definition.size+' · '+packet.definition.plies.length+' source rows · SHA-256 '+packet.sha256.slice(0,16)+(diff?.changed?' · prior downstream results must be recomputed':'')+' · session-local, no release. Republish after edits.';
  }catch(e){status.textContent='HOLD — '+e.message+' · no new snapshot published.';}finally{button.disabled=false;}
 });
 download.addEventListener('click',()=>{if(current)saveFile(doc,current)});
}
export function initFactoryThread(doc=document){
 const root=by(doc,'engineeringThreadFactory');if(!root)return;
 const get=id=>root.querySelector('#'+id);
 const status=get('threadFactoryStatus'),select=get('threadPatch'),areaHost=get('threadAreas'),output=get('threadProjection'),clt=get('threadClt'),cure=get('threadCure'),run=get('threadRun'),input=get('threadImport'),load=get('threadLoad');
 let packet=null,d=null,areas=new Map(),revision=0,baseline=null,lastReceipt=null,sessionBound=false;
 const desOut=get('threadDesOutput'),desRun=get('threadDesRun'),receipt=get('threadReceiptDownload');
 let analysis=null,changes=0;
 const resetDes=()=>{changes++;if(desOut)desOut.textContent='No revision comparison calculated';lastReceipt=null;if(receipt)receipt.disabled=true;};
 const review=mountReview(root,()=>packet,resetDes);
 function resetResults(){analysis=null;resetDes();output.replaceChildren();clt.textContent='CLT not calculated';cure.textContent='Reference cure not calculated';const instructions=get('threadInstructions');if(instructions)instructions.textContent='Work instructions not calculated';}
 function disable(){run.disabled=!d;select.disabled=!d;}
 function clear(message){review.clear();sessionBound=false;packet=d=null;areas.clear();select.replaceChildren();areaHost.replaceChildren();resetResults();status.textContent=message;disable();}
 function displayDefinition(){
  const inventory=patchInventory(d);areas.clear();select.replaceChildren();areaHost.replaceChildren();resetResults();
  for(const p of inventory){
   const op=doc.createElement('option');op.value=p.key;op.textContent=p.patchId+' / '+p.side+' · '+p.plyCount+' plies · '+format(p.thicknessMm)+' mm';select.append(op);
   const label=doc.createElement('label');label.textContent=p.patchId+' / '+p.side+' area per ply (mm²) ';
   const field=doc.createElement('input');field.type='number';field.min='0';field.step='any';field.placeholder='Required';field.setAttribute('aria-label',p.key+' area mm²');
   label.append(field);areaHost.append(label);areas.set(p.key,field);
  }
  status.textContent=d.configurationId+' / '+d.revision+' · Ply '+d.plyRevision+' / '+d.size+' · SHA '+packet.sha256.slice(0,16)+' · '+(d.cadSha256?'declared CAD hash present':'CAD hash missing')+' · development snapshot, not live or released.';
  disable();
 }
 async function accept(candidate,epoch,bound=false){const verified=await verifyDefinition(candidate);if(epoch!==revision)return;packet=candidate;d=verified;sessionBound=bound;review.clear();displayDefinition();}
 load.addEventListener('click',async()=>{const epoch=++revision;clear('Loading session-local DesignStudio snapshot…');try{const p=await loadStored();if(!p)throw Error('Publish from DesignStudio or import a snapshot first');await accept(p,epoch,true);}catch(e){if(epoch===revision)clear('HOLD — '+e.message);}});
 input.addEventListener('change',async()=>{const epoch=++revision;clear('Inspecting snapshot…');const file=input.files?.[0];try{if(!file||file.size>2_000_000)throw Error('Select a snapshot JSON up to 2 MB');await accept(JSON.parse(await file.text()),epoch);}catch(e){if(epoch===revision)clear('HOLD — '+e.message);}});
 // Storage events can invalidate an admitted snapshot, never silently replace it.
 const invalidate=e=>{if(e.key===THREAD_KEY&&d){++revision;clear('Snapshot changed in DesignStudio — explicitly reload.');}};
 globalThis.addEventListener?.('storage',invalidate);
 for(const id of ['threadStarts','threadWaste','threadMinutes','threadPrice','threadPatch','threadNx','threadNy','threadNxy','threadMx','threadMy','threadMxy','threadReferenceCure'])get(id)?.addEventListener('input',resetResults);
 areaHost.addEventListener('input',resetResults);
 run.addEventListener('click',async()=>{
  if(!d)return;
  // Never use a stale session snapshot after a design publication.
  const epoch=revision;
  try{if(!checkThreadSnapshot(store().getItem(THREAD_KEY),packet,sessionBound)){clear('HOLD — session snapshot changed or withdrawn. Explicitly reload.');return;}}catch{clear('HOLD — session snapshot unavailable.');return;}
  if(epoch!==revision)return;
  resetResults();
  const inv=patchInventory(d).find(p=>p.key===select.value);
  const m=manufacturingProjection(d,{areasMm2:Object.fromEntries([...areas].map(([k,v])=>[k,number(v)])),starts:number(get('threadStarts')),trimWastePct:number(get('threadWaste')),minutesPerPly:number(get('threadMinutes')),pricePerKg:number(get('threadPrice'))});
  const instructions=projectWorkInstructions(d);
  get('threadInstructions').textContent=instructions.status+' · '+instructions.rows.length+' patch-side instruction rows · '+instructions.rows.filter(r=>r.missing.length).length+' incomplete. No operator release.';
  const metrics=[['Recorded physical plies',m.physicalPlyCount],['Net cured laminate estimate (g)',m.netCuredMassG],['Gross prepreg / design (kg)',m.grossPrepregKg],['Monthly prepreg (kg)',m.monthlyPrepregKg],['Known complete component BOM mass (g)',m.bomMassG],['Scenario layup labour (h)',m.labourHours],['Scenario monthly material cost (INR)',m.monthlyMaterialCostInr],['Missing net-mass rows',m.gaps.netRows],['Missing prepreg-mass rows',m.gaps.grossRows]];
  for(const [label,value] of metrics){const row=doc.createElement('p'),b=doc.createElement('strong');b.textContent=format(value);row.append(label+' · ',b);output.append(row);}
  if(m.materialDemandKgPerUnit)for(const [id,kg] of Object.entries(m.materialDemandKgPerUnit)){const p=doc.createElement('p');p.textContent=id+' · '+format(kg)+' kg gross/design';output.append(p);}
  if(!inv)return;
  const schedule=patchSchedule(d,inv.patchId,inv.side);
  if(schedule.status==='HOLD'){clt.textContent='HOLD — '+schedule.reason;return;}
  const loads=Object.fromEntries(['Nx','Ny','Nxy','Mx','My','Mxy'].map(k=>[k,number(get('thread'+k))]));
  if(Object.values(loads).every(x=>typeof x==='number'&&Number.isFinite(x))){
   try{const r=analyzeLaminate({units:{length:'mm',stress:'Pa'},plies:schedule.plies.map(p=>({...p.material,angleDeg:p.angleDeg,thickness:p.thicknessMm})),loads});const a=r.abd||r;analysis={patch:inv.key,loads,result:r,status:"ANALYTICAL_DEVELOPMENT"};clt.textContent='ANALYTICAL DEVELOPMENT CLT · '+inv.patchId+' / '+inv.side+' · '+format(schedule.thicknessMm)+' mm\nA (N/m):\n'+a.A.map(row=>row.map(v=>v.toExponential(4)).join(' ')).join('\n')+'\nD (N·m):\n'+a.D.map(row=>row.map(v=>v.toExponential(4)).join(' ')).join('\n')+'\nNo strength or physical validation claim.';}catch(e){clt.textContent='HOLD — '+e.message;}
  }else clt.textContent='HOLD — enter all six explicit SI load resultants.';
  if(get('threadReferenceCure').checked){const r=simulateCfrpCureCycle({layupThicknessMm:schedule.thicknessMm});if(analysis)analysis.referenceCure=r;cure.textContent=r.status==='SCENARIO'?'Reference epoxy only · '+format(schedule.thicknessMm)+' mm · '+r.totalCycleMinutes+' min · predicted degree of cure '+r.finalDegreeOfCurePercent+'% · not the selected resin recipe, not machine control.':'HOLD — '+r.reason;}
 });
 get('threadBaselineImport')?.addEventListener('change',async e=>{baseline=null;resetDes();const f=e.target.files?.[0];try{if(!f||f.size>2_000_000)throw Error('Baseline JSON up to 2 MB required');const p=JSON.parse(await f.text());await verifyDefinition(p);if(e.target.files?.[0]!==f)return;baseline=p;desOut.textContent='Baseline admitted: '+p.definition.revision+' / '+p.definition.plyRevision+' · SHA '+p.sha256.slice(0,16);}catch(err){desOut.textContent='HOLD — '+err.message;}});
 for(const id of ['threadDesComponent','threadDesScope','threadDesSeed'])get(id)?.addEventListener('input',resetDes);
 function fresh(){
  try{return packet&&checkThreadSnapshot(store().getItem(THREAD_KEY),packet,sessionBound);}
  catch{return false;}
 }
 desRun?.addEventListener('click',async()=>{
  resetDes();
  if(!baseline||!packet){desOut.textContent='HOLD — admit both baseline and candidate snapshots.';return;}
  const current=packet,prior=baseline,epoch=changes;
  desRun.disabled=true;
  try{
   const [a,b]=await Promise.all([verifyDefinition(prior),verifyDefinition(current)]);
   if(epoch!==changes||packet!==current||baseline!==prior)return;
   if(!fresh()){clear('HOLD — session snapshot changed or withdrawn.');return;}
   const cad=review.read();
   const inputs={component:get('threadDesComponent').value,scopeConfirmed:get('threadDesScope').checked,
    grossStarts:number(get('threadStarts')),minutesPerPly:number(get('threadMinutes')),seed:number(get('threadDesSeed'))};
   const result=runDesignChangeScenario(a,b,inputs);
   if(result.status!=='SCENARIO')throw Error(result.reason);
   const assumptions={areasMm2:Object.fromEntries([...areas].map(([k,v])=>[k,number(v)])),
    starts:inputs.grossStarts,trimWastePct:number(get('threadWaste')),minutesPerPly:inputs.minutesPerPly,pricePerKg:number(get('threadPrice'))};
   const manufacturing=manufacturingProjection(b,assumptions);
   const plan=productionReview(result,manufacturing);
   const [resource,minutes]=result.candidate.busiest;
   desOut.textContent=[
    'SCENARIO · '+result.stage+' '+format(result.baselineLayupMinutes)+' → '+format(result.candidateLayupMinutes)+' min',
    plan.basis.replaceAll('_',' ')+' · '+plan.grossStarts+' gross starts · saleable bicycles '+result.baseline.completedSaleableBicycles+' → '+plan.completed+' · target '+plan.acceptedTargetMonthly+' · shortfall '+plan.shortfall,
    'Most busy equipment '+resource+' ('+format(minutes)+' min) · pending transfers '+result.candidate.transportPendingEnd,
    'Component material per saleable bicycle (INR) '+format(plan.componentMaterialInrPerSaleable),
    'CAD '+cad.status+' · CLT '+(analysis?'calculated':'not calculated')+' · simulated genealogy only · release HOLD'
   ].join(' · ');
   lastReceipt={schema:'VAOS_ENGINEERING_IMPACT_REVIEW_V1',source:'DEVELOPMENT_SCENARIO',
    generatedAt:new Date().toISOString(),baselineSha256:prior.sha256,candidateSha256:current.sha256,
    declaredCadSha256:b.cadSha256,cad,analysis,inputs,assumptions,planning:plan,des:result,
    instructions:projectWorkInstructions(b),manufacturing,productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false};
   receipt.disabled=false;
  }catch(err){desOut.textContent='HOLD — '+err.message;}
  finally{desRun.disabled=false;}
 });
 receipt?.addEventListener('click',()=>{
  if(!lastReceipt)return;
  if(!fresh()){clear('HOLD — session snapshot changed or withdrawn.');return;}
  const url=URL.createObjectURL(new Blob([JSON.stringify(lastReceipt,null,2)],{type:'application/json'}));
  const a=doc.createElement('a');a.href=url;a.download='VYNDI_engineering_impact_review.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 clear('No snapshot admitted. Publish in DesignStudio, then load here or import the exported JSON.');
 return ()=>{review.clear();resetDes();++revision;packet=d=baseline=lastReceipt=null;globalThis.removeEventListener?.('storage',invalidate);};
}

export function mountV8EngineeringThread(host){
 host.innerHTML=`<section id="engineeringThreadFactory" class="panel" aria-labelledby="thread-heading">
 <h3 id="thread-heading">DesignStudio → Product &amp; Factory digital thread</h3>
 <p>Explicit immutable development snapshot. No physical release, automatic source write, approved resin, or machine-control authority.</p>
 <div class="row"><button id="threadLoad" type="button">Load DesignStudio snapshot from this V8 tab</button> <label>Import snapshot JSON <input id="threadImport" type="file" accept=".json"></label></div>
 <p id="threadFactoryStatus" role="status"></p>
 <label>Patch / side <select id="threadPatch"></select></label>
 <details><summary>Explicit geometry areas and manufacturing assumptions</summary>
 <p>Enter area of each physical ply on each side; reference patch areas are deliberately not assumed to be per-side or individual cut areas. Estimates require uniform area within each patch side.</p>
 <div id="threadAreas" class="grid2"></div>
 <div class="row"><label>Gross starts <input id="threadStarts" type="number" min="1" placeholder="Required"></label><label>Trim allowance % <input id="threadWaste" type="number" min="0" max="100" placeholder="Required"></label><label>Labour min / physical ply <input id="threadMinutes" type="number" min="0" step="any" placeholder="Required"></label><label>Prepreg INR/kg (blended scenario) <input id="threadPrice" type="number" min="0" step="any" placeholder="Required"></label></div></details>
 <details><summary>CLT load resultants (SI)</summary><p>Enter every component explicitly. N resultants N/m; M resultants N·m/m.</p><div class="row"><label>Nx <input id="threadNx" type="number" step="any" placeholder="Required"></label><label>Ny <input id="threadNy" type="number" step="any" placeholder="Required"></label><label>Nxy <input id="threadNxy" type="number" step="any" placeholder="Required"></label><label>Mx <input id="threadMx" type="number" step="any" placeholder="Required"></label><label>My <input id="threadMy" type="number" step="any" placeholder="Required"></label><label>Mxy <input id="threadMxy" type="number" step="any" placeholder="Required"></label></div></details>
 <label><input id="threadReferenceCure" type="checkbox"> Run reference epoxy cure scenario using selected laminate thickness (not actual resin)</label>
 <button id="threadRun" type="button" disabled>Calculate development engineering impact</button>
 <div id="threadProjection" aria-live="polite"></div><pre id="threadClt" style="white-space:pre-wrap"></pre><p id="threadCure" role="status"></p><p id="threadInstructions" role="status">Work instruction completeness not checked.</p><details><summary>Revision change → DES / engineering review</summary><p>Compare two snapshots of the same component and size. The original 8-hour, 22-day, 75% reference scenario is retained; only the selected layup stage duration is changed using explicit minutes per changed physical ply.</p><label>Baseline snapshot JSON <input id="threadBaselineImport" type="file" accept=".json"></label><label>Component <select id="threadDesComponent"><option value="">Select component</option><option value="FRAME">Frame</option><option value="FORK">Fork</option></select></label><label><input id="threadDesScope" type="checkbox"> Both snapshots cover exactly this one component (not a mixed frameset).</label><label>Deterministic seed <input id="threadDesSeed" type="number" min="0" max="4294967295" value="912345"></label><button id="threadDesRun" type="button">Compare with existing DES engine</button><p id="threadDesOutput" role="status"></p><button id="threadReceiptDownload" type="button" disabled>Download review packet for JARVIS / engineering / finance</button></details>
 </section>`;
 return initFactoryThread(host.ownerDocument);
}
