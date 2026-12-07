import test from 'node:test';
import assert from 'node:assert/strict';
import { createKnowledgeExchangePersistence } from './knowledge-exchange-persistence.mjs';
const now=Date.parse('2026-12-02T00:00:00.000Z');
const hex=bytes=>Buffer.from(bytes).toString('hex');
async function fixture(){
 const kp=()=>crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const [a,b]=await Promise.all([kp(),kp()]);
 const actor=async(agentId,principalId,key)=>({agentId,principalId,publicKey:await crypto.subtle.exportKey('jwk',key.publicKey)});
 const [owner,reviewer]=await Promise.all([actor('inventory','p1',a),actor('qa','p2',b)]);
 const claim={missionId:'m1',workPackageId:'w1',sourceScope:'inventory:review',sourceRevision:'a'.repeat(64),reportSha256:'b'.repeat(64),observedAt:new Date(now).toISOString()};
 const sign=async(role,who,key)=>hex(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key.privateKey,new TextEncoder().encode(JSON.stringify(['VAOS_C01_V1',role,who.agentId,who.principalId,...Object.values(claim)]))));
 const scope={...claim,owner,reviewer};
 return {scope,claim:{...claim,ownerSignature:await sign('OWNER',owner,a),reviewerSignature:await sign('CHECKER',reviewer,b)}};
}
// Transactional store contract fake: serializes transactions and rolls back exceptions.
function store(scope){
 let row=null,tail=Promise.resolve();
 return {get row(){return row;},withTransaction:fn=>{const run=tail.then(async()=>{const old=row;try{return await fn({loadScope:async()=>scope,insertOrRead:async candidate=>{const inserted=row===null;if(inserted)row=structuredClone(candidate);return {inserted,record:structuredClone(row)};}});}catch(e){row=old;throw e;}});tail=run.catch(()=>{});return run;}};
}
const gate=s=>createKnowledgeExchangePersistence({withTransaction:s.withTransaction,now:()=>now});
test('records a reviewed candidate without promoting memory or business authority',async()=>{const {scope,claim}=await fixture(),s=store(scope);const r=await gate(s)(claim);assert.equal(r.status,'RECORDED_CANDIDATE');assert.equal(r.memoryPromotionAuthorized,false);assert.equal(r.businessActionAuthorized,false);assert.equal(r.sourceAuthorityVerified,false);assert.match(r.receiptId,/^[a-f0-9]{64}$/);assert.equal(s.row.reportSha256,claim.reportSha256);assert.equal('ownerSignature' in s.row,false);});
test('same claim replay returns same receipt even after a new gate instance',async()=>{const {scope,claim}=await fixture(),s=store(scope);const a=await gate(s)(claim),b=await gate(s)(claim);assert.equal(b.status,'REPLAY');assert.equal(a.receiptId,b.receiptId);});
test('parallel duplicate submissions record only once',async()=>{const {scope,claim}=await fixture(),s=store(scope);const r=await Promise.all([gate(s)(claim),gate(s)(claim)]);assert.deepEqual(r.map(x=>x.status).sort(),['RECORDED_CANDIDATE','REPLAY']);});
test('tampered receipt cannot reach storage',async()=>{const {scope,claim}=await fixture(),s=store(scope);assert.equal((await gate(s)({...claim,reportSha256:'c'.repeat(64)})).status,'HOLD');assert.equal(s.row,null);});
test('unavailable transaction fails closed',async()=>{const {claim}=await fixture();assert.equal((await createKnowledgeExchangePersistence({now:()=>now})(claim)).status,'HOLD');});
test('failed readback rolls back instead of reporting success',async()=>{const {scope,claim}=await fixture();let rolledBack=false;const g=createKnowledgeExchangePersistence({now:()=>now,withTransaction:async fn=>{try{return await fn({loadScope:async()=>scope,insertOrRead:async candidate=>({inserted:true,record:{...candidate,reportSha256:'c'.repeat(64)}})});}catch(e){rolledBack=true;throw e;}}});assert.equal((await g(claim)).status,'HOLD');assert.equal(rolledBack,true);});
test('a different existing receipt for the package is a conflict',async()=>{const {scope,claim}=await fixture();const g=createKnowledgeExchangePersistence({now:()=>now,withTransaction:async fn=>fn({loadScope:async()=>scope,insertOrRead:async candidate=>({inserted:false,record:{...candidate,reportSha256:'c'.repeat(64)}})})});assert.equal((await g(claim)).status,'HOLD');});
test('authority is reverified on replay, even if a receipt was recorded earlier',async()=>{const {scope,claim}=await fixture(),s=store(scope);await gate(s)(claim);scope.reportSha256='c'.repeat(64);assert.equal((await gate(s)(claim)).status,'HOLD');});
test('storage must return a strict boolean insertion disposition',async()=>{const {scope,claim}=await fixture();const g=createKnowledgeExchangePersistence({now:()=>now,withTransaction:async fn=>fn({loadScope:async()=>scope,insertOrRead:async candidate=>({inserted:'true',record:candidate})})});assert.equal((await g(claim)).status,'HOLD');});
