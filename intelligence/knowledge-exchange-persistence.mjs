import {createKnowledgeExchangeAdmission} from './knowledge-exchange-admission.mjs';
// C01C candidate persistence protocol. A trusted adapter must lock the canonical
// scope/identity rows until commit, atomically insert-or-read by receiptId, and
// roll back on exceptions. No database adapter or production route is installed.
const fields=['missionId','workPackageId','sourceScope','sourceRevision','reportSha256','observedAt'];
const digest=async values=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(values)))),x=>x.toString(16).padStart(2,'0')).join('');
const result=(status,receiptId)=>Object.freeze({status,...(receiptId?{receiptId}:{}),memoryPromotionAuthorized:false,businessActionAuthorized:false,sourceAuthorityVerified:false});
const same=(a,b)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>Object.hasOwn(a,k)&&a[k]===v);
const keyFingerprint=actor=>digest([actor.publicKey.kty,actor.publicKey.crv,actor.publicKey.x,actor.publicKey.y]);
export function createKnowledgeExchangePersistence({withTransaction,now=()=>Date.now()}={}){
 return async input=>{
  try{
   if(typeof withTransaction!=='function'||!input||typeof input!=='object'||Array.isArray(input))return result('HOLD');
   const claim=structuredClone(input);
   return await withTransaction(async tx=>{
    if(typeof tx?.loadScope!=='function'||typeof tx.insertOrRead!=='function')throw Error('C01_STORAGE_UNAVAILABLE');
    let scope;
    const gate=createKnowledgeExchangeAdmission({now,loadScope:async ids=>{scope=structuredClone(await tx.loadScope(ids));return scope;}});
    if((await gate(claim)).status!=='REVIEWED_CANDIDATE')return result('HOLD');
    const clock=now(),observed=Date.parse(claim.observedAt);
    if(!Number.isFinite(clock)||observed>clock||clock-observed>900000)return result('HOLD');
    // One candidate per mission/work package in this version. A changed revision
    // is a conflict until an explicit supersession policy is implemented.
    const receiptId=await digest(['VAOS_C01C_V1',claim.missionId,claim.workPackageId]);
    const candidate=Object.freeze({schemaVersion:'VAOS_C01C_CANDIDATE_V1',receiptId,...Object.fromEntries(fields.map(k=>[k,claim[k]])),ownerAgentId:scope.owner.agentId,ownerPrincipalId:scope.owner.principalId,ownerKeySha256:await keyFingerprint(scope.owner),checkerAgentId:scope.reviewer.agentId,checkerPrincipalId:scope.reviewer.principalId,checkerKeySha256:await keyFingerprint(scope.reviewer),proofSha256:await digest([claim.ownerSignature,claim.reviewerSignature]),memoryPromotionAuthorized:false,businessActionAuthorized:false,sourceAuthorityVerified:false});
    const stored=await tx.insertOrRead(candidate);
    if(typeof stored?.inserted!=='boolean'||!same(stored.record,candidate))throw Error('C01_RECEIPT_CONFLICT');
    return result(stored.inserted?'RECORDED_CANDIDATE':'REPLAY',receiptId);
   });
  }catch{return result('HOLD');}
 };
}
