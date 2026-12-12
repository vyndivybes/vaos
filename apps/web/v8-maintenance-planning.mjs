import {evaluateMaintenanceScenario} from './factory-command-v5-maintenance.mjs';
import {PROPOSED_EQUIPMENT} from './factory-twin-commissioning.mjs';

// V8 presentation only; all reliability calculations remain in the shared engine.
const FIELDS=Object.freeze([
 ['operatingHours','Historical operating hours',0,1000000],
 ['repairHours','Historical corrective repair hours',0,1000000],
 ['failures','Completed corrective failures',0,1000000,true],
 ['horizonHours','Future exposure window (hours)',0,1000000],
 ['repairCost','Average repair cost per failure (₹)',0,1000000000],
 ['unitsPerDowntimeHour','Lost good bicycles per downtime hour',0,100000],
 ['condition','Assumed condition score',0,100],
 ['reviewThreshold','Condition review threshold',0,100],
 ['degradationPer100Hours','Condition decline per 100 operating hours',0,100],
 ['hoursSinceService','Operating hours since service',0,1000000],
 ['serviceInterval','Service interval (operating hours)',1,1000000],
]);
export function mountV8MaintenancePlanning(doc,{evaluate=evaluateMaintenanceScenario}={}){
 const anchor=doc?.getElementById?.('m34-result');
 if(!anchor?.parentElement||doc.getElementById('v8-maintenance-planning'))return false;
 const panel=doc.createElement('section');panel.id='v8-maintenance-planning';panel.className='panel';
 panel.setAttribute('aria-label','Maintenance reliability planning');
 const add=(tag,text,parent=panel)=>{const el=doc.createElement(tag);el.textContent=text;parent.appendChild(el);return el;};
 add('h3','Maintenance reliability and degradation');
 add('p','Scenario only · proposed equipment · enter hypothetical exposure from one consistent observation window. No live sensors, certified remaining safe life, or real maintenance orders.');
 const result=doc.createElement('p');result.id='v8-maintenance-result';result.setAttribute('aria-live','polite');
 const invalidate=()=>{result.textContent='Inputs changed · previous scenario out of date. Evaluate again.';};
 const assetLabel=add('label','Proposed asset ');assetLabel.className='row';
 const select=doc.createElement('select');select.id='v8-maintenance-assetId';
 for(const asset of PROPOSED_EQUIPMENT){const opt=doc.createElement('option');opt.value=asset.id;opt.textContent=asset.id+' · '+asset.name;select.appendChild(opt);}
 select.value='CURE-01';select.addEventListener('change',invalidate);assetLabel.appendChild(select);
 const inputs=[];
 for(const [key,label,min,max,integer] of FIELDS){
  const wrap=add('label',label+' ');wrap.className='row';
  const input=doc.createElement('input');input.id='v8-maintenance-'+key;input.type='number';input.min=String(min);input.max=String(max);input.step=integer?'1':'any';input.required=true;
  input.addEventListener('input',invalidate);wrap.appendChild(input);inputs.push(input);
 }
 const button=doc.createElement('button');button.id='v8-maintenance-run';button.type='button';button.textContent='Evaluate maintenance scenario';panel.appendChild(button);
 button.addEventListener('click',()=>{
  const input={assetId:select.value};
  for(const [i,[key,,min,max,integer]] of FIELDS.entries()){
   const raw=String(inputs[i].value).trim(),v=Number(raw);
   if(!raw||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isSafeInteger(v))){result.textContent='Invalid input: '+key+'. Enter a supported numeric value.';return;}
   input[key]=v;
  }
  try{
   const r=evaluate(input);
   if(r?.status!=='SCENARIO'||r.assetId!==input.assetId||r.productionWriteAuthorized!==false||r.physicalFactoryVerified!==false||r.maintenanceOrderCreated!==false||r.predictiveModelCalibrated!==false){result.textContent='HOLD · maintenance assumptions or authority validation failed.';return;}
   const n=v=>Number.isFinite(v)?Number(v.toFixed(2)).toLocaleString('en-IN'):'unavailable';
   const unit=(v,s)=>Number.isFinite(v)?n(v)+s:'unavailable';
   result.textContent='SCENARIO · '+r.assetId+' · MTBF '+unit(r.mtbfHours,' h')+' · MTTR '+unit(r.mttrHours,' h')+' · Modeled availability '+unit(r.availabilityPercent,'%')+' · Expected failures '+n(r.expectedFailures)+' · Downtime '+unit(r.expectedDowntimeHours,' h')+' · Lost output '+unit(r.estimatedLostOutput,' bicycles')+' · Repair cost '+(Number.isFinite(r.estimatedRepairCost)?'₹'+n(r.estimatedRepairCost):'unavailable')+' · Condition review '+unit(r.hoursToConditionReview,' operating h')+' · Scheduled service '+unit(r.hoursToScheduledService,' operating h')+' · Next modeled review '+unit(r.nextReviewOperatingHours,' operating h')+' · '+(r.indicator==='REVIEW_DUE_IN_SCENARIO'?'Review due in scenario. ':'Advisory only. ')+'No maintenance order created.';
  }catch{result.textContent='HOLD · maintenance calculation unavailable.';}
 });
 result.textContent='Scenario not run.';panel.appendChild(result);anchor.parentElement.appendChild(panel);return true;
}
