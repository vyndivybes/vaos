import test from 'node:test';
import assert from 'node:assert/strict';
import {createFounderSsoStartHandler} from './founder-sso-start.mjs';
import {createFounderSsoCallbackHandler} from './founder-sso-callback.mjs';
import {DEFAULT_API_HANDLERS} from '../cloudflare-worker.mjs';

const origin='https://vaos.vayushastr.workers.dev';
const callback=origin+'/api/founder-sso-callback?code=one-time-code&state=random&iss=any';
const env={};
function shim(){
 const st={code:null,headers:{},body:undefined,ended:false};
 const res={setHeader(k,v){st.headers[k]=v;return this;},
  status(n){st.code=n;return this;},json(v){st.body=v;return this;},
  end(){st.ended=true;return this;}};
 return {res,st};
}
const req=(method='GET',url=origin+'/api/founder-sso-start')=>({method,url,headers:{cookie:''},env});
test('OIDC routes are registered but unavailable without actual issuer and client commissioning',async()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/founder-sso-start'],'function');
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/founder-sso-callback'],'function');
 const a=shim();await createFounderSsoStartHandler()(req(),a.res);
 assert.equal(a.st.code,503);
 assert.equal(a.st.headers['Location'],undefined);
 assert.equal(a.st.headers['Set-Cookie'],undefined);
 const b=shim();await createFounderSsoCallbackHandler()(req('GET',callback),b.res);
 assert.equal(b.st.code,503);
 assert.equal(b.st.headers['Location'],undefined);
 assert.ok(String(b.st.headers['Set-Cookie']).includes('Max-Age=0'));
});
test('launcher rejects query injection, wrong origin and POST before interacting with identity provider',async()=>{
 let called=0;
 const handler=createFounderSsoStartHandler({getEnv:()=>env,begin:()=>{
  called++;return {location:'https://vyndios.vayushastr.workers.dev/api/auth/oauth2/authorize',setCookie:'session=test'};
 }});
 for(const [method,url,code] of [
  ['POST',origin+'/api/founder-sso-start',405],
  ['GET',origin+'/api/founder-sso-start?redirect_uri=https://evil.invalid',422],
  ['GET',origin+'/api/founder-sso-start?utm_source=evil.invalid',422],
  ['GET',origin+'/api/founder-sso-start?utm_source=chatgpt.com&utm_source=chatgpt.com',422],
  ['GET',origin+'/api/founder-sso-start?utm_source=chatgpt.com&code=forged',422],
  ['GET',origin+'/api/founder-sso-start?utm_source=chatgpt.com#fragment',422],
  ['GET','https://evil.invalid/api/founder-sso-start',422],
 ]){
  const x=shim();await handler(req(method,url),x.res);assert.equal(x.st.code,code);
 }
 assert.equal(called,0);
 const a=shim();await handler(req(),a.res);
 assert.equal(a.st.code,302);
 assert.equal(a.st.headers['Cache-Control'],'no-store');
 assert.equal(a.st.headers['Location'],'https://vyndios.vayushastr.workers.dev/api/auth/oauth2/authorize');
 assert.equal(a.st.headers['Set-Cookie'],'session=test');
 assert.equal(called,1);
 const tracked=shim();await handler(req('GET',origin+'/api/founder-sso-start?utm_source=chatgpt.com'),tracked.res);
 assert.equal(tracked.st.code,302);
 assert.equal(tracked.st.headers['Location'],'https://vyndios.vayushastr.workers.dev/api/auth/oauth2/authorize');
 assert.equal(called,2);
});
test('callback never issues session after invalid issuer evidence or tampered callback',async()=>{
 let grants=0;
 const handler=createFounderSsoCallbackHandler({
  getEnv:()=>env,finish:async()=>{throw Error('OIDC_IDENTITY_REJECTED')},
  newSession:()=>{grants++;return 'unsafe';},
 });
 const x=shim();await handler(req('GET',callback),x.res);
 assert.equal(x.st.code,401);
 assert.equal(grants,0);
 assert.equal(x.st.headers['Location'],undefined);
 assert.ok(String(x.st.headers['Set-Cookie']).includes('Max-Age=0'));
 assert.doesNotMatch(JSON.stringify(x.st),/unsafe/);
});
test('genuine trusted OIDC identity can receive a rotated hardened VAOS session only after revocation check',async()=>{
 const old=[];
 const handler=createFounderSsoCallbackHandler({
  getEnv:()=>env,
  finish:async()=>({founderAuthenticated:true,identitySource:'VYNDI_BETTER_AUTH_OIDC',productionWriteAuthorized:false}),
  newSession:()=>{old.push('issue');return 'signature.session';},
  verifySession:()=>({email:'shyamsundhar1982@gmail.com',v:2}),
  revokeExisting:async()=>{old.push('revoke');return {revoked:false};},
 });
 const x=shim();await handler(req('GET',callback),x.res);
 assert.deepEqual(old,['revoke','issue']);
 assert.equal(x.st.code,303);
 assert.equal(x.st.headers['Location'],'/workspace');
 assert.equal(x.st.headers['Set-Cookie'].length,2);
 assert.ok(x.st.headers['Set-Cookie'][0].includes('Max-Age=0'));
 assert.ok(x.st.headers['Set-Cookie'][1].includes('HttpOnly'));
 assert.ok(x.st.headers['Set-Cookie'][1].includes('Secure'));
});
test('session revocation uncertainty, untrusted issuer identity, or invalid principal must not mint a session',async()=>{
 for(const opts of [
  {attested:{founderAuthenticated:true,identitySource:'VYNDI_BETTER_AUTH_OIDC',productionWriteAuthorized:false},revokeExisting:async()=>{throw Error('R2_UNAVAILABLE')},status:503},
  {attested:{founderAuthenticated:true,identitySource:'FAKE',productionWriteAuthorized:false},revokeExisting:async()=>({revoked:false}),status:401},
  {attested:{founderAuthenticated:true,identitySource:'VYNDI_BETTER_AUTH_OIDC',productionWriteAuthorized:true},revokeExisting:async()=>({revoked:false}),status:401},
 ]){
  let minted=0;
  const handler=createFounderSsoCallbackHandler({
   getEnv:()=>env,finish:async()=>opts.attested,
   revokeExisting:opts.revokeExisting,
   newSession:()=>{minted++;return 'new.session';},
  });
  const x=shim();await handler(req('GET',callback),x.res);
  assert.equal(x.st.code,opts.status);
  assert.equal(minted,0);
  assert.equal(x.st.headers['Location'],undefined);
 }
});

test('founder token and identity requests traverse trusted VYNDI Worker service binding',async()=>{
 const {createFounderOidcServiceFetcher}=await import('../lib/founder-oidc-transport.mjs');
 const issuer='https://vyndios.vayushastr.workers.dev/api/auth';
 const observed=[];
 const env={VYNDI:{async fetch(request){
  observed.push({url:request.url,method:request.method,
   auth:request.headers.get('authorization'),body:request.method==='POST'?await request.text():null});
  return new Response('{"ok":true}',{status:200,headers:{'content-type':'application/json'}});
 }}};
 const fetcher=createFounderOidcServiceFetcher(env);
 const discovery=await fetcher(issuer+'/.well-known/openid-configuration');
 assert.equal(discovery.status,200);
 const token=await fetcher(issuer+'/oauth2/token',{
  method:'POST',headers:{'content-type':'application/x-www-form-urlencoded',authorization:'Basic test-only'},
  body:'grant_type=authorization_code&code_verifier=test-only',
 });
 assert.equal(token.status,200);
 assert.deepEqual(observed.map(x=>x.method),['GET','POST']);
 assert.deepEqual(observed.map(x=>new URL(x.url).pathname),['/api/auth/.well-known/openid-configuration','/api/auth/oauth2/token']);
 assert.equal(observed[1].auth,'Basic test-only');
 assert.match(observed[1].body,/code_verifier=test-only/);
});
test('SSO provider transport rejects untrusted destination, parameter injection and missing service binding',async()=>{
 const {createFounderOidcServiceFetcher}=await import('../lib/founder-oidc-transport.mjs');
 const issuer='https://vyndios.vayushastr.workers.dev/api/auth';
 let called=0;
 const fetcher=createFounderOidcServiceFetcher({VYNDI:{async fetch(){called++;return new Response('{}',{status:200});}}});
 for(const url of [
   'https://evil.invalid/api/auth/oauth2/token',
   issuer+'/oauth2/token?redirect=https://evil.invalid',
   issuer+'/oauth2/authorize',issuer+'/oauth2/revoke',
   'http://vyndios.vayushastr.workers.dev/api/auth/jwks',
   issuer+'/jwks#fragment',
 ]){
  await assert.rejects(()=>fetcher(url),/OIDC_PROVIDER_TRANSPORT_REJECTED/);
 }
 assert.equal(called,0);
 await assert.rejects(()=>createFounderOidcServiceFetcher({})(issuer+'/jwks'),/OIDC_PROVIDER_TRANSPORT_UNAVAILABLE/);
});
test('callback uses the bound provider transport and cannot fall back to public fetch',async()=>{
 const source=await (await import('node:fs/promises')).readFile(
  new URL('./founder-sso-callback.mjs',import.meta.url),'utf8');
 assert.match(source,/createFounderOidcServiceFetcher/);
 assert.match(source,/fetcher:\s*createFounderOidcServiceFetcher\(env\)/);
});

test('Cloudflare service fetch uses manual redirect and rejects cross-origin 302',async()=>{
 const {createFounderOidcServiceFetcher}=await import('../lib/founder-oidc-transport.mjs');
 let followed=false;
 const fetcher=createFounderOidcServiceFetcher({VYNDI:{async fetch(request){
  assert.equal(request.redirect,'manual');
  followed=true;
  return new Response(null,{status:302,headers:{location:'https://evil.invalid/token'}});
 }}});
 const response=await fetcher('https://vyndios.vayushastr.workers.dev/api/auth/.well-known/openid-configuration');
 assert.equal(followed,true);
 assert.equal(response.status,302);
 assert.equal(response.ok,false);
 assert.equal(response.headers.get('location'),'https://evil.invalid/token');
});
