/** Founder-only synthetic L5 simulation endpoint; never grants production authority. */
import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {featureControl} from '../lib/feature-flags.mjs';
import {runJarvisL5Sandbox} from '../../../intelligence/jarvis-l5-sandbox.mjs';

const ENABLED='founder-l5-simulation-v1';
const FOUNDER='shyamsundhar1982@gmail.com';

export function createJarvisL5SandboxHandler({simulate=runJarvisL5Sandbox}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json(apiError('METHOD_NOT_ALLOWED','POST required'));}
  const session=verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]);
  if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Founder sign-in required'));
  if(session.email!==FOUNDER)return res.status(403).json(apiError('FOUNDER_ONLY','Founder only'));
  if(featureControl(req.env,'VAOS_L5_SIMULATION_CONTROL')!==ENABLED)
   return res.status(409).json(apiError('SIMULATION_NOT_COMMISSIONED','L5 sandbox simulation not enabled'));
  let url;try{url=new URL(req.url);}catch{return res.status(422).json(apiError('REQUEST_INVALID','Malformed request'));}
  if(url.search)return res.status(422).json(apiError('REQUEST_INVALID','Query parameters not accepted'));
  if(req.headers?.origin!==url.origin)return res.status(403).json(apiError('ORIGIN_DENIED','Same origin required'));
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type']||''))
   return res.status(415).json(apiError('JSON_REQUIRED','JSON required'));
  const body=req.body;
  if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).sort().join(',')!=='confirm,operation'
   ||body.operation!=='SIMULATE_ALL'||body.confirm!==true)
   return res.status(422).json(apiError('SIMULATION_SCOPE_INVALID','Explicit synthetic rehearsal only'));
  try{return res.status(200).json({data:simulate()});}
  catch{return res.status(503).json(apiError('SIMULATION_CONTRACT_HOLD','Sandbox qualification contract drift'));}
 };
}
export default createJarvisL5SandboxHandler();
