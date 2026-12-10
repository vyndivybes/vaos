import {CONSTRAINED_300_EVIDENCE} from './factory-twin-constrained-evidence.mjs';
import {buildOtCommissioningReview,reviewOtPracticePacket} from './factory-command-v5-ot.mjs';
import {FUTURE_FACTORY_SYSTEMS} from './factory-twin-future-systems.mjs';
import {evaluateFactorySustainability} from './factory-command-v5-sustainability.mjs';
import {optimizeFactoryResources} from './factory-command-v5-optimization.mjs';
import {evaluateFactoryInvestment,simulateInvestmentRisk} from './factory-command-v5-economics.mjs';
import {COMMAND_AISLES,COMMAND_FACILITIES,COMMAND_MATERIAL_FLOW,getCommandFacility} from './factory-command-v5-facilities.mjs';
import {compareCarbonScenarios} from './factory-twin-carbon-sim-v2.mjs';
import {ASSESSMENT_GATES} from './factory-twin-standards.mjs';
import {simulateStochasticFactoryDes} from './factory-twin-des-v3.mjs';
import {setupManufacturingWorkflow} from './factory-command-v5-workflow.mjs';
export {runManufacturingWorkflow} from './factory-command-v5-workflow.mjs';
import {DEFAULT_CURE_SEGMENTS,evaluatePrepregOutTime,simulateCfrpCureCycle} from './factory-twin-cure-physics.mjs';
import {ALLOWED_FAULT_INJECTIONS,runSoftPlcCommissioningCycle} from './factory-twin-soft-plc.mjs';
import {evaluateWorkcellKinematicsAndErgonomics,extractOfflineGlbGeometry,projectMetricFacilityPlan,validateOfflineGltfAsset} from './factory-twin-metric-cad.mjs';
import {fetchVyndiFactorySnapshot} from './factory-twin-vyndi-thread.mjs';
import {generatePassportSigningKeyPair,issueSignedProductPassport,verifySignedProductPassport} from './factory-twin-verifiable-dpp.mjs';

const TRAINING=Object.freeze([
 ['prepreg-storage','A material lot arrives without a traceable storage record. What do you do?',
  'Hold the lot for review and reconcile the traceability record.',
  'Release it to cut-ply staging and reconcile the record later.'],
 ['jigs-moulds','The mould revision differs from the approved work order. What do you do?',
  'Stop preparation and resolve the revision mismatch with engineering.',
  'Use the available mould and update the work order after layup.'],
 ['curing','The cure record for a batch is incomplete. What do you do?',
  'Quarantine the batch and route the incomplete record for review.',
  'Send the batch to frame dressing after a visual inspection.'],
 ['quality','A required test report is missing. What do you do?',
  'Hold release and request the applicable reviewed evidence.',
  'Release the bicycle if the assembly checklist is complete.']
]);

export function compareFacilityPlacement(id,x,z){
 const room=getCommandFacility(id);
 if(!room||![x,z].every(Number.isFinite)||Math.abs(x-room.x)>.95||Math.abs(z-room.z)>.60)return null;
 const distance=move=>COMMAND_MATERIAL_FLOW.reduce((total,key,index)=>{
  if(!index)return 0;
  const previous=getCommandFacility(COMMAND_MATERIAL_FLOW[index-1]),next=getCommandFacility(key);
  const point=item=>move&&item.id===id?{x,z}:item;
  const a=point(previous),b=point(next);
  const aisle=item=>COMMAND_AISLES[item.row===1?0:1];
  // Concept estimate routes to the marked aisles, then along them.
  return total+Math.abs(a.z-aisle(previous))+Math.abs(a.x-b.x)+
   Math.abs(aisle(previous)-aisle(next))+Math.abs(b.z-aisle(next));
 },0);
 return {baseline:distance(false),alternative:distance(true)};
}

export function setupCommandWorkbench({selectFacility,getScene=()=>null,onWorkflowReplay,onPlcSample=()=>{}}){
 const $=id=>document.getElementById(id);
 const addOption=(select,value,label)=>select.add(new Option(label,value));
 const getSaved=key=>{try{return JSON.parse(localStorage.getItem(key))??{}}catch{return {}}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
 const trainingKey='vaos-factory-training-v1',qaKey='vaos-factory-qa-drafts-v1';
 const progress=getSaved(trainingKey),evidence=getSaved(qaKey);
 const acknowledge=$('command-training-ack');
 const module=$('command-training-module');
 for(const [index,[id]] of TRAINING.entries())addOption(module,index,getCommandFacility(id).name);
 function showExercise(){
  const index=Number(module.value);
  const [id,prompt,correct,incorrect]=TRAINING[index];
  $('command-training-question').textContent=prompt;
  acknowledge.hidden=true;
  const choices=$('command-training-choices');
  choices.replaceChildren();
  const answers=index%2===0?[[incorrect,false],[correct,true]]:[[correct,true],[incorrect,false]];
  for(const [answer,right] of answers){
   const button=document.createElement('button');
   button.type='button';button.textContent=answer;
   button.onclick=()=>{
    const result=$('command-training-result');
    acknowledge.hidden=!right;
    result.textContent=right?'Correct. Confirm completion to record this practice exercise.':
     'Try again. Review the evidence and release requirements for this step.';
   };
   choices.append(button);
  }
  $('command-training-result').textContent=progress[id]?'Practice already completed.':'';
 }
 acknowledge.onclick=()=>{
  const id=TRAINING[Number(module.value)][0];
  progress[id]=new Date().toISOString();
  acknowledge.hidden=true;
  $('command-training-result').textContent=save(trainingKey,progress)?'Practice completed on this browser.':'Practice completed for this session.';
 };
 module.onchange=showExercise;showExercise();
 $('command-training-view').onclick=()=>selectFacility(TRAINING[Number(module.value)][0]);

 const placement=$('command-placement-room');
 for(const id of COMMAND_MATERIAL_FLOW)addOption(placement,id,getCommandFacility(id).label);
 function setPosition(){
  const room=getCommandFacility(placement.value);
  $('command-placement-x').value=room.x;$('command-placement-z').value=room.z;
 }
 placement.onchange=setPosition;setPosition();
 $('command-placement-form').onsubmit=event=>{
  event.preventDefault();
  const result=compareFacilityPlacement(placement.value,$('command-placement-x').valueAsNumber,$('command-placement-z').valueAsNumber);
  $('command-placement-result').textContent=result?
   'Baseline '+result.baseline.toFixed(1)+' → proposed '+result.alternative.toFixed(1)+' visual units.':
   'Keep the equipment reference point within 0.95 X and 0.60 Z units of its room center.';
 };
 $('command-capacity-form').onsubmit=event=>{
  event.preventDefault();
  const raw=Object.fromEntries([...new FormData(event.currentTarget)].map(([key,value])=>[key,Number(value)]));
  const result=compareCarbonScenarios({},raw);
  const out=$('command-capacity-result');
  if(result.status!=='SCENARIO'){out.textContent='Check the scenario inputs.';return}
  const {base,alternative}=result;
  out.textContent='Good bicycles per shift '+base.goodBicyclesPerShift+' → '+alternative.goodBicyclesPerShift+
   '. End-of-shift WIP '+base.queue+' → '+alternative.queue+'. Limiting factor: '+alternative.constraint+'.';
  document.dispatchEvent(new CustomEvent('vaos:factory-state-changed',{detail:{constraint:alternative.constraint}}));
 };

 const capacityForm=$('command-capacity-form'),investmentForm=$('command-investment-form'),investmentOutput=$('command-investment-result'),riskOutput=$('command-investment-risk');
 const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);
 function invalidateInvestment(){investmentOutput.textContent='Inputs changed. Evaluate investment again.';riskOutput.textContent=''}
 capacityForm.addEventListener('input',invalidateInvestment);
 investmentForm.addEventListener('input',invalidateInvestment);
 investmentForm.onsubmit=event=>{
  event.preventDefault();
  riskOutput.textContent='';
  if(!capacityForm.reportValidity()){investmentOutput.textContent='Check capacity inputs.';return}
  const numbers=form=>Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,Number(value)]));
  const scenario=compareCarbonScenarios({},numbers(capacityForm));
  if(scenario.status!=='SCENARIO'){investmentOutput.textContent='Check capacity inputs.';return}
  const capacity=scenario.alternative.projectedGoodPerMonth;
  const inputs={...numbers(investmentForm),monthlyCapacity:capacity};
  const r=evaluateFactoryInvestment(inputs);
  if(r.status!=='SCENARIO'){investmentOutput.textContent='Check investment assumptions.';return}
  investmentOutput.textContent='SCENARIO · Capacity '+capacity+' / month · Sales '+r.monthlySales+
   ' · Unserved demand '+r.unservedDemand+' · Revenue '+money(r.monthlyRevenue)+
   ' · Contribution '+money(r.monthlyContribution)+' · Operating surplus '+money(r.monthlyOperatingSurplus)+
   ' · Break-even '+(r.breakEvenUnits===null?'not achievable at this margin':r.breakEvenUnits+' units / month'+(r.breakEvenFeasible?' (within modeled sales)':' (above modeled sales)'))+
   ' · Simple payback '+(r.simplePaybackMonths===null?'not available':r.simplePaybackMonths.toFixed(1)+' months');
  const risk=simulateInvestmentRisk(inputs,inputs);
  riskOutput.textContent=risk.status==='SCENARIO'?
   'SCENARIO · Monthly operating surplus P10 '+money(risk.surplus.p10)+' / P50 '+money(risk.surplus.p50)+' / P90 '+money(risk.surplus.p90)+
   ' · Loss in '+risk.lossPercent.toFixed(1)+'% of samples · Demand shortfall in '+risk.shortfallPercent.toFixed(1)+'% of samples · Adverse sensitivity: '+
   risk.sensitivity.map(x=>x.factor+' '+money(x.surplusDelta)).join(' · '):
   'Risk calculation on hold: check stress inputs and maximum supported values.';
 };

 const optimizationForm=$('command-optimization-form'),optimizationOutput=$('command-optimization-result');
 const invalidateOptimization=()=>{optimizationOutput.textContent='Inputs changed. Compare configurations again.'};
 capacityForm.addEventListener('input',invalidateOptimization);
 optimizationForm.addEventListener('input',invalidateOptimization);
 optimizationForm.onsubmit=event=>{
  event.preventDefault();
  if(!capacityForm.reportValidity()){optimizationOutput.textContent='Check capacity inputs.';return}
  const numbers=form=>Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,Number(value)]));
  const result=optimizeFactoryResources(numbers(capacityForm),numbers(optimizationForm));
  if(result.status!=='SCENARIO'){optimizationOutput.textContent='Check limits, baseline and CAPEX assumptions.';return}
  const {baseline,recommendation:r}=result;
  optimizationOutput.textContent='SCENARIO · '+result.evaluatedCandidates+' within-budget configurations · Monthly output '+baseline.monthlyOutput+' → '+r.monthlyOutput+
   ' · Autoclaves '+baseline.autoclaves+' → '+r.autoclaves+' · Assembly stations '+baseline.stations+' → '+r.stations+
   ' · Additional CAPEX '+money(r.incrementalCapex)+' · Unmet target '+r.shortfall+' units/month · Curing energy '+r.energyKwhPerShift+
   ' kWh/shift · Modeled constraint: '+r.constraint+' · '+(result.demandMet?'Target met in model':'Target not met within the tested limits');
 };

 const sustainabilityForm=$('command-sustainability-form'),sustainabilityOutput=$('command-sustainability-result');
 const invalidateSustainability=()=>{sustainabilityOutput.textContent='Inputs changed. Evaluate sustainability again.'};
 capacityForm.addEventListener('input',invalidateSustainability);
 sustainabilityForm.addEventListener('input',invalidateSustainability);
 sustainabilityForm.onsubmit=event=>{
  event.preventDefault();
  if(!capacityForm.reportValidity()){sustainabilityOutput.textContent='Check capacity inputs.';return}
  const numbers=form=>Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,Number(value)]));
  const r=evaluateFactorySustainability(numbers(capacityForm),numbers(sustainabilityForm));
  if(r.status!=='SCENARIO'){sustainabilityOutput.textContent='Check sustainability assumptions.';return}
  const n=value=>value===null?'not available':Number(value.toFixed(2)).toLocaleString('en-IN');
  const summary=(label,t)=>label+': '+n(t.totalKwh)+' kWh · '+money(t.electricityCost)+' electricity · '+n(t.gridEmissionsKg)+' kg CO₂e · '+n(t.cuttingWasteKg)+' kg cutting waste';
  sustainabilityOutput.textContent='SCENARIO · '+r.goodPerShift+' good bicycles/shift · '+n(r.shift.curingKwh)+' kWh curing + '+n(r.shift.auxiliaryKwh)+' kWh other electricity. '+
   summary('Shift',r.shift)+'. '+summary('Month',r.month)+'. Per good bicycle: '+n(r.intensity.kwhPerGoodBicycle)+' kWh · '+
   (r.intensity.electricityCostPerGoodBicycle===null?'not available':money(r.intensity.electricityCostPerGoodBicycle))+' electricity · '+
   n(r.intensity.gridEmissionsKgPerGoodBicycle)+' kg CO₂e · '+n(r.intensity.cuttingWasteKgPerGoodBicycle)+' kg cutting waste.';
 };

 const otAsset=$('command-ot-asset'),otStatus=$('command-ot-status'),otGaps=$('command-ot-gaps');
 for(const asset of FUTURE_FACTORY_SYSTEMS)addOption(otAsset,asset.id,asset.id+' · '+asset.name);
 otAsset.value='CURE-01';
 const renderOt=()=>{
  const r=buildOtCommissioningReview(otAsset.value);
  otStatus.textContent='HOLD · '+otAsset.value+' · Offline contract: '+(r.virtualCheck?.status??'unavailable')+' · Physical control disabled.';
  otGaps.replaceChildren(...(r.selected?.missing??[]).map(gap=>{const li=document.createElement('li');li.textContent=gap;return li}));
  $('command-ot-export').disabled=!r.selected;
  return r;
 };
 otAsset.onchange=renderOt;$('command-ot-review').onclick=renderOt;renderOt();
 $('command-ot-export').onclick=()=>{
  const r=renderOt();if(!r.selected)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='vaos-ot-review-'+otAsset.value+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 $('command-ot-packet-form').onsubmit=event=>{
  event.preventDefault();
  const result=$('command-ot-packet-result');
  try{
   const raw=$('command-ot-packet').value;
   if(raw.length>10000)throw Error('Too large');
   const r=reviewOtPracticePacket(JSON.parse(raw));
   result.textContent=r.status==='SIMULATED'?'SIMULATED · Contract shape accepted. No physical evidence verified.':'HOLD · '+r.reason;
  }catch{result.textContent='HOLD · Invalid or oversized JSON.'}
 };

 const gate=$('command-qa-gate');
 for(const item of ASSESSMENT_GATES)addOption(gate,item.id,item.id.replaceAll('-',' '));
 const workcell=$('command-qa-room');
 for(const item of COMMAND_FACILITIES)addOption(workcell,item.id,item.name);
 function showGate(){
  const item=ASSESSMENT_GATES.find(item=>item.id===gate.value);
  $('command-qa-requirement').textContent=item.evidence+' · '+item.standardIds.join(', ');
  const record=evidence[workcell.value+':'+gate.value];
  $('command-qa-reference').value=record?.reference??'';
  $('command-qa-result').textContent=record?'Draft reference recorded. Review status: HOLD.':'Review status: HOLD.';
 }
 gate.onchange=showGate;workcell.onchange=showGate;showGate();
 $('command-qa-form').onsubmit=event=>{
  event.preventDefault();
  const reference=$('command-qa-reference').value.trim();
  if(!reference)return;
  evidence[workcell.value+':'+gate.value]={workcell:workcell.value,gate:gate.value,reference,status:'HOLD'};
  $('command-qa-result').textContent=save(qaKey,evidence)?'Draft reference saved in this browser. Review status: HOLD.':
   'Draft reference recorded for this session. Review status: HOLD.';
 };
 $('command-qa-export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(Object.values(evidence),null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='vaos-commissioning-drafts.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 };

 // Waves 1–4 Industrial Engineering & Commissioning Workbench Controls
 const desForm=$('command-des-form'),desResult=$('command-des-result');
 const workflow=$('command-manufacturing-workflow');
 if(workflow)setupManufacturingWorkflow(workflow,selectFacility,onWorkflowReplay,$('command-motion-controls'));
 if(desForm&&desResult){
  const evidence=document.createElement('section');
  evidence.className='ft-panel';
  const title=document.createElement('h4');title.textContent='Constrained monthly scenario evidence';evidence.append(title);
  for(const r of CONSTRAINED_300_EVIDENCE.results){const line=document.createElement('p');line.textContent=r.id+' · P10 '+r.p10+' / P50 '+r.p50+' / P90 '+r.p90+' bicycles/month · '+r.hits+'/'+r.runs+' months ≥300 · '+r.probabilityMeetingTargetPct+'% observed attainment';evidence.append(line)}
  const note=document.createElement('small');note.textContent='Committed seeded simulation snapshot. Daily release, buffer, transport and inventory constraints enforced. Not a live run, plant calibration or release approval. The interactive form below remains the legacy DES.';evidence.append(note);
  desForm.before(evidence);
  desForm.onsubmit=event=>{
   event.preventDefault();
   const v=Object.fromEntries([...new FormData(desForm)].map(([k,val])=>[k,Number(val)]));
   const r=simulateStochasticFactoryDes(v);
   desResult.textContent=r.status==='SCENARIO'?
    'SCENARIO DES · Steady output P10 '+r.steadyGoodPerShift.p10+' / P50 '+r.steadyGoodPerShift.p50+' / P90 '+r.steadyGoodPerShift.p90+
    ' bicycles/shift (~'+r.projectedMonthlyGoodP50+'/month P50) · Mould wait '+r.meanMouldWaitMinutes+' min · WIP carryover '+
    r.meanEndWipCarryover+' · Primary constraint: '+r.primaryConstraint:'HOLD · '+r.reason;
  };
 }

 const cureForm=$('command-cure-physics-form'),cureResult=$('command-cure-physics-result');
 if(cureForm&&cureResult){
  cureForm.onsubmit=event=>{
   event.preventDefault();
   const fd=new FormData(cureForm);
   const dwell=Number(fd.get('dwellTempC')),thick=Number(fd.get('layupThicknessMm'));
   const segs=DEFAULT_CURE_SEGMENTS.map((s,idx)=>idx===3?{...s,endTempC:dwell}:idx===4?{...s,startTempC:dwell,endTempC:dwell}:idx===5?{...s,startTempC:dwell}:s);
   const r=simulateCfrpCureCycle({layupThicknessMm:thick,segments:segs});
   cureResult.textContent=r.status==='SCENARIO'?
    'SCENARIO CURE · α='+(r.finalDegreeOfCure*100).toFixed(1)+'% · Tg='+r.finalTgC+' °C · Peak core '+r.peakPartTempC+
    ' °C (ΔTexo +'+r.peakExothermDeltaC+' °C) · '+(r.windowPass?'Within reference cure window':'Review warnings: '+r.warnings.join('; ')):'HOLD · '+r.reason;
  };
 }

 const outForm=$('command-outtime-form'),outResult=$('command-outtime-result');
 if(outForm&&outResult){
  outForm.onsubmit=event=>{
   event.preventDefault();
   const fd=new FormData(outForm);
   const r=evaluatePrepregOutTime({
    lotId:String(fd.get('lotId')||''),
    freezerDaysRemaining:Number(fd.get('freezerDaysRemaining')),
    exposures:[{hours:Number(fd.get('hours')),ambientTempC:Number(fd.get('ambientTempC'))}]
   });
   outResult.textContent=r.status==='SCENARIO'?
    'SCENARIO OUT-TIME · '+r.lotId+' · Eq. 22 °C exposure '+r.equivalentHoursAt22C+' / '+r.maxOutHoursAt22C+
    ' h (remaining '+r.remainingEquivalentHours+' h) · Disposition: '+r.disposition:'HOLD · '+r.reason;
  };
 }

 const metricSummary=$('command-metric-summary');
 if(metricSummary){
  const m=projectMetricFacilityPlan();
  if(m.status==='SCENARIO'){
   metricSummary.textContent='Proposed 1:1 metric plan: '+m.hallLengthM+' m × '+m.hallWidthM+' m hall · '+
    m.rooms.length+' rooms ('+m.totalModeledZoneAreaM2+' m²) · Main aisles '+m.mainAisleWidthM+' m.';
  }
 }

 const plcFault=$('command-softplc-fault'),plcForm=$('command-softplc-form'),plcResult=$('command-softplc-result');
 if(plcFault&&plcForm&&plcResult){
  for(const f of ALLOWED_FAULT_INJECTIONS)addOption(plcFault,f,f.replaceAll('_',' '));
  const replay=$('command-plc-replay'),slider=$('command-plc-sample'),reading=$('command-plc-reading');
  let samples=[];
  const clear=()=>{samples=[];replay.hidden=true;onPlcSample(null);};
  const showSample=()=>{const sample=samples[Number(slider.value)];if(!sample)return;reading.textContent='VIRTUAL PLC · '+sample.minute+' min · '+sample.state+' · '+sample.chamberTempC+' °C · '+sample.pressureBar+' bar · '+sample.vacuumBagKpa+' kPa · heater '+sample.heaterDutyPct+'% · vent '+(sample.ventValveOpen?'OPEN':'CLOSED');onPlcSample(sample);};
  slider.addEventListener('input',showSample);$('command-plc-clear').addEventListener('click',clear);
  plcForm.onsubmit=event=>{
   event.preventDefault();
   const fd=new FormData(plcForm);
   clear();
   const r=runSoftPlcCommissioningCycle({fault:String(fd.get('fault')),injectAtMinute:Number(fd.get('injectAtMinute'))});
   if(r.status==='SCENARIO'&&r.samples.length){samples=r.samples;slider.max=String(samples.length-1);slider.value='0';replay.hidden=false;showSample();}
   plcResult.textContent=r.status==='SCENARIO'?
    'VIRTUAL PLC · State '+r.finalState+(r.activeAlarm?' ('+r.activeAlarm+')':'')+' · Heater cutoff '+(r.heaterCutOffConfirmed?'verified':'not confirmed')+
    ' · Fail-safe '+(r.failSafeVerified?'PASS':'REVIEW'):'HOLD · '+r.reason;
  };
 }

 const kinForm=$('command-kinematics-form'),kinResult=$('command-kinematics-result');
 if(kinForm&&kinResult){
  kinForm.onsubmit=event=>{
   event.preventDefault();
   const fd=new FormData(kinForm);
   const r=evaluateWorkcellKinematicsAndErgonomics({
    cellId:String(fd.get('cellId')),
    ergonomics:{trunkFlexDeg:Number(fd.get('trunkFlexDeg')),shoulderElevDeg:Number(fd.get('shoulderElevDeg')),
     wristTwist:false,loadKg:Number(fd.get('loadKg')),repsPerMinute:2}
   });
   kinResult.textContent=r.status==='SCENARIO'?
    'SCENARIO CELL · '+r.cellId+' · Reach '+(r.reachFeasible?'feasible':'exceeded')+' · Collision '+(r.collisionDetected?'DETECTED':'clear')+
    ' · RULA '+r.rulaScore+'/7 ('+r.rulaActionLevel+')':'HOLD · '+r.reason;
  };
 }

 const gltfInput=$('command-gltf-file'),gltfResult=$('command-gltf-result');
 if(gltfInput&&gltfResult){
  gltfInput.onchange=async()=>{
   const file=gltfInput.files?.[0];
   if(!file)return;
   try{
    const buf=new Uint8Array(await file.arrayBuffer());
    const payload=file.name.toLowerCase().endsWith('.gltf')?new TextDecoder().decode(buf):buf;
    const r=validateOfflineGltfAsset(payload,{expectedAssetId:'CAD-01'});
    if(r.status!=='SCENARIO'){gltfResult.textContent='HOLD · '+r.reason;return}
    const geo=extractOfflineGlbGeometry(payload,{expectedAssetId:'CAD-01'});
    const targetRoom=placement?.value||'curing';
    const mounted=geo.status==='SCENARIO'?getScene?.()?.mountCadMesh?.(geo,targetRoom):null;
    const mountNote=mounted?.mounted?
     ' · Mounted in 3D workcell ('+mounted.zoneId+', '+mounted.triangleCount+' tris).':
     geo.status==='SCENARIO'?' · Extracted '+geo.triangleCount+' triangles ('+geo.dimensionsM.join('×')+' m).':'';
    gltfResult.textContent='VALIDATED OFFLINE CAD · glTF '+r.gltfVersion+' · '+r.meshCount+' mesh(es), '+r.nodeCount+' node(s) · Self-contained (no external URIs)'+mountNote;
   }catch{gltfResult.textContent='HOLD · Could not read CAD file.'}
   finally{gltfInput.value=''}
  };
 }

 const vyndiBtn=$('command-vyndi-snapshot-btn'),vyndiStatus=$('command-vyndi-snapshot-status'),vyndiList=$('command-vyndi-snapshot-list');
 if(vyndiBtn&&vyndiStatus&&vyndiList){
  vyndiBtn.onclick=async()=>{
   vyndiBtn.disabled=true;vyndiStatus.textContent='Querying signed VYNDI OS factory domains…';
   try{
    const snap=await fetchVyndiFactorySnapshot();
    vyndiStatus.textContent=snap.summary;
    vyndiList.replaceChildren(...snap.domains.map(d=>{
     const li=document.createElement('li');
     li.textContent=d.label+': '+d.status+(d.recordCount!==null?' ('+d.recordCount+' records)':' ('+d.reason+')');
     return li;
    }));
   }finally{vyndiBtn.disabled=false}
  };
 }

 const dppBtn=$('command-signed-dpp-btn'),dppResult=$('command-signed-dpp-result');
 if(dppBtn&&dppResult){
  dppBtn.onclick=async()=>{
   dppBtn.disabled=true;
   try{
    let issued=null,pubKey=null,originLabel='SERVER';
    try{
     const resp=await fetch('/api/factory-dpp-sign',{
      method:'POST',
      credentials:'same-origin',
      headers:{'content-type':'application/json'},
      body:JSON.stringify({frameSerial:'DEMO-F001',mode:'SCENARIO'})
     });
     if(resp.ok){
      const json=await resp.json();
      if(json?.data?.passport&&json.data.publicKeyJwk){
       issued=json.data.passport;
       pubKey=await crypto.subtle.importKey('jwk',json.data.publicKeyJwk,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
      }
     }
    }catch{}
    if(!issued||!pubKey){
     originLabel='OFFLINE';
     const keys=await generatePassportSigningKeyPair();
     const cure=simulateCfrpCureCycle();
     issued=await issueSignedProductPassport({
      frameSerial:'DEMO-F001',model:'Road',workOrder:'WO-101',prepregLot:'PP-101',
      cureSummary:cure,privateKey:keys.privateKey
     });
     pubKey=keys.publicKey;
    }
    const check=await verifySignedProductPassport(issued,pubKey);
    dppResult.textContent=issued.status+' ('+originLabel+') · P-256 signature '+(check.valid?'VERIFIED':'INVALID')+
     ' · SHA-256 '+issued.proof.payloadSha256.slice(0,16)+'… · Missing release gates: '+issued.claims.missingReleaseGates.length;
   }catch{dppResult.textContent='HOLD · WebCrypto P-256 signing unavailable.'}
   finally{dppBtn.disabled=false}
  };
 }
}
