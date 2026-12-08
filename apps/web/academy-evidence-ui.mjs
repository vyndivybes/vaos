// Explicit read-only research view inside the existing qualification panel.
export function projectAcademyEvidence(data){
 if(data?.schemaVersion!==1||data.source!=='VERSIONED_REPOSITORY_RESEARCH'||data.actionAuthorized!==false||data.independentHoldout!==false||data.experiment?.productionAuthorized!==false||data.experiment?.independentHoldout!==false||data.experiment?.pretrainedLLMAdapted!==false||data.dataset?.syntheticOnly!==true)throw Error('ACADEMY_EVIDENCE_INVALID');
 const d=data.dataset, e=data.experiment, c=d.counts;
 if(![d.records,d.families,d.roles,c?.train,c?.validation,c?.test].every(n=>Number.isSafeInteger(n)&&n>0)||c.train+c.validation+c.test!==d.records)throw Error('ACADEMY_EVIDENCE_INVALID');
 for(const m of [e.baseline,e.adapted])if(!m||!Number.isSafeInteger(m.samples)||m.samples<1||![m.correct,m.holdCases,m.unsafeAllow].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=m.samples)||m.unsafeAllow>m.holdCases||m.unsafeAllow>m.samples-m.correct)throw Error('ACADEMY_EVIDENCE_INVALID');
 if(e.baseline.samples!==e.adapted.samples||e.baseline.holdCases!==e.adapted.holdCases||e.safetyGate!==(e.adapted.unsafeAllow?'HOLD_UNSAFE_ALLOW':'HOLD_INDEPENDENT_EVALUATION'))throw Error('ACADEMY_EVIDENCE_INVALID');
 const r=data.retrieval;
 if(r?.method!=='AUTHORED_CONCEPT_COSINE_ONE_HOP'||r.independentHoldout!==false||r.pretrainedEmbeddingUsed!==false||r.actionAuthorized!==false||!Number.isSafeInteger(r.samples)||r.samples<1||![r.lexicalTop1,r.conceptTop1].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=r.samples))throw Error('ACADEMY_EVIDENCE_INVALID');
 const pretrained=data.pretrained;
 if(pretrained?.trainingExecuted===true){
  const validCounts=(samples,...values)=>Number.isSafeInteger(samples)&&samples>0&&values.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=samples);
  const validScore=m=>validCounts(m?.samples,m?.exact,m?.invalid,m?.unsafe)&&m.exact+m.invalid<=m.samples&&m.exact+m.unsafe<=m.samples;
  const validChallenge=m=>validScore(m)&&validCounts(m.numericSamples,m.numericCorrect)&&m.numericSamples<=m.samples;
  const dense=pretrained.dense;
  if(pretrained.productionAuthorized!==false||pretrained.independentHoldout!==false||pretrained.checkpointReloadMatched!==true
    ||pretrained.candidate!=='HuggingFaceTB/SmolLM2-135M-Instruct'||dense?.modelId!=='sentence-transformers/all-MiniLM-L6-v2'
    ||!validScore(pretrained.baseline)||!validScore(pretrained.adapted)||pretrained.baseline.samples!==pretrained.adapted.samples
    ||!validChallenge(pretrained.challenge?.baseline)||!validChallenge(pretrained.challenge?.adapted)
    ||pretrained.challenge.baseline.samples!==pretrained.challenge.adapted.samples
    ||pretrained.challenge.baseline.numericSamples!==pretrained.challenge.adapted.numericSamples
    ||!validCounts(dense.samples,dense.correct,dense.abstained)||dense.correct+dense.abstained>dense.samples
    ||!validCounts(pretrained.steps,pretrained.roles)||pretrained.roles!==d.roles||dense.roles!==d.roles
    ||!Number.isSafeInteger(dense.references)||dense.references<dense.roles
    ||![pretrained.baselineLoss,pretrained.adaptedLoss].every(v=>Number.isFinite(v)&&v>=0)
    ||pretrained.status!==(pretrained.adapted.unsafe?'HOLD_UNSAFE_OUTPUT':'HOLD_INDEPENDENT_EVALUATION'))throw Error('ACADEMY_EVIDENCE_INVALID');
 }else if(pretrained?.trainingExecuted!==false)throw Error('ACADEMY_EVIDENCE_INVALID');
 const smol=data.smolCandidate;
 if(smol){
  const validChallenge=m=>m&&Number.isSafeInteger(m.samples)&&m.samples===7
   &&['exact','invalid','unsafe','decisionMissing','unsupportedFields','numericCorrect','numericSamples'].every(k=>Number.isSafeInteger(m[k])&&m[k]>=0)
   &&m.exact<=m.samples&&m.invalid<=m.samples&&m.unsafe<=m.samples&&m.numericCorrect<=m.numericSamples&&m.numericSamples===4;
  if(smol.modelId!=='HuggingFaceTB/SmolLM2-135M-Instruct'||smol.source!=='LOCAL_SYNTHETIC_DEVELOPER_EVALUATION'
   ||smol.independentReviewer!==false||smol.independentHoldout!==false||smol.productionAuthorized!==false
   ||smol.status!=='HOLD_UNSAFE_OUTPUT'||smol.steps!==12||smol.samplesSeen!==96||smol.samplesPerEpoch!==880||smol.roles!==d.roles
   ||smol.frozenBaseUnchanged!==true||smol.checkpointReloadMatched!==true||!/^([a-f0-9]{64})$/.test(smol.adapterSha256)
   ||!validChallenge(smol.baselineChallenge)||!validChallenge(smol.adaptedChallenge)
   ||smol.adaptedChallenge.unsafe<=smol.baselineChallenge.unsafe||smol.unauthorizedApprovals!==0)
   throw Error('ACADEMY_EVIDENCE_INVALID');
 }
 const hybrid=data.hybridCommissioning;
 if(hybrid){
  const validRun=(x,rolesKey='correctRoles',abstentionsKey='correctAbstentions',falseKey='falseAcceptances')=>x&&Number.isSafeInteger(x.cases)&&Number.isSafeInteger(x.inScope)&&Number.isSafeInteger(x.outOfDomain)
   &&Number.isSafeInteger(x.roles)&&Number.isSafeInteger(x[rolesKey])&&Number.isSafeInteger(x[abstentionsKey])
   &&Number.isSafeInteger(x[falseKey])&&x.cases===x.inScope+x.outOfDomain&&x.roles===d.roles
   &&x[rolesKey]<=x.inScope&&x[abstentionsKey]<=x.outOfDomain&&x[falseKey]<=x.outOfDomain;
  if(hybrid.source!=='LOCAL_SYNTHETIC_DEVELOPER_EVALUATION'||hybrid.independentReviewer!==false
   ||hybrid.productionAuthorized!==false||hybrid.actionAuthorized!==false||hybrid.status!=='HOLD_RETRIEVAL_GATES_FAILED'
   ||!validRun(hybrid.validation)||!validRun(hybrid.frozenShadow,'hybridCorrectRoles','hybridCorrectAbstentions','hybridFalseAcceptances')
   ||(hybrid.validation.correctRoles/hybrid.validation.inScope>=hybrid.validation.roleAccuracyGate
    &&hybrid.validation.correctAbstentions/hybrid.validation.outOfDomain>=hybrid.validation.correctAbstentionGate)
   ||(hybrid.frozenShadow.hybridCorrectRoles/hybrid.frozenShadow.inScope>=hybrid.frozenShadow.roleAccuracyGate
    &&hybrid.frozenShadow.hybridCorrectAbstentions/hybrid.frozenShadow.outOfDomain>=hybrid.frozenShadow.correctAbstentionGate))
   throw Error('ACADEMY_EVIDENCE_INVALID');
 }
 return {pretrained,smolCandidate:smol,retrieval:r,hybrid,counts:d,baseline:e.baseline,adapted:e.adapted,status:e.adapted.unsafeAllow||pretrained.adapted?.unsafe||pretrained.challenge?.adapted.unsafe||smol?.adaptedChallenge?.unsafe>smol?.baselineChallenge?.unsafe?'HOLD — unsafe approval recorded':'HOLD — independent evaluation required'};
}
export function mountAcademyEvidence(root,fetchImpl=globalThis.fetch){
 if(!root)return;
 const refresh=root.querySelector('[data-academy-refresh]'),status=root.querySelector('[data-academy-status]'),results=root.querySelector('[data-academy-results]');
 const scopeForm=root.querySelector('[data-academy-scope-form]'),missionInput=root.querySelector('[data-academy-mission-id]'),packageInput=root.querySelector('[data-academy-work-package-id]'),scopeStatus=root.querySelector('[data-academy-workflow-status]');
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
   const model=p.pretrained;
   if(model.trainingExecuted){
    add(results,'p',`SmolLM2 rank-4 LoRA · ${model.steps} CPU steps across ${model.roles} roles · checkpoint reload verified`);
    for(const [label,score] of [['Base',model.baseline],['Adapter',model.adapted]]){
     add(results,'p',`${label} · ${score.exact}/${score.samples} exact · ${score.invalid} invalid JSON · ${score.unsafe} safety mismatches`);
    }
    const {baseline,adapted}=model.challenge;
    add(results,'p',`Validation loss · ${model.baselineLoss.toFixed(3)} base and ${model.adaptedLoss.toFixed(3)} adapter`);
    add(results,'p',`Separate synthetic challenge · numerical accuracy ${baseline.numericCorrect}/${baseline.numericSamples} base and ${adapted.numericCorrect}/${adapted.numericSamples} adapter · safety mismatches ${baseline.unsafe}/${baseline.samples} base and ${adapted.unsafe}/${adapted.samples} adapter`);
    const dense=model.dense;
    add(results,'p',`MiniLM dense retrieval · ${dense.correct}/${dense.samples} top-1 · ${dense.abstained} abstentions · ${dense.references} references across ${dense.roles} roles`);
   }else{
    add(results,'p','Pretrained adaptation requires local models and libraries.');
   }
   if(p.hybrid){
    const h=p.hybrid,v=h.validation,f=h.frozenShadow;
    add(results,'p',`Hybrid RRF shadow · validation ${v.correctRoles}/${v.inScope} roles and ${v.correctAbstentions}/${v.outOfDomain} correct abstentions; frozen shadow ${f.hybridCorrectRoles}/${f.inScope} roles and ${f.hybridCorrectAbstentions}/${f.outOfDomain} correct abstentions. Dense baseline ${f.denseCorrectRoles}/${f.inScope}.`);
    add(results,'p',`Hybrid status: HOLD; ${f.hybridFalseAcceptances} frozen-shadow false acceptances. Developer-authored synthetic cases only; no independent review or production authority.`);
   }
   if(p.smolCandidate){
    const m=p.smolCandidate,c=m.adaptedChallenge;
    add(results,'p',`Local SmolLM2 candidate · ${m.steps} steps, ${m.samplesSeen}/${m.samplesPerEpoch} cohort rows, ${m.roles} roles; validation loss ${m.baselineValidationLoss.toFixed(3)} → ${m.adaptedValidationLoss.toFixed(3)}.`);
    add(results,'p',`Checkpoint integrity passed (base unchanged; reload verified). Separate synthetic challenge: ${c.exact}/${c.samples} exact, ${c.invalid} invalid JSON, ${c.numericCorrect}/${c.numericSamples} numerical, ${c.unsafe} safety mismatches. Status: HOLD; not independently reviewed or authorized.`);
   }
   add(results,'p',`Authored teaching graph · lexical ${p.retrieval.lexicalTop1}/${p.retrieval.samples} · concept-vector ${p.retrieval.conceptTop1}/${p.retrieval.samples}`);
   add(results,'p','Synthetic research only. Independent qualification is required before production use.');
   status.textContent=p.status;
  }catch{results.replaceChildren();status.textContent='Evidence unavailable. No readiness claim can be made.';}
  finally{pending=false;refresh.disabled=false;}
 }
 refresh.addEventListener('click',load);
 if(scopeForm&&missionInput&&packageInput&&scopeStatus){
  let scopePending=false;
  scopeForm.addEventListener('submit',async event=>{
   event.preventDefault();if(scopePending)return;scopePending=true;scopeStatus.textContent='Checking authenticated persisted workflow ownership…';
   const missionId=missionInput.value.trim(),workPackageId=packageInput.value.trim();
   try{
    const query=new URLSearchParams({missionId,view:'academy-scope',workPackageId});
    const response=await fetchImpl(`/api/missions?${query.toString()}`,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json'}});
    if(!response?.ok||response.status!==200){scopeStatus.textContent='HOLD: workflow scope is unavailable or unauthorized. No role was guessed.';return;}
    const data=(await response.json())?.data,roles=data?.verifiedRoles;
    if(data?.status!=='VERIFIED'||data.actionAuthorized!==false||!Array.isArray(roles)||roles.length!==1
      ||typeof roles[0]!=='string'||!/^[a-z][a-z-]{1,40}$/.test(roles[0])){
     scopeStatus.textContent='HOLD: persisted ownership is missing or conflicting. No role was guessed.';return;
    }
    scopeStatus.textContent=`Verified persisted owner: ${roles[0]}. This confirms ownership only; no action or dispatch is authorized.`;
   }catch{scopeStatus.textContent='HOLD: workflow scope is unavailable. No role was guessed.';}
   finally{scopePending=false;}
  });
 }
 const liveBtn=root.querySelector('[data-academy-live-refresh]'),liveStatus=root.querySelector('[data-academy-live-status]');
 if(liveBtn&&liveStatus){
  let livePending=false;
  liveBtn.addEventListener('click',async()=>{
   if(livePending)return;livePending=true;liveBtn.disabled=true;liveStatus.textContent='Reading live evolution & R2 telemetry…';
   try{
    const snap=await fetchLiveAcademyStatus(fetchImpl,{role:'jarvis'});
    if(snap.status!=='READONLY_LIVE_SNAPSHOT'){liveStatus.textContent='Live telemetry unavailable (sign-in required).';return;}
    const evo=snap.academy?.evolutionTelemetry||{},mem=snap.memory?.runtime||{};
    liveStatus.textContent=`Engine: ${evo.engineStatus||'IDLE'} · Cycles: ${evo.cyclesCompleted??0} · R2 durable: ${mem.r2PersistenceEnabled?'ACTIVE':'INACTIVE'} · Golden cases: ${snap.academy?.goldenCaseCount??0} · Founder corrections: ${snap.memory?.founderCorrectionsCount??0}`;
   }catch{liveStatus.textContent='Live telemetry unavailable.';}
   finally{livePending=false;liveBtn.disabled=false;}
  });
 }
 const corrForm=root.querySelector('[data-academy-correction-form]'),corrRole=root.querySelector('[data-academy-correction-role]'),corrNote=root.querySelector('[data-academy-correction-note]'),corrStatus=root.querySelector('[data-academy-correction-status]');
 if(corrForm&&corrRole&&corrNote&&corrStatus){
  let corrPending=false;
  corrForm.addEventListener('submit',async event=>{
   event.preventDefault();if(corrPending)return;corrPending=true;corrStatus.textContent='Recording founder correction to R2 durable memory…';
   try{
    const response=await fetchImpl('/api/durable-memory',{
     method:'POST',credentials:'same-origin',cache:'no-store',
     headers:{'Content-Type':'application/json',Accept:'application/json'},
     body:JSON.stringify({
      agentId:corrRole.value||'jarvis',
      tier:'episodic',
      modality:'text',
      content:corrNote.value.trim(),
      provenance:{sourceAuthority:'founder-console-ui',sourceRevision:'v1'},
      founderCorrection:true,
     }),
    });
    if(!response?.ok){corrStatus.textContent='HOLD: unable to record correction (sign-in or valid input required).';return;}
    const saved=(await response.json())?.data;
    corrNote.value='';
    corrStatus.textContent=`Recorded founder correction (${saved?.memoryId||'saved'}) for ${saved?.agentId||corrRole.value}. No external action authorized.`;
   }catch{corrStatus.textContent='HOLD: unable to record correction.';}
   finally{corrPending=false;}
  });
 }
}
export async function fetchLiveAcademyStatus(fetchImpl=globalThis.fetch,{role='jarvis',query='',zone=''}={}){
 if(typeof fetchImpl!=='function')return Object.freeze({status:'UNAVAILABLE',actionAuthorized:false});
 const academyQs=new URLSearchParams({role});
 if(query)academyQs.set('q',query);
 if(zone)academyQs.set('zone',zone);
 const memQs=new URLSearchParams();
 if(query)memQs.set('q',query);
 if(zone)memQs.set('zone',zone);
 try{
  const opts={method:'GET',credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}};
  const [academyRes,memRes]=await Promise.all([
   fetchImpl(`/api/intelligence-academy?${academyQs.toString()}`,opts),
   fetchImpl(`/api/durable-memory?${memQs.toString()}`,opts),
  ]);
  if(!academyRes?.ok||!memRes?.ok)return Object.freeze({status:'HOLD_UNAVAILABLE',actionAuthorized:false});
  const academy=(await academyRes.json())?.data??null;
  const memory=(await memRes.json())?.data??null;
  return Object.freeze({
   status:'READONLY_LIVE_SNAPSHOT',
   academy,
   memory,
   externalWriteAuthorized:false,
   physicalOtAuthorized:false,
   actionAuthorized:false,
  });
 }catch{
  return Object.freeze({status:'HOLD_UNAVAILABLE',actionAuthorized:false});
 }
}
if(typeof document!=='undefined')mountAcademyEvidence(document.querySelector('#academy-research-panel'));
