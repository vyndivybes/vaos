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
