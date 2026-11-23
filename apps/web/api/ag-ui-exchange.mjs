import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {exchangeLatestKey} from '../../../intelligence/agent-intelligence-exchange.mjs';
import {encodeAgUiEvidenceReplay,qualifiedAgentExchange} from '../lib/ag-ui-agent-exchange.mjs';

const FOUNDER='shyamsundhar1982@gmail.com';
const validId=value=>typeof value==='string'&&/^[A-Za-z0-9._:-]{1,128}$/.test(value);
const emptyObject=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===0;

function readReplayRequest(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const allowed=new Set(['threadId','runId','messages','tools','context','state','forwardedProps']);
 if(Object.keys(value).some(k=>!allowed.has(k))||
    !validId(value.threadId)||!validId(value.runId)||
    !Array.isArray(value.messages)||value.messages.length||
    !Array.isArray(value.tools)||value.tools.length||
    !Array.isArray(value.context)||value.context.length||
    !emptyObject(value.state))return null;
 const props=value.forwardedProps??{};
 if(!props||typeof props!=='object'||Array.isArray(props)||
    Object.keys(props).some(k=>k!=='period'))return null;
 const period=props.period??'daily';
 if(!['daily','weekly','monthly'].includes(period))return null;
 return {threadId:value.threadId,runId:value.runId,period};
}

export function createAgUiArchiveHandler(){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST'){
   res.setHeader('Allow','POST');
   return res.status(405).json(apiError('METHOD_NOT_ALLOWED','AG-UI read-only archive replay requires POST'));
  }
  const session=verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]);
  if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Sign in required'));
  if(session.email!==FOUNDER)return res.status(403).json(apiError('FOUNDER_ONLY','Founder access required'));
  if(req.env?.VAOS_AG_UI_ARCHIVE_CONTROL!=='founder-archive-replay-v1')
   return res.status(409).json(apiError('AG_UI_ARCHIVE_DISABLED','Archive bridge is not commissioned'));
  let origin;
  try{origin=new URL(req.url).origin;}catch{}
  if(!origin||req.headers?.origin!==origin)
   return res.status(403).json(apiError('ORIGIN_DENIED','Same-origin request required'));
  if(!/^application\/json(?:;|$)/i.test(req.headers?.['content-type']||''))
   return res.status(415).json(apiError('CONTENT_TYPE_REQUIRED','JSON required'));
  if(!String(req.headers?.accept||'').includes('text/event-stream'))
   return res.status(406).json(apiError('ACCEPT_REQUIRED','AG-UI SSE required'));
  const input=readReplayRequest(req.body);
  if(!input)return res.status(422).json(apiError('AG_UI_REPLAY_INPUT_INVALID',
   'Use an empty-context, no-tools, read-only AG-UI archive request'));
  const bucket=req.env?.VAOS_ARTIFACTS;
  if(typeof bucket?.get!=='function')return res.status(503).json(apiError(
   'EXCHANGE_ARCHIVE_UNAVAILABLE','Private archive unavailable'));
  try{
   const object=await bucket.get(exchangeLatestKey(input.period));
   if(!object)return res.status(404).json(apiError(
    'EXCHANGE_REPORT_NOT_FOUND','No archived report for this period'));
   const report=JSON.parse(await object.text());
   if(!qualifiedAgentExchange(report)||report.period.kind!==input.period)
    throw Error('EXCHANGE_REPORT_UNQUALIFIED');
   const body=encodeAgUiEvidenceReplay({...input,report});
   return new Response(body,{status:200,headers:{
    'Content-Type':'text/event-stream; charset=utf-8',
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',
    'X-Accel-Buffering':'no',
   }});
  }catch{
   return res.status(503).json(apiError('EXCHANGE_ARCHIVE_UNVERIFIED',
    'Archived agent evidence could not be verified'));
  }
 };
}
export default createAgUiArchiveHandler();
