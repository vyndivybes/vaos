import {showSalesReference} from './v8-plan-review.mjs';
import {FACTORY_TWO_LINE_SECTIONS,getIsolatedSectionDashboard,exportFactoryAnalyticsPayload} from './lib/factory-equipment-twin.mjs';
import {REFERENCE_MOULDS,readFactoryPractice,requestMouldInspection} from './factory-tooling-practice.mjs';
import {mountDispatchTrial} from './factory-dispatch-trial.mjs';
import {calculateReferenceSchedule} from './factory-schedule-engine.mjs';
import {spineForPhase,SPINE_PHASES,SPINE_GROUPS} from './factory-utility-register.mjs';
import {utilityTopology,estimateUtilityLoad,UTILITY_LOAD_IDS,projectUtilityPhasePlan} from './factory-command-v5-utility-model.mjs';

import {MAX_SOURCE_AGE_MS,describeFactorySalesEvidence,projectFactorySalesEvidence,readFactoryEnterpriseBi} from './factory-command-v5-business-bi.mjs';

const operatingFields={
 tempC:['Temperature','°C'],outTimeRemainingHrs:['Out-time remaining','h'],
 utilizationPct:['Utilization','%'],nestEfficiencyPct:['Nest efficiency','%'],
 rhPct:['Relative humidity','%'],speedMpm:['Transfer speed','m/min'],
 loadKg:['Load','kg'],maxLoadKg:['Rated load','kg'],platenTempC:['Platen temperature','°C'],
 pressureBar:['Pressure','bar'],vacuumMbar:['Vacuum reading','mbar'],
 spindleRpm:['Spindle speed','rpm'],coatThicknessUm:['Coating thickness','µm'],
 vocFilterPct:['VOC filter','%'],lastResult:['Last result',''],
 cyclesCompleted:['Cycles completed',''],targetCycles:['Target cycles',''],
 fpyPct:['First-pass yield','%'],cartonsPerHr:['Packing rate','cartons/h'],
 occupancyPct:['Occupancy','%'],cureTempC:['Cure temperature','°C'],
 hepaPct:['HEPA reading','%'],stagedPallets:['Staged pallets',''],
 fuelPct:['Fuel','%'],airflowPct:['Airflow','%'],
};

// Scoped native V8 presentation. No page-level legacy boot, styles or writes.
export function mountV8FactoryPlanning(doc){
 const anchor=doc?.getElementById?.('m34-result');
 if(!anchor?.parentElement||doc.getElementById('v8-factory-planning'))return false;
 const root=doc.createElement('div');root.id='v8-factory-planning';
 const add=(parent,tag,id,text='')=>{const n=doc.createElement(tag);if(id)n.id='v8-'+id;n.textContent=text;parent.appendChild(n);return n;};
 const panel=(id,title,description)=>{const p=add(root,'section',id);p.className='panel';add(p,'h3',null,title);add(p,'p',null,description);return p;};
 const number=(parent,id,label,min,max,step='any',value='')=>{const wrap=add(parent,'label',null,label+' ');wrap.className='row';const n=add(wrap,'input',id);n.type='number';n.min=String(min);n.max=String(max);n.step=String(step);n.value=String(value);return n;};
 const read=(el,min,max,integer=false)=>{const raw=String(el.value).trim(),v=Number(raw);return raw&&Number.isFinite(v)&&v>=min&&v<=max&&(!integer||Number.isSafeInteger(v))?v:null;};
 const button=(parent,id,label,fn)=>{const b=add(parent,'button',id,label);b.type='button';b.addEventListener('click',fn);return b;};
 const status=(parent,id)=>{const n=add(parent,'p',id);n.setAttribute('aria-live','polite');return n;};
 const sched=panel('schedule-planning','Production scheduling','Reference shift comparison · scenario only. No production order, dispatch or live MES update.');
 const queued=number(sched,'schedule-queued','Frames queued',0,1000,1,12);
 const slots=number(sched,'schedule-slots','Missed cure slots',0,2,1,0);
 const operators=number(sched,'schedule-operators','Operators',0,1000,1,10);
 const paintLabel=add(sched,'label',null,'Paint booth unavailable ');
 const paint=add(paintLabel,'input','schedule-paint');paint.type='checkbox';
 const sr=status(sched,'schedule-result');sr.textContent='Scenario not run.';
 const invalidate=()=>{sr.textContent='Inputs changed · result out of date.';};
 for(const input of [queued,slots,operators])input.addEventListener('input',invalidate);
 paint.addEventListener('change',invalidate);
 button(sched,'schedule-run','Compare schedule',()=>{
  const q=read(queued,0,1000,true),s=read(slots,0,2,true),o=read(operators,0,1000,true);
  if([q,s,o].includes(null)){sr.textContent='Invalid schedule inputs.';return;}
  const r=calculateReferenceSchedule({queued:q,missedSlots:s,operators:o,paintDown:paint.checked===true});
  sr.textContent=r?'SCENARIO · Good bicycles per shift '+r.baseline+' → '+r.perShift+' · Scheduled this shift '+r.scheduledThisShift+' · Queue after one shift '+r.remaining+' · Shifts to clear '+(r.shifts??'on hold')+'.':'HOLD · schedule unavailable.';
 });
 const sales=panel('sales-evidence','Sales plan vs actual','Latest qualified closed sales month and approved demand plan from VYNDI OS.');
 const salesStatus=status(sales,'sales-evidence-status');
 const util=panel('utility-planning','Utilities and control spine','Design concept only · no live OT, surveyed MEP routing, certified equipment ratings or procurement authority.');
 const phase=add(add(util,'label',null,'Progressive startup phase '),'select','utility-phase');
 for(const p of SPINE_PHASES){const opt=add(phase,'option',null,p.name+' · months '+p.months);opt.value=String(p.id);}
 phase.value=doc.documentElement?.dataset.v8UtilityPhase||'1';
 const summary=status(util,'utility-summary');
 const planStatus=status(util,'utility-demand-plan');
 const win=doc.defaultView;
 let plan=null,salesEvidence=null,planLoading=false,planExpiry;
 const refreshButtons=[];
 function renderPlan(){
  showSalesReference(doc,planLoading?null:salesEvidence);
  salesStatus.textContent=planLoading?'Reading signed VYNDI OS records…':describeFactorySalesEvidence(salesEvidence).replace('Refresh Business BI.','Read signed sales evidence again.');
  const row=plan?.status==='APPROVED_PLAN_ONLY'&&plan.phases.find(item=>item.phase===activePhase);
  planStatus.textContent=planLoading?'Reading approved VYNDI demand plan…':row
   ? 'Approved demand plan · revision '+plan.revision+' · '+row.from+' to '+row.to+' · '+row.minUnits+'–'+row.maxUnits+' planned units/month · '+row.totalUnits+' planned units in phase. Production and installed capacity are unverified.'
   : 'HOLD · current approved VYNDI demand plan unavailable.';
 }
 if(win?.location.origin==='https://vaos.vayushastr.workers.dev'){
  async function refresh(){
   if(planLoading)return;
   win.clearTimeout(planExpiry);
   plan=salesEvidence=null;planLoading=true;
   for(const control of refreshButtons)control.disabled=true;
   renderPlan();
   const now=Date.now();
   const period={from:new Date(now-29*86400000).toISOString().slice(0,10),to:new Date(now).toISOString().slice(0,10)};
   try{
    const packet=await readFactoryEnterpriseBi({...period,fetcher:(url,options)=>win.fetch(url,{
     ...options,redirect:'error',signal:AbortSignal.timeout(10000)
    })});
    plan=projectUtilityPhasePlan(packet,period);
    salesEvidence=projectFactorySalesEvidence(packet,period);
    const observedAt=plan.observedAt??salesEvidence.observedAt;
    if(observedAt){
     const remaining=Date.parse(observedAt)+MAX_SOURCE_AGE_MS-Date.now();
     planExpiry=win.setTimeout(()=>{plan=null;salesEvidence={status:'STALE'};if(root.isConnected)renderPlan();},Math.max(0,remaining));
    }
   }catch{plan=salesEvidence=null;}
   finally{
    planLoading=false;
    for(const control of refreshButtons)control.disabled=false;
    if(root.isConnected)renderPlan();
   }
  }
  refreshButtons.push(button(util,'utility-read-plan','Read approved demand plan',refresh));
  refreshButtons.push(button(sales,'sales-read-evidence','Read signed sales evidence',refresh));
 }
 const register=add(util,'div','utility-register');
 const equipment=add(add(util,'label',null,'Electrical consumer '),'select','utility-equipment');
 const quantity=number(util,'utility-quantity','Quantity',1,1000,1);
 const rating=number(util,'utility-rating','Electrical input per item (kW)',0,10000);
 const hours=number(util,'utility-hours','Operating hours/month',0,744);
 const duty=number(util,'utility-duty','Mean load factor',0,1);
 const tariff=number(util,'utility-tariff','Optional INR/kWh',0,1000);
 const result=status(util,'utility-result');
 const saved=new Map();let activePhase=1;
 const required=()=>spineForPhase(activePhase).rows.filter(r=>UTILITY_LOAD_IDS.includes(r.id)).map(r=>r.id);
 const n=v=>Number.isFinite(v)?v.toLocaleString('en-IN',{maximumFractionDigits:2}):'Unknown';
 const restore=()=>{const row=saved.get(equipment.value);quantity.value=row?.quantity??'';rating.value=row?.ratedInputKw??'';hours.value=row?.hours??'';duty.value=row?.dutyFactor??'';};
 function estimate(){
  const ids=required(),inputs=ids.flatMap(id=>saved.has(id)?[saved.get(id)]:[]);
  const t=String(tariff.value).trim()===''?null:read(tariff,0,1000);
  if(String(tariff.value).trim()!==''&&t===null){result.textContent='HOLD_INVALID_INPUT · tariff invalid.';return;}
  const r=estimateUtilityLoad(ids,inputs,t);
  result.textContent=r.status+' · '+inputs.length+'/'+ids.length+' load inputs · connected subtotal '+n(r.connectedKw)+' kW · monthly energy '+n(r.energyKwh)+' kWh · energy charge INR '+n(r.costInr)+'. Missing inputs are not zero; excludes demand charges and taxes.';
 }
 button(util,'utility-save','Set scenario input',()=>{
  const q=read(quantity,1,1000,true),k=read(rating,0,10000),h=read(hours,0,744),d=read(duty,0,1);
  if(!required().includes(equipment.value)||[q,k,h,d].includes(null)){result.textContent='HOLD_INVALID_INPUT · enter valid electrical assumptions.';return;}
  saved.set(equipment.value,{id:equipment.value,quantity:q,ratedInputKw:k,hours:h,dutyFactor:d});estimate();
 });
 button(util,'utility-clear','Remove selected input',()=>{saved.delete(equipment.value);restore();estimate();});
 equipment.addEventListener('change',restore);tariff.addEventListener('input',estimate);
 for(const field of [quantity,rating,hours,duty])field.addEventListener('input',()=>{result.textContent='Unsaved load input · set scenario input to recalculate.';});
 function renderPhase(){
  const p=Number(phase.value);if(![1,2,3].includes(p))return;
  activePhase=p;const data=spineForPhase(p);
  renderPlan();
  summary.textContent=data.name+' · '+data.required+' proposed register items · '+data.modelled+' reference representation flags · '+data.missingInTwin+' not represented · '+utilityTopology(p).length+' conceptual dependency links. 300/month design target, not actual.';
  const selection=equipment.value;equipment.replaceChildren();register.replaceChildren();
  for(const row of data.rows.filter(r=>UTILITY_LOAD_IDS.includes(r.id))){const opt=add(equipment,'option',null,row.name);opt.value=row.id;}
  equipment.value=required().includes(selection)?selection:required()[0]??'';
  for(const [id,label] of SPINE_GROUPS){const rows=data.rows.filter(r=>r.group===id);if(!rows.length)continue;const section=add(register,'section');add(section,'h3',null,label);const list=add(section,'ul');for(const row of rows)add(list,'li',null,row.name+' — '+row.spec+' · '+(row.inTwin?'reference representation':'not represented'));}
  restore();estimate();
 }
 phase.addEventListener('change',()=>{
  renderPhase();
  if(doc.documentElement&&doc.defaultView){
   doc.documentElement.dataset.v8UtilityPhase=String(activePhase);
   doc.dispatchEvent(new doc.defaultView.Event('vaos:v8-utility-phase'));
  }
 });
 renderPhase();
 const tooling=panel('tooling-practice','Tooling and maintenance practice','Reference mould use and inspection schedule. Requests are saved in this browser as practice records.');
 const mould=add(add(tooling,'label',null,'Reference mould '),'select','tooling-mould');
 for(const id of Object.keys(REFERENCE_MOULDS)){
  const option=add(mould,'option',null,id);option.value=id;
 }
 mould.value=Object.keys(REFERENCE_MOULDS)[0];
 const useCount=add(tooling,'p','tooling-use-count');
 const schedule=add(tooling,'p','tooling-schedule');
 const toolingStatus=status(tooling,'tooling-status');
 function showTooling(){
  const entry=REFERENCE_MOULDS[mould.value];
  useCount.textContent='Reference uses: '+entry.uses;
  schedule.textContent=entry.inspection;
  try{
   const record=readFactoryPractice(win.localStorage)['tool:'+mould.value];
   toolingStatus.textContent=record?.request==='Inspection requested in scenario'?record.request:'No practice request recorded.';
  }catch{toolingStatus.textContent='Practice records unavailable in this browser.';}
 }
 button(tooling,'tooling-request','Record practice inspection request',()=>{
  try{requestMouldInspection(win.localStorage,mould.value);showTooling();}
  catch{toolingStatus.textContent='Practice inspection request could not be saved.';}
 });
 mould.addEventListener('change',showTooling);showTooling();
 const equipmentPanel=panel('equipment-status','Department and equipment status','Live equipment telemetry unavailable. The reference scenario contains simulated readings for the frame and fork lines.');
 const showScenario=add(add(equipmentPanel,'label',null,'Show simulated equipment readings '),'input','equipment-scenario');
 showScenario.type='checkbox';
 const scenarioPanel=add(equipmentPanel,'div','equipment-scenario-panel');
 scenarioPanel.hidden=true;
 const section=add(add(scenarioPanel,'label',null,'Department '),'select','equipment-department');
 for(const item of FACTORY_TWO_LINE_SECTIONS){const option=add(section,'option',null,item.name);option.value=item.id;}
 section.value='molding-curing';
 const equipmentSummary=status(scenarioPanel,'equipment-summary');
 const equipmentCards=add(scenarioPanel,'div','equipment-cards');equipmentCards.className='grid2';
 function renderEquipment(){
  const {section:record}=getIsolatedSectionDashboard(section.value);
  const {oeePct,cycleTimeMin,wipUnits,energyKw}=record.metrics;
  equipmentSummary.textContent='SCENARIO · '+record.status.replace('_SCENARIO','')+' · OEE '+oeePct+'% · Cycle '+cycleTimeMin+' min · WIP '+wipUnits+' · '+energyKw+' kW';
  equipmentCards.replaceChildren();
  for(const {id,name,state,...readings} of record.equipment){
   const card=add(equipmentCards,'article');card.className='panel';
   add(card,'h4',null,name);add(card,'p',null,id+' · '+state);
   const list=add(card,'dl');
   for(const [key,value] of Object.entries(readings)){
    const [label,unit]=operatingFields[key]??[key,''];
    add(list,'dt',null,label);
    add(list,'dd',null,[String(value).replaceAll('_',' '),unit].filter(Boolean).join(' '));
   }
  }
 }
 showScenario.addEventListener('change',()=>{
  scenarioPanel.hidden=!showScenario.checked;
  equipmentSummary.textContent='';equipmentCards.replaceChildren();
  if(showScenario.checked)renderEquipment();
 });
 section.addEventListener('change',()=>{if(showScenario.checked)renderEquipment();});
 button(scenarioPanel,'equipment-export','Download simulated equipment analytics',()=>{
  if(!showScenario.checked)return;
  const blob=new Blob([JSON.stringify(exportFactoryAnalyticsPayload(),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=doc.createElement('a');
  link.href=url;link.download='vaos-factory-operational-analytics.json';link.click();
  win.setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 const trial=doc.createElement('details');trial.id='command-dispatch-trial';trial.className='panel';
 trial.innerHTML=`<summary>Compare autoclave dispatch trials</summary>
<p>Recorded simulations · five paired seeds per wait · target 300 accepted bicycles in 22 working days.</p>
<label>Scenario <select id="command-trial-scenario">
<option value="NOMINAL_300">Nominal · 336 starts</option>
<option value="QUALITY_STRESS_300">Quality stress · 350 starts</option>
</select></label>
<table><caption>Partial-batch wait comparison</caption>
<thead><tr><th scope="col">Wait</th><th scope="col">Runs at target</th><th scope="col">Good output range</th><th scope="col">Mean lead (h)</th></tr></thead>
<tbody id="command-trial-rows"></tbody>
</table>
<p id="command-trial-status" role="status"></p>
<a href="/factory-dispatch-trial.json" download>Download 30 simulated runs</a>`;
 root.appendChild(trial);
 if(trial.querySelector)mountDispatchTrial(trial);
 anchor.parentElement.appendChild(root);return true;
}
