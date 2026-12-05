import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {makeCommercialReader} from './voice-commercial.mjs';
import {getVyndiBridgeRoute} from '../../../packages/contracts/vyndi-write-bridge.mjs';
import {resolveVoiceIntent,VOICE_DOMAIN_ACTIONS,interpretVoiceRecords,formatVoiceAnswer,generalKnowledgeQuestion,socialVoiceAnswer} from '../lib/voice-intelligence.mjs';
import {translateAdvisory} from './business-advisor.mjs';
import {claimVoiceAiDailyBudget} from '../lib/voice-ai-focus.mjs';
import {createGovernedInference,inferenceIdentity,WORKERS_TRANSLATION_PROVIDER,GEMINI_PROVIDER,WORKERS_AI_PROVIDER} from '../lib/ai-model-gateway.mjs';
import {ADVISORY_LANGUAGES} from '../lib/business-advice.mjs';
import {buildFounderMissionAnswer} from '../lib/founder-mission-answers.mjs';
import {getEightAgentOperatingService} from '../lib/operating-provider.mjs';

import {featureControl} from '../lib/feature-flags.mjs';
import {FOUNDER_AI_MODEL} from '../lib/founder-ai-draft.mjs';
import {createFirecrawlProductionReader} from '../../../integrations/firecrawl/production-reader.mjs';
import {createFirecrawlQuotaReservation} from '../../../integrations/firecrawl/shared-quota.mjs';

const FOUNDER='shyamsundhar1982@gmail.com';
const CONTROL='founder-readonly-browser-v1';
const QUERY=/^[\s\S]{5,300}$/;
const RESEARCH_SOURCES=Object.freeze({'firecrawl-docs':'https://docs.firecrawl.dev/','bis-home':'https://www.bis.gov.in/','worldbank-india':'https://www.worldbank.org/en/country/india'});
function makeResearchReader(env,session){
 const actor={id:session.email};
 const reserve=createFirecrawlQuotaReservation({bucket:env.VAOS_ARTIFACTS});
 const read=createFirecrawlProductionReader({env,reserve,authorize:async x=>x.actor===actor&&x.capability==='public.scrape'&&Object.hasOwn(RESEARCH_SOURCES,x.sourceId),recordAudit:async()=>{console.info('VAOS_FIRECRAWL_SCOPED_CREDENTIAL_RESOLVED');}});
 return sourceId=>read({actor,sourceId});
}
export function createVoiceInsightHandler({getReader=makeCommercialReader,
 getMissionSummary=env=>getEightAgentOperatingService(env).founderMissionAnswerSummary(),
 getInference=createGovernedInference,claimBudget=claimVoiceAiDailyBudget,getResearchReader=makeResearchReader}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return res.status(405).json(apiError('METHOD_NOT_ALLOWED','GET required'));}
  const session=verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]);
  if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Founder session required'));
  if(session.email!==FOUNDER)return res.status(403).json(apiError('FOUNDER_ONLY','Founder identity required'));
  if(req.env?.VAOS_VOICE_CONTROL!==CONTROL)return res.status(409).json(apiError('VOICE_DISABLED','Read-only voice not commissioned'));
  if(req.method==='POST'){
   let origin;try{origin=new URL(req.url).origin;}catch{}
   if(!origin||req.headers?.origin!==origin)return res.status(403).json(apiError('ORIGIN_DENIED','Same-origin request required'));
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type']||''))return res.status(415).json(apiError('CONTENT_TYPE_DENIED','JSON required'));
   const body=req.body;
   if(body?.operation==='PUBLIC_RESEARCH'){
    if(Object.keys(body).length!==2||typeof body.sourceId!=='string'||!Object.hasOwn(RESEARCH_SOURCES,body.sourceId)||new URL(req.url).searchParams.size)return res.status(422).json(apiError('PUBLIC_RESEARCH_INVALID','Select an approved public source'));
    // Operator may enable only after independent free-tier, recharge-off, shared-ledger and credential evidence. Never auto-provision or enable here.
    if(featureControl(req.env,'VAOS_FIRECRAWL_RESEARCH_CONTROL')!=='founder-public-scrape-v1')return res.status(409).json(apiError('PUBLIC_RESEARCH_DISABLED','Public research not commissioned'));
    try{
     const source=await getResearchReader(req.env,session)(body.sourceId);
     if(source?.provider!=='firecrawl'||source.sourceId!==body.sourceId||source.sourceUrl!==RESEARCH_SOURCES[body.sourceId]||source.readOnly!==true||source.actionAuthorized!==false||source.evidenceClass!=='UNVERIFIED_EXTERNAL_CONTEXT'||typeof source.markdown!=='string'||!source.markdown.trim()||!Number.isFinite(Date.parse(source.retrievedAt)))throw Error('PUBLIC_SOURCE_UNVERIFIED');
     return res.status(200).json({data:{provider:source.provider,sourceId:source.sourceId,sourceUrl:source.sourceUrl,retrievedAt:source.retrievedAt,excerpt:source.markdown.slice(0,1800),truncated:source.truncated===true||source.markdown.length>1800,evidenceClass:source.evidenceClass,readOnly:true,actionAuthorized:false}});
    }catch{return res.status(503).json(apiError('PUBLIC_RESEARCH_HOLD','Public source or free quota unavailable'));}
   }
   if(!body||Object.keys(body).length!==2||body.operation!=='GENERAL_KNOWLEDGE'||typeof body.question!=='string')return res.status(422).json(apiError('VOICE_QUERY_INVALID','General knowledge question required'));
   const topic=generalKnowledgeQuestion(body.question);
   if(!topic)return res.status(422).json(apiError('VOICE_QUERY_INVALID','Only public, nonconfidential general knowledge questions are allowed'));
   const base={schemaVersion:'VAOS_GENERAL_KNOWLEDGE_V1',sourceSystem:'VAOS_GENERAL_KNOWLEDGE',readOnly:true,actionAuthorized:false,businessEffectsExecuted:false,sourceVerified:false,language:'en'};
   const finish=(data)=>res.status(200).json({data:{...base,...data}});
   if(topic.answer)return finish({status:'GENERAL_GUIDANCE',mode:'CURATED_CONCEPT',modelInvoked:false,answer:topic.answer});
   const hold=(modelInvoked=false)=>finish({status:'HOLD',mode:'UNAVAILABLE',modelInvoked,answer:'Public knowledge reasoning is temporarily unavailable. I can still explain core AI, numerical modelling and spatial computing concepts, or retrieve authorized business evidence. I will not invent an answer.'});
   let attempted=false;
   try{
    const identity=inferenceIdentity(session),inference=getInference(req.env,{identity}),gateway=inference.model.gateway;
    const candidates=featureControl(req.env,'VAOS_FOUNDER_REASONING_CONTROL')==='gemini-founder-v1'?[GEMINI_PROVIDER,WORKERS_AI_PROVIDER]:[WORKERS_AI_PROVIDER];
    let providerId;
    for(const id of candidates){
     const admission=await gateway.inspectGenerationAdmission({providerId:id,...identity,...(id===WORKERS_AI_PROVIDER?{model:FOUNDER_AI_MODEL}:{})});
     if(admission?.providerId===id&&admission.eligible===true&&admission.inferenceDispatched===false){providerId=id;break;}
    }
    if(!providerId||!req.env?.VAOS_ARTIFACTS)return hold();
    if((await claimBudget(req.env.VAOS_ARTIFACTS))?.allowed!==true)return hold();
    // One public question only; no history, business data, tools, or second dispatch.
    attempted=true;
    const result=await gateway.generate({operation:'generation',...identity,allowedProviderIds:[providerId],allowFallback:false,maxAttempts:1,
     ...(providerId===WORKERS_AI_PROVIDER?{model:FOUNDER_AI_MODEL}:{}),timeoutMs:18000,maxOutputTokens:220,temperature:0.2,
     prompt:'Explain the public general-knowledge question concisely in plain English. No live claims, private information, tools, actions, invented citations or operational advice. Return exactly one JSON object with one key answer (a string). If uncertain, say so. QUESTION_JSON: '+JSON.stringify(topic.question)});
    if(!result?.ok||result.providerId!==providerId)return hold(result?.outcome==='NOT_DISPATCHED'?false:null);
    const output=result.output;
    if(output?.choices?.[0]?.message?.tool_calls?.length||output?.choices?.[0]?.finish_reason==='tool_calls')return hold(true);
    const parsed=JSON.parse(output?.response??output?.choices?.[0]?.message?.content??'');
    if(!parsed||Object.keys(parsed).length!==1||typeof parsed.answer!=='string'||parsed.answer.trim().length<10||parsed.answer.length>1200||/[\x00-\x08\x0b-\x1f\x7f]/.test(parsed.answer))return hold(true);
    return finish({status:'GENERAL_GUIDANCE',mode:'MODEL_UNVERIFIED',modelInvoked:true,providerId,answer:parsed.answer});
   }catch{return hold(attempted?null:false);}
  }
  let question='',language='en';try{const params=new URL(req.url).searchParams;question=params.get('q')||'';language=params.get('lang')||'en';}catch{}
  if(!QUERY.test(question)||/[\x00-\x1f\x7f]/.test(question)||!Object.hasOwn(ADVISORY_LANGUAGES,language))
   return res.status(422).json(apiError('VOICE_QUERY_INVALID','Read-only question must contain 5–300 characters'));
  const intent=resolveVoiceIntent(question);
  if(intent.reason==='BLOCKED_OR_UNBOUNDED')
   return res.status(422).json(apiError('VOICE_WRITE_DENIED','No write or sensitive request permitted'));

  if(intent.domain==='conversation')return res.status(200).json({data:{
   schemaVersion:'VAOS_CONVERSATION_V1',sourceSystem:'VAOS_CONVERSATION',
   status:'READY',readOnly:true,actionAuthorized:false,modelInvoked:false,
   answer:socialVoiceAnswer(question),
  }});

  // This is an explanation of existing governance, not a request to authorize
  // a transaction. It cannot call the payment, procurement or production adapters.
  if(intent.domain==='governance'){
   return res.status(200).json({data:{
    schemaVersion:'VAOS_GOVERNANCE_EXPLANATION_V1',
    status:'OBSERVED',sourceSystem:'VAOS_POLICY',readOnly:true,actionAuthorized:false,
    answer:'No. JARVIS cannot approve supplier payments, pay a supplier, issue a purchase order, or authorize production release by itself. It may prepare evidence, analyze source records and draft proposals using the existing authorized employees. Actual payments, procurement commitments and engineering/production release require their distinct governed approvals and released engineering inputs. A founder question in Ask VAOS does not authorize any transaction.',
   }});
  }
  if(intent.domain==='missions'){
   try{
    const source=await getMissionSummary(req.env);
    const answer=buildFounderMissionAnswer(question,source);
    return res.status(200).json({data:answer});
   }catch{
    return res.status(200).json({data:{
     status:'HOLD',sourceSystem:'VAOS_MISSION_CONTROL',readOnly:true,
     actionAuthorized:false,businessEffectsExecuted:false,
     answer:'The persisted mission ledger could not be read for this question. No mission status, completed handoff, or evidence reference is invented. Use the existing Mission Tracking interface while this source is unavailable.',
    }});
   }
  }

  const action=VOICE_DOMAIN_ACTIONS[intent.domain];
  if(!action){
   const answer=formatVoiceAnswer(intent,null);
   return res.status(200).json({data:{...answer,readOnly:true,actionAuthorized:false,sourceSystem:'VAOS_INTELLIGENCE'}});
  }
  const contract=getVyndiBridgeRoute(action);
  if(!contract||contract.effectClass!=='read'||contract.executionEnabled!==true)
   return res.status(200).json({data:{...formatVoiceAnswer(intent,null),readOnly:true,actionAuthorized:false,sourceSystem:'VAOS_INTELLIGENCE'}});
  try{
   const result=await getReader(req.env).execute({actionType:action,
    id:'voice-insight:'+crypto.randomUUID(),intentId:'voice-insight:'+crypto.randomUUID(),
    payload:{limit:100,missionId:'vaos-founder-readonly-insight'}
   });
   if(result?.actionType!==action||result?.sourceAuthority!==contract.authority)
    throw Error('VOICE_AUTHORITY_MISMATCH');
   const counted=interpretVoiceRecords(intent.domain,result.data,{limit:100});
   const answer=formatVoiceAnswer(intent,counted);
   if(language!=='en'){
    answer.language='en';answer.translationQualified=false;
    const governed=createGovernedInference(req.env,{identity:inferenceIdentity(session)});
    const translation=governed.available(WORKERS_TRANSLATION_PROVIDER)?governed.translation():null;
    if(req.env?.VAOS_ARTIFACTS&&translation)try{
     const budget=await claimVoiceAiDailyBudget(req.env.VAOS_ARTIFACTS);
     if(budget?.allowed===true){answer.answer=await translateAdvisory(translation,answer.answer,language);answer.language=language;answer.translationQualified=true;}
    }catch{/* Preserve the original English source-backed answer on failure. */}
   }
   return res.status(200).json({data:{...answer,
    // The signed read contract is the source authority. The voice formatter
    // supplies actionType, which is a routing identifier, not a citation.
    sourceAuthority:contract.authority,
    recordsObserved:counted.recordsObserved,
    recordOrigin:'UNVERIFIED_PRELAUNCH_OR_DEMONSTRATION_POSSIBLE',
    sourceWindow:'BOUNDED_SELECTED_ROWS',
    readOnly:true,actionAuthorized:false,sourceSystem:'VYNDI_OS',
    observedAt:new Date().toISOString(),dataCompleteness:'BOUNDED_SOURCE_WINDOW'}});
  }catch(error){
   const diagnosticCode=error?.code==='VYNDI_BRIDGE_SIGNER_REQUIRED'
    ?'VOICE_SIGNER_NOT_READY'
    :String(error?.message||'').includes('SOURCE_SCHEMA_UNVERIFIED')
      ?'VOICE_SOURCE_SCHEMA':'VOICE_SOURCE_UNAVAILABLE';
   return res.status(200).json({data:{...formatVoiceAnswer(intent,null),
    diagnosticCode,readOnly:true,actionAuthorized:false,sourceSystem:'VAOS_INTELLIGENCE'}});
  }
 };
}
export default createVoiceInsightHandler();
