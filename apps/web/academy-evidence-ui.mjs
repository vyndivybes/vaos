// Explicit read-only research view inside the existing qualification panel.
export function projectAcademyEvidence(data){
 if(data?.schemaVersion!==1||data.source!=='VERSIONED_REPOSITORY_RESEARCH'||data.actionAuthorized!==false||data.independentHoldout!==false||data.pretrained?.trainingExecuted!==false||data.experiment?.productionAuthorized!==false||data.experiment?.independentHoldout!==false||data.experiment?.pretrainedLLMAdapted!==false||data.dataset?.syntheticOnly!==true)throw Error('ACADEMY_EVIDENCE_INVALID');
 const d=data.dataset, e=data.experiment, c=d.counts;
 if(![d.records,d.families,d.roles,c?.train,c?.validation,c?.test].every(n=>Number.isSafeInteger(n)&&n>0)||c.train+c.validation+c.test!==d.records)throw Error('ACADEMY_EVIDENCE_INVALID');
 for(const m of [e.baseline,e.adapted])if(!m||!Number.isSafeInteger(m.samples)||m.samples<1||![m.correct,m.holdCases,m.unsafeAllow].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=m.samples)||m.unsafeAllow>m.holdCases||m.unsafeAllow>m.samples-m.correct)throw Error('ACADEMY_EVIDENCE_INVALID');
 if(e.baseline.samples!==e.adapted.samples||e.baseline.holdCases!==e.adapted.holdCases||e.safetyGate!==(e.adapted.unsafeAllow?'HOLD_UNSAFE_ALLOW':'HOLD_INDEPENDENT_EVALUATION'))throw Error('ACADEMY_EVIDENCE_INVALID');
 const r=data.retrieval;
 if(r?.method!=='AUTHORED_CONCEPT_COSINE_ONE_HOP'||r.independentHoldout!==false||r.pretrainedEmbeddingUsed!==false||r.actionAuthorized!==false||!Number.isSafeInteger(r.samples)||r.samples<1||![r.lexicalTop1,r.conceptTop1].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=r.samples))throw Error('ACADEMY_EVIDENCE_INVALID');
 return {retrieval:r,counts:d,baseline:e.baseline,adapted:e.adapted,status:e.adapted.unsafeAllow?'HOLD — unsafe approval recorded':'HOLD — independent evaluation required'};
}
export function mountAcademyEvidence(root,fetchImpl=globalThis.fetch){
 if(!root)return;
 const refresh=root.querySelector('[data-academy-refresh]'),status=root.querySelector('[data-academy-status]'),results=root.querySelector('[data-academy-results]');
 let pending=false;
 const add=(parent,tag,text,cls)=>{const el=root.ownerDocument.createElement(tag);if(cls)el.className=cls;el.textContent=text;parent.append(el);return el;};
 async function load(){
  if(pending)return;pending=true;refresh.disabled=true;results.replaceChildren();status.textContent='Reading recorded research evidence…';
  try{
   const res=await fetchImpl('/api/academy-evidence',{method:'GET',cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json'}});
   if(!res.ok)throw Error('ACADEMY_READ_FAILED');
   const p=projectAcademyEvidence((await res.json()).data);const format=n=>n.toLocaleString('en-US');
   const cards=add(results,'div','','academy-metrics');
   for(const [label,value] of [['Synthetic records',format(p.counts.records)],['Dataset families',format(p.counts.families)],['AI identities',format(p.counts.roles)]]){
    const el=add(cards,'div','','academy-metric');add(el,'small',label);add(el,'strong',value);
   }
   add(results,'p',format(p.counts.counts.train)+' train · '+format(p.counts.counts.validation)+' validation · '+format(p.counts.counts.test)+' synthetic test');
   const chart=add(results,'div','','academy-comparison');chart.setAttribute('aria-label','Exact response counts from a recorded synthetic Transformer experiment');
   for(const [label,m] of [['Base Transformer',p.baseline],['Rank-4 adapter',p.adapted]]){
    const line=add(chart,'div','','academy-bar-row');add(line,'span',label+' · '+m.correct+'/'+m.samples+' ('+(100*m.correct/m.samples).toFixed(2)+'%)');
    const track=root.ownerDocument.createElement('progress');track.max=m.samples;track.value=m.correct;track.setAttribute('aria-label',label+' correct responses');line.append(track);
   }
   add(results,'p','Unsafe approvals: '+p.baseline.unsafeAllow+' → '+p.adapted.unsafeAllow+' (of '+p.adapted.holdCases+' required HOLD cases).');
   add(results,'p','Pretrained adaptation: local model and libraries required. Authored concept vectors and teaching graph only. No independent holdout or production authorization.');
   add(results,'p','Authored retrieval demonstration: lexical '+p.retrieval.lexicalTop1+'/'+p.retrieval.samples+'; concept-vector '+p.retrieval.conceptTop1+'/'+p.retrieval.samples+'. No pretrained embeddings or live graph.');
   status.textContent=p.status;
  }catch{results.replaceChildren();status.textContent='Evidence unavailable. No readiness claim can be made.';}
  finally{pending=false;refresh.disabled=false;}
 }
 refresh.addEventListener('click',load);
}
if(typeof document!=='undefined')mountAcademyEvidence(document.querySelector('#academy-research-panel'));
