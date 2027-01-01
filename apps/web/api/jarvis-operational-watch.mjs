/** Founder-only readback of the latest immutable operational watch snapshot. */
import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {WATCH_LATEST_KEY} from '../../../platform/execution/jarvis-operational-watch.mjs';
import {VYNDI_BRIDGE_ROUTES} from '../../../packages/contracts/vyndi-write-bridge.mjs';
import {startupDraftHistoryKey,buildStartupInternalDraft} from '../../../intelligence/startup-internal-draft.mjs';
const FOUNDER='shyamsundhar1982@gmail.com';
export function createJarvisOperationalWatchHandler(){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json(apiError('METHOD_NOT_ALLOWED','GET required'));}
  const session=verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]);
  if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Sign in required'));
  if(session.email!==FOUNDER)return res.status(403).json(apiError('FOUNDER_ONLY','Founder identity required'));
  try{if(new URL(req.url).search)return res.status(422).json(apiError('WATCH_REQUEST_INVALID','Query parameters not allowed'));}
  catch{return res.status(422).json(apiError('WATCH_REQUEST_INVALID','Invalid URL'));}
  const bucket=req.env?.VAOS_ARTIFACTS;
  if(typeof bucket?.get!=='function')return res.status(503).json(apiError('WATCH_ARCHIVE_UNAVAILABLE','Operational watch archive unavailable'));
  try{
   const obj=await bucket.get(WATCH_LATEST_KEY);
   if(!obj)return res.status(404).json(apiError('WATCH_NOT_YET_RECORDED','First hourly watch not yet recorded'));
   const report=JSON.parse(await obj.text());
   if(report?.schemaVersion!=='VAOS_JARVIS_OPERATIONAL_WATCH_V1'
     ||report.employeeCount!==16||!Array.isArray(report.agents)||report.agents.length!==16
     ||report.bridge?.routeCount!==VYNDI_BRIDGE_ROUTES.length||!Array.isArray(report.providers)||report.providers.length!==2
     ||report.productionWriteAuthorized!==false||report.fullyAutonomous!==false)
    throw Error('WATCH_RECORD_INVALID');
   const draftObj=await bucket.get(startupDraftHistoryKey(report.observedAt));
   let startupInternalDraft=null;
   if(draftObj){
    const draft=JSON.parse(await draftObj.text());
    if(draft?.schemaVersion!=='VAOS_INTERNAL_STARTUP_DRAFT_V1'
      ||draft.mode!=='INTERNAL_PREOPERATIONAL'||draft.classification!=='INTERNAL_DRAFT'
      ||draft.autonomousInternalWritePolicyApproved!==true||draft.externalDispatchExecuted!==false
      ||draft.purchaseCommitted!==false||draft.productionBusinessWriteExecuted!==false
      ||!Array.isArray(draft.drafts)||draft.drafts.length!==6
      ||typeof draft.generatedAt!=='string'||draft.generatedAt!==report.observedAt||!Number.isFinite(Date.parse(draft.generatedAt))
      ||Date.parse(draft.generatedAt)>Date.now()+60000)throw Error('STARTUP_DRAFT_ARCHIVE_INVALID');
    if(JSON.stringify(draft)!==JSON.stringify(buildStartupInternalDraft(report)))throw Error('STARTUP_DRAFT_SOURCE_MISMATCH');
    startupInternalDraft=draft;
   }
   return res.status(200).json({data:{...report,startupInternalDraft}});
  }catch{return res.status(503).json(apiError('WATCH_ARCHIVE_UNVERIFIED','Operational evidence did not pass readback checks'));}
 };
}
export default createJarvisOperationalWatchHandler();
