import test from 'node:test';
import assert from 'node:assert/strict';
import { createKnowledgeExchangeAdmission } from './knowledge-exchange-admission.mjs';

const now = Date.parse('2026-12-02T00:00:00.000Z');
const body = { missionId:'mission-1', workPackageId:'work-1', sourceScope:'inventory:review', sourceRevision:'a'.repeat(64), reportSha256:'b'.repeat(64), observedAt:new Date(now).toISOString() };
const encode = (role, agentId, principalId, body) => new TextEncoder().encode(JSON.stringify(['VAOS_C01_V1',role,agentId,principalId,body.missionId,body.workPackageId,body.sourceScope,body.sourceRevision,body.reportSha256,body.observedAt]));
async function fixture(){
 const maker = await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const checker = await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const owner={agentId:'inventory',principalId:'principal-1',publicKey:await crypto.subtle.exportKey('jwk',maker.publicKey)};
 const reviewer={agentId:'qa',principalId:'principal-2',publicKey:await crypto.subtle.exportKey('jwk',checker.publicKey)};
 const sign=async(role,identity,key,claim=body)=>Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,encode(role,identity.agentId,identity.principalId,claim))).toString('hex');
 const scope={...body,owner,reviewer};
 const receipt={...body,ownerSignature:await sign('OWNER',owner,maker.privateKey),reviewerSignature:await sign('CHECKER',reviewer,checker.privateKey)};
 return {scope,receipt,sign,maker,checker};
}
const evaluate=(scope,receipt,clock=now)=>createKnowledgeExchangeAdmission({loadScope:async()=>scope,now:()=>clock})(receipt);
test('independently signed scoped metadata is a reviewed candidate only',async()=>{const {scope,receipt}=await fixture();const r=await evaluate(scope,receipt);assert.equal(r.status,'REVIEWED_CANDIDATE');assert.equal(r.memoryPromotionAuthorized,false);assert.equal(r.businessActionAuthorized,false);assert.equal(r.sourceAuthorityVerified,false);});
test('without a server-side scope loader the gate holds',async()=>{const {receipt}=await fixture();assert.equal((await createKnowledgeExchangeAdmission({now:()=>now})(receipt)).status,'HOLD');});
test('tampered report digest holds',async()=>{const {scope,receipt}=await fixture();assert.equal((await evaluate(scope,{...receipt,reportSha256:'c'.repeat(64)})).status,'HOLD');});
test('same principal cannot act as checker',async()=>{const {scope,receipt}=await fixture();assert.equal((await evaluate({...scope,reviewer:{...scope.reviewer,principalId:scope.owner.principalId}},receipt)).status,'HOLD');});
test('shared key material cannot act as independent checker',async()=>{const {scope,receipt}=await fixture();assert.equal((await evaluate({...scope,reviewer:{...scope.reviewer,publicKey:scope.owner.publicKey}},receipt)).status,'HOLD');});
test('substituted reviewer signature holds',async()=>{const {scope,receipt}=await fixture();assert.equal((await evaluate(scope,{...receipt,reviewerSignature:receipt.ownerSignature})).status,'HOLD');});
test('expired and future evidence holds',async()=>{const {scope,receipt}=await fixture();assert.equal((await evaluate(scope,receipt,now+900001)).status,'HOLD');assert.equal((await evaluate(scope,receipt,now-1)).status,'HOLD');});
test('untrusted receipt fields cannot grant authority',async()=>{const {scope,receipt}=await fixture();assert.equal((await evaluate(scope,{...receipt,sourceAuthorityVerified:true})).status,'HOLD');});
test('scope loader failure holds without leaking error details',async()=>{const {receipt}=await fixture();const r=await createKnowledgeExchangeAdmission({loadScope:async()=>{throw Error('private');},now:()=>now})(receipt);assert.equal(r.status,'HOLD');assert.doesNotMatch(JSON.stringify(r),/private/);});
test('caller mutation while the scope loads cannot change the verified claim',async()=>{const {scope,receipt}=await fixture();const gate=createKnowledgeExchangeAdmission({loadScope:async()=>{receipt.reportSha256='c'.repeat(64);return scope;},now:()=>now});assert.equal((await gate(receipt)).status,'REVIEWED_CANDIDATE');});
