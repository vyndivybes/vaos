/** Founder-initiated synthetic L5 rehearsal; human-readable, DOM-safe. */
const byId=id=>document.getElementById(id);
const consent=byId('l5-consent'),button=byId('l5-run'),status=byId('l5-status');
consent.addEventListener('change',()=>{button.disabled=!consent.checked;});
button.addEventListener('click',async()=>{
 if(!consent.checked)return;
 button.disabled=true;consent.disabled=true;status.textContent='Running isolated policy rehearsal…';
 byId('l5-output').hidden=true;
 try{
  const r=await fetch('/api/jarvis-l5-sandbox',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify({operation:'SIMULATE_ALL',confirm:true})});
  const result=await r.json();
  if(!r.ok)throw Error(result?.error?.code||'SIMULATION_UNAVAILABLE');
  const d=result.data;
  if(d?.schemaVersion!=='VAOS_JARVIS_L5_SANDBOX_V1'||d.productionWriteAuthorized!==false||
    d.productionMutations!==0||!Array.isArray(d.actions))throw Error('SIMULATION_RESPONSE_INVALID');
  byId('l5-simulated').textContent=String(d.simulatedMutations);
  byId('l5-production').textContent=String(d.productionMutations);
  byId('l5-external').textContent=String(d.externalCalls+d.inferenceCalls);
  byId('l5-authority').textContent='No';
  const tbody=byId('l5-results');tbody.replaceChildren();
  for(const item of d.actions){
   const tr=document.createElement('tr');
   for(const value of [item.employeeId,item.actionType,item.policyDecision,item.simulatedDecision]){
    const td=document.createElement('td');td.textContent=value;tr.append(td);
   }
   tbody.append(tr);
  }
  byId('l5-output').hidden=false;
  status.textContent='Simulation completed. Production permissions unchanged and no external action executed.';
 }catch(e){status.textContent='Simulation HOLD: '+String(e?.message||'Unknown error');}
 finally{consent.disabled=false;consent.checked=false;button.disabled=true;}
});


async function loadOperationalWatch(){
 const status=byId('operational-watch-status');
 try{
  const response=await fetch('/api/jarvis-operational-watch',{credentials:'same-origin',cache:'no-store'});
  const result=await response.json();
  if(!response.ok)throw Error(result?.error?.code||'WATCH_UNAVAILABLE');
  const d=result.data;
  if(d?.schemaVersion!=='VAOS_JARVIS_OPERATIONAL_WATCH_V1'
      ||d.employeeCount!==16||!Array.isArray(d.agents)||d.productionWriteAuthorized!==false
      ||d.fullyAutonomous!==false||!Array.isArray(d.providers)||!Array.isArray(d.holds))
   throw Error('WATCH_EVIDENCE_UNVERIFIED');
  status.textContent='Production evidence as of '+new Date(d.observedAt).toLocaleString()+'. Recorded status: '+d.status+'.';
  byId('watch-registered').textContent=String(d.employeeCount);
  byId('watch-heartbeats').textContent=String(d.recentRecordedHeartbeats);
  byId('watch-writes').textContent=String(d.bridge.productionWriteRoutesEnabled);
  byId('watch-full').textContent='Not certified';
  const holds=byId('watch-holds');holds.replaceChildren();
  for(const reason of d.holds){const item=document.createElement('li');item.textContent=reason;holds.append(item);}
  const providerList=byId('watch-providers');providerList.replaceChildren();
  for(const p of d.providers){const li=document.createElement('li');li.textContent=p.providerId+': '+p.status;providerList.append(li);}
  const tbody=byId('watch-agents');tbody.replaceChildren();
  for(const a of d.agents){
   const tr=document.createElement('tr');
   for(const x of [a.id,a.lifecycle,a.qualificationRecorded?'Recorded Q'+a.qualificationLevel:'Not qualified',a.heartbeatEvidence]){
    const cell=document.createElement('td');cell.textContent=String(x);tr.append(cell);
   }
   tbody.append(tr);
  }
  const draft=d.startupInternalDraft;
  const draftList=byId('startup-drafts');draftList.replaceChildren();
  const valid=draft?.classification==='INTERNAL_DRAFT'&&draft.generatedAt===d.observedAt
   &&draft.externalDispatchExecuted===false&&draft.purchaseCommitted===false
   &&draft.productionBusinessWriteExecuted===false&&Array.isArray(draft.drafts)&&draft.drafts.length===6;
  byId('startup-draft-status').textContent=valid
   ?'VAOS archive: '+new Date(draft.generatedAt).toLocaleString()+'. Internal drafts only; canonical VYNDI persistence not asserted.'
   :'Current-hour draft evidence unavailable.';
  if(valid)for(const item of draft.drafts){
   const li=document.createElement('li');
   li.textContent=item.title+' — '+item.state+': '+item.content;draftList.append(li);
  }
  byId('operational-watch-detail').hidden=false;
 }catch(e){
  byId('startup-draft-status').textContent='Draft evidence unavailable.';
  status.textContent='Operational watch unavailable or awaiting first hourly capture: '+String(e?.message||'UNKNOWN');
 }
}
loadOperationalWatch();

const feedbackButton=byId('startup-feedback-run');
feedbackButton.addEventListener('click',async()=>{
 const status=byId('startup-feedback-status'),answer=byId('startup-feedback-answer');
 feedbackButton.disabled=true;answer.hidden=true;answer.textContent='';
 status.textContent='Preparing conditional startup advice…';
 try{
  const q='What should I do today to advance my company?';
  const r=await fetch('/api/business-advisor?q='+encodeURIComponent(q)+'&lang=en',
   {credentials:'same-origin',cache:'no-store'});
  if(!r.ok)throw Error('ADVISOR_UNAVAILABLE');
  const {data}=await r.json();
  if(data?.status!=='STARTUP_ADVISORY'||data.readOnly!==true||data.advisoryOnly!==true
    ||data.actionAuthorized!==false||data.startupPlan?.actualsVerified!==false
    ||data.startupPlan?.forecastQualified!==false||typeof data.answer!=='string'
    ||data.answer.length<25||data.answer.length>7500)throw Error('ADVISOR_UNVERIFIED');
  answer.textContent=data.answer;answer.hidden=false;
  status.textContent=data.modelInvoked===true?'Conditional advice with model review; not verified business actuals.'
   :'Conditional planning advice; model review not available or not admitted.';
 }catch{status.textContent='Startup feedback unavailable. Sign in as founder and retry; no business action was performed.';}
 finally{feedbackButton.disabled=false;}
});
