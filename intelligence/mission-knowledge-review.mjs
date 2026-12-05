// C02–C04/C06 candidate-only review projection. Server must supply a bounded,
// authorized mission scope and persisted C01 rows; not a client-facing API.
// Digests are references, not claims or current source authority. Existing
// learning review and orchestrator retain their own independent gates.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,128}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const bad=()=>{throw Error('REVIEW_INPUT_INVALID');};
export function buildMissionKnowledgeReview({missionId,requiredScopes,candidates,now}={}){
 if(!id(missionId)||!Array.isArray(requiredScopes)||!requiredScopes.length||requiredScopes.length>32||requiredScopes.some(x=>!id(x))||new Set(requiredScopes).size!==requiredScopes.length||!Array.isArray(candidates)||candidates.length>128||!Number.isFinite(now))bad();
 const groups=new Map(requiredScopes.map(s=>[s,[]]));const seen=new Set(),packages=new Set();
 for(const r of candidates){
  if(r?.schemaVersion!=='VAOS_C01C_CANDIDATE_V1'||r.missionId!==missionId||!groups.has(r.sourceScope)||!hex(r.receiptId)||!id(r.workPackageId)||seen.has(r.receiptId)||packages.has(r.workPackageId)||!hex(r.sourceRevision)||!hex(r.reportSha256)||!id(r.ownerAgentId)||!id(r.checkerAgentId)||r.ownerAgentId===r.checkerAgentId||r.memoryPromotionAuthorized!==false||r.businessActionAuthorized!==false||r.sourceAuthorityVerified!==false)bad();
  const observed=Date.parse(r.observedAt);
  if(!Number.isFinite(observed)||new Date(observed).toISOString()!==r.observedAt||observed>now)bad();
  seen.add(r.receiptId);packages.add(r.workPackageId);
  groups.get(r.sourceScope).push({receiptId:r.receiptId,workPackageId:r.workPackageId,sourceRevision:r.sourceRevision,reportSha256:r.reportSha256,observedAt:r.observedAt,ownerAgentId:r.ownerAgentId,checkerAgentId:r.checkerAgentId,ageClass:now-observed>900000?'HISTORICAL':'CURRENT_WINDOW'});
 }
 const missingScopes=[],unreconciledScopes=[];
 const output=[...groups.keys()].sort().map(sourceScope=>{
  const receipts=groups.get(sourceScope).sort((a,b)=>a.receiptId.localeCompare(b.receiptId));
  const current=receipts.filter(r=>r.ageClass==='CURRENT_WINDOW');
  if(!current.length)missingScopes.push(sourceScope);
  if(new Set(current.map(r=>r.sourceRevision)).size>1)unreconciledScopes.push(sourceScope);
  return {sourceScope,currentCount:current.length,historicalCount:receipts.length-current.length,receipts};
 });
 const complete=missingScopes.length===0;
 return {schemaVersion:'VAOS_MISSION_KNOWLEDGE_REVIEW_V1',missionId,status:complete&&!unreconciledScopes.length?'REVIEW_REQUIRED':'HOLD',coverage:{complete,requiredScopes:groups.size,observedScopes:groups.size-missingScopes.length},groups:output,missingScopes,unreconciledScopes,sourceAuthorityVerified:false,semanticMemoryUpdated:false,learningCertified:false,collectiveIntelligenceCertified:false,dispatchAuthorized:false,businessActionAuthorized:false};
}
