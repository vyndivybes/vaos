import crypto from 'node:crypto';
import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {getFounderInboxStore} from '../lib/founder-inbox-provider.mjs';
import {getFounderChatStore} from '../lib/founder-chat-provider.mjs';
import {getEightAgentOperatingService} from '../lib/operating-provider.mjs';
import {prepareFounderMissionReport} from '../lib/founder-report-preview.mjs';
import {runFounderAiDraft,FOUNDER_AI_MODEL} from '../lib/founder-ai-draft.mjs';
import {prepareConversationContext,runFounderContextDraft} from '../lib/founder-context-draft.mjs';
import {runFounderMultiTopicDraft} from '../lib/founder-multitopic-draft.mjs';
import {getFounderConversationStore} from '../lib/founder-conversation-provider.mjs';
import {featureControl} from '../lib/feature-flags.mjs';
import {GEMINI_PROVIDER,isGeminiModel} from '../lib/gemini-reasoning.mjs';
import {WORKERS_AI_PROVIDER,createFounderModelGateway,inferenceIdentity,inspectGeminiAdmission} from '../lib/ai-model-gateway.mjs';
import {AI_GATEWAY_CODES} from '../../../platform/services/ai-model-gateway.mjs';
const GEMINI_CONTROL='gemini-founder-v1';
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MISSION=/^[a-zA-Z0-9][a-zA-Z0-9._:-]{3,95}$/;
function valid(b){return b&&typeof b==='object'&&!Array.isArray(b)
 &&Object.keys(b).length===4
 &&Object.keys(b).every(k=>['operation','agentId','messageId','missionId'].includes(k))
 &&b.operation==='GENERATE_READONLY_DRAFT'
 &&['project','orchestrator'].includes(b.agentId)
 &&typeof b.messageId==='string'&&ID.test(b.messageId)
 &&typeof b.missionId==='string'&&MISSION.test(b.missionId);}
function replyModelValid(reply){
 return ((reply?.model===FOUNDER_AI_MODEL || reply?.model==='@cf/meta/llama-3.1-8b-instruct-fp8') && (!reply.provider || reply.provider==='cloudflare-workers-ai'))
  || (reply?.provider===GEMINI_PROVIDER && isGeminiModel(reply.model));
}
function replyValid(reply,messageId,agentId,missionId){
 return reply?.messageId===messageId&&reply?.agentId===agentId
 &&reply?.missionId===missionId&&reply?.status==='AI_DRAFT_UNVERIFIED'
 &&replyModelValid(reply)
 &&typeof reply.content==='string'&&reply.content.length>=10&&reply.content.length<=1200
 &&Array.isArray(reply.evidenceRefs)&&reply.evidenceRefs.length<=20;
}
/** Select once before any durable inference claim. Existing Worker provider
 * is an alternative only when its own zero-cost evidence and authority pass.
 * No fallback is attempted after a model has been selected and dispatched. */
export async function selectFounderDraftProvider({gateway,identity,preferGemini}={}){
 const preferred=preferGemini?GEMINI_PROVIDER:WORKERS_AI_PROVIDER;
 if(!preferGemini)return {providerId:preferred,mode:'CONFIGURED'};
 for(const providerId of [GEMINI_PROVIDER,WORKERS_AI_PROVIDER]){
  try{
   const admission=await gateway.inspectGenerationAdmission({providerId,
    ...(providerId===WORKERS_AI_PROVIDER?{model:FOUNDER_AI_MODEL}:{}),...identity});
   if(admission?.providerId===providerId&&admission.eligible===true&&admission.inferenceDispatched===false)
    return {providerId,mode:providerId===preferred?'CONFIGURED':'QUALIFIED_ALTERNATIVE'};
  }catch{/* Unknown evidence is ineligible. No inference was requested. */}
 }
 return {providerId:null,mode:'EVIDENCE_ONLY'};
}

export function createFounderChatHandler({getInbox=getFounderInboxStore,
 getReplies=getFounderChatStore,getMission=getEightAgentOperatingService,
 getConversation=getFounderConversationStore,runAi=runFounderAiDraft,
 runContextAi=runFounderContextDraft,runMultiAi=runFounderMultiTopicDraft,
 runGemini=undefined}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST'){res.setHeader('Allow','POST');
   return res.status(405).json(apiError('METHOD_NOT_ALLOWED','POST required'));}
  const token=parseCookies(req.headers?.cookie||'')[SESSION_COOKIE];
  const session=verifySessionToken(token);
  if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Sign in required'));
  if(session.email!=='shyamsundhar1982@gmail.com')
   return res.status(403).json(apiError('FOUNDER_ONLY','Founder identity required'));
  if(req.env?.VAOS_FOUNDER_INBOX_CONTROL!=='record-only-v1'
     ||req.env?.VAOS_FOUNDER_AGENT_REPORT_CONTROL!=='preview-only-v1'
     ||req.env?.VAOS_FOUNDER_CHAT_CONTROL!=='qualified-readonly-v1')
   return res.status(409).json(apiError('FOUNDER_CHAT_DISABLED','Conversation pilot not commissioned'));
  let origin;try{origin=new URL(req.url).origin;}catch{origin=null;}
  if(!origin||req.headers?.origin!==origin)
   return res.status(403).json(apiError('ORIGIN_DENIED','Same-origin request required'));
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type']||''))
   return res.status(415).json(apiError('CONTENT_TYPE_DENIED','JSON required'));
  if(req.body?.operation==='CHECK_GEMINI_ADMISSION'){
   const fields=Object.keys(req.body);
   const historical=fields.length===3&&fields.every(k=>['operation','receiptVersionId','receiptSourceSha'].includes(k))&&typeof req.body.receiptVersionId==='string'&&typeof req.body.receiptSourceSha==='string';
   if(fields.length!==1&&!historical)return res.status(422).json(apiError('VALIDATION_ERROR','Admission diagnostic request invalid'));
   const data=await inspectGeminiAdmission({env:req.env,...(historical?{receiptVersion:{id:req.body.receiptVersionId,tag:req.body.receiptSourceSha}}:{})});
   return res.status(200).json({data});
  }
  if(req.body?.operation==='QUALIFY_GEMINI_SYNTHETIC'&&Object.keys(req.body).length===1){
   try{
    // Even the fixed synthetic qualification probe shares the governed path so
    // it cannot bypass provider authorization, zero-cost evidence or quota.
    const probeGateway=createFounderModelGateway({env:req.env,runGemini,identity:inferenceIdentity(session)});
    const probe=probeGateway.adapterFor(GEMINI_PROVIDER);
    const result=await probe.run(FOUNDER_AI_MODEL,{max_tokens:128,
     prompt:'A factory mock-up has four stations. Each completes three synthetic jobs. One job fails QA. Return only JSON with the single numeric field acceptedJobs.'});
    const answer=JSON.parse(result.response);
    if(!isGeminiModel(result.model)||answer?.acceptedJobs!==11||Object.keys(answer).length!==1)
     throw Error('GEMINI_PROBE_ANSWER_INVALID');
    return res.status(200).json({data:{provider:GEMINI_PROVIDER,model:result.model,
     status:'PASS',synthetic:true,actionAuthorized:false}});
   }catch(error){
    const admittedCodes=new Set([...Object.values(AI_GATEWAY_CODES),'AI_FENCE_REQUIRED','AI_FENCE_BUSY','AI_FENCE_UNAVAILABLE','AI_FENCE_RELEASE_UNVERIFIED','AI_FENCE_OUTCOME_UNRESOLVED','AI_TELEMETRY_UNAVAILABLE','AI_TELEMETRY_UNVERIFIED']);
    const code=admittedCodes.has(error?.code)?error.code:
     /^GEMINI_(?:KEY_UNAVAILABLE|REQUEST_UNAVAILABLE|RESPONSE_INVALID|HTTP_[1-5][0-9]{2})$/.test(error?.message)
     ? error.message : 'GEMINI_PROBE_ANSWER_INVALID';
    return res.status(503).json(apiError(code,'Synthetic Gemini qualification failed'));
   }
  }
  if(!valid(req.body))return res.status(422).json(apiError('VALIDATION_ERROR','Read-only draft request invalid'));
  const {agentId,messageId,missionId}=req.body;
  let record;let store;let existing;
  try{
   const items=await getInbox(req.env).list({actorEmail:session.email,agentId});
   if(!Array.isArray(items?.messages))throw Error();
   record=items.messages.find(m=>m?.messageId===messageId);
   if(!record||record.kind!=='REPORT_REQUEST'||record.status!=='RECORDED_NOT_ROUTED'
      ||record.recipientAgentId!==agentId
      ||typeof record.instruction!=='string'||!record.instruction.includes(missionId))return res.status(409).json(apiError('FOUNDER_CHAT_RECORD_UNVERIFIED','Persisted report request required'));
   store=getReplies(req.env);
   existing=await store.get({messageId,agentId,actorEmail:session.email});
   if(existing?.reply){
    if(!replyValid(existing.reply,messageId,agentId,missionId))
     return res.status(409).json(apiError('FOUNDER_CHAT_MISSION_CONFLICT','Draft already belongs to another mission or model'));
    return res.status(200).json({data:{reply:existing.reply,outcome:'REPLAY',modelInvoked:false,actionAuthorized:false}});
   }
  }catch{return res.status(503).json(apiError('FOUNDER_CHAT_STORAGE_UNAVAILABLE','Recorded request or draft storage unavailable'));}
  if(req.env?.VAOS_FOUNDER_MULTITOPIC_CONTROL==='verified-v1'
    &&(req.env?.VAOS_FOUNDER_CONTEXT_CONTROL!=='bounded-v1'
       ||req.env?.VAOS_FOUNDER_CONVERSATION_CONTROL!=='ledger-only-v1'))
   return res.status(409).json(apiError('FOUNDER_MULTITOPIC_PREREQUISITES_OFF','Stage 6 and Stage 5 must be commissioned'));
  let context=null;
  // The Stage 6 flag is independently gated; Stage 4 remains unchanged when OFF.
  if(req.env?.VAOS_FOUNDER_CONTEXT_CONTROL==='bounded-v1'){
   if(req.env?.VAOS_FOUNDER_CONVERSATION_CONTROL!=='ledger-only-v1')
    return res.status(409).json(apiError('FOUNDER_CONTEXT_LEDGER_DISABLED','Stage 5 must be commissioned'));
   try{
    const history=await getConversation(req.env).history({actorEmail:session.email,agentId,missionId});
    if(!Array.isArray(history?.turns)||history.agentId!==agentId
       ||history.missionId!==missionId||history.actionAuthorized!==false)throw Error();
    const linked=history.turns.some(t=>t?.messageId===messageId);
    if(linked){
     context=prepareConversationContext({history,agentId,missionId,
       messageId,instruction:record.instruction});
    }
   }catch{return res.status(503).json(apiError('FOUNDER_CONTEXT_HISTORY_UNAVAILABLE','Authoritative conversation context unavailable'));}
  }
  const preferGemini=featureControl(req.env,'VAOS_FOUNDER_REASONING_CONTROL')===GEMINI_CONTROL;
  // P0-A: one governed provider-routing path. Gemini is permitted only by the
  // existing founder control; Workers AI remains the existing free binding.
  // No paid provider key is read, registered or used as a fallback.
  const identity=inferenceIdentity(session);
  const modelGateway=createFounderModelGateway({env:req.env,runGemini,identity});
  let report;
  try{
   const snapshot=await getMission(req.env).snapshot(missionId);
   report=prepareFounderMissionReport({record,agentId,messageId,missionId,snapshot});
   if(report.evidenceRefs.length>20)throw Error();
  }catch{return res.status(503).json(apiError('FOUNDER_CHAT_EVIDENCE_UNAVAILABLE','Mission evidence could not be confirmed'));}
  const selection=await selectFounderDraftProvider({gateway:modelGateway.gateway,identity,preferGemini});
  if(selection.mode==='EVIDENCE_ONLY')return res.status(200).json({data:{
   outcome:'EVIDENCE_ONLY',preview:report,modelInvoked:false,inferenceClaimed:false,actionAuthorized:false,
   reason:'NO_ELIGIBLE_HOSTED_REASONING_PROVIDER'}});
  const useGemini=selection.providerId===GEMINI_PROVIDER;
  const ai=modelGateway.adapterFor(selection.providerId);
  // Atomic one-time claim is acquired BEFORE billable inference. No blind retries.
  let claimed;
  try{claimed=await store.claim({messageId,agentId,missionId,actorEmail:session.email});}
  catch{return res.status(503).json(apiError('FOUNDER_CHAT_CLAIM_UNAVAILABLE','Inference claim unavailable'));}
  if(claimed?.outcome==='RATE_LIMITED')
   return res.status(429).json(apiError('FOUNDER_CHAT_RATE_LIMITED','Founder AI claim limit reached'));
  if(claimed?.outcome!=='CLAIMED'){
   // Read-only reconciliation: another request may have committed the reply.
   // Never invoke AI twice or clear an immutable claim.
   let afterClaim;
   try{afterClaim=await store.get({messageId,agentId,actorEmail:session.email});}
   catch{return res.status(503).json(apiError('FOUNDER_CHAT_READBACK_UNAVAILABLE','Reply reconciliation unavailable'));}
   if(afterClaim?.reply){
    if(!replyValid(afterClaim.reply,messageId,agentId,missionId))
     return res.status(409).json(apiError('FOUNDER_CHAT_MISSION_CONFLICT','Persisted reply conflicts with mission identity'));
    return res.status(200).json({data:{reply:afterClaim.reply,outcome:'REPLAY',modelInvoked:false,actionAuthorized:false}});
   }
   return res.status(409).json(apiError('FOUNDER_CHAT_CLAIMED_NO_REPLY','Inference previously claimed but no reply committed; recovery requires independent review'));
  }
  let draft;
  try{
   const selectedInference=context?.previousMessageId
     ? (req.env?.VAOS_FOUNDER_MULTITOPIC_CONTROL==='verified-v1' ? runMultiAi : runContextAi)
     : runAi;
   draft=await selectedInference({
    ai,agentId,instruction:record.instruction,report,
    ...(context?.previousMessageId?{context}:{})});
   if(draft?.status!=='AI_DRAFT_UNVERIFIED'||!replyModelValid(draft)
       ||(useGemini?draft.provider!==GEMINI_PROVIDER:draft.model!==FOUNDER_AI_MODEL)
       ||draft.actionAuthorized!==false||typeof draft.content!=='string'
       ||draft.content.length<10||draft.content.length>1200)throw Error();
  }catch{return res.status(503).json(apiError('FOUNDER_CHAT_INFERENCE_UNAVAILABLE','Read-only AI draft could not be independently grounded'));}
  try{
   const sourceHash=crypto.createHash('sha256').update(JSON.stringify(report)).digest('hex');
   const saved=await store.append({messageId,agentId,missionId,actorEmail:session.email,
    content:draft.content,sourceHash,evidenceRefs:report.evidenceRefs,
    provider:useGemini?draft.provider:WORKERS_AI_PROVIDER,model:draft.model});
   if(!['RECORDED','REPLAY'].includes(saved?.outcome)
      ||!replyValid(saved.reply,messageId,agentId,missionId)
      ||(saved.outcome==='RECORDED'&&((saved.reply.provider??WORKERS_AI_PROVIDER)!==(useGemini?draft.provider:WORKERS_AI_PROVIDER)||saved.reply.model!==draft.model)))throw Error();
   return res.status(saved.outcome==='RECORDED'?201:200).json({data:{
    outcome:saved.outcome,reply:saved.reply,modelInvoked:saved.outcome==='RECORDED',actionAuthorized:false,
    ...(saved.outcome==='RECORDED'?{reasoningMode:selection.mode}: {})}});
  }catch{return res.status(503).json(apiError('FOUNDER_CHAT_STORAGE_UNAVAILABLE','Draft persistence not verified; do not claim delivery'));}
 };
}
export default createFounderChatHandler();
