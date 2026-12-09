import {planJarvisTool} from './lib/jarvis-tools.mjs?v=20261105-official-navigation';
import {mountJarvisTools} from './lib/jarvis-tools-ui.mjs';
import {resolveFounderGoogleIntent,resolveFounderCalendarReadIntent,formatFounderCalendarEvents} from './lib/founder-google-intents.mjs';
import {formatFederatedVoiceEvidence} from './lib/federated-voice-report.mjs';
import {resolveVoiceIntent,generalKnowledgeQuestion} from './lib/voice-intelligence.mjs';
import {createG5ResponseTiming,formatG5ResponseTiming} from './lib/g5-response-timing.mjs';
import {createG6Conversation,createG6BargeInListener} from './lib/g6-conversation.mjs';
import {isAdvisoryQuestion,isPublicIndustryResearchQuestion,startupPlanningTopic,isVyndiAiComparison} from './lib/business-advice.mjs?v=20261105-public-research';
import {planAdaptiveReads} from './lib/adaptive-read-planner.mjs';
import {createWakeListener,extractFinalTranscript} from './lib/hey-vaos.mjs?v=20261116-hands-free';
import {createVoiceReadback} from './lib/voice-readback.mjs?v=20261105-voice-error-detail';
import {getMicrophoneReadiness,probeMicrophonePermission} from './lib/microphone-diagnostics.mjs';
import {acquireEchoCancelledInput,prepareLocalSpeech,chooseConversationSpeech,configureSpeechRecognition,SPEECH_LOCALES} from './lib/local-speech.mjs';
import {createVoiceAcknowledgement} from './lib/voice-acknowledgement.mjs';
import {founderLoginGreeting} from './lib/founder-voice-identity.mjs';
import {localCompanion,createNeuralSynthesis,NeuralUtterance,mountNeuralConnection,speechOutputReady,voiceOutputAuthorized,authorizeVoiceOutput,neuralSpeechFailureMessage} from './lib/local-neural-speech.mjs';
import {mountConversationMemory,historicalQuery,formatHistoricalAnswer,formatHistoricalSpokenAnswer,parseIntegratedLookup,readIntegratedLookup,mountReferenceNotebook} from './lib/conversation-memory-ui.mjs';
import {currentSpatialMemory,isSpatialRecall} from './lib/spatial-view-memory.mjs';
import {mountInlineJarvisMedia} from './lib/inline-jarvis-media.mjs';
import {classifyJarvisStage} from './lib/jarvis-unified-composer.mjs';
import {mountJarvisGenerativeSlot} from './lib/jarvis-generative-cards.mjs';
import {consumeV3JarvisDraft} from './v3-jarvis-handoff.mjs';
// Same signed VYNDI reads and repository evidence used by existing Founder Voice.
// Business reads retain their original gates. Local tools require pairing and
// exact clicked approval for effectful tasks; results cannot grant authority.
const MODIFICATION=/\b(approve|reject|execute|delete|remove|pay|payment|transfer|send|dispatch|submit|create|change|edit|update|modify|post|purchase|authorize|authorise|activate|deactivate|override|merge|deploy|issue|book|order now|write)\b/i;
const SALES=/\b(sales|revenue|orders?|invoices?|customers?|deals?|pipeline|receivables?|quotations?)\b/i;
const SIGNED_VYNDI_SOURCE_AUTHORITIES=new Set([
 'listSalesOrders','getConfiguredDemandShortages','getAuthoritativeInventory',
 'getProductionJobCards','getAssetMaintenanceState','getAccountingWorkbench',
 'listPeopleOfficeAuthority','getEngineeringChangeControlState',
]);
const G5_ISO_UTC=/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
export function sanitizeVoiceTranscript(value){
 if(typeof value!=='string')return null;
 const original=value.trim();
 const remainder=original.replace(/^(hey|hello|hi)\s+(?:vaos|jarvis)\b\s*[,.:!?-]?\s*/i,'').trim();
 const s=remainder||original;
 return s.length>=5&&s.length<=300&&!/[\x00-\x1f\x7f]/.test(s)?s:null;
}
export function classifyDashboardQuestion(value){
 const q=sanitizeVoiceTranscript(value);
 if(!q)return {kind:'DENY',question:q};
 if(generalKnowledgeQuestion(q))return {kind:'GENERAL',question:q,domain:'general'};
 // Explicit public mode cannot silently fall through to private business reads.
 if(/^(?:general knowledge|public knowledge)\s*:/i.test(q))return {kind:'DENY',question:q};
 if(!MODIFICATION.test(q)&&(isVyndiAiComparison(q)||startupPlanningTopic(q)))return {kind:'ADVISORY',question:q,domain:'advisory'};
 if(!MODIFICATION.test(q)&&/\b(startup|prelaunch|start (?:my |the )?company|company readiness|first records|next startup actions)\b/i.test(q))return {kind:'STARTUP',question:q};
 const route=resolveVoiceIntent(q);
 if(route.reason==='BLOCKED_OR_UNBOUNDED')return {kind:'DENY',question:q};
 // Explicit public industry questions are research, not a controlled engineering release.
 if(/\b(market|industry|competitor|trends?|news|sector)\b/i.test(q)
    &&isAdvisoryQuestion(q)&&planAdaptiveReads(q).state!=='DENIED')
   return {kind:'ADVISORY',question:q,domain:'advisory'};
 if(['CONTROLLED_ENGINEERING_AUTHORITY','MISSION_RECOVERY_EXPLANATION','READ_ONLY_AUTHORITY_EXPLANATION'].includes(route.reason)||['missions','governance'].includes(route.domain))
  return {kind:'INSIGHT',question:q,domain:route.domain};
 if(isAdvisoryQuestion(q)&&planAdaptiveReads(q).state!=='DENIED')return {kind:'ADVISORY',question:q,domain:'advisory'};
 return {kind:route.domain==='documentation'?'EVIDENCE':'INSIGHT',question:q,domain:route.domain};
}
/** Explicit hands-free opt-in supports read-only business questions directly.
 * Other speech (including background conversations) never submits a request.
 */
/** G5: simple factual questions use one signed departmental read. Cross-source
 * advice and canonical AI-workforce questions keep the existing adaptive path.
 * This saves the founder's AI budget and avoids substituting model summaries
 * for a directly available inventory, sales or finance observation.
 */
export function shouldUseAdaptiveAnswer(intent,selected){
 if(selected!==true||!intent||intent.kind==='DENY'||intent.kind==='STARTUP'||intent.kind==='GENERAL')return false;
 if(intent.domain==='conversation')return false;
 // Public news/trend questions use the source-attributed RSS advisor, even with Adaptive selected.
 if(intent.kind==='ADVISORY'&&(isPublicIndustryResearchQuestion(intent.question||'')||isVyndiAiComparison(intent.question||'')||startupPlanningTopic(intent.question||'')))return false;
 if(['governance','missions'].includes(intent.domain)||intent.domain==='engineering')return false;
 if(intent.kind==='ADVISORY'||intent.domain==='group')return true;
 if(/\b(?:weather|rain|temperature|snow|humidity|storm)\b/i.test(intent.question||''))return true;
 return typeof intent.question==='string'
  &&/\b(?:digital|ai|artificial intelligence)\s+(?:employees?|agents?|workforce)\b|\b(?:orchestrator|knowledge agent)\b/i.test(intent.question);
}

// The G6 barge-in classifier already requires an explicit wake phrase.
export function isCinematicWakeQuestion(candidate,contextual=false,direct=false){
 return !!candidate&&candidate.kind!=='DENY'&&candidate.domain!=='unsupported'&&
  (candidate.kind==='GENERAL'||candidate.domain==='conversation'||contextual===true||direct===true);
}
export function isDirectBusinessQuestion(value){
 const text=typeof value==='string'?value.trim():'';
 // Historical conversation is private: a wake phrase or typed request is required.
 if(historicalQuery(text)||parseIntegratedLookup(text))return false;
 if(!/^(?:what|how|which|where|when|who|can you|could you|show|list|tell me|give me|do we|are there|is there|summarize|report)\b/i.test(text))return false;
 const intent=classifyDashboardQuestion(text);
 return intent.kind!=='DENY'&&intent.kind!=='GENERAL';
}
/** Founder-visible, privacy-safe runtime classification; no model prose is trusted. */
export function formatAdaptiveStatus(data){
 const count=data?.sourceCoverage?.observed;
 const observed=Number.isInteger(count)&&count>=0&&count<=3?count:0;
 const verified=data?.reasoningMode==='MODEL_CHECKED_ADVISORY'
  &&data?.verification?.status==='BOUNDED_CONSISTENCY_PASS';
 const label=verified?'model draft checked (bounded)':'evidence-only fallback';
 const reason=data?.diagnostics?.modelAvailability;
 const why=reason==='BUDGET_EXHAUSTED'?' · Daily AI quota reached'
  :reason==='DRAFT_REJECTED'?' · Unverified model draft withheld'
   :reason==='AI_BINDING_UNAVAILABLE'?' · AI inference unavailable':'';
 const elapsed=data?.diagnostics?.elapsedMs;
 const timing=Number.isInteger(elapsed)&&elapsed>=0&&elapsed<=60000
  ?' · '+(elapsed/1000).toFixed(1)+'s':'';
 const pilot=data?.v3Pilot?.pilotState==='READ_ONLY_EVALUATION_ACTIVE'&&data?.v3Pilot?.v3AutonomyState==='HOLD'
  ?'V3 supervised evaluation active (autonomous upgrade on HOLD) · ':'';
 const jarvis=data?.jarvisX?.mode==='READ_ONLY_ADVISORY_PREVIEW'
  &&data?.jarvisX?.actionAuthorized===false
  &&data?.jarvisX?.coordination?.dispatchedAgents===0
  ?'JARVIS X read-only preview (hypothetical reviews only) · ':'';
 return pilot+jarvis+'Adaptive '+label+' · '+observed+' sources observed'+why+timing+'. No business changes.';
}
export function voiceCapabilityReady(x){
 return x?.enabled===true&&x?.manualReviewRequired===true
 &&x.actionAuthorized===false&&x.agentDispatch===false
 &&x.automaticSubmission===false&&x.serverAudioEnabled===false;
}
export function formatReadOnlyResult(kind,data){
 if(kind==='GENERAL'){
  if(data?.schemaVersion!=='VAOS_GENERAL_KNOWLEDGE_V1'||data.sourceSystem!=='VAOS_GENERAL_KNOWLEDGE'||data.readOnly!==true||data.actionAuthorized!==false||data.businessEffectsExecuted!==false||data.sourceVerified!==false||
    typeof data.answer!=='string'||data.answer.length<10||data.answer.length>1200||
    !(data.status==='GENERAL_GUIDANCE'&&((data.mode==='CURATED_CONCEPT'&&data.modelInvoked===false)||(data.mode==='MODEL_UNVERIFIED'&&data.modelInvoked===true&&['google-gemini','cloudflare-workers-ai'].includes(data.providerId)))||data.status==='HOLD'&&data.mode==='UNAVAILABLE'&&[true,false,null].includes(data.modelInvoked)))throw Error('GENERAL_KNOWLEDGE_INVALID');
  const prefix=data.mode==='MODEL_UNVERIFIED'?'General knowledge · AI-generated, not independently verified\n\n':data.mode==='CURATED_CONCEPT'?'General knowledge · conceptual explanation\n\n':'';
  return {status:data.status,answer:prefix+data.answer,spokenAnswer:data.mode==='MODEL_UNVERIFIED'?'I have prepared an unverified general knowledge explanation on your screen. '+data.answer.slice(0,320):data.answer.slice(0,450),sources:[],language:'en'};
 }
 if(kind==='STARTUP'){
  if(data?.schemaVersion!=='VAOS_PRELAUNCH_WORKSPACE_V1'||data.operatingPhase!=='PRELAUNCH'||!Array.isArray(data.employees)||data.employees.length!==16||data.automaticBusinessEffectsAuthorized!==false)throw Error('PRELAUNCH_SOURCE_INVALID');
  const available=data.employees.filter(e=>e.roleFloorMet===true).length;
  const fortnight='PRELAUNCH PRIORITIES — NEXT TWO WEEKS (proposed, not assigned).\\nWeek 1: (1) Knowledge/Corporate — reconcile the existing incorporation and CA handoff pack, mark missing filings clearly. (2) Engineering/VEDM — consolidate the authoritative geometry, Toray material requests and open validation gates. (3) Finance — prepare an opening-budget worksheet with unknown amounts unfilled.\\nWeek 2: (4) Procurement — collect draft supplier enquiries and quotations; do not release purchase orders without the appropriate BOM and approvals. (5) Commercial — build a proposed customer and lead pipeline, distinguishing prospective contacts from confirmed real orders. (6) Project/QA — map prototype dependencies, responsibilities and evidence gaps into a founder-reviewable action register.\\nThis is a proposed plan; no employee was dispatched and no document review or actual expenditure is claimed.';
  return {status:'OBSERVED',answer:available+' of 16 registered roles have recorded preparation status.\\n\\n'+fortnight,
    sources:[],language:'en'};
 }
 if(kind==='COMMERCIAL'){
  if(data?.readOnly!==true||data?.actionAuthorized!==false
    ||data?.sourceSystem!=='VYNDI_OS'||typeof data?.answer!=='string'
    ||data.answer.length>4000)throw Error('COMMERCIAL_EVIDENCE_INVALID');
  return {status:'OBSERVED',answer:data.answer.slice(0,2100),sources:[]};
 }
 if(kind==='ADVISORY'){
  if(data?.readOnly!==true||data?.actionAuthorized!==false||data?.advisoryOnly!==true
   ||data?.sourceSystem!=='BUSINESS_ADVISORY'||!['OBSERVED','HOLD','STARTUP_ADVISORY'].includes(data.status)
   ||(data.status==='STARTUP_ADVISORY'&&(data.startupPlan?.schemaVersion!=='VAOS_STARTUP_ADVISORY_V1'||data.startupPlan?.forecastQualified!==false||data.startupPlan?.actionAuthorized!==false))
   ||typeof data.answer!=='string'||data.answer.length<25||data.answer.length>7500)
   throw Error('BUSINESS_ADVISORY_INVALID');
  const refs=Array.isArray(data.webSources)?data.webSources.filter(x=>x&&typeof x.title==='string'
   &&/^https:\/\/news\.google\.com\/rss\/articles\/[A-Za-z0-9_-]+$/.test(x.url)).slice(0,3)
   .map(x=>({url:x.url,repository:'Unverified web headline',path:x.title.slice(0,150)})):[];
  const technical=Array.isArray(data.technicalSources)?data.technicalSources.filter(x=>
    x&&typeof x.url==='string'&&typeof x.repository==='string'&&typeof x.path==='string'
    &&/^https:\/\/github\.com\/vayu-shastr\/(?:veloxis-engineering-design-manual|adv-vibpe)\/blob\/[0-9a-f]{40}\/[A-Za-z0-9_./-]+$/.test(x.url)
    &&x.url.includes('/'+x.repository+'/blob/')&&x.url.endsWith('/'+x.path)).slice(0,5):[];
   return {status:data.status,answer:data.answer.slice(0,7100),sources:[...refs,...technical],
   language:data.translationQualified?data.language:'en',
   spokenAnswer:typeof data.spokenAnswer==='string'&&data.spokenAnswer.length>=20
     &&data.spokenAnswer.length<=450?data.spokenAnswer:data.answer.slice(0,320)};
 }
 if(kind==='ADAPTIVE'){
  const prepared=data?.status==='PREPARED'&&data?.planningMode==='STARTUP_PREPARATION'
   &&data?.reasoningMode==='PREPARED_PLAN'&&data?.executionCount===0
   &&data?.automationExecuted===false&&data?.sourceCoverage?.observed===0;
  if(data?.readOnly!==true||data?.advisoryOnly!==true||data?.actionAuthorized!==false
    ||data?.sourceSystem!=='VAOS_ADAPTIVE'||(!['OBSERVED','HOLD'].includes(data.status)&&!prepared)
    ||typeof data.answer!=='string'||data.answer.length<30||data.answer.length>6500)
   throw Error('ADAPTIVE_EVIDENCE_INVALID');
  const refs=Array.isArray(data.sources)?data.sources.filter(x=>x&&typeof x.url==='string'
   &&typeof x.repository==='string'&&typeof x.path==='string'
   &&/^https:\/\/github\.com\/vayu-shastr\/(?:veloxis-engineering-design-manual|adv-vibpe)\/blob\/[a-f0-9]{40}\/[A-Za-z0-9_./-]+$/.test(x.url)
   &&x.url.includes('/'+x.repository+'/blob/')&&x.url.endsWith('/'+x.path)).slice(0,5):[];
  return {status:data.status,answer:data.answer.slice(0,6300),sources:refs,language:'en',
   spokenAnswer:typeof data.spokenAnswer==='string'&&data.spokenAnswer.length>=20
    &&data.spokenAnswer.length<=450?data.spokenAnswer:data.answer.slice(0,320)};
 }
 if(kind==='INSIGHT'&&data?.sourceSystem==='VAOS_CONVERSATION'){
  if(data.schemaVersion!=='VAOS_CONVERSATION_V1'||data.status!=='READY'
    ||data.readOnly!==true||data.actionAuthorized!==false||data.modelInvoked!==false
    ||typeof data.answer!=='string'||data.answer.length<8||data.answer.length>400)
   throw Error('VOICE_CONVERSATION_INVALID');
  return {status:'READY',answer:data.answer,sources:[],language:'en'};
 }
 if(kind==='INSIGHT'&&data?.sourceSystem==='VAOS_POLICY'){
  if(data?.schemaVersion!=='VAOS_GOVERNANCE_EXPLANATION_V1'
    ||data.readOnly!==true||data.actionAuthorized!==false
    ||data.status!=='OBSERVED'||typeof data.answer!=='string'
    ||data.answer.length<30||data.answer.length>2500)
   throw Error('VOICE_INSIGHT_UNVERIFIED');
  return {status:'OBSERVED',answer:data.answer,sources:[],language:'en'};
 }
 if(kind==='INSIGHT'&&data?.sourceSystem==='VAOS_MISSION_CONTROL'){
  if(data.readOnly!==true||data.actionAuthorized!==false
   ||data.businessEffectsExecuted!==false
   ||!['OBSERVED','HOLD'].includes(data.status)
   ||typeof data.answer!=='string'||data.answer.length<35||data.answer.length>4000
   ||(data.status==='OBSERVED'&&
    (data.schemaVersion!=='VAOS_FOUNDER_MISSION_ANSWER_V1'
    ||data.sourceAuthority!=='vaos_founder_mission_answer_summary')))
   throw Error('VOICE_INSIGHT_UNVERIFIED');
  return {status:data.status,answer:data.answer,sources:[],language:'en'};
 }

 if(kind==='INSIGHT'){
  if(data?.readOnly!==true||data.actionAuthorized!==false
   ||!['VAOS_INTELLIGENCE','VYNDI_OS','ENGINEERING_FEDERATION'].includes(data.sourceSystem)
   ||!['OBSERVED','HOLD'].includes(data.status)
   ||typeof data.answer!=='string'||data.answer.length<8||data.answer.length>5000
   ||data.status==='OBSERVED'&&!['VYNDI_OS','ENGINEERING_FEDERATION'].includes(data.sourceSystem))
   throw Error('VOICE_INSIGHT_UNVERIFIED');
  if(data.sourceSystem==='VYNDI_OS'&&data.status==='OBSERVED'){
   // A signed selected-window observation is not a certified enterprise total.
   if(!SIGNED_VYNDI_SOURCE_AUTHORITIES.has(data.sourceAuthority)
      ||!Number.isSafeInteger(data.recordsObserved)||data.recordsObserved<0||data.recordsObserved>200
      ||data.sourceWindow!=='BOUNDED_SELECTED_ROWS'
      ||data.dataCompleteness!=='BOUNDED_SOURCE_WINDOW'
      ||typeof data.observedAt!=='string'||!G5_ISO_UTC.test(data.observedAt)
      ||!Number.isFinite(Date.parse(data.observedAt)))
    throw Error('VOICE_INSIGHT_UNVERIFIED');
   const provenance='SOURCE [1] VYNDI OS · '+data.sourceAuthority+
    ' · '+data.recordsObserved+' selected rows (up to 100 per source collection) · observed '+data.observedAt+
    '. This is not a complete business total or an independently qualified financial or engineering release.';
   return {status:'OBSERVED',answer:(data.answer.slice(0,2600)+'\n\n'+provenance).slice(0,2900),
    spokenAnswer:data.answer.slice(0,900),sources:[],language:['en','ta','ml','hi'].includes(data.language)?data.language:'en'};
  }
  const refs=data.sourceSystem==='ENGINEERING_FEDERATION'&&Array.isArray(data.sources)
   ?data.sources.filter(x=>x&&typeof x.url==='string'
    &&/^https:\/\/github\.com\/vayu-shastr\/(?:veloxis-engineering-design-manual|adv-vibpe)\/blob\/[0-9a-f]{40}\//.test(x.url)).slice(0,6):[];
  return {status:data.status,answer:data.answer.slice(0,2900),sources:refs,language:['en','ta','ml','hi'].includes(data.language)?data.language:'en'};
 }
 if(kind==='EVIDENCE'){
  if(typeof data?.answer!=='string'||!Array.isArray(data.sources)
     ||data.actionAuthorized!==false)return data?.sources?.length===0
      ?{status:'HOLD',answer:'No independently relevant evidence was found. No business conclusion can be drawn.',sources:[]}
      :(()=>{throw Error('EVIDENCE_UNVERIFIED')})();
  return {status:data.sources.length?'OBSERVED':'HOLD',answer:data.answer.slice(0,2500),sources:data.sources.slice(0,4)};
 }
 throw Error('READ_ONLY_INTENT_REQUIRED');
}
/** Safely render decision sections as selectable cards rather than a wall of
 * ledger text. All content uses textContent, never untrusted HTML.
 */
export function splitDecisionBrief(answer){
 if(typeof answer!=='string'||answer.length>7500)return [];
 return answer.split(/\n\n+/).slice(0,15).map(section=>{
  const dash=section.indexOf(' — ');
  return dash<0?{label:'BUSINESS REVIEW',detail:section.slice(0,2300)}:
   {label:section.slice(0,dash).slice(0,40),detail:section.slice(dash+3).slice(0,2300)};
 });
}
function init(){
 const root=document.querySelector('#vaos-main-voice');
 if(!root)return;
 const $=id=>root.querySelector('#'+id);
 const mic=$('vaos-voice-mic'),stop=$('vaos-voice-stop'),ask=$('vaos-voice-ask'),
  speech=$('vaos-voice-speak'),input=$('vaos-voice-question'),answer=$('vaos-voice-answer'),
  note=$('vaos-voice-status'),sources=$('vaos-voice-sources'),speakToggle=$('vaos-voice-speech-toggle'),
  wakeToggle=$('vaos-wake-toggle'),wakeIndicator=$('vaos-wake-indicator'),wakeStatus=$('vaos-wake-status'),testSpeaker=$('vaos-voice-test'),replyLanguage=$('vaos-voice-language'),adaptive=$('vaos-voice-adaptive'),micCheck=$('vaos-voice-mic-check'),micDiagnostic=$('vaos-voice-mic-diagnostic');
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 let localSpeech=null,conversationInput=null,speechSetupGeneration=0,speechSetupPending=false,micProbePending=false;
 let recognition=null,controller=null,voiceEnabled=false,lastAnswer='',spokenAnswer='',busy=false,speechRun=0,wake=null,answerLanguage='en',capability='loading',micPermission='unknown',voiceRequestPending=false;
 let pendingReminderTitle=null,media=null;
 let authenticatedFounder=false,loginWelcome='';
 let lastExchange=null,lastMediaReference=null;
 const g5Timing=createG5ResponseTiming();
 // The paired local speech tool supplies a draft only. The user still presses
 // Ask, and the existing classifier and read-only routes retain authority.
 root.addEventListener?.('vaos-transcript',event=>{
  const transcript=sanitizeVoiceTranscript(event.detail?.text);
  if(!transcript||busy)return;
  input.value=transcript;voiceRequestPending=true;
 });
 const conversation=createG6Conversation();
 const spatialMemory=currentSpatialMemory();
 const neuralSynthesis=createNeuralSynthesis();
 const advanced=$('jarvis-assistant-settings')||root;
 mountNeuralConnection(advanced);
 const computerTools=mountJarvisTools(root,{container:advanced});
 mountConversationMemory({container:advanced,getExchange:()=>lastExchange});
 mountReferenceNotebook({container:advanced,getMediaReference:()=>lastMediaReference});
 // Show the authenticated welcome without requesting microphone or audio permission.
 document.addEventListener('vaos-authenticated',event=>{
  const signedEmail=event?.detail?.email;
  authenticatedFounder=typeof signedEmail==='string'&&signedEmail.toLowerCase()==='shyamsundhar1982@gmail.com';
  // A V3 transfer is a draft, never an automatic Ask or Send.
  let transferredDraft=null;
  try{transferredDraft=consumeV3JarvisDraft(window.sessionStorage,{isFounder:authenticatedFounder});}catch{}
  if(transferredDraft&&!input.value.trim()){
   input.value=transferredDraft;
   voiceRequestPending=true;
   input.focus();
   state();
  }
  const founderGreeting=founderLoginGreeting({email:signedEmail,hour:new Date().getHours()});
  const welcome=founderGreeting||'Welcome back. I am JARVIS. What would you like to work on?';
  if(!busy&&!lastAnswer){
   loginWelcome=welcome;
   lastAnswer=welcome;spokenAnswer=welcome;answer.textContent=welcome;
   setStatus(authenticatedFounder?'Ready when you are.':'Type a question, or turn on hands-free to talk.');
   state();
   // Signed-in founder requested a spoken greeting. No microphone/camera is opened.
   // A browser may block automatic audio; Replay answer remains available.
   if(authenticatedFounder&&speakToggle?.checked===true&&voiceOutputAuthorized()){
    const queued=player.speak(welcome);
    if(!queued)setStatus('Welcome back, Sir. Select Replay answer to hear the greeting.');
   }
  }
 });
 const setStage=payload=>{
  const badge=document.getElementById('jarvis-stage-indicator');
  if(badge){
   const info=classifyJarvisStage(payload);
   badge.textContent=info.stage+' · '+info.label;
  }
  const slot=document.getElementById('jarvis-generative-slot');
  if(slot){try{mountJarvisGenerativeSlot(slot,payload);}catch{}}
 };
 const setStatus=message=>{
  note.textContent=message;
  const mode=/\blistening|speech detected/i.test(message)?'listening'
   :/\bspeaking|speech playback/i.test(message)?'speaking'
   :/\bretriev|\bchecking|\brequesting|\bthinking/i.test(message)?'working':'ready';
  if(root.dataset)root.dataset.voiceState=mode;
  const presence=$('va-jarvis-presence-state');
  if(presence)presence.textContent={listening:'Listening',speaking:'Speaking',working:'Checking evidence',
   ready:wake?.isEnabled()?'Voice on':'Microphone off'}[mode];
 };
 const player=createVoiceReadback({
  synthesis:neuralSynthesis,UtteranceClass:NeuralUtterance,startTimeout:125000,chunkSize:550,
  language:()=>({ta:'ta-IN',ml:'ml-IN',hi:'hi-IN'}[answerLanguage]||'en-US'),
  onState:mode=>{if(mode==='QUEUED'){setStatus('Voice queued; checking audio output.');startInterruption();}
    if(mode==='SPEAKING'){setStatus('VAOS is speaking.');startInterruption();}},
  onError:code=>setStatus(/^(?:VOICE_TTS|NEURAL)_/.test(code)?neuralSpeechFailureMessage(code):'Audio unavailable ('+code+'). Read the displayed answer or test your speaker.'),
  onFinished:mode=>{if(mode==='FINISHED')setStatus('Spoken answer completed.');resumeConversation();state();}
 });
 const acknowledgement=createVoiceAcknowledgement({
  synthesis:neuralSynthesis,UtteranceClass:NeuralUtterance,startTimeout:125000,
  outputBusy:()=>player.active(),
  isFounder:()=>authenticatedFounder,
  onError:()=>setStatus('JARVIS acknowledgement could not play. Check browser audio; you can still type or use the microphone.'),
  onFinished:phase=>{
   // Do not re-capture JARVIS's wake acknowledgement as a new user question.
   if(phase==='WAKE_READY'){resumeConversation({preserveQuestion:true});state();}
  }
 });
 const readiness=()=>getMicrophoneReadiness({capability,
  recognitionAvailable:typeof SpeechRecognition==='function',
  secureContext:window.isSecureContext!==false,permission:micPermission});
 const state=()=>{
  const micState=readiness();
  if(micDiagnostic)micDiagnostic.textContent=micState.message;
  const wakeEnabled=wake?.isEnabled()===true;
  const mediaActive=media?.active()===true;
  mic.disabled=!micState.mayListen||!!recognition||busy||wakeEnabled||speechSetupPending||micProbePending||mediaActive;
  if(micCheck)micCheck.disabled=micProbePending||!!recognition||wakeEnabled||speechSetupPending||mediaActive;
  ask.disabled=busy||media?.busy()===true;
  if(wakeToggle){
   wakeToggle.disabled=!wakeEnabled&&!speechSetupPending&&(!micState.mayListen||!!recognition||micProbePending||mediaActive);
   wakeToggle.textContent=speechSetupPending?'Cancel voice setup':wakeEnabled?'Stop voice':'Start voice';
   wakeToggle.setAttribute('aria-pressed',String(wakeEnabled));
  }
  stop.disabled=!recognition&&!controller&&!player.active()&&!wakeEnabled&&!speechSetupPending;
  stop.hidden=stop.disabled||wakeEnabled||speechSetupPending;
  speech.disabled=!lastAnswer||(!voiceEnabled&&!(authenticatedFounder&&lastAnswer===loginWelcome))||!speechOutputReady();
  speech.hidden=speech.disabled;
 };
 localCompanion.subscribe(()=>{player.cancel();acknowledgement.cancel();if(!busy)resumeConversation();state();});
 const interruptionListener=createG6BargeInListener({
  RecognitionClass:SpeechRecognition,
  getLocalLocale:()=>localSpeech?.status==='LOCAL_READY'?localSpeech.locale:null,
  getBrowserLocale:()=>localSpeech?.status==='BROWSER_READY'?localSpeech.locale:null,
  getEchoTrack:()=>conversationInput?.track,
  isSpeechActive:()=>busy||player.active()||acknowledgement.active(),
  isOptedIn:()=>wake?.isEnabled()===true&&document.visibilityState==='visible',
  allowQuestion:question=>{
   if(!player.active()||pendingReminderTitle)return false;
   const integrated=parseIntegratedLookup(question);
   if(integrated)return integrated.kind!=='INVALID';
   if(isSpatialRecall(question)||historicalQuery(question))return true;
   const resolved=conversation.resolve(question);
   const google=resolveFounderGoogleIntent(resolved.question);
   if(google)return google.kind==='MAIL';
   if(resolveFounderCalendarReadIntent(resolved.question))return true;
   const candidate=classifyDashboardQuestion(resolved.question);
   return isCinematicWakeQuestion(candidate,conversation.canFollowUp(question),isDirectBusinessQuestion(question));
  },
  onDecision:result=>{
   if(result.kind==='END'){endConversation('Conversation ended. Microphone off.');return;}
   cancel();
   if(result.kind==='STOP'){
    setStatus('Stopped. Ask another question when ready.');
    resumeConversation();state();return;
   }
   setStatus('Voice interrupted. Retrieving a fresh read-only answer.');
   submitVoiceTurn(result.question);
  },
  onActivity:activity=>{
   if(wakeStatus&&wake?.isEnabled()){
    if(activity==='SPEECH_START')wakeStatus.textContent='Speech detected during this turn.';
    if(activity==='SPEECH_END')wakeStatus.textContent='Voice ended; waiting for final transcript.';
    if(activity==='LOCAL_UNAVAILABLE')wakeStatus.textContent='Voice interruption unavailable on this device. The Stop button is available.';
   }
  },
 });
 function stopInterruption(){interruptionListener.stop();}
 function startInterruption(){interruptionListener.start();}
 function resumeConversation(options){
  stopInterruption();
  return wake?.resume(options);
 }
 function releaseConversationInput(){
  const input=conversationInput;
  conversationInput=null;
  input?.stop();
 }
 function submitVoiceTurn(question){
  input.value=question;
  voiceRequestPending=true;
  ask.click();
  if(busy||player.active()||acknowledgement.active())startInterruption();
  else resumeConversation();
 }

 const cancel=()=>{
  acknowledgement.cancel();
  stopInterruption();
  const active=recognition;recognition=null;
  if(active)try{active.abort()}catch{}
  if(controller){controller.abort();controller=null}
  player.cancel();
  busy=false;state();
 };
 function endConversation(message){
  speechSetupGeneration++;
  speechSetupPending=false;
  wake?.disable(message);
  releaseConversationInput();
  voiceRequestPending=false;
  pendingReminderTitle=null;
  cancel();
  conversation.clear();
  setStatus(message);
  // The wake controller may report the same terminal status. Announce it only once.
  if(wakeStatus?.textContent===message)wakeStatus.textContent='';
  state();
 }
 const speakAnswer=()=>{
  if((!voiceEnabled&&!(authenticatedFounder&&lastAnswer===loginWelcome))||!lastAnswer||!voiceOutputAuthorized())return false;
  acknowledgement.cancel();
  wake?.pause();
  stopInterruption();
  const started=player.speak(spokenAnswer||lastAnswer);
  if(!started)resumeConversation();
  state();return started;
 };
 testSpeaker?.addEventListener('click',()=>{
  if(!authorizeVoiceOutput())return;
  wake?.pause();
  stopInterruption();
  const started=player.speak('VAOS speaker test. If you can hear this voice, your browser audio output is working.');
  if(!started)wake?.resume();
  state();
 });
 mic.addEventListener('click',async()=>{
  if(!voiceEnabled||!SpeechRecognition||recognition||busy||wake?.isEnabled()||speechSetupPending||micProbePending||media?.active())return;
  wake?.pause();
  stopInterruption();
  player.cancel();
  const active=new SpeechRecognition();recognition=active;state();
  const language=replyLanguage?.value||'en';
  const available=await prepareLocalSpeech(SpeechRecognition,language);
  if(recognition!==active||!voiceEnabled)return;
  const partial=configureSpeechRecognition(active,{language,localLocale:available.status==='LOCAL_READY'?available.locale:null,
   onInterim:text=>{if(recognition===active){input.value=text;setStatus('Listening: '+text+' (partial; not submitted)');}},
   onActivity:activity=>{if(recognition===active)setStatus(activity==='SPEECH_START'?'Speech detected.':'Speech ended; waiting for the final transcript.');}});
  active.onresult=event=>{
   if(recognition!==active)return;
   partial(event);
   const t=sanitizeVoiceTranscript(extractFinalTranscript(event));
   if(!t){setStatus('No complete spoken question was recognized. Nothing was submitted.');return;}
   input.value=t;
   voiceRequestPending=true;
   setStatus('Recognized your question. Requesting one read-only VAOS answer…');
   recognition=null;
   try{active.stop?.();}catch{}
   ask.click();
  };
  active.onerror=error=>{
   if(recognition!==active)return;
   micPermission=error?.error==='not-allowed'||error?.error==='service-not-allowed'?'denied':'unavailable';
   setStatus(error?.error==='not-allowed'||error?.error==='service-not-allowed'
    ?'Browser denied microphone speech recognition. Open Chrome Site settings → Microphone → Allow and retry.'
    :'Speech recognition failed. Select Check microphone for diagnostics.');
   state();
  };
  active.onend=()=>{if(recognition===active){recognition=null;resumeConversation();state();}};
  try{active.start();setStatus(available.status==='LOCAL_READY'?'Listening on this device.':'Listening once. Browser speech recognition may use a vendor service.');}
  catch{recognition=null;micPermission='unavailable';setStatus('Microphone could not start. Select Check microphone for diagnostics, or type the question.');}
  state();
 });
 stop.addEventListener('click',()=>{
  speechSetupGeneration++;speechSetupPending=false;
  // If only the synthesized answer is active, Stop means stop playback, not
  // end the founder's still-valid read-only conversation. This prevents
  // legitimate "And the blockers?" follow-ups after stopping a long answer.
  // The five-minute/three-follow-up volatile context bounds stay in force.
  if(player.active()&&!recognition&&!controller&&!wake?.isEnabled()){
   stopInterruption();
   player.cancel();
   setStatus('Spoken answer stopped. You can ask a follow-up in this tab.');
   state();
   return;
  }
  // Stop while the mic, hands-free or source request is active still ends
  // the session, invalidates late callbacks and clears conversation context.
  endConversation('Stopped. Microphone off. Conversation context cleared.');
 });
 speech.addEventListener('click',()=>{if(authorizeVoiceOutput())speakAnswer();});
 ask.addEventListener('click',async()=>{
  if(busy)return;
  lastMediaReference=null;
  if(media?.active()){await media.submit(input.value);return;}
  const requestCameFromVoice=voiceRequestPending;
  voiceRequestPending=false;
  if(isSpatialRecall(sanitizeVoiceTranscript(input.value))){
   wake?.pause();
   cancel();
   const previous=spatialMemory.recall();
   lastExchange=null;
   lastAnswer=previous?'You last viewed the '+previous.label+'.':'There is no recent Spatial Command or Factory Twin view in this tab.';
   spokenAnswer=lastAnswer;answerLanguage='en';answer.textContent=lastAnswer;answer.className='';
   sources.replaceChildren();
   if(previous){
    const link=document.createElement('a');link.href=previous.href;link.textContent='Return to '+previous.label;
    sources.append(link);
   }
   setStatus('Workspace view recalled from this tab.');
   if(!speakToggle?.checked||!speakAnswer())resumeConversation();
   state();return;
  }
  const integrated=parseIntegratedLookup(input.value);
  if(integrated){
   wake?.pause();cancel();conversation.clear();lastExchange=null;lastAnswer='';spokenAnswer='';answerLanguage='en';answer.className='';sources.replaceChildren();
   if(integrated.kind==='INVALID'){answer.textContent='Use Recall memory: keyword, Recall Gmail: keyword, Recall Drive: keyword, or Research public: bis-home, worldbank-india, firecrawl-docs.';setStatus('Invalid intelligence lookup. No source queried.');resumeConversation();state();return;}
   busy=true;answer.textContent=integrated.kind==='REFERENCE'?'Searching saved encrypted references…':integrated.kind==='ARCHIVE'?'Searching the encrypted archive…':'Retrieving approved public source…';state();
   const abort=new AbortController();controller=abort;const timer=setTimeout(()=>abort.abort(),22000);
   try{
    const result=await readIntegratedLookup(integrated,{signal:abort.signal});
    if(controller!==abort||abort.signal.aborted)return;
    lastAnswer=result.answer;spokenAnswer=result.spokenAnswer;answer.textContent=result.answer;setStatus(result.status);
    const link=document.createElement('a');link.href=result.href;link.textContent=integrated.kind==='REFERENCE'?'Open workspace reference notebook':integrated.kind==='ARCHIVE'?'Open Knowledge workspace for more results':'Open original public source';
    if(integrated.kind==='PUBLIC'){link.target='_blank';link.rel='noopener noreferrer';}sources.append(link);
    if(voiceEnabled&&speakToggle?.checked)speakAnswer();
   }catch{if(controller===abort){lastAnswer='';spokenAnswer='';answer.textContent=integrated.kind==='REFERENCE'?'Encrypted reference notebook unavailable. Check your authenticated memory configuration.':integrated.kind==='ARCHIVE'?'Encrypted history is unavailable. Check your Knowledge workspace and authorized archive configuration.':'Public research is unavailable. The Firecrawl credential, verified free allowance or release control may not be ready.';setStatus('Source unavailable. No alternative source was substituted.');}}
   finally{clearTimeout(timer);if(controller===abort){controller=null;busy=false;if(!player.active())resumeConversation();state();}}
   return;
  }
  let toolPlan;
  try{toolPlan=planJarvisTool(input.value);}catch(e){setStatus(e.message);return;}
  if(toolPlan?.kind==='site.open'){
   // Native navigation opens only the exact company URL, with no companion or popup required.
   window.location.assign(toolPlan.input.url);
   return;
  }
  if(toolPlan){
   wake?.pause();cancel();busy=true;lastExchange=null;state();
   const abort=new AbortController();controller=abort;
   try{
    const receipt=await computerTools.run(toolPlan,{signal:abort.signal});
    if(controller!==abort||abort.signal.aborted)return;
    lastAnswer=receipt.text;spokenAnswer=receipt.spoken;answerLanguage='en';answer.textContent=receipt.spoken;sources.replaceChildren();
    setStatus('Tool receipt ready. Website text and PC receipts do not grant business authority.');
    if(voiceEnabled&&speakToggle?.checked)speakAnswer();
   }catch(e){if(controller===abort&&!abort.signal.aborted){lastAnswer='';spokenAnswer='';answer.textContent='Tool unavailable: '+e.message;setStatus('Tool request did not complete.');}}
   finally{if(controller===abort){controller=null;busy=false;if(!player.active())resumeConversation();state();}}
   return;
  }
  const historyWords=historicalQuery(input.value);
  if(historyWords){
   const question=input.value;
   wake?.pause();cancel();busy=true;lastExchange=null;state();
   const abort=new AbortController();controller=abort;
   const timer=setTimeout(()=>abort.abort(),15000);
   try{
    const data=await localCompanion.request('/api/conversation-memory?q='+encodeURIComponent(historyWords),{signal:abort.signal});
    if(controller!==abort||abort.signal.aborted)return;
    lastAnswer=formatHistoricalAnswer(data);spokenAnswer=formatHistoricalSpokenAnswer(data);answerLanguage='en';answer.textContent=lastAnswer;sources.replaceChildren();
    lastExchange={question,answer:lastAnswer};setStatus('Historical reference retrieved. No current business facts or permissions inferred.');
    if(voiceEnabled&&speakToggle?.checked)speakAnswer();
   }catch{if(controller===abort){answer.textContent='Historical recall unavailable. Connect the local companion, check its memory policy, and try again.';lastAnswer='';spokenAnswer='';setStatus('History unavailable.');}}
   finally{clearTimeout(timer);if(controller===abort){controller=null;busy=false;if(!player.active())resumeConversation();state();}}
   return;
  }
  const exchangeQuestion=input.value;
  lastExchange=null;
  const resolved=conversation.resolve(input.value);
  const directGoogleIntent=resolveFounderGoogleIntent(resolved.question);
  const calendarReadIntent=resolveFounderCalendarReadIntent(resolved.question);
  const googleIntent=directGoogleIntent||calendarReadIntent||
   (pendingReminderTitle?resolveFounderGoogleIntent('Remind me to '+pendingReminderTitle+' '+resolved.question):null);
  if(googleIntent){
   const action=googleIntent;
   if(action.kind==='NEED_TIME'||action.kind==='NEED_TITLE'){
    if(action.kind==='NEED_TIME')pendingReminderTitle=(pendingReminderTitle||resolved.question.replace(/^(?:please\s+)?(?:remind me to|schedule)\s*/i,'')).slice(0,110);
    answer.textContent=action.message;lastAnswer=action.message;spokenAnswer=action.message;setStatus('Calendar details required.');
    if(voiceEnabled&&speakToggle?.checked)speakAnswer();else resumeConversation();state();return;
   }
   pendingReminderTitle=null;
   wake?.pause();cancel();busy=true;answer.textContent='Checking connected Google Workspace…';sources.replaceChildren();state();
   const abort=new AbortController();controller=abort;const timer=setTimeout(()=>abort.abort(),25000);
   let speaking=false;
   try{
    const save=action.kind==='CALENDAR',readCalendar=action.kind==='CALENDAR_READ';
    const reqId=save?crypto.randomUUID().replaceAll('-',''):null;
    const route=save?'/api/google-workspace/reminders'
     :readCalendar?'/api/google-workspace/events'
     :'/api/google-workspace/mail?q='+encodeURIComponent(action.query);
    const result=await fetch(route,{
     method:save?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:abort.signal,
     headers:save?{'Content-Type':'application/json',Accept:'application/json'}:{Accept:'application/json'},
     ...(save?{body:JSON.stringify({title:action.title,start:action.start,end:action.end,requestId:reqId})}:{})});
    const data=await result.json();
    if(controller!==abort)return;
    if(abort.signal.aborted)throw Error('Google Workspace request timed out.');
    if(result.status===401||result.status===403)throw Error('Google Workspace requires an authenticated founder session.');
    if(save){
     lastAnswer=data.saved===true&&data.status==='PASS'
      ?'Saved to your Google Calendar: '+data.summary+' at '+new Date(data.start).toLocaleString()+'. '+data.reminder+'.'
      :'I could not confirm this calendar event was saved. '+(data.reason||'Google Calendar unavailable')+'.';
    }else if(readCalendar){
     lastAnswer=formatFounderCalendarEvents(data);
    }else if(data.status==='PASS'&&Array.isArray(data.messages)){
     lastAnswer=data.messages.length?data.messages.map(m=>'From '+m.from+'. '+m.subject+'. '+(m.body||m.snippet)).join('\\n').slice(0,3600)
      :'No messages matched your Gmail search.';
    }else lastAnswer='I could not verify Gmail results. '+(data.reason||'Google Workspace unavailable')+'.';
    if(data.reason==='GOOGLE_SCOPE_RECONNECT_REQUIRED'||data.reason==='GOOGLE_FOUNDER_CONSENT_REQUIRED'){
     const link=document.createElement('a');link.href='/api/google-workspace/start';link.textContent='Connect Google Workspace';sources.append(link);
    }
    lastExchange={question:exchangeQuestion,answer:lastAnswer};
    answer.textContent=lastAnswer;spokenAnswer=save?'Calendar request finished. Check the confirmation on your screen.':readCalendar?'I checked your calendar. Appointment details are on your screen.':'I checked your mail search. Private results are on your screen.';setStatus(save?(data.saved?'Calendar event saved and confirmed.':'Calendar save not confirmed.')
     :readCalendar?(data.status==='PASS'?'Google Calendar appointments retrieved.':'Calendar read unavailable.')
     :'Google Workspace search complete.');
    if(speakToggle?.checked&&voiceEnabled)speaking=speakAnswer()===true;
   }catch{if(controller===abort){lastAnswer='Google Workspace request failed; no calendar save is confirmed.';answer.textContent=lastAnswer;setStatus(lastAnswer);}}
   finally{clearTimeout(timer);if(controller===abort){controller=null;busy=false;if(!speaking)resumeConversation();state();}}
   return;
  }
  const intent=classifyDashboardQuestion(resolved.question);
  if(intent.kind==='DENY'){conversation.clear();setStatus('Read-only questions only. Commands, approvals, payments and changes must use governed VAOS controls.');return;}
  wake?.pause();
  cancel();busy=true;lastAnswer='';spokenAnswer='';answerLanguage='en';answer.textContent='Retrieving verified evidence…';sources.replaceChildren();state();
  if(requestCameFromVoice)acknowledgement.announce('SOURCE_REQUESTED',{enabled:voiceEnabled&&speakToggle?.checked===true&&voiceOutputAuthorized()&&!wake?.isEnabled()});
  const requestedAt=performance.now();
  const abort=new AbortController();controller=abort;
  const timer=setTimeout(()=>abort.abort(),25000);
  let speaking=false;
  try{
   const startup=intent.kind==='STARTUP';
   const investigate=shouldUseAdaptiveAnswer(intent,adaptive?.checked);
   const route=intent.kind==='GENERAL'?'/api/voice-insight':startup?'/api/prelaunch-workforce':investigate?'/api/adaptive-intelligence?q='+encodeURIComponent(intent.question)+'&eval=v3-readonly&mode=jarvis-x'
    :intent.kind==='EVIDENCE'
    ?'/api/federated-knowledge?q='+encodeURIComponent(intent.question)
    :intent.domain==='engineering'
      ?'/api/engineering-knowledge?q='+encodeURIComponent(intent.question)
      :intent.kind==='ADVISORY'
        ?'/api/business-advisor?q='+encodeURIComponent(intent.question)+'&lang='+encodeURIComponent(replyLanguage?.value||'en')
        :'/api/voice-insight?q='+encodeURIComponent(intent.question)+'&lang='+encodeURIComponent(replyLanguage?.value||'en');
   const response=await fetch(route,{method:intent.kind==='GENERAL'?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:abort.signal,...(intent.kind==='GENERAL'?{headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:'GENERAL_KNOWLEDGE',question:intent.question})}:{})});
   if(!response.ok)throw Error(response.status===401?'Session expired. Please sign in again.':response.status===422?'This request is not an allowed read-only question.':'This source is not commissioned or cannot be verified.');
   const data=(await response.json())?.data;
   const normalized=intent.kind==='GENERAL'?formatReadOnlyResult('GENERAL',data):startup?formatReadOnlyResult('STARTUP',data):investigate?formatReadOnlyResult('ADAPTIVE',data)
    :intent.kind==='EVIDENCE'
     ?formatReadOnlyResult('EVIDENCE',formatFederatedVoiceEvidence(data,intent.question))
     :formatReadOnlyResult(intent.kind==='ADVISORY'?'ADVISORY':'INSIGHT',data);
   if(controller!==abort||abort.signal.aborted)return;
   conversation.remember(intent,normalized.status,{usedContext:resolved.usedContext});
   lastAnswer=normalized.answer;
   lastExchange={question:exchangeQuestion,answer:normalized.answer};
   spokenAnswer=normalized.spokenAnswer||normalized.answer;
   answerLanguage=normalized.language||'en';
   answer.textContent=normalized.answer;
   setStage({answer:normalized.answer,recommendation:intent.kind==='ADVISORY',reasoningMode:investigate});
   answer.className='';
   if((intent.kind==='ADVISORY'||investigate)&&answerLanguage==='en'&&typeof document.createElement==='function'){
    const blocks=splitDecisionBrief(normalized.answer);
    if(blocks.length>=3){
     answer.replaceChildren();
     answer.className='va-brief-grid';
     for(const block of blocks){
      const card=document.createElement('section');
      const head=document.createElement('h3');
      const body=document.createElement('p');
      card.className='va-brief-card'+(/^(DECISION|DO FIRST|WHAT-IF|FORECAST|RISK RANKING|30\/60\/90-DAY PLAN|SIX-MONTH OPERATING OUTLOOK)$/.test(block.label)?' va-brief-card--priority':'');
      head.textContent=block.label;body.textContent=block.detail;
      card.append(head,body);answer.append(card);
     }
    }
   }
   for(const ref of normalized.sources||[]){
    if(!/^https:\/\/github\.com\/vyndivybes\/(?:vaos|vyndios)\/blob\/|^https:\/\/github\.com\/vayu-shastr\/(?:veloxis-engineering-design-manual|adv-vibpe)\/blob\/|^https:\/\/news\.google\.com\/rss\/articles\/[A-Za-z0-9_-]+$/.test(ref.url))continue;
    const a=document.createElement('a');a.href=ref.url;a.rel='noopener noreferrer';a.target='_blank';
    a.textContent=ref.repository+' · '+ref.path+(Number.isInteger(ref.line)?' : '+ref.line:'');sources.append(a);
   }
   const diagnostic=typeof data?.diagnosticCode==='string'&&/^[A-Z][A-Z_]{4,55}$/.test(data.diagnosticCode)?' ['+data.diagnosticCode+']':'';
   if(intent.kind==='GENERAL')setStatus(normalized.status==='GENERAL_GUIDANCE'?(data.mode==='MODEL_UNVERIFIED'?'General knowledge · '+data.providerId+' · not independently verified.':'Conceptual knowledge · no model invoked.'):'General knowledge reasoning unavailable. No business changes.');
   else if(normalized.status==='READY')setStatus('JARVIS is ready. Ask about your company or general knowledge.');
   else if(normalized.status==='STARTUP_ADVISORY')setStatus('Conditional startup plan. No actual performance verified or business changes performed.');
   else {
   const measured=g5Timing.record(Math.min(300000,Math.max(0,performance.now()-requestedAt)),
     normalized.status==='OBSERVED'?'OBSERVED':'HOLD');
   setStatus((investigate
    ?formatAdaptiveStatus(data)
    :normalized.status==='OBSERVED'?'Read-only evidence retrieved. No changes performed.':'HOLD: relevant evidence not independently established.'+diagnostic)
    +(resolved.usedContext?' · G6 follow-up: fresh read-only source':'')
    +' · '+formatG5ResponseTiming(measured));
   }
   if(speakToggle.checked&&voiceEnabled)speaking=speakAnswer()===true;
  }catch(error){
   if(controller!==abort)return;
   const expired=abort.signal.aborted;
   const expiredText='I could not retrieve a verified business answer within 25 seconds. The source may be unavailable.';
   lastAnswer=expired?expiredText:'I could not retrieve a verified business answer. No records were changed.';
   spokenAnswer=lastAnswer;
   answer.textContent=lastAnswer;
   const measured=g5Timing.record(Math.min(300000,Math.max(0,performance.now()-requestedAt)),'ERROR');
   setStatus((expired?'Request timed out. Try again or check source connections.':
    'Read-only lookup unavailable.')+' · '+formatG5ResponseTiming(measured));
   if(speakToggle.checked&&voiceEnabled)speaking=speakAnswer()===true;
  }finally{clearTimeout(timer);if(controller===abort){controller=null;busy=false;if(!speaking)resumeConversation();state();}}
 });
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask.click();}});
 wake=createWakeListener({
  configureRecognition:r=>{if(localSpeech?.status!=='LOCAL_READY'&&localSpeech?.status!=='BROWSER_READY')throw Error('SPEECH_CONSENT_REQUIRED');if('processLocally' in r)r.processLocally=localSpeech.status==='LOCAL_READY';r.lang=localSpeech.locale;},
  startRecognition:r=>{const track=conversationInput?.track;if(track?.readyState==='live')r.start(track);else r.start();},
  onInterim:text=>{if(wakeStatus)wakeStatus.textContent='Listening: '+text+' (partial; not submitted)';},
  onActivity:activity=>{if(wakeStatus)wakeStatus.textContent=activity==='SPEECH_START'?'Speech detected.':'Waiting for the final transcript.';},
  RecognitionClass:SpeechRecognition,
  isVisible:()=>document.visibilityState==='visible',
  validateQuestion:q=>{
   const integrated=parseIntegratedLookup(q);
   if(integrated)return integrated.kind!=='INVALID';
   if(isSpatialRecall(q)||historicalQuery(q))return true;
   try{if(planJarvisTool(q))return true;}catch{return false;}
   if(resolveFounderGoogleIntent(q)||resolveFounderCalendarReadIntent(q))return true;
   const candidate=classifyDashboardQuestion(conversation.resolve(q).question);
   return candidate.kind!=='DENY'&&candidate.domain!=='unsupported';
  },
  acceptDirectQuestion:q=>{if(historicalQuery(q)||parseIntegratedLookup(q))return false;try{if(isSpatialRecall(q)||planJarvisTool(q))return true;}catch{return false;}return isDirectBusinessQuestion(q)||Boolean(resolveFounderGoogleIntent(q))||Boolean(resolveFounderCalendarReadIntent(q))||conversation.canFollowUp(q);},
  onHeard:event=>{if(event==='IGNORED')setStatus('Speech heard, but not an actionable business question. Ask about sales, production or HR directly, or say Hey JARVIS.');},
   onPrompt:()=>{
   if(!(voiceEnabled&&speakToggle?.checked===true&&voiceOutputAuthorized()))return;
    // The founder opted in before this callback; speech must not feed the mic.
    wake?.pause({preserveQuestion:true});
    const queued=acknowledgement.announce('WAKE_READY',{enabled:true});
    if(!queued){resumeConversation({preserveQuestion:true});state();}
    else {startInterruption();setStatus('JARVIS heard you. Ask your question when listening resumes.');}
   },
  onDraft:q=>{input.value=q;state();},
  onConfirm:submitVoiceTurn,
  onEndConversation:()=>endConversation('Conversation ended. Microphone off.'),
  onStatus:message=>{if(wakeStatus)wakeStatus.textContent=message;},
  onChange:info=>{
   if(!info.enabled){releaseConversationInput();stopInterruption();conversation.clear();}
   if(wakeToggle){wakeToggle.setAttribute('aria-pressed',String(info.enabled));wakeToggle.textContent=info.enabled?'Stop voice':'Start voice';}
   const presence=$('va-jarvis-presence-state');
   if(presence && !busy && !player.active())presence.textContent=info.active?'Listening':info.enabled?'Voice on':'Microphone off';
   if(wakeIndicator){
    wakeIndicator.dataset.mode=info.active?'listening':info.enabled?'paused':'off';
    const stateLabel=info.active?'Microphone listening':info.enabled?'Microphone on':'Microphone off';
    wakeIndicator.textContent=stateLabel;wakeIndicator.setAttribute('aria-label',stateLabel);
   }
   state();
  },
 });
 wakeToggle?.addEventListener('click',async()=>{
  if(speechSetupPending){endConversation('Voice setup cancelled. Microphone off.');return;}
  if(wake.isEnabled()){endConversation('Conversation ended. Microphone off.');}
  else if(!voiceEnabled||recognition||micProbePending||media?.active())return;
  else {
   if(speakToggle?.checked===true)authorizeVoiceOutput();
   const generation=++speechSetupGeneration;speechSetupPending=true;state();
   const stillCurrent=()=>generation===speechSetupGeneration&&document.visibilityState==='visible'&&voiceEnabled;
   try{
   setStatus('Checking the on-device speech language pack…');
   const language=replyLanguage?.value||'en';
   let speechMode=await prepareLocalSpeech(SpeechRecognition,language);
   if(!stillCurrent())return;
   if(speechMode.status!=='LOCAL_READY'&&window.confirm('Install the free browser speech language pack for local hands-free listening?'))speechMode=await prepareLocalSpeech(SpeechRecognition,language,{install:true});
   if(!stillCurrent())return;
   speechMode=await chooseConversationSpeech(speechMode,{RecognitionClass:SpeechRecognition,language,consent:async()=>window.confirm('On-device recognition is unavailable. Use browser speech recognition for this conversation? Your microphone audio may be sent to the browser provider. VAOS does not save this audio.')});
   if(!stillCurrent())return;
   if(['LOCAL_READY','BROWSER_READY'].includes(speechMode.status)){
    const capture=await acquireEchoCancelledInput(globalThis.navigator?.mediaDevices);
    if(!stillCurrent()){capture?.stop();return;}
    localSpeech=speechMode;
    conversationInput=capture;
    capture?.track.addEventListener?.('ended',()=>{
     if(conversationInput===capture)endConversation('Microphone disconnected. Start a new conversation to reconnect.');
    },{once:true});
    const turnInProgress=busy||player.active()||acknowledgement.active();
    if(!wake.enable({initiallyPaused:turnInProgress}))releaseConversationInput();
    else if(turnInProgress)startInterruption();
    // The founder initiated this gesture; welcome speech must not start the microphone itself.
    if(!turnInProgress&&lastAnswer.startsWith('Welcome back. I am JARVIS')&&speakToggle?.checked===true)speakAnswer();
   }
   else setStatus('Local wake recognition is unavailable for this browser/language. The microphone button and typed questions remain available.');
   }catch{
    if(stillCurrent())endConversation('Microphone access failed. Check browser permissions and start again.');
   }finally{if(generation===speechSetupGeneration){speechSetupPending=false;state();}}
  }
  state();
 });
 replyLanguage?.addEventListener('change',()=>{localSpeech=null;endConversation('Language changed. Start a new conversation to use it.');});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'){lastMediaReference=null;media?.clear();endConversation('Conversation paused because the tab is hidden. Start again when you return.');}});
 const refreshVoiceCapability=async()=>{
  let mode='unavailable';
  try{
   const response=await fetch('/api/voice-capabilities',{credentials:'same-origin',cache:'no-store'});
   if(response.status===401)mode='unauthenticated';
   else if(response.ok){
    const payload=await response.json();
    mode=voiceCapabilityReady(payload?.data)?'enabled':'disabled';
   }
  }catch{}
  capability=mode;voiceEnabled=mode==='enabled';
  if(!voiceEnabled){wake?.disable('Voice wake capability is not yet qualified for this account.');conversation.clear();}
  state();return mode;
 };
 // Initial capability discovery does not open or record the microphone.
 state();
 void refreshVoiceCapability().then(()=>{
  setStatus(readiness().message);
 });
 // Only this explicit user gesture requests microphone permission. The probe
 // stops every captured track immediately; no microphone audio is persisted.
 micCheck?.addEventListener('click',async()=>{
  if(micCheck.disabled||recognition||wake?.isEnabled()||speechSetupPending||micProbePending||media?.active())return;
  micProbePending=true;state();
  setStatus('Checking VAOS voice qualification and browser microphone permission…');
  try{
   await refreshVoiceCapability();
   const current=readiness();
   if(current.canProbe){
    micPermission=await probeMicrophonePermission({
     mediaDevices:typeof navigator!=='undefined'?navigator.mediaDevices:null});
    if(micPermission==='unsupported')micPermission='unavailable';
   }
   setStatus(readiness().message);
  }finally{micProbePending=false;state();}
 });
 media=mountInlineJarvisMedia(root,{
  canOpen:()=>!busy&&!micProbePending&&document.visibilityState==='visible',
  beforeOpen:()=>{lastMediaReference=null;endConversation('Voice ended. Selected media stays local until confirmed.');lastExchange=null;lastAnswer='';spokenAnswer='';answer.textContent='Select Send to review the media consent prompt.';sources.replaceChildren();state();},
  onChange:()=>{if(!media?.active())lastMediaReference=null;state();},onStatus:setStatus,
  onResult:result=>{lastAnswer=result.answer;spokenAnswer=result.spokenAnswer;answerLanguage='en';lastMediaReference=result.reference??null;lastExchange=null;answer.textContent=result.answer;answer.className='';sources.replaceChildren();state();}
 });
 state();
 window.addEventListener('pagehide',()=>{media?.clear();endConversation('Session ended. Microphone off.');},{once:true});
}
if(typeof document!=='undefined')init();
