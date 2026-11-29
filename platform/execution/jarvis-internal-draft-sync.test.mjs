import test from 'node:test';
import assert from 'node:assert/strict';
import {runHourlyVyndiInternalDraftSync,STARTUP_DRAFT_SYNC_LATEST_KEY}
  from './jarvis-internal-draft-sync.mjs';
import {STARTUP_DRAFT_LATEST_KEY,startupDraftHistoryKey} from '../../intelligence/startup-internal-draft.mjs';
const at=Date.parse('2026-11-23T01:00:00.000Z');
const draft={generatedAt:'2026-11-23T01:00:00.000Z'};
function storage(){
 const data=new Map([[startupDraftHistoryKey(draft.generatedAt),JSON.stringify(draft)]]);
 return {data,get:async key=>data.has(key)?{text:async()=>data.get(key)}:null,
  put:async(k,v,options)=>{
    if(options?.onlyIf?.etagDoesNotMatch==='*'&&data.has(k))return null;
    data.set(k,v);return {key:k};
  }};
}
test('hourly founder-authorized sync archives real canonical receipts exactly once',async()=>{
 const bucket=storage(),calls=[];
 const input={cron:'0 * * * *',scheduledTime:at,bucket,control:()=> 'founder-signed-internal-v1',
   serviceBinding:{fetch:()=>{}},signer:()=>({}),
   sync:async opts=>{
     calls.push(opts.draft.generatedAt);
     return{status:'PASS',persistedCount:6,
       recordIds:['a','b','c','d','e','f'],externalDispatchExecuted:false,
       purchaseCommitted:false,operationalErpWritesEnabled:false};
   }};
 const first=await runHourlyVyndiInternalDraftSync(input);
 assert.equal(first.status,'PASS');assert.equal(first.persistedCount,6);
 const saved=JSON.parse(bucket.data.get(STARTUP_DRAFT_SYNC_LATEST_KEY));
 assert.equal(saved.status,'PASS');assert.equal(saved.persistedCount,6);
 assert.equal(saved.purchaseCommitted,false);
 const second=await runHourlyVyndiInternalDraftSync(input);
 assert.equal(second.status,'ALREADY_SYNCED');
 assert.equal(calls.length,1);
});
test('disabled or missing sources never issue remote writes',async()=>{
 const bucket=storage();let called=0;
 const input={cron:'0 * * * *',scheduledTime:at,bucket,
   serviceBinding:{fetch:()=>{}},signer:()=>({}),
   sync:async()=>{called++;throw Error('must not be called');}};
 assert.equal((await runHourlyVyndiInternalDraftSync({...input,control:()=>undefined})).status,'DISABLED');
 assert.equal((await runHourlyVyndiInternalDraftSync({...input,control:()=> 'founder-signed-internal-v1',
   bucket:{...bucket,get:async()=>null}})).status,'HOLD');
 assert.equal(called,0);
});
test('uncertain remote outcomes never get a PASS receipt or automatic replay',async()=>{
 const bucket=storage();let count=0;
 const opts={cron:'0 * * * *',scheduledTime:at,bucket,control:()=> 'founder-signed-internal-v1',
   serviceBinding:{fetch:()=>{}},signer:()=>({}),
   sync:async()=>{count++;throw Error('remote source unknown');}};
 assert.equal((await runHourlyVyndiInternalDraftSync(opts)).status,'HOLD');
 assert.equal(JSON.parse(bucket.data.get(STARTUP_DRAFT_SYNC_LATEST_KEY)).status,'HOLD');
 assert.equal(count,1);
});

test('ambiguous same-hour remote attempt is durably fenced before a second dispatch',async()=>{
 const bucket=storage();let count=0;
 const opts={cron:'0 * * * *',scheduledTime:at,bucket,control:()=> 'founder-signed-internal-v1',
   serviceBinding:{fetch:()=>{}},signer:()=>({}),
   sync:async()=>{count++;throw Error('remote source unknown');}};
 assert.equal((await runHourlyVyndiInternalDraftSync(opts)).status,'HOLD');
 assert.equal((await runHourlyVyndiInternalDraftSync(opts)).reason,'INTERNAL_SYNC_PRIOR_AMBIGUOUS_OUTCOME');
 assert.equal(count,1);
});
test('failure diagnostics identify the stage without disclosing upstream error content',async()=>{
 const bucket=storage();
 const opts={cron:'0 * * * *',scheduledTime:at,bucket,control:()=> 'founder-signed-internal-v1',
   serviceBinding:{fetch:()=>{}},signer:()=>({}),
   sync:async()=>{throw Error('private upstream content');}};
 assert.equal((await runHourlyVyndiInternalDraftSync(opts)).status,'HOLD');
 const raw=bucket.data.get(STARTUP_DRAFT_SYNC_LATEST_KEY);
 assert.equal(JSON.parse(raw).failureStage,'CANONICAL_SYNC');
 assert.equal(raw.includes('private upstream content'),false);
});

test('concurrent hourly invocations admit at most one remote dispatch',async()=>{
 const bucket=storage();let count=0;
 const opts={cron:'0 * * * *',scheduledTime:at,bucket,control:()=> 'founder-signed-internal-v1',
   serviceBinding:{fetch:()=>{}},signer:()=>({}),
   sync:async()=>{count++;return{status:'PASS',persistedCount:6,
     recordIds:['a','b','c','d','e','f'],externalDispatchExecuted:false,
     purchaseCommitted:false,operationalErpWritesEnabled:false};}};
 const results=await Promise.all([runHourlyVyndiInternalDraftSync(opts),runHourlyVyndiInternalDraftSync(opts)]);
 assert.equal(count,1);
 assert.equal(results.filter(x=>x.status==='PASS').length,1);
 assert.equal(JSON.parse(bucket.data.get(STARTUP_DRAFT_SYNC_LATEST_KEY)).status,'PASS');
});

test('scheduled internal sync uses its archived hour, never a newer mutable draft pointer',async()=>{
 const bucket=storage(),seen=[];
 bucket.data.set(STARTUP_DRAFT_LATEST_KEY,JSON.stringify({generatedAt:'2026-11-23T02:00:00.000Z'}));
 const result=await runHourlyVyndiInternalDraftSync({cron:'0 * * * *',scheduledTime:at,bucket,
  control:()=> 'founder-signed-internal-v1',serviceBinding:{fetch:()=>{}},signer:()=>({}),
  sync:async ({draft})=>{seen.push(draft.generatedAt);return{status:'PASS',persistedCount:6,
   recordIds:['a','b','c','d','e','f'],externalDispatchExecuted:false,purchaseCommitted:false,operationalErpWritesEnabled:false};}});
 assert.equal(result.status,'PASS');
 assert.deepEqual(seen,['2026-11-23T01:00:00.000Z']);
});
test('missing immutable hour cannot be replaced by latest even if latest matches',async()=>{
 const bucket=storage();let calls=0;
 bucket.data.delete(startupDraftHistoryKey(draft.generatedAt));
 bucket.data.set(STARTUP_DRAFT_LATEST_KEY,JSON.stringify(draft));
 const result=await runHourlyVyndiInternalDraftSync({cron:'0 * * * *',scheduledTime:at,bucket,
  control:()=> 'founder-signed-internal-v1',serviceBinding:{fetch:()=>{}},signer:()=>({}),
  sync:async()=>{calls++;throw Error('unexpected');}});
 assert.equal(result.status,'HOLD');assert.equal(calls,0);
});
test('canonical HTTP failure records bounded status only and retains no-replay fence',async()=>{
 const bucket=storage();let calls=0;
 const opts={cron:'0 * * * *',scheduledTime:at,bucket,control:()=> 'founder-signed-internal-v1',
  serviceBinding:{fetch:()=>{}},signer:()=>({}),sync:async()=>{
   calls++;throw Object.assign(Error('private content'),{code:'VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED',httpStatus:402});
 }};
 assert.equal((await runHourlyVyndiInternalDraftSync(opts)).status,'HOLD');
 const raw=bucket.data.get(STARTUP_DRAFT_SYNC_LATEST_KEY);
 assert.equal(JSON.parse(raw).upstreamHttpStatus,402);
 assert.equal(raw.includes('private content'),false);
 assert.equal((await runHourlyVyndiInternalDraftSync(opts)).reason,'INTERNAL_SYNC_PRIOR_AMBIGUOUS_OUTCOME');
 assert.equal(calls,1);
});
