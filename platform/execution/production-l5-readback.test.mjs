import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyProductionWipReadback} from './production-l5-readback.mjs';

const job={actionType:'PRODUCTION.OBSERVE_WIP',id:'job',intentId:'intent',payload:{limit:50}};
const observed={
 actionType:job.actionType,
 nonce:'nonce1-0123456789abcdef',
 requestTimestamp:'1797260349000',
 bodySha256:'a'.repeat(64),
 sourceAuthority:'getProductionJobCards',
 data:{records:[{id:'J1',status:'released'}]},
};
const independent=(overrides={})=>({...observed,
 nonce:'nonce2-0123456789abcdef',
 requestTimestamp:'1797260349001',
 ...overrides,
});

test('two separately signed identical source reads yield bounded paired evidence',async()=>{
 const result=await verifyProductionWipReadback({job,observed,bridge:{async execute(){return independent();}}});
 assert.match(result.sourceContentSha256,/^[0-9a-f]{64}$/);
 assert.equal(result.observedRows,1);
 assert.equal(result.method,'TWO_SIGNED_SOURCE_READS');
 assert.equal(result.signedReadEvidence.schemaVersion,'VAOS_L5_SIGNED_READ_PAIR_V1');
 assert.equal(result.signedReadEvidence.firstRead.timestamp,observed.requestTimestamp);
 assert.equal(result.signedReadEvidence.secondRead.timestamp,'1797260349001');
 assert.equal(result.signedReadEvidence.firstRead.bodySha256,observed.bodySha256);
 assert.equal(result.signedReadEvidence.secondRead.bodySha256,observed.bodySha256);
 assert.equal(result.signedReadEvidence.sourceContentSha256,result.sourceContentSha256);
 assert.match(result.signedReadEvidence.firstRead.nonceSha256,/^[0-9a-f]{64}$/);
 assert.notEqual(result.signedReadEvidence.firstRead.nonceSha256,result.signedReadEvidence.secondRead.nonceSha256);
});

test('changed source content fails closed',async()=>{
 await assert.rejects(
  ()=>verifyProductionWipReadback({job,observed,bridge:{async execute(){return independent({data:{records:[]}});}}}),
  /PRODUCTION_READBACK_CONTENT_MISMATCH/,
 );
});

test('identical nonce fails independent-check gate',async()=>{
 await assert.rejects(
  ()=>verifyProductionWipReadback({job,observed,bridge:{async execute(){return observed;}}}),
  /PRODUCTION_READBACK_INDEPENDENCE_INVALID/,
 );
});

test('same job must produce the same signed request body across both reads',async()=>{
 await assert.rejects(
  ()=>verifyProductionWipReadback({job,observed,bridge:{async execute(){return independent({bodySha256:'b'.repeat(64)});}}}),
  /PRODUCTION_READBACK_INDEPENDENCE_INVALID/,
 );
});

test('malformed signed request metadata fails closed on either read',async()=>{
 for(const change of [{requestTimestamp:'bad'},{bodySha256:'bad'},{nonce:'short'}]){
  await assert.rejects(
   ()=>verifyProductionWipReadback({job,observed:{...observed,...change},bridge:{async execute(){return independent();}}}),
   /PRODUCTION_READBACK_SIGNED_REQUEST_INVALID/,
  );
 }
 for(const change of [{requestTimestamp:'bad'},{bodySha256:'bad'},{nonce:'short'}]){
  await assert.rejects(
   ()=>verifyProductionWipReadback({job,observed,bridge:{async execute(){return independent(change);}}}),
   /PRODUCTION_READBACK_SIGNED_REQUEST_INVALID/,
  );
 }
});

test('wrong capability fails before external read',async()=>{
 let calls=0;
 await assert.rejects(
  ()=>verifyProductionWipReadback({job:{...job,actionType:'PRODUCTION.RELEASE_JOB'},observed,bridge:{async execute(){calls++;return independent();}}}),
  /PRODUCTION_READBACK_SOURCE_INVALID/,
 );
 assert.equal(calls,0);
});

test('independent read requires a fresh nonempty nonce',async()=>{
 for(const nonce of [undefined,null,'','   ',42]){
  await assert.rejects(
   ()=>verifyProductionWipReadback({job,observed,bridge:{async execute(){return independent({nonce});}}}),
   /PRODUCTION_READBACK_SIGNED_REQUEST_INVALID/,
  );
 }
});
