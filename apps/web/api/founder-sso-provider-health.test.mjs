import test from 'node:test';
import assert from 'node:assert/strict';
import {createFounderSsoProviderHealthHandler} from './founder-sso-provider-health.mjs';
import {DEFAULT_API_HANDLERS} from '../cloudflare-worker.mjs';
function response(){const s={status:null,body:null,headers:{}};return {s,res:{setHeader(k,v){s.headers[k]=v;return this;},status(c){s.status=c;return this;},json(o){s.body=o;return this;}}};}
const origin='https://vaos.vayushastr.workers.dev';
const provider='https://vyndios.vayushastr.workers.dev/api/auth';
const req={method:'GET',url:origin+'/api/founder-sso-provider-health'};
test('provider health route is registered, read-only, and never reveals credentials',async()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/founder-sso-provider-health'],'function');
 const calls=[];
 const service={async fetch(request){calls.push(new URL(request.url).pathname);if(request.url.endsWith('/jwks'))return new Response(JSON.stringify({keys:[{kid:'safe',kty:'OKP',crv:'Ed25519',x:'x'.repeat(43)}]}),{status:200});return new Response(JSON.stringify({issuer:provider,token_endpoint:provider+'/oauth2/token'}),{status:200});}};
 const r=response();await createFounderSsoProviderHealthHandler({getEnv:()=>({VYNDI:service,VAOS_VYNDI_OIDC_ENABLED:'commissioned-v1'})})(req,r.res);
 assert.equal(r.s.status,200);assert.deepEqual(r.s.body,{provider:'ready',discovery:true,jwks:true});
 assert.equal(JSON.stringify(r.s.body).includes('secret'),false);
 assert.deepEqual(calls,['/api/auth/.well-known/openid-configuration','/api/auth/jwks']);
});
test('provider health never follows arbitrary URLs and remains fail closed',async()=>{
 for(const item of [
  {env:{},code:200,phase:'disabled'},
  {env:{VYNDI:{async fetch(){return new Response('{}',{status:500});}},VAOS_VYNDI_OIDC_ENABLED:'commissioned-v1'},code:200,phase:'discovery_http'},
 ]){const r=response();await createFounderSsoProviderHealthHandler({getEnv:()=>item.env})(req,r.res);assert.equal(r.s.status,item.code);assert.equal(r.s.body.provider,'unavailable');assert.equal(r.s.body.phase,item.phase);}
 const r=response();await createFounderSsoProviderHealthHandler({getEnv:()=>({})})({...req,url:req.url+'?code=foo'},r.res);
 assert.equal(r.s.status,422);
});

test('service binding transport omits unsupported cache mode from outgoing Request',async()=>{
 const {createFounderOidcServiceFetcher}=await import('../lib/founder-oidc-transport.mjs');
 let cache;
 const service={async fetch(request){cache=request.cache;return new Response('{}',{status:200});}};
 const response=await createFounderOidcServiceFetcher({VYNDI:service})(
  provider+'/.well-known/openid-configuration',{cache:'no-store',redirect:'error'});
 assert.equal(response.status,200);
 assert.equal(cache,'default');
});

test('discovery transport errors are bounded and redact URL and long tokens',async()=>{
 const r=response();
 const env={VAOS_VYNDI_OIDC_ENABLED:'commissioned-v1',VYNDI:{async fetch(){
  throw new TypeError('worker binding refused https://private.example/path?token='+('s'.repeat(64)));
 }}};
 await createFounderSsoProviderHealthHandler({getEnv:()=>env})(req,r.res);
 assert.equal(r.s.status,200);
 assert.equal(r.s.body.phase,'discovery_transport');
 assert.equal(r.s.body.diagnosticType,'type');
 assert.doesNotMatch(JSON.stringify(r.s.body),/private\.example|ssssssss/);
 assert.ok(r.s.body.diagnosticReason.length<=160);
});
