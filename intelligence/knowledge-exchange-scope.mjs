/** C01B candidate resolver. readAuthoritySnapshot must be a trusted server-only
 * consistent read of canonical work, handoff, evidence and current identities.
 * No such production reader is installed by this module; never use client JSON.
 */
const id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,128}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const instant=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(Date.parse(x)).toISOString()===x;
const level=x=>Number.isInteger(x)&&x>=1&&x<=4;
export function createKnowledgeExchangeScopeLoader({readAuthoritySnapshot,now=()=>Date.now()}={}){
 return async input=>{
  try{
   if(!input||Object.keys(input).sort().join(',')!=='missionId,workPackageId'||!id(input.missionId)||!id(input.workPackageId)||typeof readAuthoritySnapshot!=='function')return null;
   const {missionId,workPackageId}=input;
   const s=await readAuthoritySnapshot({missionId,workPackageId});
   const {mission,work,handoff,evidence,identities}=s||{};
   if(mission?.id!==missionId||!['ACTIVE','READY_FOR_CLOSURE','COMPLETED'].includes(mission.status)||work?.id!==workPackageId||work.missionId!==missionId||work.status!=='COMPLETED'||!level(work.minimumQualificationLevel)||!Number.isInteger(work.authority)||work.authority<0||work.authority>2||work.humanApprovalRequired!==false)return null;
   if(!id(work.ownerAgentId)||!id(handoff?.id)||handoff.missionId!==missionId||handoff.workPackageId!==workPackageId||handoff.ownerAgentId!==work.ownerAgentId||handoff.status!=='COMPLETED'||!id(handoff.checkerAgentId)||handoff.checkerAgentId===work.ownerAgentId||!Array.isArray(work.verifierAgentIds)||!work.verifierAgentIds.includes(handoff.checkerAgentId)||!Number.isSafeInteger(handoff.version)||handoff.version<3)return null;
   if(evidence?.handoffId!==handoff.id||evidence.handoffVersion!==handoff.version-2||evidence.authorAgentId!==work.ownerAgentId||!id(evidence.sourceScope)||!hex(evidence.sourceRevision)||!hex(evidence.reportSha256)||!instant(evidence.observedAt))return null;
   const clock=now(),observed=Date.parse(evidence.observedAt);
   if(!Number.isFinite(clock)||observed>clock||clock-observed>900000||!Array.isArray(identities)||identities.length!==2)return null;
   const resolve=agentId=>{
    const matches=identities.filter(x=>x?.agentId===agentId);if(matches.length!==1)return null;
    const x=matches[0],k=x.publicKey;
    if(!id(x.principalId)||x.status!=='ACTIVE'||!level(x.qualificationLevel)||x.qualificationLevel<work.minimumQualificationLevel||x.assessmentStatus!=='PASS'||!level(x.assessmentLevel)||x.assessmentLevel<work.minimumQualificationLevel||x.keyStatus!=='ACTIVE'||!instant(x.keyValidFrom)||!instant(x.keyValidUntil)||Date.parse(x.keyValidFrom)>observed||Date.parse(x.keyValidUntil)<=clock||k?.kty!=='EC'||k.crv!=='P-256'||typeof k.x!=='string'||typeof k.y!=='string'||Object.hasOwn(k,'d'))return null;
    return {agentId,principalId:x.principalId,publicKey:{kty:k.kty,crv:k.crv,x:k.x,y:k.y}};
   };
   const owner=resolve(work.ownerAgentId),reviewer=resolve(handoff.checkerAgentId);
   if(!owner||!reviewer||owner.principalId===reviewer.principalId||(owner.publicKey.x===reviewer.publicKey.x&&owner.publicKey.y===reviewer.publicKey.y))return null;
   return {missionId,workPackageId,sourceScope:evidence.sourceScope,sourceRevision:evidence.sourceRevision,reportSha256:evidence.reportSha256,observedAt:evidence.observedAt,owner,reviewer};
  }catch{return null;}
 };
}
