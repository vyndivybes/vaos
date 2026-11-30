import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {makeCommercialReader} from './voice-commercial.mjs';
import {VOICE_DOMAIN_ACTIONS} from '../lib/voice-intelligence.mjs';
import {getVyndiBridgeRoute} from '../../../packages/contracts/vyndi-write-bridge.mjs';
import {claimVoiceAiDailyBudget} from '../lib/voice-ai-focus.mjs';
import {createGovernedInference,inferenceIdentity,WORKERS_AI_PROVIDER,WORKERS_TRANSLATION_PROVIDER} from '../lib/ai-model-gateway.mjs';
import {rankAdvisoryOptions,reviewStartupPlan} from '../lib/business-advice-ai.mjs';
import {qualifyPublicHeadlines} from '../lib/public-research-evidence.mjs';
import {buildPlanningCycle} from '../lib/business-planning-cycle.mjs';
import {shouldIncludeEngineering,buildOperatingDecisionSupport} from '../lib/operating-decision-support.mjs';
import {createEngineeringKnowledgeHandler} from './engineering-knowledge.mjs';
import {ADVISORY_LANGUAGES,isAdvisoryQuestion,chooseAdviceSources,externalTopic,
  observeAdviceDomain,buildAdvisoryReport,checkTranslation,isPublicIndustryResearchQuestion,
  startupPlanningTopic,buildStartupPlanningAdvice,formatStartupPlanningAdvice,
  isVyndiAiComparison,VYNDI_COMPARISON_DOMAINS,buildVyndiAiComparison,formatVyndiAiComparison,
  buildStartupInnovation,formatStartupInnovation} from '../lib/business-advice.mjs';

const FOUNDER='shyamsundhar1982@gmail.com';
const CONTROL='founder-readonly-browser-v1';
const INDIC='@cf/ai4bharat/indictrans2-en-indic-1B';
const headlinesNeeded=/\b(compare|benchmark|web|market|industry|trend|research online|competitor)\b/i;
const xmlEntities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
function clean(value){return String(value||'').replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);/gi,(m,x)=>{
 if(x.startsWith('#')){const n=x[1].toLowerCase()==='x'?Number.parseInt(x.slice(2),16):Number(x.slice(1));
  return Number.isInteger(n)&&n>=32&&n<=126?String.fromCharCode(n):' ';}
 return xmlEntities[x.toLowerCase()]||m;
}).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();}
export function parsePublicNewsFeed(xml){
 if(typeof xml!=='string'||xml.length>90000||xml.length<30||!/<rss[ >]/i.test(xml))return [];
 const items=[...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].slice(0,12);
 const found=[];
 for(const [,item] of items){
  const title=clean(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1]);
  const url=clean(item.match(/<link>([\s\S]*?)<\/link>/i)?.[1]).replace(/\?oc=\d{1,2}$/, '');
  const published=clean(item.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1]);
  const publisher=clean(item.match(/<source(?:\s+[^>]*)?>([\s\S]*?)<\/source>/i)?.[1]);
  if(title.length<8||title.length>230||!/^https:\/\/news\.google\.com\/rss\/articles\/[A-Za-z0-9_-]+$/.test(url))continue;
  found.push({title,url,publisher,published:Number.isFinite(Date.parse(published))?new Date(published).toISOString():'unknown'});
  if(found.length===3)break;
 }
 return found;
}
async function getExternalHeadlines(question,fetchImpl){
 if(!headlinesNeeded.test(question))return [];
 // Public fixed phrase, not free-form or sensitive company data.
 const topic=externalTopic(question);
 const url='https://news.google.com/rss/search?q='+encodeURIComponent(topic)+
  '&hl=en-IN&gl=IN&ceid=IN:en';
 try{
  const reply=await fetchImpl(url,{method:'GET',redirect:'manual',
   headers:{'Accept':'application/rss+xml, application/xml'},
   signal:AbortSignal.timeout(3500)});
  if(!reply.ok||reply.status>=300)return [];
  const contentType=String(reply.headers?.get('content-type')||'');
  if(!/xml|rss/i.test(contentType))return [];
  const content=await reply.text();
  return parsePublicNewsFeed(content);
 }catch{return [];}
}
export async function translateAdvisory(ai,original,lang){
 const target=ADVISORY_LANGUAGES[lang]?.ai;
 if(!target||typeof ai?.run!=='function'||original.length>3200)throw Error('TRANSLATION_NOT_AVAILABLE');
 const translated=await ai.run(INDIC,{text:original.slice(0,3200),target_language:target});
 const value=translated?.translations?.[0];
 if(!checkTranslation(original,value))throw Error('TRANSLATION_NOT_QUALIFIED');
 return value;
}
// Reuse the already governed VEDM/VIBPE + VYNDI engineering handler, without
// widening founder privileges, accessing arbitrary repositories or writing.
async function readControlledEngineering({req,fetchImpl,getReader}){
 let code=200,payload=null;
 const inner={setHeader(){return inner},status(value){code=value;return inner},
  json(value){payload=value;return inner}};
 await createEngineeringKnowledgeHandler({fetchImpl,getReader})({
  method:'GET',url:new URL('/api/engineering-knowledge?q='+encodeURIComponent('What are the current engineering release and material validation risks'),req.url).toString(),
  headers:req.headers,env:req.env},inner);
 return code===200&&payload?.data?payload.data:{status:'HOLD',sources:[]};
}
export function createBusinessAdvisorHandler({getReader=makeCommercialReader,
 fetchImpl=globalThis.fetch,claim=claimVoiceAiDailyBudget,translate=translateAdvisory,
 getEngineering=readControlledEngineering,now=()=>new Date()}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET')return res.status(405).json(apiError('METHOD_NOT_ALLOWED','GET required'));
  const session=verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]);
  if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Sign in required'));
  if(session.email!==FOUNDER)return res.status(403).json(apiError('FOUNDER_ONLY','Only the founder can view cross-domain business advice'));
  if(req.env?.VAOS_VOICE_CONTROL!==CONTROL)return res.status(409).json(apiError('VOICE_DISABLED','Founder assistant is not authorized'));
  let params;try{params=new URL(req.url).searchParams;}catch{return res.status(422).json(apiError('QUERY_INVALID','URL invalid'));}
  const question=params.get('q')||'',lang=params.get('lang')||'en';
  // All inference on this route shares the governed gateway. The legacy R2
  // budget is retained as an additional ceiling; it is no longer the only one.
  const governed=createGovernedInference(req.env,{identity:inferenceIdentity(session)});
  const workersAi=governed.available(WORKERS_AI_PROVIDER)?governed.adapterFor(WORKERS_AI_PROVIDER):null;
  const workersTranslation=governed.available(WORKERS_TRANSLATION_PROVIDER)?governed.translation():null;
  if(!isAdvisoryQuestion(question)||/[\x00-\x1f\x7f]/.test(question)
   ||!Object.hasOwn(ADVISORY_LANGUAGES,lang))return res.status(422).json(apiError('ADVISORY_QUERY_INVALID','A bounded read-only business question and supported reply language are required'));
  // Standalone industry-news questions never use private inventory, PO or production samples.
  if(isPublicIndustryResearchQuestion(question)){
   const publicResearch=qualifyPublicHeadlines(await getExternalHeadlines(question,fetchImpl),
    {asOf:now().toISOString().slice(0,10)});
   const found=publicResearch.items;
   const report=buildAdvisoryReport({question,sources:[],web:found});
   const answer=found.length
    ?'PUBLIC INDUSTRY HEADLINES — Unverified discovery context, not independently confirmed market facts.\n\n'+found.map((x,i)=>
      '['+(i+1)+'] '+x.title.slice(0,160)+' — '+x.publisher+' ('+x.published.slice(0,10)+')').join('\n')+
      '\n\nOpen the source links to verify the underlying reports before making decisions.'
    :'PUBLIC INDUSTRY NEWS UNAVAILABLE — No current, dated public headlines met the source checks. Internal VAOS inventory, production and procurement records are not evidence of external industry news.';
   return res.status(200).json({data:{...report,status:found.length?'OBSERVED':'HOLD',
    answer:answer+'\n\nRESEARCH QUALITY — Public headlines only; the underlying articles and market claims are not independently verified.',spokenAnswer:found.length
     ?('Unverified public industry headlines: '+found.slice(0,2).map(x=>x.title+'; '+x.publisher+'.').join(' ')).slice(0,440)
     :'Current public industry news is unavailable. I will not substitute internal company data for external sources.',
    publicResearch,agenticRecommendation:'DETERMINISTIC_ONLY',
    language:'en',translationQualified:lang==='en',voiceLanguage:lang,
    observedAt:now().toISOString()}});
  }
  // Startup planning is deliberately independent of signed historical ERP records.
  // An optional AI review uses the existing bounded quota and generic focus only.
  // Explicit comparison uses only authorized signed read routes. The model
  // receives domain coverage labels, never private rows, figures or user text.
  if(isVyndiAiComparison(question)){
   let reader=null;try{reader=getReader(req.env);}catch{}
   const observations=await Promise.all(VYNDI_COMPARISON_DOMAINS.map(async domain=>{
    const spec={domain,actionType:VOICE_DOMAIN_ACTIONS[domain]};
    const contract=spec&&getVyndiBridgeRoute(spec.actionType);
    if(!reader||!contract||contract.effectClass!=='read'||contract.executionEnabled!==true)return {domain,status:'HOLD'};
    try{
     const result=await reader.execute({actionType:spec.actionType,id:'advisor:'+crypto.randomUUID(),intentId:'advisor:'+crypto.randomUUID(),payload:{limit:50,missionId:'vaos-readonly-advisory'}});
     if(result?.actionType!==spec.actionType||result?.sourceAuthority!==contract.authority)return {domain,status:'HOLD'};
     return {domain,status:'OBSERVED',sourceAuthority:contract.authority,observation:observeAdviceDomain(domain,result.data)};
    }catch{return {domain,status:'HOLD'};}
   }));
   const comparison=buildVyndiAiComparison({observations});
   const startupPlan=buildStartupPlanningAdvice(startupPlanningTopic(question)||'GENERAL');
   let modelAttempted=false;
   if(workersAi&&req.env?.VAOS_ARTIFACTS){
    try{
     const quota=await claim(req.env.VAOS_ARTIFACTS);
     if(quota?.allowed===true){
      modelAttempted=true;
      comparison.aiReview=await reviewStartupPlan({ai:workersAi,focus:startupPlan.focus,coverage:comparison.rows});
     }
    }catch{/* General guidance remains available. */}
   }
   startupPlan.aiReview=comparison.aiReview;
   const innovation=buildStartupInnovation(comparison);
   const answer=formatVyndiAiComparison(comparison)+'\n\n'+formatStartupInnovation(innovation)+'\n\n'+formatStartupPlanningAdvice({...startupPlan,aiReview:null});
   return res.status(200).json({data:{status:'STARTUP_ADVISORY',comparison,innovation,startupPlan,answer,
    spokenAnswer:('VYNDI comparison: '+comparison.sourceCoverage.observed+' of '+comparison.sourceCoverage.requested+' sources returned bounded observations. '+startupPlan.today+' Review the evidence gaps before committing resources.').slice(0,440),
    sourceSystem:'BUSINESS_ADVISORY',readOnly:true,advisoryOnly:true,actionAuthorized:false,
    forecastQualified:false,sourceCoverage:comparison.sourceCoverage,webSources:[],technicalSources:[],
    modelAttempted,modelInvoked:comparison.aiReview!==null,
    agenticRecommendation:comparison.aiReview?'MODEL_ASSISTED_UNVERIFIED':'DETERMINISTIC_ONLY',
    language:'en',voiceLanguage:lang,translationQualified:lang==='en',
    languageNote:'Conditional comparison; general practices and model advice are not verified operating facts',observedAt:now().toISOString()}});
  }
  const focus=startupPlanningTopic(question);
  if(focus){
   const startupPlan=buildStartupPlanningAdvice(focus);
   let modelAttempted=false;
   if(workersAi&&req.env?.VAOS_ARTIFACTS){
    try{
     const quota=await claim(req.env.VAOS_ARTIFACTS);
     if(quota?.allowed===true){
      modelAttempted=true;
      startupPlan.aiReview=await reviewStartupPlan({ai:workersAi,focus});
     }
    }catch{/* Deterministic advisory remains available. */}
   }
   const answer=formatStartupPlanningAdvice(startupPlan);
   return res.status(200).json({data:{status:'STARTUP_ADVISORY',startupPlan,answer,
    spokenAnswer:('Conditional startup plan. First: '+startupPlan.today+' Review the assumptions before commitments.').slice(0,440),
    sourceSystem:'BUSINESS_ADVISORY',readOnly:true,advisoryOnly:true,actionAuthorized:false,
    forecastQualified:false,sourceCoverage:{observed:0,requested:0},webSources:[],technicalSources:[],
    modelAttempted,modelInvoked:startupPlan.aiReview!==null,
    agenticRecommendation:startupPlan.aiReview?'MODEL_ASSISTED_UNVERIFIED':'DETERMINISTIC_ONLY',
    language:'en',voiceLanguage:lang,translationQualified:lang==='en',
    languageNote:'Conditional English startup plan; not a verified forecast',observedAt:now().toISOString()}});
  }
  let reader=null;try{reader=getReader(req.env);}catch{}
  const specs=chooseAdviceSources(question);
  const observationsPromise=Promise.all(specs.map(async spec=>{
   const contract=getVyndiBridgeRoute(spec.actionType);
   if(!reader||!contract||contract.effectClass!=='read'||contract.executionEnabled!==true)
    return {domain:spec.domain,status:'HOLD'};
   try{
    const result=await reader.execute({actionType:spec.actionType,
     id:'advisor:'+crypto.randomUUID(),intentId:'advisor:'+crypto.randomUUID(),
     payload:{limit:50,missionId:'vaos-readonly-advisory'}});
    if(result?.actionType!==spec.actionType||result?.sourceAuthority!==contract.authority)
     return {domain:spec.domain,status:'HOLD'};
    const observation=observeAdviceDomain(spec.domain,result.data);
    return {domain:spec.domain,status:'OBSERVED',observation};
   }catch{return {domain:spec.domain,status:'HOLD'};}
  }));
  // Engineering and public research run concurrently with bounded ERP reads.
  // An unavailable evidence source never prevents a conditional advisory report.
  const [observations,external,engineering]=await Promise.all([
   observationsPromise,
   getExternalHeadlines(question,fetchImpl),
   shouldIncludeEngineering(question)
    ?Promise.resolve().then(()=>getEngineering({req,fetchImpl,getReader})).catch(()=>({status:'HOLD',sources:[]}))
    :Promise.resolve(null),
  ]);
  const publicResearch=qualifyPublicHeadlines(external,{asOf:now().toISOString().slice(0,10)});
  const report=buildAdvisoryReport({question,sources:observations,web:publicResearch.items});
  // A news aggregator is a discovery source, not independent price/market
  // verification. Expose source freshness and diversity as distinct evidence.
  if(headlinesNeeded.test(question)){
   const label=publicResearch.status==='MULTI_PUBLISHER_HEADLINES'
    ?publicResearch.items.length+' recent public headlines from '+publicResearch.publishers.length+' named publishers (not article-verified)'
    :publicResearch.status==='SINGLE_PUBLISHER_HEADLINES'
      ?'Recent headlines from one publisher; no independent corroboration'
      :publicResearch.status==='SINGLE_HEADLINE_UNVERIFIED'
        ?'Only one recent public headline passed checks; no independent corroboration'
        :'No recent, dated public headlines passed provenance checks';
   report.answer+='\n\nRESEARCH QUALITY — '+label+'. Not a verified market benchmark, supplier price comparison or basis for purchases.';
  }

  // Read-only, deterministic planning evidence. The current ERP bridge exposes
  // bounded recent records, NOT an independently complete monthly history.
  // Consequently six-month projections remain HOLD pending a signed source.
  const planningCycle=buildPlanningCycle({question,observations});
  const decisionSupport=buildOperatingDecisionSupport({question,observations,engineering});
  report.answer+='\n\n'+decisionSupport.answer;
  report.spokenAnswer=decisionSupport.spokenAnswer;
  // Public headlines are unverified context, not facts or action instructions.
  // Speak attributable headlines rather than an unrelated ERP plan.
  if(headlinesNeeded.test(question)){
   report.spokenAnswer=publicResearch.items.length
    ?'Unverified public headlines: '+publicResearch.items.slice(0,2)
       .map(x=>x.title.slice(0,100)+'; '+x.publisher.slice(0,65)+'.')
       .join(' ')+' Check the linked sources before acting.'
    :'No current attributable market headlines were available. I cannot verify an industry conclusion.';
   report.spokenAnswer=report.spokenAnswer.slice(0,450);
  }
  const planGates=planningCycle.holds.length?planningCycle.holds.join(', '):'No missing sampled-domain sources; underlying reconciliation is still a human gate';
  report.answer+='\n\nPLAN GATES — '+planningCycle.state+'. '+planGates+
    '. Next: '+planningCycle.steps[0].instruction;
  if(/\b(forecast|predict|projection|six.month|6.month|next.*month)\b/i.test(question))
   report.answer+='\n\nFORECAST QUALIFICATION — HOLD: no independently reconciled, complete, signed twelve-month order-unit history is currently exposed by the VAOS bridge. '+planningCycle.forecastReadiness.holds.join(', ')+'.';
  const data={...report,planningCycle,decisionSupport,
   engineeringStatus:decisionSupport.engineeringState,
   technicalSources:decisionSupport.technicalSources,
   publicResearch,language:lang,translationQualified:lang==='en',
   languageNote:lang==='en'?'English source-backed report': 'English source-backed report retained if translation verification fails',
   voiceLanguage:lang,observedAt:new Date().toISOString()};
  // Source-bounded agent selects between two existing low-risk plans.
  // The model sees only domain/count/availability, never private ERP rows,
  // the raw founder request, or unverified news headlines. Advisory only.
  data.agenticRecommendation='DETERMINISTIC_ONLY';
  if(report.status==='OBSERVED'&&workersAi&&req.env?.VAOS_ARTIFACTS){
   try{
    const quota=await claim(req.env.VAOS_ARTIFACTS);
    if(quota?.allowed===true){
     const ranking=await rankAdvisoryOptions({ai:workersAi,domain:specs[0].domain,observations});
     data.answer+='\n\nAI RANKING — Model-assisted option ranking (unverified advisory): prefer option '+ranking.choice+
      '. Reason: '+ranking.reason+' Human approval is still required.';
     data.agenticRecommendation='MODEL_ASSISTED_UNVERIFIED';
     data.modelInvoked=true;
    }
   }catch{data.agenticRecommendation='DETERMINISTIC_ONLY';}
  }
  // The existing R2 budget limits inferencing; no paid API key or new service.
  // Translation cannot add claims or change any numeral in the base report.
  if(lang!=='en'&&workersTranslation&&req.env?.VAOS_ARTIFACTS){
   try{
    const quota=await claim(req.env.VAOS_ARTIFACTS);
    if(quota?.allowed===true){
     // Translate a bounded executive summary, not an oversized technical
     // appendix. Preserve the original source-backed English evidence intact.
     const translationSource='Business review (read-only). '+decisionSupport.spokenAnswer+
      ' The six-month scenarios are conditional, not a certified numerical forecast.';
     const translated=await translate(workersTranslation,translationSource,lang);
     if(checkTranslation(translationSource,translated)){
      data.answer='VERNACULAR EXECUTIVE SUMMARY — '+translated+'\n\nENGLISH FULL EVIDENCE & SCENARIOS — '+data.answer;
      data.spokenAnswer=translated.trim().replace(/\s+/g,' ').slice(0,310);
      data.translationQualified=true;
      data.languageNote='Numeral-consistent advisory summary translated; detailed source-backed report remains in English';
     }
    }
   }catch{data.translationQualified=false;}
  }
  return res.status(200).json({data});
 };
}
export default createBusinessAdvisorHandler();
