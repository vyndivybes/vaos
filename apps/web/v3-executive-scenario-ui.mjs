/** V3 scenario UI. No network write, AI inference or approval submission. */
import {normalizeExecutiveDemand,runExecutiveScenario} from './factory-command-v5-executive-scenario.mjs';
const money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
export function mountV3ExecutiveScenario({dialog,form,status,output,onResult=()=>{},onInvalidate=()=>{}}={}){
 if(!dialog?.showModal||!form?.elements||!status||!output)return null;
 const controls=form.elements;
 const mode=controls.namedItem('demandMode'),manual=controls.namedItem('manualUnits'),run=controls.namedItem('runScenario');
 if(!mode||!manual||!run)return null;
 let source=null,busy=false;
 function reset(){output.replaceChildren();status.textContent='Enter scenario assumptions and run the paired DES calculation.';onInvalidate();}
 function syncMode(){manual.disabled=mode.value!=='manual';manual.required=!manual.disabled}
 mode.addEventListener('change',syncMode);syncMode();
 form.addEventListener('input',()=>{if(!busy)reset()});
 const close=dialog.querySelector('[data-close-scenario]');
 close?.addEventListener('click',()=>{if(!busy)dialog.close()});
 dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault()});
 function showResult(result){
  output.replaceChildren();
  const last=result.months.at(-1),n=result.months.length;
  output.append(el('h3','Scenario comparison · '+n+' forward months'));
  output.append(el('p',result.demand.kind==='APPROVED_DEMAND_REFERENCE'?'Demand: approved VYNDI plan revision '+result.demand.revision+' · observed '+result.demand.observedAt:'Demand: explicitly entered constant monthly assumption'));
  output.append(el('p','Final baseline cash '+money.format(last.baseline.closingCash)+' · Unit B + material-price scenario '+money.format(last.variant.closingCash)+' · difference '+money.format(last.cashDelta)+'. '+result.simulationRuns+' actual DES runs; repeated demand reuses identical simulated samples.'));
  const wrap=el('div');wrap.className='v3-scenario-table-wrap';wrap.tabIndex=0;wrap.setAttribute('aria-label','Monthly scenario comparison');
  const table=el('table');table.className='v3-approved-plan-table';
  const head=el('thead'),header=el('tr');
  for(const name of ['Month','Demand','Starts','Baseline saleable','Unit B saleable','Baseline sales','Variant sales','Baseline cash','Variant cash','Cash difference']){
   const th=el('th',name);th.scope='col';header.append(th);
  }
  head.append(header);table.append(head);
  const body=el('tbody');
  for(const m of result.months){
   const tr=el('tr');
   for(const value of [m.month,m.demand,m.baseline.grossStarts,m.baseline.saleable,m.variant.saleable,m.baseline.sold,m.variant.sold,money.format(m.baseline.closingCash),money.format(m.variant.closingCash),money.format(m.cashDelta)])tr.append(el('td',String(value)));
   body.append(tr);
  }
  table.append(body);wrap.append(table);output.append(wrap);
  output.append(el('p',result.methodology));
  output.append(el('p','Local review draft only. No actual financial close, approved purchase, delivery SLA, or physical Unit B installation. Compare source assumptions and obtain engineering/finance review before a business decision.'));
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||!form.reportValidity())return;
  let demand,economics;
  try{
   demand=mode.value==='approved'?normalizeExecutiveDemand({source:source??null}):normalizeExecutiveDemand({manualUnits:manual.valueAsNumber});
   economics=Object.fromEntries(['priceInr','prepregPerStartInr','otherPerStartInr','perSaleInr','fixedMonthlyInr','openingCashInr','unitBCapexInr','unitBMonthlyInr','prepregChangePct'].map(k=>[k,controls.namedItem(k)?.valueAsNumber]));
  }catch(err){status.textContent='HOLD · '+err.message;return}
  busy=true;output.replaceChildren();onInvalidate();
  const fields=[...form.querySelectorAll('input,select,button')],prior=fields.map(f=>f.disabled);
  fields.forEach(f=>f.disabled=true);if(close)close.disabled=true;
  status.textContent='Running local DES · no network inference or business writes';
  try{
   const result=await runExecutiveScenario({demand,economics,
    onProgress:({completed,total})=>{status.textContent='DES simulations '+completed+'/'+total},
    yieldControl:()=>new Promise(resolve=>setTimeout(resolve,0))});
   showResult(result);onResult(result);status.textContent='SCENARIO COMPLETE · '+result.simulationRuns+' DES runs · local only';
  }catch(err){output.replaceChildren();onInvalidate();status.textContent='HOLD · '+String(err?.message??err)}
  finally{busy=false;fields.forEach((f,i)=>f.disabled=prior[i]);if(close)close.disabled=false;syncMode()}
 });
 return {setSource(next){source=next;if(mode.value==='approved'&&!busy)reset()},open(){if(!dialog.open)dialog.showModal()}};
}
