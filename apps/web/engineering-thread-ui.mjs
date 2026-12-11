import {THREAD_KEY,createDefinition,sealDefinition,verifyDefinition,patchInventory,patchSchedule,manufacturingProjection,compareDefinitions} from './engineering-thread.mjs';
import {runDesignChangeScenario,projectWorkInstructions} from './engineering-thread-impact.mjs';
import {buildTorayTierSource} from './engineering-thread-variants.mjs';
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
 let current=null,epoch=0;
 const tier=by(doc,'engineeringTorayTier'),step=by(doc,'stepFile');
 const ids=id=>(by(doc,id)?.value||'').split(/[\n,]+/).map(x=>x.trim()).filter(Boolean);
 const invalidate=()=>{epoch++;current=null;download.disabled=true;try{store().removeItem(THREAD_KEY)}catch{};const scope=by(doc,'engineeringThreadScope');if(scope)scope.checked=false;status.textContent='Definition changed — previous snapshot invalidated. Confirm current geometry and ply scope, then publish again.';};
 for(const id of ['engineeringTorayTier','engineeringTorayFaw','engineeringTorayRc','engineeringTorayDensity','engineeringToraySecondary','engineeringTorayHighModulus','stepFile','authorityRevision'])by(doc,id)?.addEventListener('change',invalidate);
 button.addEventListener('click',async()=>{
  button.disabled=true;download.disabled=true;current=null;
  try{
   const selectedEpoch=epoch,source=getSource();
   if(tier?.value&&tier.value!=='original'&&step?.files?.[0]){
    const file=step.files[0],buf=await file.arrayBuffer();
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),b=>b.toString(16).padStart(2,'0')).join('');
    if(selectedEpoch!==epoch||source.cadSha256!==hash||getSource().cadSha256!==hash)throw Error('Loaded STEP revision is not current; finish geometry import first');
   }
   if(by(doc,'engineeringThreadScope')?.checked!==true)throw Error('Confirm geometry revision, ply revision and size scope first');
   const cards=Object.fromEntries(Object.entries(source.materialCards||{}).map(([id,m])=>[id,{
    // The VAEA integrated engineering suite explicitly declares MPa and mm.
    E1MPa:m?.E1,E2MPa:m?.E2,G12MPa:m?.G12,nu12:m?.v12,
    prepregArealMassGm2:m?.prepregArealMassGm2,resinSystem:m?.resinSystem,
    source:m?.provenance?.datasheetRef||m?.supplierCertificate||null
   }]));
   const base={...source,scopeConfirmed:true,materialCards:cards};
   const variant=tier?.value&&tier.value!=='original'?buildTorayTierSource(base,{tier:tier.value,basis:{fawGm2:number(by(doc,'engineeringTorayFaw')),resinMassFraction:number(by(doc,'engineeringTorayRc'))/100,matrixDensityGcm3:number(by(doc,'engineeringTorayDensity'))},secondaryPlyIds:tier.value==='economical'?ids('engineeringToraySecondary'):[],highModulusPlyIds:tier.value==='pro'?ids('engineeringTorayHighModulus'):[]}):base;
   const packet=await sealDefinition(createDefinition(variant));
   if(epoch!==selectedEpoch||getSource().cadSha256!==source.cadSha256)throw Error('Geometry or variant changed during publication');
   let previous=null;try{previous=await loadStored()}catch{}
   const diff=previous?compareDefinitions(previous.definition,packet.definition):null;
   // Explicit publication in this tab only; no enterprise or network write.
   store().setItem(THREAD_KEY,JSON.stringify(packet));current=packet;download.disabled=false;
   status.textContent='DEVELOPMENT snapshot '+packet.definition.configurationId+' / '+packet.definition.revision+' · Ply '+packet.definition.plyRevision+' / '+packet.definition.size+' · '+packet.definition.plies.length+' source rows · SHA-256 '+packet.sha256.slice(0,16)+(diff?.changed?' · prior downstream results must be recomputed':'')+' · session-local, no release. Republish after edits.';
  }catch(e){status.textContent='HOLD — '+e.message+' · no new snapshot published.';}finally{button.disabled=false;}
 });
 download.addEventListener('click',()=>{if(current){if(current.definition.cadSha256!==getSource().cadSha256){invalidate();return;}saveFile(doc,current)}});
}
export function initFactoryThread(doc=document){
 const root=by(doc,'engineeringThreadFactory');if(!root)return;
 const get=id=>by(doc,id);
 const status=get('threadFactoryStatus'),select=get('threadPatch'),areaHost=get('threadAreas'),output=get('threadProjection'),clt=get('threadClt'),cure=get('threadCure'),run=get('threadRun'),input=get('threadImport'),load=get('threadLoad');
 let packet=null,d=null,areas=new Map(),revision=0,baseline=null,lastReceipt=null;
 const desOut=get('threadDesOutput'),desRun=get('threadDesRun'),receipt=get('threadReceiptDownload');
 const resetDes=()=>{if(desOut)desOut.textContent='No revision comparison calculated';lastReceipt=null;if(receipt)receipt.disabled=true;};
 function resetResults(){resetDes();output.replaceChildren();clt.textContent='CLT not calculated';cure.textContent='Reference cure not calculated';const instructions=get('threadInstructions');if(instructions)instructions.textContent='Work instructions not calculated';}
 function disable(){run.disabled=!d;select.disabled=!d;}
 function clear(message){packet=d=null;areas.clear();select.replaceChildren();areaHost.replaceChildren();resetResults();status.textContent=message;disable();}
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
 async function accept(candidate,epoch){const verified=await verifyDefinition(candidate);if(epoch!==revision)return;packet=candidate;d=verified;displayDefinition();}
 load.addEventListener('click',async()=>{const epoch=++revision;clear('Loading session-local DesignStudio snapshot…');try{const p=await loadStored();if(!p)throw Error('Publish from DesignStudio or import a snapshot first');await accept(p,epoch);}catch(e){if(epoch===revision)clear('HOLD — '+e.message);}});
 input.addEventListener('change',async()=>{const epoch=++revision;clear('Inspecting snapshot…');const file=input.files?.[0];try{if(!file||file.size>2_000_000)throw Error('Select a snapshot JSON up to 2 MB');await accept(JSON.parse(await file.text()),epoch);}catch(e){if(epoch===revision)clear('HOLD — '+e.message);}});
 // Storage events can invalidate an admitted snapshot, never silently replace it.
 globalThis.addEventListener?.('storage',e=>{if(e.key===THREAD_KEY&&d){++revision;clear('Snapshot changed in DesignStudio — explicitly reload.');}});
 for(const id of ['threadStarts','threadWaste','threadMinutes','threadPrice','threadPatch','threadNx','threadNy','threadNxy','threadMx','threadMy','threadMxy','threadReferenceCure'])get(id)?.addEventListener('input',resetResults);
 areaHost.addEventListener('input',resetResults);
 run.addEventListener('click',async()=>{
  if(!d)return;
  // Never use a stale session snapshot after a design publication.
  const epoch=revision;
  try{const raw=store().getItem(THREAD_KEY);if(raw&&JSON.parse(raw).sha256!==packet.sha256){clear('HOLD — session contains a different snapshot. Explicitly load it before computing.');return;}}catch{}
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
   try{const r=analyzeLaminate({units:{length:'mm',stress:'Pa'},plies:schedule.plies.map(p=>({...p.material,angleDeg:p.angleDeg,thickness:p.thicknessMm})),loads});const a=r.abd||r;clt.textContent='ANALYTICAL DEVELOPMENT CLT · '+inv.patchId+' / '+inv.side+' · '+format(schedule.thicknessMm)+' mm\nA (N/m):\n'+a.A.map(row=>row.map(v=>v.toExponential(4)).join(' ')).join('\n')+'\nD (N·m):\n'+a.D.map(row=>row.map(v=>v.toExponential(4)).join(' ')).join('\n')+'\nNo strength or physical validation claim.';}catch(e){clt.textContent='HOLD — '+e.message;}
  }else clt.textContent='HOLD — enter all six explicit SI load resultants.';
  if(get('threadReferenceCure').checked){const r=simulateCfrpCureCycle({layupThicknessMm:schedule.thicknessMm});cure.textContent=r.status==='SCENARIO'?'Reference epoxy only · '+format(schedule.thicknessMm)+' mm · '+r.totalCycleMinutes+' min · predicted degree of cure '+r.finalDegreeOfCurePercent+'% · not the selected resin recipe, not machine control.':'HOLD — '+r.reason;}
 });
 get('threadBaselineImport')?.addEventListener('change',async e=>{baseline=null;resetDes();const f=e.target.files?.[0];try{if(!f||f.size>2_000_000)throw Error('Baseline JSON up to 2 MB required');const p=JSON.parse(await f.text());await verifyDefinition(p);if(e.target.files?.[0]!==f)return;baseline=p;desOut.textContent='Baseline admitted: '+p.definition.revision+' / '+p.definition.plyRevision+' · SHA '+p.sha256.slice(0,16);}catch(err){desOut.textContent='HOLD — '+err.message;}});
 for(const id of ['threadDesComponent','threadDesScope','threadDesSeed'])get(id)?.addEventListener('input',resetDes);
 desRun?.addEventListener('click',async()=>{resetDes();if(!baseline||!packet){desOut.textContent='HOLD — admit both baseline and candidate snapshots.';return;}const current=packet,prior=baseline;desRun.disabled=true;try{const [a,b]=await Promise.all([verifyDefinition(prior),verifyDefinition(current)]);if(packet!==current||baseline!==prior)throw Error('Snapshot selection changed');const result=runDesignChangeScenario(a,b,{component:get('threadDesComponent').value,scopeConfirmed:get('threadDesScope').checked,grossStarts:number(get('threadStarts')),minutesPerPly:number(get('threadMinutes')),seed:number(get('threadDesSeed'))});if(result.status!=='SCENARIO'){desOut.textContent='HOLD — '+result.reason;return;}desOut.textContent='SCENARIO · '+result.stage+' '+format(result.baselineLayupMinutes)+' → '+format(result.candidateLayupMinutes)+' min · saleable bicycles '+result.baseline.completedSaleableBicycles+' → '+result.candidate.completedSaleableBicycles+' · target '+result.targetSaleable+' · '+result.shiftHours+'h × '+result.workingDays+' days · no physical prediction';lastReceipt={schema:'VAOS_ENGINEERING_IMPACT_REVIEW_V1',source:'DEVELOPMENT_SCENARIO',baselineSha256:prior.sha256,candidateSha256:current.sha256,des:result,instructions:projectWorkInstructions(b),manufacturing:manufacturingProjection(b,{areasMm2:Object.fromEntries([...areas].map(([k,v])=>[k,number(v)])),starts:number(get('threadStarts')),trimWastePct:number(get('threadWaste')),minutesPerPly:number(get('threadMinutes')),pricePerKg:number(get('threadPrice'))}),productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false};receipt.disabled=false;}catch(err){desOut.textContent='HOLD — '+err.message;}finally{desRun.disabled=false;}});
 receipt?.addEventListener('click',()=>{if(!lastReceipt)return;const url=URL.createObjectURL(new Blob([JSON.stringify(lastReceipt,null,2)],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='VYNDI_engineering_impact_review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 clear('No snapshot admitted. Publish in DesignStudio, then load here or import the exported JSON.');
}
