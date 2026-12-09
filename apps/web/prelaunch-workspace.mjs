import {summarizeFounderLaunch} from './lib/founder-launch-summary.mjs';
import {runDriverBasedFpaPlan} from './lib/fpa-planner.mjs';
import {PRESET_FPA_SCENARIOS,createScenarioBranchStore,buildScenarioComparisonRows} from './lib/fpa-scenarios.mjs';
import {GENERATIVE_UI_SCHEMA,renderGenerativeComponent} from './lib/generative-ui-registry.mjs';
const $=id=>document.getElementById(id);let model,busy=false;
const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
async function api(body){const r=await fetch('/api/prelaunch-workforce',{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});const j=await r.json();if(r.status===401){location.href='/';throw Error('Sign in required');}if(!r.ok)throw Error(j.error?.code||'Startup workspace unavailable');return j.data;}

function launchMetric(label,value,note){
 const card=node('article');card.className='launch-metric';
 const figure=node('strong',String(value));figure.className='launch-value';
 card.append(figure,node('span',label),node('small',note));return card;
}
function renderLaunchBrief(){
 if(!model)return;
 const brief=summarizeFounderLaunch(model),panel=$('launch-brief'),metrics=$('launch-metrics'),tracks=$('launch-tracks');
 panel.hidden=false;metrics.replaceChildren();tracks.replaceChildren();
 const fullyRecorded=brief.status==='PREPARATION_RECORDED';
 $('launch-state').textContent=fullyRecorded
  ?'Saved preparation confirmed · '+new Date(brief.preparedAt).toLocaleString()+'. No departmental business execution or engineering release is claimed.'
  :brief.status==='PARTIAL_PREPARATION_RECORDED'
    ?'Saved '+brief.recordedDrafts+' eligible-role drafts. Only these unavailable roles remain unprepared: '+brief.unavailableRoles.join(', ')+'. Continue other startup work.'
    :brief.status==='WORKFORCE_HOLD'
    ?'The saved 16-role batch exists, but at least one current role is below its recorded qualification floor. Do not dispatch that role.'
    :brief.status==='EVIDENCE_INCOMPLETE'
      ?'The saved startup batch is incomplete or its evidence is inconsistent. No launch completion is inferred.'
      :'No saved 16-role startup batch is available yet. Prepare the existing workforce to start.';
 metrics.append(
  launchMetric('Registered roles available',brief.workforceReady+'/16','Current roster; not proof of operational execution'),
  launchMetric('Saved role preparations',brief.recordedDrafts+'/16','Prepared worksheets only'),
  launchMetric('Executed business transactions','0','This startup preparation workflow is read-only'),
  launchMetric('Unavailable source gateways',brief.sourceHolds,'Missing data is not treated as an empty business ledger')
 );
 for(const group of brief.tracks){
  const section=node('details');section.className='launch-track';section.open=group.id==='coordinate';
  const heading=node('summary',group.title+' · '+group.roles.length+' prepared drafts');
  section.append(heading,node('p',group.description));
  const grid=node('div');grid.className='launch-role-grid';
  for(const role of group.roles){
   const article=node('article');article.className='launch-role';
   const name=node('h3',role.title),owner=node('p','Owner · '+role.owner);
   const step=node('p',role.nextAction);step.className='launch-task';
   const source=node('p',role.sourceState==='SOURCE_UNAVAILABLE'
     ?'Source unavailable · verify before using numbers'
     :role.sourceState==='EMPTY_LEDGER'
       ?'Verified empty selected source · first real record still required'
       :role.sourceState==='PRELAUNCH_RECORDS'
         ?'Selected prelaunch records · not qualified operating history'
         :'Workforce register only · no external source read');
   source.className='launch-source';
   const missing=node('small',role.missingInputCount+' proposed input fields not yet supplied');
   article.append(name,owner,step,source,missing);grid.append(article);
  }
  section.append(grid);tracks.append(section);
 }
 $('launch-next').textContent=brief.nextAction
  ?'First proposed preparation · '+brief.nextAction.description+
    '. Review and direct the existing employee through Founder Command; this brief has not dispatched a task.'
  :'There is no source-supported next action to display. No task has been dispatched.';
}
function outputs(runs){
 const out=$('outputs');out.replaceChildren();
 if(!Array.isArray(runs)||!runs.length){out.append(node('p','No saved startup output yet.'));return;}
 for(const run of runs){
  const d=node('details');d.className='result';
  let timestamp='Saved result';try{timestamp=new Date(run.preparedAt).toLocaleString();}catch{}
  d.append(node('summary',timestamp+' · '+(Array.isArray(run.outputs)?run.outputs.length:0)+' saved preparation outputs'));
  for(const item of Array.isArray(run.outputs)?run.outputs:[]){
   const article=node('article');article.className='saved-output';
   article.append(node('h3',item.title||'Proposed budget calculation'));
   if(item.schemaVersion==='VAOS_STARTUP_SCENARIO_V1'&&item.classification==='FOUNDER_SUPPLIED_PROPOSAL'&&item.actualRevenueVerified===false&&item.actionAuthorized===false){
    const keys=[['Proposed cost','proposedCostINR'],['Proposed revenue','proposedRevenueINR'],['Proposed margin','proposedMarginINR'],['Proposed funding gap','proposedFundingGapINR']];
    if(keys.every(([,key])=>Number.isFinite(item[key]))){
     const fmt=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value);
     for(const [label,key] of keys)article.append(node('p',label+': '+fmt(item[key])));
     article.append(node('p',item.proposedFundingGapINR>0?'Next: reduce proposed costs or arrange funding before committing this plan.': 'Next: review payment timing, taxes and contingency before committing this plan.'));
     if(item.proposedMarginINR<0)article.append(node('p','Feedback: proposed costs exceed proposed revenue. Revisit pricing, unit costs or scope.'));
     article.append(node('small','Scenario only; no actual income, cash balance or forecast is verified.'));
    }
   }
   if(typeof item.status==='string')article.append(node('p','Recorded: '+item.status+' · not operationally completed'));
   if(Array.isArray(item.steps)&&item.steps.length)article.append(node('p','First suggested action: '+item.steps[0]));
   if(Array.isArray(item.missingInputs))article.append(node('p',item.missingInputs.length+' input fields still unconfirmed'));
   const evidence=node('details');evidence.className='raw-evidence';
   evidence.append(node('summary','Technical source evidence'),node('pre',JSON.stringify(item,null,2)));
   article.append(evidence);d.append(article);
  }
  out.append(d);
 }
}
function employees(){if(!model)return;const q=$('search').value.toLowerCase();$('employees').replaceChildren();for(const e of model.employees){if(!(e.name+' '+e.id+' '+e.jobs.map(j=>j.actionType).join(' ')).toLowerCase().includes(q))continue;const card=node('article');card.className='employee';card.append(node('h3',e.name));card.append(node('p',e.title));card.append(node('p',(e.roleFloorMet?'Registered role available':'Role unavailable')+' · Q'+e.qualificationLevel+' · '+e.jobs.length+' preparation actions'));if(e.recordedAssessment)card.append(node('p','Recorded assessment: '+e.recordedAssessment.status+' · '+e.recordedAssessment.scope));const select=node('select');select.setAttribute('aria-label',e.name+' action');for(const job of e.jobs){const option=node('option',job.actionType);option.value=job.actionType;option.selected=job.actionType===e.firstAction;select.append(option);}card.append(select);const button=node('button','Prepare this action');button.type='button';button.disabled=!e.roleFloorMet||busy;button.addEventListener('click',()=>prepare({operation:'PREPARE_EMPLOYEE',employeeId:e.id,actionType:select.value}));card.append(button);$('employees').append(card);}}
function updatePrepareButton(){$('prepare-all').disabled=busy||!model?.employees?.some(e=>e.roleFloorMet);}
async function prepare(extra){if(busy)return;busy=true;updatePrepareButton();employees();$('status').textContent='Preparing and saving startup outputs…';try{const run=await api({requestId:crypto.randomUUID(),objective:$('objective').value.trim(),...extra});if(model){model.history=[run,...model.history].slice(0,10);outputs(model.history);renderLaunchBrief();}else{outputs([run]);}$('status').textContent='Saved '+run.outputs.length+' preparation outputs. '+(run.unavailableRoles?.length?'Unavailable roles: '+run.unavailableRoles.join(', ')+'. ':'')+'No business effect was executed.';}catch(e){$('status').textContent=String(e.message);}finally{busy=false;updatePrepareButton();employees();}}
async function load(){try{model=await api();$('status').textContent=model.employees.length+' registered employees · '+model.catalogPreparationCount+' catalogued startup preparation actions. Company history is not required.';for(const [name,value]of Object.entries(model.observations)){const e=node('div');e.className='source'+(value.status==='HOLD'?' unavailable':'');e.append(node('strong',name));e.append(node('span',value.status==='HOLD'?'Source unavailable':value.count===0?'Empty ledger — ready for first records':value.count+' selected prelaunch records'));$('sources').append(e);}$('engineering').textContent=model.engineering?.answer||'Proposed engineering source unavailable; worksheets remain available with missing inputs.';for(const s of model.engineering?.sources||[]){const a=node('a',s.path+' · '+s.sha.slice(0,8));a.href=s.url;a.target='_blank';a.rel='noopener';$('engineering-links').append(a);}outputs(model.history);renderLaunchBrief();employees();updatePrepareButton();}catch(e){$('status').textContent='Team or saved history unavailable. You can still calculate and save a founder-entered budget scenario if the draft store is reachable. '+String(e.message);updatePrepareButton();}}
$('search').addEventListener('input',()=>{if(model)employees();});$('prepare-all').addEventListener('click',()=>prepare({operation:'PREPARE_ALL'}));$('scenario').addEventListener('submit',e=>{e.preventDefault();const inputs=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Number(v)]));prepare({operation:'PLAN_SCENARIO',inputs});});
function runFpaUi(){const form=$('fpa-18m-form'),host=$('fpa-generative-host');if(!form||!host)return;host.replaceChildren();try{const inputs=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]));const plan=runDriverBasedFpaPlan({...inputs,horizonMonths:18,iterations:300,seed:42});renderGenerativeComponent(host,{schemaVersion:GENERATIVE_UI_SCHEMA,component:'kpi-strip',provenance:'SCENARIO',title:'18-Month Startup FP&A Summary',subtitle:'Founder-entered BOM/FX/MOQ & working-capital simulation (not certified forecast).',actionAuthorized:false,items:[{label:'Landed BOM / unit',value:plan.base.landedBomUnitInr,unit:'INR'},{label:'Unit contribution',value:plan.base.unitContributionInr,unit:'INR'},{label:'P50 ending cash (M18)',value:plan.monteCarlo.finalP50CashInr,unit:'INR',lower:plan.monteCarlo.finalP10CashInr,upper:plan.monteCarlo.finalP90CashInr},{label:'Funding gap (trough)',value:plan.base.fundingGapInr,unit:'INR',note:'Cash-out prob: '+Math.round(plan.monteCarlo.cashOutProbability*100)+'%'}]});renderGenerativeComponent(host,{schemaVersion:GENERATIVE_UI_SCHEMA,component:'sensitivity-grid',provenance:'SCENARIO',title:'1-Way Sensitivity Analysis',actionAuthorized:false,items:plan.sensitivities.map(s=>({label:s.label,value:s.deltaEndingCashInr,unit:'INR vs base',note:'Funding gap: '+s.fundingGapInr.toLocaleString('en-IN')+' INR'}))});}catch(err){host.append(node('p','FP&A input check: '+String(err?.message||err)));}}
const branchStore=createScenarioBranchStore();
branchStore.saveScenario('Base plan',PRESET_FPA_SCENARIOS.base);
function renderFpaBranches(){const host=$('fpa-branches-host');if(!host)return;host.replaceChildren();const cmp=branchStore.compareAll();if(!cmp.count)return;renderGenerativeComponent(host,{schemaVersion:GENERATIVE_UI_SCHEMA,component:'evidence-table',provenance:'SCENARIO',title:'Saved FP&A Scenario Branches',subtitle:'Side-by-side 18-month Monte Carlo P50 ending cash & funding gap comparison',actionAuthorized:false,items:buildScenarioComparisonRows(cmp.scenarios)});}
for(const btn of document.querySelectorAll('[data-fpa-preset]')){btn.addEventListener('click',()=>{const p=PRESET_FPA_SCENARIOS[btn.dataset.fpaPreset];const form=$('fpa-18m-form');if(!p||!form)return;for(const [k,v] of Object.entries(p)){if(form.elements[k])form.elements[k].value=String(v);}runFpaUi();});}
$('fpa-save-branch')?.addEventListener('click',()=>{const form=$('fpa-18m-form');if(!form)return;const name=$('fpa-branch-name')?.value?.trim()||'Branch';const inputs=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]));try{branchStore.saveScenario(name,inputs);renderFpaBranches();}catch(err){$('status').textContent='Branch save error: '+String(err?.message||err);}});
$('fpa-18m-form')?.addEventListener('submit',e=>{e.preventDefault();runFpaUi();});
runFpaUi();
renderFpaBranches();
load();
