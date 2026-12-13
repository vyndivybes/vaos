import {REFERENCE_MOULDS,readFactoryPractice,writeFactoryPractice,requestMouldInspection} from './factory-tooling-practice.mjs';
import {replayFactoryTimeline} from './factory-command-v5-replay.mjs';
import {evaluateMaintenanceScenario} from './factory-command-v5-maintenance.mjs';
import {PROPOSED_EQUIPMENT} from './factory-twin-commissioning.mjs';
import {buildScenarioPassport} from './factory-command-v5-passport.mjs';
import {COMMAND_EQUIPMENT,getCommandFacility} from './factory-command-v5-facilities.mjs';
import {readReferenceFactorySample} from './factory-command-v5-simulation.mjs';
import {calculateReferenceSchedule} from './factory-schedule-engine.mjs';
export {calculateReferenceSchedule} from './factory-schedule-engine.mjs';

const FRAMES=[
 {serial:'DEMO-F001',order:'WO-101',model:'Road',lot:'PP-101',kit:'KIT-201',mould:'M-ROAD-R3',batch:'CURE-DEMO-01',stage:'curing',state:'In progress'},
 {serial:'DEMO-F002',order:'WO-102',model:'Road',lot:'PP-101',kit:'KIT-202',mould:'M-ROAD-R3',batch:'CURE-DEMO-01',stage:'quality',state:'QA hold'},
 {serial:'DEMO-F003',order:'WO-103',model:'Gravel',lot:'PP-102',kit:'KIT-203',mould:'M-GRAVEL-R2',batch:null,stage:'prepreg-laser',state:'Material review'},
 {serial:'DEMO-F004',order:'WO-104',model:'Road',lot:'PP-103',kit:'KIT-204',mould:'M-ROAD-R3',batch:'CURE-DEMO-02',stage:'dispatch',state:'Released in scenario'}
].map(Object.freeze);
const MATERIAL={
 'PP-101':{location:'Freezer A / Rack 2',days:21,outHours:3,maxOutHours:24,review:false},
 'PP-102':{location:'Quarantine / Shelf 1',days:-1,outHours:12,maxOutHours:24,review:true},
 'PP-103':{location:'Freezer A / Rack 4',days:38,outHours:2,maxOutHours:24,review:false}
};

const GUIDES={
 'prepreg-storage':'Review lot identity, expiry, and the recorded time out of storage before issuing material.',
 'prepreg-laser':'Check the work order, material lot and approved ply kit revision before handing off to preparation.',
 'jigs-moulds':'Match the mould and layup revision to the work order before staging the kit.',
 curing:'Confirm the batch ID and review the cycle record. Route missing or unexpected evidence to QA.',
 'frame-qa':'Inspect dressed frames (dimensional, surface, and NDT) before paint. Record a Frame QA release or place on NCR hold for rework or scrap.',
 'paint-booth':'Confirm the finish specification and frame ID before logging the completed handoff.',
 production:'Check the frame serial and component kit against the work order before recording assembly completion.',
 quality:'Review the applicable inspection and test evidence before recording a disposition.',
 dispatch:'Confirm the finished bicycle identity and reviewed release record before packing.'
};
const NEXT_QA={
 'QA hold':{next:'Rework',label:'Route to rework'},
 Rework:{next:'Retest',label:'Send to retest'},
 Retest:{next:'Released in scenario',label:'Record scenario release'},
 'Released in scenario':{next:'QA hold',label:'Put back on hold'}
};

export function evaluatePrepregLot(lot){
 if(!lot||typeof lot!=='object'||!Number.isFinite(lot.days)||!Number.isFinite(lot.outHours)||lot.outHours<0||
  !Number.isFinite(lot.maxOutHours)||lot.maxOutHours<=0||typeof lot.review!=='boolean'){
  return {status:'QUARANTINE',reason:'INVALID_LOT_DATA',releaseAllowed:false};
 }
 const maxOut=lot.maxOutHours;
 if(lot.days<0)return {status:'QUARANTINE',reason:'EXPIRED',releaseAllowed:false,maxOutHours:maxOut};
 if(lot.outHours>maxOut)return {status:'QUARANTINE',reason:'OUT_TIME_EXCEEDED',releaseAllowed:false,maxOutHours:maxOut};
 if(lot.review)return {status:'QUARANTINE',reason:'QA_REVIEW_HOLD',releaseAllowed:false,maxOutHours:maxOut};
 return {status:'AVAILABLE_IN_SCENARIO',reason:'OK',releaseAllowed:true,maxOutHours:maxOut};
}

function prepregLotRows(lot){
 const state=evaluatePrepregLot(lot);
 const reason={EXPIRED:'expired',OUT_TIME_EXCEEDED:'out-time exceeded',QA_REVIEW_HOLD:'QA review hold',INVALID_LOT_DATA:'lot data unavailable'};
 return [
  ['Location',lot?.location??'Unavailable'],
  ['Expiry from reference shift',Number.isFinite(lot?.days)?(lot.days<0?'Expired':lot.days+' days'):'Unavailable'],
  ['Recorded out-time',Number.isFinite(lot?.outHours)&&state.maxOutHours!==undefined?
   lot.outHours+' h / '+state.maxOutHours+' h limit':'Unavailable'],
  ['Disposition',state.releaseAllowed?'Available in scenario':'Quarantine ('+reason[state.reason]+')']
 ];
}

export function nextReferenceQA(current,evidence){
 const transition=Object.hasOwn(NEXT_QA,current)?NEXT_QA[current]:null;
 if(!transition||!evidence?.trim())return null;
 return transition.next;
}

export function resolveReferenceStation(raw,origin){
 const code=raw?.trim();
 if(Object.hasOwn(GUIDES,code))return code;
 try{
  const url=new URL(code);
  const id=url.searchParams.get('station');
  return url.origin===origin&&['/factory-command-v5','/factory-command-v5.html'].includes(url.pathname)&&
   Object.hasOwn(GUIDES,id)?id:null;
 }catch{return null}
}

export function resolveOperationsThreadRecord(data,expectedSerial){
 if(!data||typeof data!=='object'||!Array.isArray(data.frames)||data.frames.length!==1||data.truncated===true||typeof expectedSerial!=='string'||!expectedSerial.trim())return null;
 const frame=data.frames[0];
 if(!frame||frame.serial!==expectedSerial)return null;
 if(data.sourceMode==='VERIFIED_LIVE'&&data.authority==='VYNDI_OS'&&frame.sourceMode==='VERIFIED_LIVE'&&
  frame.physicalFactoryVerified===true&&typeof frame.sourceReceipt==='string'&&frame.sourceReceipt.trim().length>0){
  return {mode:'VERIFIED_LIVE',label:'Verified VYNDI OS record · Read-only',frame,sourceReceipt:frame.sourceReceipt};
 }
 if(data.sourceMode==='SCENARIO'&&data.authority==='VAOS_SCENARIO'&&frame.sourceMode==='SCENARIO'){
  return {mode:'SCENARIO',label:'Shared scenario record · Read-only',frame,sourceReceipt:null};
 }
 return null;
}


export function setupFactoryOperations(root,{focusWorkcell}){
 const $=id=>root.querySelector('#'+id);
 let records={};
 try{records=readFactoryPractice(localStorage);}catch{}
 const option=(select,value,label)=>select.add(new Option(label,value));
 function setupQR(input,status,selectCode){
  if(!globalThis.BarcodeDetector){
   input.disabled=true;
   status.textContent='QR image scanning is unavailable in this browser. Enter the code instead.';
   return;
  }
  input.onchange=async()=>{
   if(!input.files.length)return;
   let image;
   try{
    image=await createImageBitmap(input.files[0]);
    const codes=await new BarcodeDetector({formats:['qr_code']}).detect(image);
    if(codes[0])selectCode(codes[0].rawValue);
    else status.textContent='No QR code found. Try a clearer image or enter the code.';
   }catch{status.textContent='QR scanning is unavailable here. Enter the code instead.'}
   finally{image?.close();input.value=''}
  };
 }
 function rows(node,entries){
  node.replaceChildren(...entries.flatMap(([label,value])=>{
   const dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=label;dd.textContent=value;
   return [dt,dd];
  }));
 }
 const serial=$('ops-frame'),stage=$('ops-stage-filter'),board=$('ops-board');
 for(const frame of FRAMES)option(serial,frame.serial,frame.serial+' · '+frame.model);
 for(const id of new Set([...FRAMES.map(frame=>frame.stage),'finished']))option(stage,id,getCommandFacility(id).label);
 const current=()=>FRAMES.find(frame=>frame.serial===serial.value);
 const qaFor=frame=>records[frame.serial]?.qa??frame.state;
 const stageFor=frame=>frame.stage==='quality'&&qaFor(frame)==='Released in scenario'?'finished':frame.stage;
 const evidence=$('ops-evidence'),advance=$('ops-qa-advance'),qaStatus=$('ops-qa-status');
 const qaAttachment=$('ops-attachment'),attachment=$('ops-attachment-link');
 const step=$('ops-cycle'),play=$('ops-replay'),batch=$('ops-batch');
 let interval=null,readingEvidence=false;
 const stopReplay=()=>{clearInterval(interval);interval=null;play.textContent='Play cycle'};
 function renderCycle(){
  const available=Boolean(batch.value);
  step.disabled=play.disabled=!available;
  if(!available){$('ops-cycle-output').textContent='No cure batch is linked to this frame.';return}
  const sample=readReferenceFactorySample('CURE-01',Number(step.value),0);
  $('ops-cycle-output').textContent=sample.readings.cycleSeconds+' s · '+sample.phase+' · '+
   sample.readings.temperatureC+' °C · '+sample.readings.pressureBar+' bar · No alarm in sample';
 }
 function renderBoard(){
  board.replaceChildren(...FRAMES.filter(frame=>!stage.value||stageFor(frame)===stage.value).map(frame=>{
   const tr=document.createElement('tr');
   const td=document.createElement('td'),button=document.createElement('button');
   button.type='button';button.textContent=frame.serial;button.onclick=()=>{serial.value=frame.serial;renderSelection()};
   td.append(button);tr.append(td);
   for(const value of [frame.order,getCommandFacility(stageFor(frame)).label,qaFor(frame)]){
    const cell=document.createElement('td');cell.textContent=value;tr.append(cell);
   }
   return tr;
  }));
 }
 const passport=()=>{const frame=current();return buildScenarioPassport({frame,material:MATERIAL[frame.lot],record:records[frame.serial]});};
 function renderPassport(){
  const p=passport();
  $('ops-passport-status').textContent=p.status==='SCENARIO_DRAFT'?'SCENARIO DRAFT · All physical evidence remains unverified.':'HOLD · Invalid reference identity.';
  $('ops-passport-export').disabled=p.status!=='SCENARIO_DRAFT';
  if(p.status!=='SCENARIO_DRAFT'){
   $('ops-passport-summary').replaceChildren();$('ops-passport-gaps').replaceChildren();return;
  }
  rows($('ops-passport-summary'),[['Frame',p.identity.frameSerial],['Bicycle',p.identity.bicycleSerial??'Awaiting scenario release'],
   ['Material lot',p.material.prepregLot??'Missing'],['Cure batch',p.manufacturing.cureBatch??'Missing'],
   ['Practice quality state',p.quality.practiceState],['Verified release','Not verified'],
   ['Warranty / service','No verified records']]);
  $('ops-passport-gaps').replaceChildren(...p.gaps.map(gap=>{
   const li=document.createElement('li');li.textContent=gap;return li;
  }));
 }
 $('ops-passport-export').onclick=()=>{
  const p=passport();
  if(p.status!=='SCENARIO_DRAFT')return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='vaos-scenario-passport-'+p.identity.frameSerial+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const threadStatus=$('ops-thread-status'),threadSummary=$('ops-thread-summary');
 const recall=$('ops-thread-recall'),recallLot=$('ops-thread-recall-lot'),recallBatch=$('ops-thread-recall-batch');
 const recallStatus=$('ops-thread-recall-status'),recallResults=$('ops-thread-recall-results');
 let threadRequest,recallRequest,activeThreadMode='SCENARIO';
 const readThread=(kind,id,signal,mode='SCENARIO')=>{
  const query=new URLSearchParams({[kind]:id,mode});
  return fetch('/api/factory-digital-thread?'+query,{signal,cache:'no-store'});
 };
 async function renderRecall(kind,id){
  recallRequest?.abort();
  const request=new AbortController();
  recallRequest=request;
  const target=(kind==='lot'?'lot ':'cure batch ')+id;
  recallResults.replaceChildren();
  const modeLabel=activeThreadMode==='VERIFIED_LIVE'?'verified':'scenario';
  recallStatus.textContent='Looking up '+modeLabel+' frames for '+target+'…';
  try{
   const response=await readThread(kind,id,request.signal,activeThreadMode);
   if(request.signal.aborted)return;
   if(response.status===404){recallStatus.textContent='No matching '+modeLabel+' frames for '+target+'.';return}
   if(!response.ok)throw Error();
   const {data}=await response.json();
   if(request.signal.aborted)return;
   const field=kind==='lot'?'lotId':'cureBatch';
   const expectedAuth=activeThreadMode==='VERIFIED_LIVE'?'VYNDI_OS':'VAOS_SCENARIO';
   if(data?.sourceMode!==activeThreadMode||data.authority!==expectedAuth||
    typeof data.truncated!=='boolean'||!Array.isArray(data.frames)||
    !data.frames.every(frame=>frame?.sourceMode===activeThreadMode&&frame[field]===id&&typeof frame.serial==='string'))throw Error();
   const prefix=activeThreadMode==='VERIFIED_LIVE'?'Verified results':'Scenario results';
   recallStatus.textContent=data.truncated?
    prefix+' for '+target+' · Showing the first '+data.frames.length+' matching frames. More matches exist.':
    prefix+' for '+target+' · '+data.frames.length+(data.frames.length===1?' matching frame.':' matching frames.');
   recallResults.replaceChildren(...data.frames.map(frame=>{
    const item=document.createElement('li');
    item.textContent=frame.serial;
    return item;
   }));
  }catch{
   if(!request.signal.aborted)recallStatus.textContent='Recall lookup unavailable for '+target+'.';
  }
 }
 async function renderDigitalThread(frameSerial){
  threadRequest?.abort();
  recallRequest?.abort();
  const request=new AbortController();
  threadRequest=request;
  threadStatus.textContent='Loading Digital Thread record…';
  threadSummary.replaceChildren();
  recall.hidden=true;
  recallStatus.textContent='';
  recallResults.replaceChildren();
  try{
   let response=await readThread('serial',frameSerial,request.signal,'VERIFIED_LIVE');
   if(request.signal.aborted)return;
   if(response.status===404){
    response=await readThread('serial',frameSerial,request.signal,'SCENARIO');
    if(request.signal.aborted)return;
   }
   if(response.status===404){threadStatus.textContent='No shared Digital Thread record for this frame.';return}
   if(!response.ok)throw Error();
   const {data}=await response.json();
   if(request.signal.aborted)return;
   const resolved=resolveOperationsThreadRecord(data,frameSerial);
   if(!resolved)throw Error();
   activeThreadMode=resolved.mode;
   const {frame}=resolved;
   threadStatus.textContent=resolved.label;
   const lot=frame.lot&&{...frame.lot,days:frame.lot.daysToExpiry,review:frame.lot.reviewHold};
   const summaryRows=[['Work order',frame.workOrder],['Prepreg lot',frame.lotId],['Ply kit',frame.plyKit],
    ['Mould revision',frame.mouldId],['Cure batch',frame.cureBatch??'Unassigned'],
    ['Stage',getCommandFacility(frame.stage)?.label??frame.stage],
    ['Frame QA',frame.frameQuality],['Final QA',frame.finalQuality]];
   if(resolved.sourceReceipt)summaryRows.push(['Source receipt',resolved.sourceReceipt]);
   summaryRows.push(...prepregLotRows(lot));
   rows(threadSummary,summaryRows);
   recallLot.textContent='Recall by lot '+frame.lotId;
   recallLot.onclick=()=>void renderRecall('lot',frame.lotId);
   recallBatch.hidden=!frame.cureBatch;
   recallBatch.textContent=frame.cureBatch?'Recall by batch '+frame.cureBatch:'';
   recallBatch.onclick=frame.cureBatch?()=>void renderRecall('batch',frame.cureBatch):null;
   recall.hidden=false;
  }catch{
   if(!request.signal.aborted)threadStatus.textContent='Shared Digital Thread unavailable.';
  }
 }
 function render(){
  const frame=current(),record=records[frame.serial]??{};
  const qa=qaFor(frame),transition=Object.hasOwn(NEXT_QA,qa)?NEXT_QA[qa]:null;
  const material=MATERIAL[frame.lot],tool=REFERENCE_MOULDS[frame.mould];
  rows($('ops-genealogy'),[['Work order',frame.order],['Model',frame.model],['Prepreg lot',frame.lot],
   ['Ply kit',frame.kit],['Mould revision',frame.mould],['Cure batch',frame.batch??'Awaiting batch'],
   ['Inspection',qa],['Evidence',record.reference??'Awaiting evidence'],
   ['Finished bicycle',qa==='Released in scenario'?'BIKE-'+frame.serial:'Awaiting release']]);
  rows($('ops-tooling'),[['Mould',frame.mould],['Uses',tool.uses],['Schedule',tool.inspection],
   ['Maintenance request',records['tool:'+frame.mould]?.request??'None']]);
  rows($('ops-material'),[['Lot',frame.lot],...prepregLotRows(material)]);
  const materialCost=18000,labour=2500,energy=frame.batch?54:0,scrap=frame.model==='Road'?.18:.22;
  const rework=record.rework?650:0;
  rows($('ops-cost'),[['Material','₹'+materialCost],['Labour','₹'+labour],['Allocated energy',(energy/9)+' kWh · ₹'+energy],
   ['Scrap',scrap+' kg'],['Rework','₹'+rework],['Total','₹'+(materialCost+labour+energy+rework)]]);
  qaStatus.textContent=qa;
  $('ops-qa-history').textContent=record.history?.join(' → ')??'No practice transitions recorded.';
  evidence.value=record.reference??'';
  qaAttachment.value='';
  const file=record.attachment;
  const downloadable=/^data:(?:application\/pdf|image\/(?:jpeg|png));base64,[a-z0-9+/=]+$/i.test(file?.data??'');
  attachment.hidden=!downloadable;
  if(downloadable){attachment.href=file.data;attachment.download=file.name}
  else attachment.removeAttribute('href');
  advance.disabled=!transition;
  advance.textContent=transition?.label??'No QA action for this state';
  stopReplay();step.value=0;
  batch.replaceChildren();option(batch,frame.batch??'',frame.batch??'Unassigned');renderCycle();
  renderBoard();
  renderPassport();
 }
 function renderSelection(){
  render();
  void renderDigitalThread(current().serial);
 }
 serial.onchange=renderSelection;stage.onchange=renderBoard;
 function openFrame(raw){
  const target=raw.trim().toUpperCase();
  if(!FRAMES.some(frame=>frame.serial===target)){$('ops-serial-status').textContent='Frame serial not found.';return}
  serial.value=target;renderSelection();$('ops-serial-status').textContent=target+' selected.';
 }
 $('ops-open-frame').onsubmit=event=>{event.preventDefault();openFrame($('ops-serial-code').value)};
 setupQR($('ops-frame-qr'),$('ops-serial-status'),openFrame);
 step.oninput=renderCycle;
 play.onclick=()=>{
  if(interval!==null){stopReplay();return}
  if(Number(step.value)>=59){step.value=0;renderCycle()}
  play.textContent='Pause replay';
  interval=setInterval(()=>{
   step.value=Number(step.value)+1;renderCycle();
   if(Number(step.value)>=59)stopReplay();
  },250);
 };
 $('ops-qa-form').onsubmit=async event=>{
  event.preventDefault();
  if(readingEvidence)return;
  const frame=current(),reference=evidence.value.trim();
  if(!reference){qaStatus.textContent='Enter an evidence reference before moving this frame.';return}
  const previous=records[frame.serial]??{};
  const next=event.submitter===advance?nextReferenceQA(qaFor(frame),reference):qaFor(frame);
  if(!next)return;
  const file=qaAttachment.files[0];
  let attached=previous.attachment;
  if(file){
   if(!['application/pdf','image/jpeg','image/png'].includes(file.type)||file.size>256*1024){
    qaStatus.textContent='Use a PDF, JPEG or PNG up to 256 KB.';return;
   }
   readingEvidence=true;
   try{
    const data=await new Promise((resolve,reject)=>{
     const reader=new FileReader();
     reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
     reader.readAsDataURL(file);
    });
    attached={name:file.name,data};
   }catch{qaStatus.textContent='The evidence file could not be read.';return}
   finally{readingEvidence=false}
  }
  const history=event.submitter===advance?[...(previous.history??[]),next]:previous.history;
  records[frame.serial]={...previous,reference,attachment:attached,qa:next,history,rework:previous.rework||next==='Rework'};
  let persisted=false;
  try{records=writeFactoryPractice(localStorage,frame.serial,records[frame.serial]);persisted=true;}catch{}
  const heldStages=FRAMES.filter(f=>qaFor(f)==='QA hold').map(f=>stageFor(f));
  document.dispatchEvent(new CustomEvent('vaos:factory-state-changed',{detail:{heldStages}}));
  if(current()===frame){render();qaStatus.textContent=next+(persisted?' · Practice record saved':' · Saved for this session only')}
  else renderBoard();
 };
 $('ops-maintenance').onclick=()=>{
  const frame=current();
  try{records=requestMouldInspection(localStorage,frame.mould);}catch{}
  render();
 };
 const maintenanceForm=$('ops-maintenance-scenario-form'),maintenanceResult=$('ops-maintenance-scenario-result');
 const assetSelect=$('ops-maintenance-asset');
 for(const asset of PROPOSED_EQUIPMENT)option(assetSelect,asset.id,asset.id+' · '+asset.name);
 assetSelect.value='CURE-01';
 maintenanceForm.addEventListener('input',()=>{maintenanceResult.textContent='Inputs changed. Evaluate maintenance again.'});
 maintenanceForm.onsubmit=event=>{
  event.preventDefault();
  const inputs=Object.fromEntries([...new FormData(maintenanceForm)].map(([key,value])=>[key,key==='assetId'?value:Number(value)]));
  const r=evaluateMaintenanceScenario(inputs);
  if(r.status!=='SCENARIO'){maintenanceResult.textContent='Check the asset and maintenance assumptions.';return}
  const n=value=>value===null?'insufficient evidence':Number(value.toFixed(2)).toLocaleString('en-IN');
  const money=value=>value===null?'insufficient evidence':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);
  maintenanceResult.textContent='SCENARIO · '+r.assetId+' · MTBF '+n(r.mtbfHours)+' h · MTTR '+n(r.mttrHours)+' h · Historical modeled availability '+n(r.availabilityPercent)+'% · Projected corrective downtime '+n(r.expectedDowntimeHours)+' h · Estimated lost output '+n(r.estimatedLostOutput)+' bicycles · Expected corrective expenditure '+money(r.estimatedRepairCost)+' · Condition review horizon '+(r.hoursToConditionReview===null?'not projected':n(r.hoursToConditionReview)+' operating h')+' · Scheduled service due in '+n(r.hoursToScheduledService)+' operating h · Next modeled review '+n(r.nextReviewOperatingHours)+' operating h. '+(r.indicator==='REVIEW_DUE_IN_SCENARIO'?'Review due in scenario.':'Advisory only.');
 };
 const monthly = $('monthly-capacity');
 if (monthly) monthly.onsubmit = async event => {
  event.preventDefault();
  const fields = new FormData(monthly);
  const output = $('monthly-demand');
  output.textContent = 'Computing monthly scenario…';
  try {
   const {runFiniteCapacityEnergyScenario} = await import('./lib/finite-capacity-energy.mjs');
   const plan = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: Number(fields.get('starts')),
    shiftLaborHeadcount: Number(fields.get('staff'))
   });
   const {production, energy} = plan;
   output.textContent = 'Simulation only · 22 days × 9 h · Uncalibrated, unsuitable for sizing. ' +
    (production && energy ?
     (plan.feasible ? 'Feasible' : 'Constrained') + ' · ' + production.completedGrossStarts +
     ' gross completed · ' + production.projectedSaleableFrames + ' projected saleable / ' +
     production.monthlySaleableTarget + ' target · ' + production.autoclaveBatchesScheduled +
     ' cure batches · ' + energy.totalElectricalKwh.toFixed(1) + ' kWh · ' +
     energy.peak15MinElectricalKw.toFixed(1) + ' kW peak (15 min)' : plan.reason || 'No schedule available.');
  } catch {
   output.textContent = 'Monthly simulation unavailable. No demand estimate generated.';
  }
 };
 $('ops-schedule').onsubmit=event=>{
  event.preventDefault();
  const fields=new FormData(event.currentTarget);
  const result=calculateReferenceSchedule({queued:Number(fields.get('queued')),missedSlots:Number(fields.get('slots')),
   operators:Number(fields.get('operators')),paintDown:fields.has('paint')});
  $('ops-schedule-result').textContent=result?
   'Good bicycles per shift '+result.baseline+' → '+result.perShift+' · Queue after one shift '+result.remaining+
    ' · Shifts to clear '+(result.shifts??'on hold'):
   'Check the scenario inputs.';
 };

 const timeline=$('ops-factory-timeline'),timelinePlay=$('ops-factory-play');
 let factoryTimer=null;
 const stopFactoryReplay=()=>{clearInterval(factoryTimer);factoryTimer=null;timelinePlay.textContent='Play factory timeline'};
 function renderFactoryReplay(){
  const r=replayFactoryTimeline(Number(timeline.value));
  $('ops-factory-replay-status').textContent='SYNTHETIC SHIFT · Minute '+timeline.value+' / 480';
  if(r.status!=='SCENARIO'){stopFactoryReplay();$('ops-factory-replay-status').textContent='Replay on hold';return}
  rows($('ops-factory-replay-summary'),[['Frames started',r.started],['WIP',r.wip],['Scenario dispatches',r.dispatched],
   ['Quality holds',r.qualityHolds],['Reworks',r.reworks],['Scrapped',r.scrapped],
   ['Assets down',r.downAssets.join(', ')||'None'],['Asset downtime',r.downtimeMinutes+' min']]);
  $('ops-factory-event-log').replaceChildren(...r.events.slice().reverse().map(e=>{
   const tr=document.createElement('tr');
   for(const value of [e.minute,e.type,e.serial??e.assetId]){
    const td=document.createElement('td');td.textContent=value;tr.append(td);
   }
   const td=document.createElement('td');
   if(e.workcell){
    const button=document.createElement('button');button.type='button';button.textContent=getCommandFacility(e.workcell).label;
    button.onclick=()=>focusWorkcell(e.workcell);td.append(button);
   }else td.textContent='—';
   tr.append(td);return tr;
  }));
 }
 timeline.oninput=()=>{stopFactoryReplay();renderFactoryReplay()};
 $('ops-factory-reset').onclick=()=>{stopFactoryReplay();timeline.value=0;renderFactoryReplay()};
 timelinePlay.onclick=()=>{
  if(factoryTimer!==null){stopFactoryReplay();return}
  if(Number(timeline.value)>=480)timeline.value=0;
  renderFactoryReplay();timelinePlay.textContent='Pause factory timeline';
  factoryTimer=setInterval(()=>{
   timeline.value=Math.min(480,Number(timeline.value)+5);renderFactoryReplay();
   if(Number(timeline.value)>=480)stopFactoryReplay();
  },250);
 };
 renderFactoryReplay();

 const station=$('ops-station'),guide=$('ops-guide'),scan=$('ops-qr');
 for(const id of Object.keys(GUIDES))option(station,id,getCommandFacility(id).name);
 function showStation(){
  const id=station.value;
  guide.textContent=GUIDES[id];
  $('ops-station-equipment').textContent=COMMAND_EQUIPMENT[id];
  const url=new URL(location.href);url.searchParams.set('station',id);url.hash='ops-station-guidance';
  $('ops-station-link').href=url.href;
  $('ops-station-check').checked=false;
 }
 function selectStation(raw){
  const id=resolveReferenceStation(raw,location.origin);
  if(!id){$('ops-scan-status').textContent='Use a listed station code or a VAOS station link.';return}
  station.value=id;showStation();$('ops-scan-status').textContent=getCommandFacility(id).name+' selected.';
 }
 station.onchange=showStation;
 $('ops-station-code-form').onsubmit=event=>{event.preventDefault();selectStation($('ops-station-code').value)};
 $('ops-station-focus').onclick=()=>focusWorkcell(station.value);
 setupQR(scan,$('ops-scan-status'),selectStation);
 const stationQuery=new URL(location.href).searchParams.get('station');
 const initialStation=resolveReferenceStation(stationQuery,location.origin);
 if(initialStation)station.value=initialStation;
 showStation();render();
 void renderDigitalThread(current().serial);
 return ()=>{threadRequest?.abort();recallRequest?.abort();stopReplay();stopFactoryReplay()};
}
