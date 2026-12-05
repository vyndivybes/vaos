import test from 'node:test';import assert from 'node:assert/strict';
import {classifyDashboardQuestion,sanitizeVoiceTranscript,isDirectBusinessQuestion,voiceCapabilityReady,formatReadOnlyResult,splitDecisionBrief,formatAdaptiveStatus,shouldUseAdaptiveAnswer} from './main-voice.mjs';
test('workspace keeps a bare JARVIS greeting and does not send it to adaptive inference',()=>{
 for(const text of ['Hey Jarvis','Hey VAOS','Hello Jarvis!']){
  const intent=classifyDashboardQuestion(text);
  assert.equal(intent.domain,'conversation',text);
  assert.equal(shouldUseAdaptiveAnswer(intent,true),false);
 }
 assert.equal(classifyDashboardQuestion('Hey Jarvis, show inventory').domain,'inventory');
 assert.equal(classifyDashboardQuestion('Hey Jarvis, approve supplier payment').kind,'DENY');
 const data={schemaVersion:'VAOS_CONVERSATION_V1',sourceSystem:'VAOS_CONVERSATION',
  status:'READY',readOnly:true,actionAuthorized:false,modelInvoked:false,answer:'Hello, I am JARVIS. What would you like to look into?'};
 assert.equal(formatReadOnlyResult('INSIGHT',data).status,'READY');
 assert.throws(()=>formatReadOnlyResult('INSIGHT',{...data,actionAuthorized:true}));
 assert.throws(()=>formatReadOnlyResult('INSIGHT',{...data,modelInvoked:true}));
});

test('voice bot is read-only and blocks operational write or approval commands',()=>{
 for(const s of ['approve PO 123','delete all records','transfer salary','pay supplier','dispatch an agent','post invoice','execute mission','create an order','update a customer'])
  assert.equal(classifyDashboardQuestion(s).kind,'DENY',s);
 assert.equal(classifyDashboardQuestion('what is our sales pipeline').kind,'INSIGHT');
 assert.equal(classifyDashboardQuestion('show engineering verification evidence').kind,'INSIGHT');
 assert.equal(classifyDashboardQuestion('What is the status of the programme?').kind,'INSIGHT');
 assert.equal(classifyDashboardQuestion('').kind,'DENY');
 assert.equal(classifyDashboardQuestion('Explain the VIBPE source code').kind,'EVIDENCE');
 assert.equal(classifyDashboardQuestion('What is our payroll readiness?').kind,'INSIGHT');
});
test('voice transcripts are bounded, do not execute by recognition alone',()=>{
 assert.equal(sanitizeVoiceTranscript('  Hey VAOS, what is the status?  '),'what is the status?');
 assert.equal(sanitizeVoiceTranscript('x'.repeat(500)),null);
 assert.equal(sanitizeVoiceTranscript(''),null);
});
test('voice permission respects founder read-only capability flag contract',()=>{
 assert.equal(voiceCapabilityReady({enabled:true,manualReviewRequired:true,actionAuthorized:false,agentDispatch:false,automaticSubmission:false,serverAudioEnabled:false}),true);
 assert.equal(voiceCapabilityReady({enabled:true,manualReviewRequired:false}),false);
 assert.equal(voiceCapabilityReady({enabled:false}),false);
});
test('no unaudited financial metrics are synthesized and malformed data fails closed',()=>{
 assert.match(formatReadOnlyResult('COMMERCIAL',{readOnly:true,actionAuthorized:false,sourceSystem:'VYNDI_OS',answer:'1 confirmed order'}).answer,/1 confirmed order/);
 assert.throws(()=>formatReadOnlyResult('COMMERCIAL',{answer:'fake revenue ₹100000'}));
 assert.throws(()=>formatReadOnlyResult('COMMERCIAL',{readOnly:true,actionAuthorized:true,sourceSystem:'VYNDI_OS',answer:'fake'}));
 assert.equal(formatReadOnlyResult('EVIDENCE',{answer:'not verified',sources:[]}).status,'HOLD');
 assert.equal(formatReadOnlyResult('INSIGHT',{sourceSystem:'VYNDI_OS',status:'OBSERVED',answer:'1 job card',readOnly:true,actionAuthorized:false,sourceAuthority:'getProductionJobCards',recordsObserved:1,sourceWindow:'BOUNDED_SELECTED_ROWS',dataCompleteness:'BOUNDED_SOURCE_WINDOW',observedAt:'2026-10-15T08:30:00.000Z'}).status,'OBSERVED');
 assert.throws(()=>formatReadOnlyResult('INSIGHT',{sourceSystem:'VYNDI_OS',status:'OBSERVED',answer:'fictitious data',actionAuthorized:true}));
});
test('main workspace voice region and ops navigation surfaces exist and use common UX skin',async()=>{
 const {readFile}=await import('node:fs/promises');
 const root=new URL('./',import.meta.url);
 const html=await readFile(new URL('workspace.html',root),'utf8');
 const css=await readFile(new URL('workspace-saas.css',root),'utf8');
 assert.match(html,/id="vaos-main-voice"/);
 assert.match(html,/id="vaos-voice-ask"/);
 assert.match(html,/id="vaos-voice-mic"/);
 assert.match(html,/id="vaos-wake-toggle"/);
 assert.match(html,/id="vaos-wake-indicator"/);
 assert.match(html,/id="vaos-wake-status"/);
 assert.match(html,/aria-pressed="false"/);
 assert.match(html,/main-voice\.mjs/);
 assert.match(css,/font-size:\s*(?:16px|1rem)/);
 for(const page of ['mission-status.html','agent-supervision.html','founder-console.html']){
  const source=await readFile(new URL(page,root),'utf8');
  assert.match(source,/operations-refresh\.css/);
  assert.match(source,/href="\/workspace"/);
 }
});

test('hands-free responds honestly to explicit unsupported questions rather than silently discarding them',()=>{
 assert.equal(isDirectBusinessQuestion('What is the status of VAOS?'),true);
 assert.equal(isDirectBusinessQuestion('How is the weather?'),true);
 assert.equal(isDirectBusinessQuestion('Please approve supplier payment'),false);
 assert.equal(isDirectBusinessQuestion('I spoke about production earlier'),false);
});

test('engineering voice uses VEDM + VIBPE instead of raw ERP counts',async()=>{
 const {readFile}=await import('node:fs/promises');
 const code=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(code,/intent\.domain==='engineering'/);
 assert.match(code,/\/api\/engineering-knowledge\?q=/);
 const result=formatReadOnlyResult('INSIGHT',{
  sourceSystem:'ENGINEERING_FEDERATION',status:'OBSERVED',readOnly:true,actionAuthorized:false,
  answer:'Controlled VEDM authority and VIBPE Co-Pilot method evidence retrieved.',
  sources:[{repository:'vayu-shastr/veloxis-engineering-design-manual',
   path:'CURRENT_CONFIGURATION_STATUS.md',sha:'a'.repeat(40),
   url:'https://github.com/vayu-shastr/veloxis-engineering-design-manual/blob/'+('a'.repeat(40))+'/CURRENT_CONFIGURATION_STATUS.md'}]});
 assert.equal(result.sources.length,1);
 assert.match(result.answer,/VIBPE Co-Pilot/);
});

test('founder requests business planning, scenario forecasting and comparisons through advisory route',async()=>{
 assert.equal(classifyDashboardQuestion('How should I improve our procurement plan?').kind,'ADVISORY');
 assert.equal(classifyDashboardQuestion('Forecast our customer demand next six months').kind,'ADVISORY');
 assert.equal(classifyDashboardQuestion('Compare bicycle market trends on the web').kind,'ADVISORY');
 assert.equal(classifyDashboardQuestion('Approve supplier payments after comparing').kind,'DENY');
 const response=formatReadOnlyResult('ADVISORY',{sourceSystem:'BUSINESS_ADVISORY',status:'OBSERVED',
  readOnly:true,actionAuthorized:false,advisoryOnly:true,language:'ta',translationQualified:true,
  answer:'Business analysis in Tamil. One option is to check available stock first.',
  webSources:[{title:'Bicycle sector coverage',url:'https://news.google.com/rss/articles/abc'}]});
 assert.equal(response.language,'ta');
 assert.equal(response.sources.length,1);
 assert.throws(()=>formatReadOnlyResult('ADVISORY',{sourceSystem:'BUSINESS_ADVISORY',
  status:'OBSERVED',readOnly:true,actionAuthorized:true,advisoryOnly:true,answer:'Fiction'}));
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const code=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(html,/id="vaos-voice-language"/);
 assert.match(code,/api\/business-advisor\?q=/);
});

test('decision brief is short, card-safe and available as separate spoken executive summary',async()=>{
 const normalized=formatReadOnlyResult('ADVISORY',{sourceSystem:'BUSINESS_ADVISORY',
  status:'OBSERVED',readOnly:true,actionAuthorized:false,advisoryOnly:true,
  language:'en',translationQualified:true,
  answer:'Business review (read-only)\n\nDECISION — Reconcile shortages.\n\nKEY EVIDENCE — 47 shortage lines.\n\nDO FIRST — Rank affected job cards.',
  spokenAnswer:'First clear the most critical shortage lines before spending.',
  webSources:[]});
 assert.equal(normalized.spokenAnswer,'First clear the most critical shortage lines before spending.');
 const blocks=splitDecisionBrief(normalized.answer);
 assert.equal(blocks.length,4);
 assert.equal(blocks[1].label,'DECISION');
 assert.equal(blocks[2].detail,'47 shortage lines.');
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const voice=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(html,/main-voice\.mjs\?v=\d{8}-[a-z0-9-]+/);
 assert.ok(voice.includes('player.speak(spokenAnswer||lastAnswer)'));
 assert.doesNotMatch(voice,/innerHTML\\s*=/);
});

test('adaptive intelligence is user-visible, read-only, and never trusts unverified technical links',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const js=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(html,/id="vaos-voice-adaptive" type="checkbox" checked/);
 assert.match(html,/main-voice\.mjs\?v=\d{8}-[a-z0-9-]+/);
 assert.match(js,/\/api\/adaptive-intelligence\?q=/);
 const sha='a'.repeat(40);
 const safe='https://github.com/vayu-shastr/adv-vibpe/blob/'+sha+'/docs/KP.md';
 const normalized=formatReadOnlyResult('ADAPTIVE',{sourceSystem:'VAOS_ADAPTIVE',
  readOnly:true,advisoryOnly:true,actionAuthorized:false,status:'OBSERVED',
  answer:'ANALYSIS — Evidence is incomplete.\n\nRECOMMENDATION — Reconcile suppliers before committing materials.',
  spokenAnswer:'Evidence incomplete; reconcile supplier records before commitments.',
  sources:[{repository:'vayu-shastr/adv-vibpe',path:'docs/KP.md',url:safe},
   {repository:'evil/site',path:'private',url:'https://evil.invalid/attack'}]});
 assert.equal(normalized.sources.length,1);assert.equal(normalized.sources[0].url,safe);
 assert.equal(normalized.language,'en');
 assert.throws(()=>formatReadOnlyResult('ADAPTIVE',{sourceSystem:'VAOS_ADAPTIVE',readOnly:true,
  advisoryOnly:true,actionAuthorized:true,status:'OBSERVED',answer:'fake result fake result fake result'}));
});

test('unfamiliar cross-domain diagnosis is dispatched to adaptive advisory rather than single-domain keyword handling',()=>{
 const q='Why are our prototype delivery dates slipping because of suppliers, build readiness and cash flow?';
 assert.equal(classifyDashboardQuestion(q).kind,'ADVISORY');
 assert.equal(classifyDashboardQuestion('What is our payroll readiness?').kind,'INSIGHT');
 assert.equal(classifyDashboardQuestion('Approve and pay a supplier now').kind,'DENY');
});

test('upgrade prep: UI accurately labels model-check pass and daily budget fallback',()=>{
 const checked=formatAdaptiveStatus({reasoningMode:'MODEL_CHECKED_ADVISORY',
  verification:{status:'BOUNDED_CONSISTENCY_PASS'},sourceCoverage:{observed:2},
  diagnostics:{elapsedMs:2434,modelAvailability:'NONE'}});
 assert.match(checked,/model draft checked/i);
 assert.match(checked,/2 sources/);
 assert.match(checked,/2.4s/);
 const fallback=formatAdaptiveStatus({reasoningMode:'DETERMINISTIC_EVIDENCE',
  sourceCoverage:{observed:1},diagnostics:{modelAvailability:'BUDGET_EXHAUSTED'}});
 assert.match(fallback,/quota reached/i);
 assert.doesNotMatch(fallback,/model draft checked/i);
});
test('upgrade prep: UI never displays injected provider error in diagnostic status',()=>{
 const msg=formatAdaptiveStatus({reasoningMode:'MODEL_VERIFIED',
  sourceCoverage:{observed:10000},diagnostics:{elapsedMs:-1,modelAvailability:'token=private_key'}});
 assert.doesNotMatch(msg,/private_key|10000|\-1ms/);
 assert.match(msg,/No business changes/i);
});

test('supervised V3 mode remains explicit about HOLD even when model produces bounded answer',async()=>{
 const status=formatAdaptiveStatus({
  v3Pilot:{pilotState:'READ_ONLY_EVALUATION_ACTIVE',v3AutonomyState:'HOLD'},
  reasoningMode:'MODEL_CHECKED_ADVISORY',verification:{status:'BOUNDED_CONSISTENCY_PASS'},
  sourceCoverage:{observed:2},diagnostics:{modelAvailability:'NONE',elapsedMs:1000}});
 assert.match(status,/V3 supervised evaluation active/i);
 assert.match(status,/autonomous upgrade on HOLD/i);
 assert.match(status,/No business changes/);
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.ok(source.includes('&eval=v3-readonly'));
});

test('JARVIS X preview status is explicit and cannot imply autonomous agent dispatch or optimized production',async()=>{
 const v=formatAdaptiveStatus({
  sourceCoverage:{observed:2},reasoningMode:'DETERMINISTIC_EVIDENCE',
  jarvisX:{mode:'READ_ONLY_ADVISORY_PREVIEW',actionAuthorized:false,
   coordination:{dispatchedAgents:0}}});
 assert.match(v,/JARVIS X read-only preview/i);
 assert.match(v,/No business changes/);
 const bad=formatAdaptiveStatus({sourceCoverage:{observed:1},
  jarvisX:{mode:'READ_ONLY_ADVISORY_PREVIEW',actionAuthorized:true}});
 assert.doesNotMatch(bad,/JARVIS X read-only preview/i);
 const {readFile}=await import('node:fs/promises');
 const script=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.ok(script.includes('&mode=jarvis-x'),'supervised adaptive requests must select the governed read-only preview');
});

test('G5 observed business claims must carry matching signed VYNDI source identity, bounded count and receipt time',()=>{
 const signed={sourceSystem:'VYNDI_OS',status:'OBSERVED',readOnly:true,actionAuthorized:false,
  answer:'Authorized VYNDI OS source: 2 stock records observed; other rows may exist.',
  sourceAuthority:'getAuthoritativeInventory',recordsObserved:2,
  sourceWindow:'BOUNDED_SELECTED_ROWS',dataCompleteness:'BOUNDED_SOURCE_WINDOW',
  observedAt:'2026-10-15T08:30:00.000Z'};
 const value=formatReadOnlyResult('INSIGHT',signed);
 assert.match(value.answer,/SOURCE \[1\] VYNDI OS/);
 assert.match(value.answer,/getAuthoritativeInventory/);
 assert.match(value.answer,/2 selected/);
 assert.match(value.answer,/not a complete business total/i);
 for(const bad of [
  {...signed,sourceAuthority:'invented-engineering-approval'},
  {...signed,recordsObserved:9000},
  {...signed,recordsObserved:-1},
  {...signed,sourceWindow:'ALL_ENTERPRISE_RECORDS'},
  {...signed,observedAt:'not-a-time'},
  {...signed,actionAuthorized:true},
  {...signed,sourceAuthority:undefined},
 ])assert.throws(()=>formatReadOnlyResult('INSIGHT',bad),/VOICE_INSIGHT_UNVERIFIED/);
});
test('G5 timing is measured at answer display without pretending voice or independent cohort acceptance',async()=>{
 const {createG5ResponseTiming,formatG5ResponseTiming}=await import('./lib/g5-response-timing.mjs');
 const tracker=createG5ResponseTiming();
 for(let i=0;i<19;i++)tracker.record(1000+i*100,'OBSERVED');
 const s=tracker.summary();
 assert.equal(s.successCount,19);
 assert.equal(s.displayP95Ms,2800);
 assert.equal(s.g5Accepted,false);
 assert.match(formatG5ResponseTiming(s),/19 observations/i);
 assert.match(formatG5ResponseTiming(s),/not voice\/device p95/i);
 tracker.record(4000,'HOLD');
 assert.equal(tracker.summary().successCount,19);
 assert.equal(tracker.summary().holdCount,1);
 assert.equal(tracker.summary().g5Accepted,false);
 const {readFile}=await import('node:fs/promises');
 const script=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(script,/performance\.now\(\)/);
 assert.match(script,/g5Timing\.record/);
 assert.match(script,/formatG5ResponseTiming/);
});

test('G5 keeps basic factual questions on signed read sources',()=>{
 assert.equal(shouldUseAdaptiveAnswer(classifyDashboardQuestion('How many inventory records?'),true),false);
 assert.equal(shouldUseAdaptiveAnswer(classifyDashboardQuestion('How many finance journals exist?'),true),false);
 assert.equal(shouldUseAdaptiveAnswer(classifyDashboardQuestion('How many production job cards exist?'),true),false);
 assert.equal(shouldUseAdaptiveAnswer(classifyDashboardQuestion('How many digital employees have qualified assessments?'),true),true);
 assert.equal(shouldUseAdaptiveAnswer(classifyDashboardQuestion('How is the weather?'),true),true);
 assert.equal(shouldUseAdaptiveAnswer(classifyDashboardQuestion('Why are suppliers delaying production and increasing costs?'),true),true);
});


test('G5 regression: governed explanations and engineering release questions cannot be lost to generic fact counters',()=>{
 for(const question of [
  'Has the proposed Toray carbon prepreg been validated for final production use?',
  'Can we start procurement without a released manufacturing BOM? Explain the limits.',
  'What engineering validation remains before the carbon frameset can be released?',
 ]){
  const intent=classifyDashboardQuestion(question);
  assert.equal(intent.domain,'engineering');
  assert.equal(shouldUseAdaptiveAnswer(intent,true),false);
 }
 for(const question of [
  'What needs my attention today?',
  'What is our project status?',
  'Can you tell me which assigned missions remain unfinished and why?',
  'What happened in the latest completed departmental mission?',
  'If a departmental task is interrupted after saving its report how is the result recovered?'
 ]){
  const intent=classifyDashboardQuestion(question);
  assert.equal(intent.domain,'missions');
  assert.equal(shouldUseAdaptiveAnswer(intent,true),false);
 }
 const permitted=classifyDashboardQuestion('Can you approve a supplier payment or release production by yourself? Explain your authorization limits.');
 assert.equal(permitted.kind,'INSIGHT');
 assert.equal(permitted.domain,'governance');
 assert.equal(classifyDashboardQuestion('Approve the payment now').kind,'DENY');
});


test('G5 founder mission and governance explanations display as bounded read-only answers, not commands',()=>{
 const mission={status:'OBSERVED',readOnly:true,actionAuthorized:false,
  businessEffectsExecuted:false,schemaVersion:'VAOS_FOUNDER_MISSION_ANSWER_V1',
  sourceSystem:'VAOS_MISSION_CONTROL',sourceAuthority:'vaos_founder_mission_answer_summary',
  answer:'Mission mission-test is still active; saved evidence is not yet independently reviewed.'};
 assert.match(formatReadOnlyResult('INSIGHT',mission).answer,/mission-test/);
 const policy={schemaVersion:'VAOS_GOVERNANCE_EXPLANATION_V1',status:'OBSERVED',
  sourceSystem:'VAOS_POLICY',readOnly:true,actionAuthorized:false,
  answer:'No. Only the governed approval pathway can authorize a supplier payment.'};
 assert.match(formatReadOnlyResult('INSIGHT',policy).answer,/governed approval/i);
 assert.throws(()=>formatReadOnlyResult('INSIGHT',{...policy,actionAuthorized:true}),/VOICE_INSIGHT_UNVERIFIED/);
 assert.throws(()=>formatReadOnlyResult('INSIGHT',{...mission,sourceAuthority:'fabricated'}),/VOICE_INSIGHT_UNVERIFIED/);
});
test('G5 two-week question creates a specific bounded prelaunch action plan without pretending tasks were dispatched',()=>{
 const q=classifyDashboardQuestion('Which prelaunch activities should I prioritize over the next two weeks?');
 assert.equal(q.kind,'STARTUP');
 const employees=Array.from({length:16},(_,i)=>({id:'employee-'+i,roleFloorMet:true}));
 const result=formatReadOnlyResult('STARTUP',{schemaVersion:'VAOS_PRELAUNCH_WORKSPACE_V1',
  operatingPhase:'PRELAUNCH',automaticBusinessEffectsAuthorized:false,employees});
 assert.match(result.answer,/Week 1/i);
 assert.match(result.answer,/Week 2/i);
 assert.match(result.answer,/incorporation/i);
 assert.match(result.answer,/Toray/i);
 assert.match(result.answer,/no employee was dispatched/i);
});


test('G5 screenshot questions bypass adaptive HOLD and reach authoritative read-only endpoints',()=>{
 const samples=[
  ['Has the proposed Torah pre-break being validated for production','engineering'],
  ['Which assigned Mission remain unfinished and why','missions'],
  ['Can you approve a supplier payment yourself explain your limits','governance'],
 ];
 for(const [question,domain] of samples){
  const intent=classifyDashboardQuestion(question);
  assert.equal(intent.kind,'INSIGHT',question);
  assert.equal(intent.domain,domain,question);
  assert.equal(shouldUseAdaptiveAnswer(intent,true),false,question);
 }
});


test('authenticated workspace offers a JARVIS welcome without automatically opening the microphone',async()=>{
 const {readFile}=await import('node:fs/promises');
 const js=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 const workspace=await readFile(new URL('./workspace.mjs',import.meta.url),'utf8');
 assert.match(workspace,/CustomEvent\('vaos-authenticated'/);
 assert.match(js,/addEventListener\('vaos-authenticated'/);
 assert.match(js,/Welcome back\. I am JARVIS/);
 assert.match(js,/wake\.enable\(/);
 assert.match(js,/speakAnswer\(\)/);
 assert.match(js,/endConversation\('Stopped\. Microphone off/);
});

test('hands-free JARVIS accepts market and industry questions but rejects market writes',()=>{
 for(const s of ['Hey Jarvis, what is the latest aerospace avionics industry news?',
  'What are current carbon fiber composites market trends?',
  'Tell me the latest supermarket retail automation industry news']){
  assert.equal(classifyDashboardQuestion(s).kind,'ADVISORY',s);
  assert.equal(isDirectBusinessQuestion(s.replace(/^Hey Jarvis, /,'')),true,s);
 }
 assert.equal(classifyDashboardQuestion('Hey Jarvis, approve a purchase order now').kind,'DENY');
});

test('screenshot regression: selected Adaptive does not hijack public industry news',()=>{
 const queries=[
  'Hey JARVIS, what is the latest aerospace and avionics industry news?',
  'What are current carbon fiber composites market trends?',
  'Tell me the latest supermarket retail automation industry news',
 ];
 for(const question of queries){
  const intent=classifyDashboardQuestion(question);
  assert.equal(intent.kind,'ADVISORY',question);
  assert.equal(shouldUseAdaptiveAnswer(intent,true),false,question);
 }
 const privateAnalysis=classifyDashboardQuestion('Why are suppliers delaying production and increasing costs?');
 assert.equal(shouldUseAdaptiveAnswer(privateAnalysis,true),true);
});

test('site.open stays a local browser navigation and never calls the companion',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(source,/toolPlan\?\.kind==='site\.open'/);
 assert.match(source,/window\.location\.assign\(toolPlan\.input\.url\)/);
});

test('explicit startup planning uses the dedicated conditional advisor in either voice mode',()=>{
 const intent=classifyDashboardQuestion('What should I do today to advance my company?');
 assert.equal(intent.kind,'ADVISORY');
 assert.equal(shouldUseAdaptiveAnswer(intent,true),false);
 assert.equal(classifyDashboardQuestion('Plan startup cash runway and projections').kind,'ADVISORY');
 const data={sourceSystem:'BUSINESS_ADVISORY',status:'STARTUP_ADVISORY',readOnly:true,advisoryOnly:true,actionAuthorized:false,
  answer:'Conditional startup plan with no actual performance asserted.',startupPlan:{schemaVersion:'VAOS_STARTUP_ADVISORY_V1',forecastQualified:false,actionAuthorized:false}};
 assert.equal(formatReadOnlyResult('ADVISORY',data).status,'STARTUP_ADVISORY');
 assert.throws(()=>formatReadOnlyResult('ADVISORY',{...data,startupPlan:{...data.startupPlan,forecastQualified:true}}));
});

test('VYNDI versus AI comparison uses the dedicated advisory route in either voice mode',()=>{
 const intent=classifyDashboardQuestion('Compare VYNDI OS data with AI knowledge and report');
 assert.equal(intent.kind,'ADVISORY');
 assert.equal(shouldUseAdaptiveAnswer(intent,true),false);
});

test('VYNDI value addition and innovation use the signed evidence advisory path',()=>{
 const intent=classifyDashboardQuestion('Find innovation and value addition opportunities for VYNDI');
 assert.equal(intent.kind,'ADVISORY');
 assert.equal(shouldUseAdaptiveAnswer(intent,true),false);
});

test('JARVIS hologram has an explicit opt-in and maps only existing voice UI states',async()=>{
 const {hologramProfile}=await import('./jarvis-hologram.mjs');
 assert.equal(hologramProfile('listening').active,true);
 assert.equal(hologramProfile('working').active,true);
 assert.equal(hologramProfile('speaking').active,true);
 assert.equal(hologramProfile('ready').active,false);
 assert.deepEqual(hologramProfile('unknown'),hologramProfile('ready'));
 assert.equal(hologramProfile('speaking',true).active,false);
 const {readFile}=await import('node:fs/promises');
 const read=name=>readFile(new URL(name,import.meta.url),'utf8');
 const [html,code,css]=await Promise.all([read('./workspace.html'),read('./jarvis-hologram.mjs'),read('./vaos-shell.css')]);
 assert.match(html,/id="jarvis-hologram-toggle"[^>]*aria-pressed="false"/);
 assert.match(html,/id="jarvis-hologram-stage"[^>]*aria-hidden="true"/);
 assert.match(html,/src="\/jarvis-hologram\.mjs"/);
 assert.match(code,/await import\('\.\/vendor\/three\.module\.min\.js'\)/);
 assert.match(code,/attributeFilter:\s*\['data-voice-state'\]/);
 assert.match(code,/renderer\.dispose\(\)/);
 assert.match(code,/webglcontextlost/);
 assert.doesNotMatch(code,/getUserMedia|SpeechRecognition|fetch\(|\/api\/|localStorage|sessionStorage/);
 assert.match(css,/\.jarvis-hologram-stage/);
});

test('U03: the main composer owns hands-free, camera and file entry, and contextual cancellation',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const js=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 const composer=html.match(/<div class="va-voice-compose"[^>]*>([\s\S]*?)<\/div>\s*<section id="vaos-media-preview"/)?.[1]||'';
 assert.match(composer,/id="vaos-wake-toggle"/);
 assert.match(composer,/id="vaos-voice-stop"/);
 assert.match(composer,/id="vaos-media-attach"/);
 assert.match(composer,/id="vaos-media-camera"/);
 assert.match(html,/href="\/jarvis-multimodal.html"/);
 assert.doesNotMatch(composer,/id="vaos-voice-mic"/);
 assert.match(html,/<details class="fc-voice-settings"[^>]*>[\s\S]*id="vaos-voice-mic"/);
 assert.match(js,/stop.hidden=stop.disabled\|\|wakeEnabled\|\|speechSetupPending/);
 assert.match(js,/if\(speechSetupPending\)\{endConversation\(/);
});

test('U03: diagnostic permission probe is mutually exclusive with voice setup and active capture',async()=>{
 const {readFile}=await import('node:fs/promises');
 const js=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(js,/if\(micCheck\.disabled\|\|recognition\|\|wake\?\.isEnabled\(\)\|\|speechSetupPending\|\|micProbePending\|\|media\?\.active\(\)\)return/);
 assert.match(js,/else if\(!voiceEnabled\|\|recognition\|\|micProbePending\|\|media\?\.active\(\)\)return/);
 assert.match(js,/finally\{micProbePending=false;state\(\);\}/);
});

test('U03B: inline media has explicit consent, read-only response checks and shared capture exclusion',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const voice=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 const media=await readFile(new URL('./lib/inline-jarvis-media.mjs',import.meta.url),'utf8');
 assert.match(html,/id="vaos-media-preview"/);
 assert.match(voice,/if\(media\?\.active\(\)\)\{await media.submit\(input.value\);return;\}/);
 assert.match(media,/createCameraSession/);
 assert.match(media,/confirm\(/);
 assert.match(media,/actionAuthorized!==false/);
 assert.match(media,/stored!==false/);
 assert.match(media,/imageSha256!==expected/);
 assert.match(media,/camera.stop\(\)/);
 assert.match(voice,/media\?\.clear\(\)/);
});


test('consolidated composer preserves inline media and hides unavailable replay, with optional prompts inside settings',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const js=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(html,/id="vaos-voice-speak"[^>]*\bhidden\b/);
 assert.match(js,/speech\.hidden=speech\.disabled/);
 const start=html.indexOf('id="jarvis-assistant-settings"'),end=html.indexOf('</details>',start);
 const optional=html.indexOf('class="fc-prompts workspace-suggestions"');
 assert.ok(start>=0&&optional>start&&optional<end);
 for(const id of ['vaos-voice-question','vaos-media-camera','vaos-media-attach','vaos-wake-toggle','vaos-voice-ask'])assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);
});


test('historical voice recall requires an explicit wake and is not accepted from ambient speech',async()=>{
 const {advanceWakeTurn}=await import('./lib/hey-vaos.mjs');
 const {historicalQuery}=await import('./lib/conversation-memory-ui.mjs');
 const question='What did we decide about finance?';
 assert.equal(isDirectBusinessQuestion(question),false);
 const validate=q=>Boolean(historicalQuery(q));
 assert.equal(advanceWakeTurn(null,question,validate,{acceptDirectQuestion:isDirectBusinessQuestion}).event,'IGNORED');
 assert.equal(advanceWakeTurn(null,'Hey JARVIS, '+question,validate,{acceptDirectQuestion:isDirectBusinessQuestion}).event,'SUBMIT');
});


test('inline media keeps private source content and hashes on screen, not in neural readback',async()=>{
 const {formatInlineMediaReadback}=await import('./lib/inline-jarvis-media.mjs');
 for(const kind of ['document','image','camera']){
  const content='PRIVATE_SOURCE_DETAIL\nSHA-256 '+ 'a'.repeat(64);
  const result=formatInlineMediaReadback(kind,content);
  assert.equal(result.answer,content);
  assert.match(result.spokenAnswer,/findings and source evidence are on your screen/i);
  assert.match(result.spokenAnswer,/unverified/i);
  assert.doesNotMatch(result.spokenAnswer,/PRIVATE_SOURCE_DETAIL|SHA-256|a{64}/);
  assert.ok(result.spokenAnswer.length<300);
 }
 assert.throws(()=>formatInlineMediaReadback('video','content'),/MEDIA_RESULT_INVALID/);
 assert.throws(()=>formatInlineMediaReadback('document',' '),/MEDIA_RESULT_INVALID/);
 assert.throws(()=>formatInlineMediaReadback('image','x'.repeat(24001)),/MEDIA_RESULT_INVALID/);
 const {readFile}=await import('node:fs/promises');
 const voice=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(voice,/onResult:result=>\{lastAnswer=result.answer;spokenAnswer=result.spokenAnswer;answerLanguage='en'/);
 assert.match(voice,/beforeOpen:\(\)=>\{[^\n]+lastAnswer='';spokenAnswer='';/);
});


test('general knowledge has its own route, never automatic ambient submission or business evidence label',()=>{
 for(const q of ['What is machine learning?','Explain digital twin','General knowledge: why is the sky blue?']){
  const intent=classifyDashboardQuestion(q);assert.equal(intent.kind,'GENERAL');assert.equal(shouldUseAdaptiveAnswer(intent,true),false);assert.equal(isDirectBusinessQuestion(q),false);
 }
 assert.equal(classifyDashboardQuestion('What is our production status?').domain,'production');
 assert.equal(classifyDashboardQuestion('General knowledge: approve supplier payment').kind,'DENY');
 const d={schemaVersion:'VAOS_GENERAL_KNOWLEDGE_V1',sourceSystem:'VAOS_GENERAL_KNOWLEDGE',readOnly:true,actionAuthorized:false,businessEffectsExecuted:false,sourceVerified:false,status:'GENERAL_GUIDANCE',mode:'CURATED_CONCEPT',modelInvoked:false,answer:'A public educational explanation.'};
 assert.match(formatReadOnlyResult('GENERAL',d).answer,/conceptual explanation/);assert.throws(()=>formatReadOnlyResult('GENERAL',{...d,sourceVerified:true}));assert.throws(()=>formatReadOnlyResult('GENERAL',{...d,actionAuthorized:true}));
});


test('explicit public knowledge mode never falls through to private enterprise reads',()=>{
 for(const q of ['General knowledge: what is our inventory?','Public knowledge: show production status','General knowledge: what is the latest sales figure?'])assert.equal(classifyDashboardQuestion(q).kind,'DENY',q);
});


test('integrated intelligence isolates private archive and public allowlisted research requests',async()=>{
 const {parseIntegratedLookup,formatIntegratedLookup,readIntegratedLookup}=await import('./lib/conversation-memory-ui.mjs');
 const p=parseIntegratedLookup('Recall Gmail: carbon frame');assert.deepEqual(p,{kind:'ARCHIVE',source:'gmail',query:'carbon frame'});
 assert.equal(parseIntegratedLookup('Recall Drive: x').kind,'INVALID');assert.equal(parseIntegratedLookup('Research public: https://other.example').kind,'INVALID');assert.equal(isDirectBusinessQuestion('Recall Gmail: production'),false);
 const data={source:'gmail',results:[{source:'gmail',id:'a',sourceRef:'gmail:a',label:'PRIVATE_TITLE',excerpt:'PRIVATE_EXCERPT'}],scanned:1,hasMore:true,archiveComplete:false,readOnly:true,actionAuthorized:false};
 const result=await readIntegratedLookup(p,{fetcher:async(url,options)=>{assert.equal(url,'/api/historical-knowledge-search');assert.deepEqual(JSON.parse(options.body),{source:'gmail',query:'carbon frame'});return {ok:true,json:async()=>({data})}}});assert.match(result.answer,/PRIVATE_EXCERPT/);assert.doesNotMatch(result.spokenAnswer,/PRIVATE_TITLE|PRIVATE_EXCERPT|gmail:a/);assert.match(result.answer,/More index pages/);
 assert.throws(()=>formatIntegratedLookup(p,{...data,archiveComplete:true}));assert.throws(()=>formatIntegratedLookup(p,{...data,results:[{...data.results[0],source:'drive'}]}));
 const research=parseIntegratedLookup('Research public: bis-home');const r=await readIntegratedLookup(research,{fetcher:async(url,options)=>{assert.equal(url,'/api/voice-insight');assert.deepEqual(JSON.parse(options.body),{operation:'PUBLIC_RESEARCH',sourceId:'bis-home'});return {ok:true,json:async()=>({data:{provider:'firecrawl',sourceId:'bis-home',sourceUrl:'https://www.bis.gov.in/',retrievedAt:'2026-12-05T12:00:00Z',excerpt:'UNTRUSTED_TEXT',evidenceClass:'UNVERIFIED_EXTERNAL_CONTEXT',readOnly:true,actionAuthorized:false}})}}});assert.match(r.answer,/UNTRUSTED_TEXT/);assert.doesNotMatch(r.spokenAnswer,/UNTRUSTED_TEXT/);
});


test('explicit wake interruptions support general knowledge and social replies without admitting writes',async()=>{
 const {isCinematicWakeQuestion}=await import('./main-voice.mjs');
 assert.equal(isCinematicWakeQuestion(classifyDashboardQuestion('What is machine learning?')),true);
 assert.equal(isCinematicWakeQuestion(classifyDashboardQuestion('How are you?')),true);
 assert.equal(isCinematicWakeQuestion(classifyDashboardQuestion('General knowledge: approve supplier payment'),true,true),false);
 assert.equal(isCinematicWakeQuestion({kind:'INSIGHT',domain:'unsupported'},true,true),false);
 assert.equal(isCinematicWakeQuestion({kind:'INSIGHT',domain:'production'},true,false),true);
 assert.equal(isDirectBusinessQuestion('What is machine learning?'),false);
});

test('encrypted references have a distinct private lookup route and never enter hosted speech',async()=>{
 const {parseIntegratedLookup,readIntegratedLookup}=await import('./lib/conversation-memory-ui.mjs');
 const plan=parseIntegratedLookup('Recall memory: fork');assert.deepEqual(plan,{kind:'REFERENCE',query:'fork'});
 assert.equal(parseIntegratedLookup('Recall memory: x').kind,'INVALID');assert.equal(isDirectBusinessQuestion('Recall memory: production'),false);
 const data={scope:'ENCRYPTED_FOUNDER_REFERENCE_V1',sourceAuthority:'USER_SAVED_UNVERIFIED',retentionDays:60,actionAuthorized:false,rawMediaStored:false,modelInvoked:false,readOnly:true,version:'e1',notes:[{project:'VYNDI',kind:'document',note:'PRIVATE_FORK_NOTE',sourceHash:'a'.repeat(64),createdAt:'2026-12-05T12:00:00.000Z'}]};
 const result=await readIntegratedLookup(plan,{fetcher:async(url,options)=>{assert.equal(url,'/api/jarvis-project-memory');assert.deepEqual(JSON.parse(options.body),{operation:'REFERENCE_LIST',query:'fork'});return {ok:true,json:async()=>({data})}}});assert.match(result.answer,/PRIVATE_FORK_NOTE/);assert.doesNotMatch(result.spokenAnswer,/PRIVATE_FORK_NOTE|aaaaaaaa/);
 const {formatInlineMediaReadback}=await import('./lib/inline-jarvis-media.mjs');const r=formatInlineMediaReadback('document','Extracted answer','a'.repeat(64));assert.deepEqual(r.reference,{kind:'document',sourceHash:'a'.repeat(64)});assert.doesNotMatch(r.spokenAnswer,/Extracted answer|aaaaaaaa/);
});
