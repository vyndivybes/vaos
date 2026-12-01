import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicResearchReader } from './public-research.mjs';

const actor={id:'test-actor'};
const sourceId='firecrawl-docs';
const url='https://docs.firecrawl.dev/';
function fixture(overrides={}){
 let calls=0, reservations=0;
 const reader=createPublicResearchReader({
  authorize:async()=>true,
  reserve:async()=>{reservations++;return true},
  resolveKey:async()=> 'test-only-key',
  fetchImpl:async(endpoint,opts)=>{
   calls++;
   assert.equal(endpoint,'https://api.firecrawl.dev/v2/scrape');
   const body=JSON.parse(opts.body);
   assert.equal(body.url,url);
   assert.equal(body.proxy,'basic');
   assert.deepEqual(body.parsers,[]);
   assert.equal(body.skipTlsVerification,false);
   assert.equal(body.storeInCache,false);
   assert.equal(opts.redirect,'error');
   return new Response(JSON.stringify({success:true,data:{markdown:'Public evidence',metadata:{sourceURL:url,url,statusCode:200,contentType:'text/html'}}}),{headers:{'content-type':'application/json'}});
  },...overrides
 });
 return {reader,counts:()=>({calls,reservations})};
}
test('retrieves bounded public evidence, never grants action authority',async()=>{
 const f=fixture();const result=await f.reader({actor,sourceId});
 assert.equal(result.markdown,'Public evidence');
 assert.equal(result.sourceUrl,url);
 assert.equal(result.actionAuthorized,false);
 assert.equal(result.evidenceClass,'UNVERIFIED_EXTERNAL_CONTEXT');
 assert.deepEqual(f.counts(),{calls:1,reservations:1});
});
test('rejects arbitrary source identifiers before spending credits',async()=>{
 const f=fixture();
 await assert.rejects(()=>f.reader({actor,sourceId:'https://private.example/secret'}),/SOURCE_DENIED/);
 assert.deepEqual(f.counts(),{calls:0,reservations:0});
});
test('denies unauthorized actor before quota or network',async()=>{
 const f=fixture({authorize:async()=>false});
 await assert.rejects(()=>f.reader({actor,sourceId}),/ACTOR_DENIED/);
 assert.deepEqual(f.counts(),{calls:0,reservations:0});
});
test('exhausted quota stops the request',async()=>{
 const f=fixture({reserve:async()=>false});
 await assert.rejects(()=>f.reader({actor,sourceId}),/QUOTA_HOLD/);
 assert.equal(f.counts().calls,0);
});
test('missing credential fails closed before reserving',async()=>{
 const f=fixture({resolveKey:async()=>null});
 await assert.rejects(()=>f.reader({actor,sourceId}),/CREDENTIAL_HOLD/);
 assert.deepEqual(f.counts(),{calls:0,reservations:0});
});
test('rejects provider redirect or inconsistent provenance',async()=>{
 const f=fixture({fetchImpl:async()=>new Response(JSON.stringify({success:true,data:{markdown:'wrong',metadata:{sourceURL:url,url:'https://other.example/',statusCode:200,contentType:'text/html'}}}),{headers:{'content-type':'application/json'}})});
 await assert.rejects(()=>f.reader({actor,sourceId}),/EVIDENCE_HOLD/);
});
test('provider failure is terminal and does not retry or return secret',async()=>{
 let attempts=0;const f=fixture({fetchImpl:async()=>{attempts++;throw new Error('test-only-key')}});
 await assert.rejects(()=>f.reader({actor,sourceId}),{message:'FIRECRAWL_TRANSPORT_HOLD'});
 assert.equal(attempts,1);
});
test('fails closed when required ports are absent',()=>{
 assert.throws(()=>createPublicResearchReader(),/PORTS_REQUIRED/);
});

import { createFirecrawlProductionReader } from './production-reader.mjs';
const productionEnv={FIRECRAWL_INFISICAL_CLIENT_ID:'test-id',FIRECRAWL_INFISICAL_CLIENT_SECRET:'test-secret',
 FIRECRAWL_INFISICAL_PROJECT_ID:'test-project',INFISICAL_ENVIRONMENT:'dev'};
test('Firecrawl uses an explicit Production-only credential binding, independent of dev',async()=>{
 const calls=[];
 const reader=createFirecrawlProductionReader({env:productionEnv,authorize:async()=>true,reserve:async()=>true,
 recordAudit:async entry=>calls.push({audit:entry}),
 fetchImpl:async (endpoint,opts)=>{
  const u=new URL(endpoint);calls.push({host:u.hostname,path:u.pathname,environment:u.searchParams.get('environment'),secretPath:u.searchParams.get('secretPath')});
  const json=body=>new Response(JSON.stringify(body),{headers:{'content-type':'application/json'}});
  if(u.pathname.endsWith('/login'))return json({accessToken:'test-token',expiresIn:300});
  if(u.pathname.endsWith('/FIRECRAWL_API_KEY'))return json({secret:{secretValue:'test-provider-key'}});
  assert.equal(opts.headers.Authorization,'Bearer test-provider-key');
  return json({success:true,data:{markdown:'Public evidence',metadata:{sourceURL:url,url,statusCode:200,contentType:'text/html'}}});
 }});
 const result=await reader({actor,sourceId});
 assert.equal(result.readOnly,true);
 const secretRead=calls.find(x=>x.path?.endsWith('/FIRECRAWL_API_KEY'));
 assert.equal(secretRead.environment,'prod');
 assert.equal(secretRead.secretPath,'/');
 assert.doesNotMatch(JSON.stringify(calls),/test-provider-key|test-token|test-secret/);
});
test('Firecrawl does not fall back to existing dev identity when dedicated bindings are missing',()=>{
 assert.throws(()=>createFirecrawlProductionReader({env:{INFISICAL_CLIENT_ID:'old-id',INFISICAL_CLIENT_SECRET:'old-secret',INFISICAL_PROJECT_ID:'old-project'},authorize:async()=>true,reserve:async()=>true,recordAudit:async()=>{}}),/FIRECRAWL_BINDING_HOLD/);
});

import {createFirecrawlQuotaReservation,FIRECRAWL_QUOTA_KEY} from './shared-quota.mjs';
const quotaTime=()=>new Date('2026-12-15T00:00:00Z');
const quotaPeriod={schema:1,start:'2026-12-01T17:54:26.641Z',end:'2027-01-01T17:54:26.641Z',limit:300,used:0};
function quotaStore(initial=quotaPeriod){
 let current=initial?{etag:'v0',value:{...initial}}:null,version=0;
 return {
  async get(key){assert.equal(key,FIRECRAWL_QUOTA_KEY);const snapshot=current;return snapshot?{etag:snapshot.etag,json:async()=>({...snapshot.value})}:null},
  async put(key,raw,options){assert.equal(key,FIRECRAWL_QUOTA_KEY);if(options.onlyIf.etagMatches!==current?.etag)return null;current={etag:'v'+(++version),value:JSON.parse(raw)};return {etag:current.etag}},
  count:()=>current?.value.used
 };
}
test('shared quota reserves one credit atomically before public retrieval',async()=>{
 const bucket=quotaStore({...quotaPeriod,used:299});
 const reserve=createFirecrawlQuotaReservation({bucket,now:quotaTime});
 const outcomes=await Promise.all(Array.from({length:4},()=>reserve({provider:'firecrawl',credits:1})));
 assert.equal(outcomes.filter(Boolean).length,1);
 assert.equal(bucket.count(),300);
});
test('shared quota fails closed without a pre-provisioned period ledger',async()=>{
 const reserve=createFirecrawlQuotaReservation({bucket:quotaStore(null),now:quotaTime});
 assert.equal(await reserve({provider:'firecrawl',credits:1}),false);
});
test('shared quota blocks expired periods, exhausted limits and oversized requests',async()=>{
 const bucket=quotaStore({...quotaPeriod,used:300});
 const reserve=createFirecrawlQuotaReservation({bucket,now:quotaTime});
 assert.equal(await reserve({provider:'firecrawl',credits:1}),false);
 assert.equal(await reserve({provider:'firecrawl',credits:2}),false);
 const expired=createFirecrawlQuotaReservation({bucket:quotaStore(),now:()=>new Date('2027-01-02T00:00:00Z')});
 assert.equal(await expired({provider:'firecrawl',credits:1}),false);
 const over=createFirecrawlQuotaReservation({bucket:quotaStore({...quotaPeriod,limit:1001}),now:quotaTime});
 assert.equal(await over({provider:'firecrawl',credits:1}),false);
});
