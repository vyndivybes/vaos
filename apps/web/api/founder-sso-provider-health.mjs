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
   if(env?.VAOS_VYNDI_OIDC_ENABLED!=='commissioned-v1')throw Error('OFF');
   const fetcher=createFounderOidcServiceFetcher(env);
   const discovery=await fetcher(ISSUER+'/.well-known/openid-configuration');
   if(!discovery.ok)throw Error('DISCOVERY');
   const metadata=await discovery.json();
   if(metadata.issuer!==ISSUER||metadata.token_endpoint!==ISSUER+'/oauth2/token')
     throw Error('DISCOVERY');
   const jwks=await fetcher(ISSUER+'/jwks');
   if(!jwks.ok)throw Error('JWKS');
   const obj=await jwks.json();
   if(!Array.isArray(obj.keys)||obj.keys.length===0||
      obj.keys.length>30||!obj.keys.every(k=>k.kty==='OKP'&&k.crv==='Ed25519'&&
      typeof k.x==='string'&&typeof k.kid==='string'&&!('d'in k)))
     throw Error('JWKS');
   return res.status(200).json({provider:'ready',discovery:true,jwks:true});
  }catch{return res.status(503).json(failure);}
 };
}
export default createFounderSsoProviderHealthHandler();
