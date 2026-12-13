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
 for(const [key,title,fields] of [
  ['risk','Risk register',['Risk and impact','Mitigation','Owner','Review date']],
  ['ncr','Nonconformance and corrective action',['Requirement and observed defect','Affected batch or revision','Containment','Root cause','Corrective action','Owner','Review date']]
 ]){
  const section=add('section','',panel);section.id='v8-'+key;
  add('h3',title,section);
  add('p','Local draft only. Export before leaving this view. Independent review and effectiveness evidence required for closure.',section);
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
   add('li',values.join(' · '),list);
   controls.forEach(input=>input.value='');
   status.textContent=records.length+' open drafts · export to retain';
  });
  button(section,'Export drafts as JSON',()=>{
   if(!records.length){status.textContent='Add a draft first.';return;}
   const a=doc.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));
   a.download='VAOS-'+key+'-drafts.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
 }
}
