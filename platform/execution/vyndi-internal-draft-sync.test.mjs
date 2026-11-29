import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildStartupInternalDraft} from '../../intelligence/startup-internal-draft.mjs';
import {buildStartupSupportBrief} from '../../intelligence/startup-support-brief.mjs';
import {syncVyndiInternalDrafts} from './vyndi-internal-draft-sync.mjs';
const time='2026-11-23T01:00:00.000Z';
const source={schemaVersion:'VAOS_JARVIS_OPERATIONAL_WATCH_V1',
  observedAt:time,holds:['SOURCE_AUTHORITY_NOT_INDEPENDENTLY_VERIFIED'],
  productionWriteAuthorized:false,fullyAutonomous:false,
  startupSupport:buildStartupSupportBrief({
    holds:['SOURCE_AUTHORITY_NOT_INDEPENDENTLY_VERIFIED'],
    agents:[{id:'orchestrator'}],observedAt:time})};
const draft=buildStartupInternalDraft(source);

test('hourly 6 draft records are signed, idempotent and proof-bound with zero external effects',async()=>{
 let sends=0;const records=[];
 const serviceBinding={fetch:async (url,init)=>{
   sends++;const body=JSON.parse(init.body);records.push(body);
   assert.equal(new URL(url).pathname,'/api/vaos/bridge');
   assert.equal(body.purpose,'write-execute');
   assert.equal(body.actionType,'STARTUP.PERSIST_INTERNAL_DRAFT');
   assert.equal(body.employeeId,'orchestrator');
   assert.equal(body.approvalId,'founder:internal-startup-writes:20261123');
   assert.equal(body.input.classification,'INTERNAL_DRAFT');
   assert.match(body.input.recordId,/^VAOS-DRAFT-/);
   assert.ok(init.headers['x-vaos-signature']);
   const sha=createHash('sha256').update(body.input.content).digest('hex');
   return Response.json({ok:true,actionType:body.actionType,
     effectClass:'internal-draft-mutation',recordId:body.input.recordId,
     sourceAuthority:'persist_vaos_internal_draft',classification:'INTERNAL_DRAFT',
     category:body.input.category,state:body.input.state,revision:1,
     contentSha256:sha,externalDispatchExecuted:false,
     purchaseCommitted:false,operationalErpWritesEnabled:false});
 }};
 const signer={signVyndiBridgeRequest:async({keyId,canonical})=>{
   assert.match(canonical,/\n/);return{keyId,signature:'test-signature'};}};
 const first=await syncVyndiInternalDrafts({draft,signer,serviceBinding,now:()=>Date.parse(time)});
 assert.equal(first.status,'PASS');
 assert.equal(first.persistedCount,6);assert.equal(sends,6);
 assert.equal(new Set(records.map(x=>x.idempotencyKey)).size,6);
 assert.equal(records.filter(x=>x.input.state==='AWAITING_FOUNDER_APPROVAL').length,2);
 assert.ok(records.every(x=>x.input.category!=='ISSUE_REAL_PO'));
 const second=await syncVyndiInternalDrafts({draft,signer,serviceBinding,now:()=>Date.parse(time)});
 assert.equal(second.status,'PASS');assert.deepEqual(first.recordIds,second.recordIds);
});

test('internal draft synchronizer refuses wrong classification and aborts on first uncertain response',async()=>{
 const signer={signVyndiBridgeRequest:async({keyId})=>({keyId,signature:'signed'})};
 let sent=0;
 const binding={fetch:async()=>{sent++;return new Response('{}',{status:503})}};
 await assert.rejects(syncVyndiInternalDrafts({
   draft:{...draft,productionBusinessWriteExecuted:true},signer,serviceBinding:binding,now:()=>Date.parse(time)
 }),/INTERNAL_DRAFT_SOURCE_INVALID/);
 assert.equal(sent,0);
 await assert.rejects(syncVyndiInternalDrafts({draft,signer,serviceBinding:binding,now:()=>Date.parse(time)}),
   /VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED/);
 assert.equal(sent,1,'ambiguous remote outcome must stop batch and never retry');
});

test('canonical bridge HTTP failures carry only bounded numeric status and never retry',async()=>{
 let calls=0;
 const signer={signVyndiBridgeRequest:async({keyId})=>({keyId,signature:'signed'})};
 const serviceBinding={fetch:async()=>{calls++;return new Response('private upstream text',{status:402});}};
 await assert.rejects(syncVyndiInternalDrafts({draft,signer,serviceBinding,now:()=>Date.parse(time)}),e=>e.code==='VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED'&&e.httpStatus===402&&!e.message.includes('private'));
 assert.equal(calls,1);
});
