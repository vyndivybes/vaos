import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {makeCommercialReader} from './voice-commercial.mjs';
import {getVyndiBridgeRoute} from '../../../packages/contracts/vyndi-write-bridge.mjs';
import {resolveVoiceIntent,VOICE_DOMAIN_ACTIONS,interpretVoiceRecords,formatVoiceAnswer} from '../lib/voice-intelligence.mjs';
import {translateAdvisory} from './business-advisor.mjs';
import {claimVoiceAiDailyBudget} from '../lib/voice-ai-focus.mjs';
import {createGovernedInference,inferenceIdentity,WORKERS_TRANSLATION_PROVIDER} from '../lib/ai-model-gateway.mjs';
import {ADVISORY_LANGUAGES} from '../lib/business-advice.mjs';
import {buildFounderMissionAnswer} from '../lib/founder-mission-answers.mjs';
import {getEightAgentOperatingService} from '../lib/operating-provider.mjs';

const FOUNDER='shyamsundhar1982@gmail.com';
const CONTROL='founder-readonly-browser-v1';
const QUERY=/^[\s\S]{5,300}$/;
export function createVoiceInsightHandler({getReader=makeCommercialReader,
 getMissionSummary=env=>getEightAgentOperatingService(env).founderMissionAnswerSummary()}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json(apiError('METHOD_NOT_ALLOWED','GET required'));}
  const session=verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]);
  if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Founder session required'));
  if(session.email!==FOUNDER)return res.status(403).json(apiError('FOUNDER_ONLY','Founder identity required'));
  if(req.env?.VAOS_VOICE_CONTROL!==CONTROL)return res.status(409).json(apiError('VOICE_DISABLED','Read-only voice not commissioned'));
  let question='',language='en';try{const params=new URL(req.url).searchParams;question=params.get('q')||'';language=params.get('lang')||'en';}catch{}
  if(!QUERY.test(question)||/[\x00-\x1f\x7f]/.test(question)||!Object.hasOwn(ADVISORY_LANGUAGES,language))
   return res.status(422).json(apiError('VOICE_QUERY_INVALID','Read-only question must contain 5–300 characters'));
  const intent=resolveVoiceIntent(question);
  if(intent.reason==='BLOCKED_OR_UNBOUNDED')
   return res.status(422).json(apiError('VOICE_WRITE_DENIED','No write or sensitive request permitted'));

  if(intent.domain==='conversation')return res.status(200).json({data:{
   schemaVersion:'VAOS_CONVERSATION_V1',sourceSystem:'VAOS_CONVERSATION',
   status:'READY',readOnly:true,actionAuthorized:false,modelInvoked:false,
   answer:"Hello, I'm JARVIS. What would you like to look into? You can ask about sales, inventory, production, finance, people, engineering or a specific mission.",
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
