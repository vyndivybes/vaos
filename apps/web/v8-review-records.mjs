export function materialPlan(d,starts){
 if(!Number.isSafeInteger(starts)||starts<1||starts>100000||!d.scopeConfirmed||!d.cadSha256||!d.bom.length)throw Error('Missing scope, CAD reference, BOM or quantity');
 return d.bom.map(item=>{
  const qty=item.qty*starts;
  if(!Number.isSafeInteger(qty)||qty<=0)throw Error('Invalid quantity');
  return {id:item.id,qty};
 });
}

export function mountReviewRecords(doc,panel,add){
 const button=(parent,label,action)=>{
  const b=add('button',label,parent);b.type='button';b.addEventListener('click',action);return b;
 };
 const compare=add('section','',panel);
 add('h3','Matched simulation runs',compare);
 add('p','Fixed scenarios · 22 days · 20 shared seeds per case. The constrained engine adds scheduled releases, finite buffers, transport and kit inventory. These samples do not update financial inputs or certify output.',compare);
 const output=add('div','',compare);output.setAttribute('aria-live','polite');
 const run=button(compare,'Compare both engines',async()=>{
  run.disabled=true;output.textContent='Running paired simulations…';
  try{
   const {compareScenarios}=await import('./v8-comparison.mjs');
   const rows=[];
   await compareScenarios(row=>rows.push(row),()=>panel.isConnected);
   output.textContent='';
   for(const row of rows)add('p',row,output);
  }catch{output.textContent='HOLD · matched simulations unavailable.';}
  finally{run.disabled=false;}
 });
 const message=add('p','',panel);message.setAttribute('role','status');
 const renderers=[];
 let busy=false;
 async function sync(body){
  if(busy)return false;
  busy=true;
  message.textContent=body?'Saving…':'Loading register…';
  try{
   const response=await fetch('/api/quality-register',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
   const data=await response.json();
   if(!response.ok){message.textContent=typeof data.error==='string'?data.error:'Register unavailable';return false;}
   for(const render of renderers)render(data.records);
   message.textContent=body?'Saved to register':'Register loaded';
   return true;
  }catch{message.textContent='Register unavailable. Refresh to check saved records. Local drafts can still be exported.';return false;}
  finally{busy=false;}
 }
 button(panel,'Refresh saved records',()=>sync());
 for(const [key,title,fields] of [
  ['risk','Risk register',['Risk and impact','Mitigation','Owner','Review date']],
  ['ncr','Nonconformance and corrective action',['Requirement and observed defect','Affected batch or revision','Containment','Root cause','Corrective action','Owner','Review date']]
 ]){
  const section=add('section','',panel);section.id='v8-'+key;
  add('h3',title,section);
  add('p','Drafts stay local until submitted. Founder approval permits follow-up only. Independent review and effectiveness evidence required for closure.',section);
  const controls=fields.map(name=>{
   const label=add('label',name,section);label.className='row';
   const input=add('input','',label);input.type=name==='Review date'?'date':'text';input.maxLength=500;
   return input;
  });
  const records=[];
  const status=add('p','No drafts',section);status.setAttribute('role','status');
  const list=add('ol','',section);
  button(section,'Add draft',()=>{
   const values=controls.map(input=>input.value.trim());
   if(values.some(v=>!v)){status.textContent='Complete all fields before adding a draft.';return;}
   records.push({status:'OPEN_DRAFT',type:key,created:new Date().toISOString(),...Object.fromEntries(fields.map((f,i)=>[f,values[i]]))});
   const row=add('li',values.join(' · '),list);
   const id=crypto.randomUUID();
   const submit=button(row,'Submit for review',async()=>{
    if(await sync({action:'submit',id,type:key,values})){
     submit.disabled=true;submit.textContent='Submitted';
    }
   });
   controls.forEach(input=>input.value='');
   status.textContent=records.length+' open drafts · export to retain';
  });
  button(section,'Export drafts as JSON',()=>{
   if(!records.length){status.textContent='Add a draft first.';return;}
   const a=doc.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));
   a.download='VAOS-'+key+'-drafts.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });

  const saved=add('div','',section);
  renderers.push(all=>{
   saved.replaceChildren();
   const rows=all.filter(r=>r.type===key);
   add('h4','Saved records · '+rows.length,saved);
   for(const record of rows){
    const card=add('article','',saved);
    add('strong',record.values[0],card);
    fields.slice(1).forEach((field,i)=>add('p',field+' · '+record.values[i+1],card));
    for(const event of record.history)add('p',[event.status.replaceAll('_',' '),event.actor,event.at,event.reason].filter(Boolean).join(' · '),card);
    if(record.history.at(-1).status!=='SUBMITTED')continue;
    const reason=add('input','',add('label','Decision reason',card));reason.maxLength=500;
    for(const [action,label] of [['APPROVED_FOR_FOLLOW_UP','Approve follow-up'],['RETURNED','Return for revision']]){
     button(card,label,()=>{
      if(!reason.value.trim()){reason.focus();message.textContent='Enter a decision reason';return;}
      sync({id:record.id,action,reason:reason.value.trim()});
     });
    }
   }
  });
 }
 if(doc.defaultView)void sync();
}
