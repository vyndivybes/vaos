/**
 * Bounded same-Worker OIDC provider preflight.
 * Checks only public discovery and signing keys. Never accesses or returns
 * credentials, private signing keys, authorization codes, or account identity.
 */
import {createFounderOidcServiceFetcher} from '../lib/founder-oidc-transport.mjs';
const ISSUER='https://vyndios.vayushastr.workers.dev/api/auth';
const failure={provider:'unavailable',discovery:false,jwks:false};
export function createFounderSsoProviderHealthHandler({getEnv=req=>req.env}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET')return res.status(405).json(failure);
  try{
   const url=new URL(req.url);
   if(url.origin!=='https://vaos.vayushastr.workers.dev'||
     url.pathname!=='/api/founder-sso-provider-health'||url.search||url.hash)
    return res.status(422).json(failure);
   const env=getEnv(req);
   if(env?.VAOS_VYNDI_OIDC_ENABLED!=='commissioned-v1')
     return res.status(200).json({provider:'unavailable',phase:'disabled'});
   if(!env?.VYNDI||typeof env.VYNDI.fetch!=='function')
     return res.status(200).json({provider:'unavailable',phase:'binding'});
   const fetcher=createFounderOidcServiceFetcher(env);
   let discovery;
   try {discovery=await fetcher(ISSUER+'/.well-known/openid-configuration');}
   catch(error){
     // Only public discovery transport is probed here; no client secret, token,
     // identity, session cookie or authorization code is ever supplied.
     const type=error instanceof TypeError?'type':error instanceof Error?'runtime':'other';
     const reason=String(error?.message||'unknown').slice(0,160)
       .replace(/https?:\\/\\/[^\\s]+/g,'[url]').replace(/[A-Za-z0-9_-]{32,}/g,'[redacted]');
     return res.status(200).json({provider:'unavailable',phase:'discovery_transport',
       diagnosticType:type,diagnosticReason:reason});
   }
   if(!discovery.ok)
     return res.status(200).json({provider:'unavailable',phase:'discovery_http'});
   let metadata;
   try {metadata=await discovery.json();}catch{
     return res.status(200).json({provider:'unavailable',phase:'discovery_json'});
   }
   if(metadata.issuer!==ISSUER||metadata.token_endpoint!==ISSUER+'/oauth2/token')
     return res.status(200).json({provider:'unavailable',phase:'discovery_metadata'});
   let jwks;
   try {jwks=await fetcher(ISSUER+'/jwks');}
   catch {return res.status(200).json({provider:'unavailable',phase:'jwks_transport'});}
   if(!jwks.ok)
     return res.status(200).json({provider:'unavailable',phase:'jwks_http'});
   let obj;
   try {obj=await jwks.json();}catch{
     return res.status(200).json({provider:'unavailable',phase:'jwks_json'});
   }
   if(!Array.isArray(obj.keys)||obj.keys.length===0||
      obj.keys.length>30||!obj.keys.every(k=>k.kty==='OKP'&&k.crv==='Ed25519'&&
      typeof k.x==='string'&&typeof k.kid==='string'&&!('d'in k)))
     return res.status(200).json({provider:'unavailable',phase:'jwks_metadata'});
   return res.status(200).json({provider:'ready',discovery:true,jwks:true});
  }catch{return res.status(200).json({provider:'unavailable',phase:'unexpected'});}
 };
}
export default createFounderSsoProviderHealthHandler();
