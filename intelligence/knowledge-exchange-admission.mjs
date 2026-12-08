/** C01 offline admission boundary. The server-owned loader must resolve an
 * authorized work package, current qualified identities and pinned public keys.
 * Never pass client claims to that loader as authority. No memory or ERP writes.
 */
const fields=['missionId','workPackageId','sourceScope','sourceRevision','reportSha256','observedAt'];
const keys=[...fields,'ownerSignature','reviewerSignature'].sort().join(',');
const id=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,128}$/.test(x);
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const signature=x=>typeof x==='string'&&/^[a-f0-9]{128}$/.test(x);
const validKey=k=>k?.kty==='EC'&&k.crv==='P-256'&&typeof k.x==='string'&&typeof k.y==='string'&&!Object.hasOwn(k,'d');
const disposition=status=>Object.freeze({status,memoryPromotionAuthorized:false,businessActionAuthorized:false,sourceAuthorityVerified:false});
async function verify(role,identity,claim,signatureHex){
 const key=await crypto.subtle.importKey('jwk',identity.publicKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const data=new TextEncoder().encode(JSON.stringify(['VAOS_C01_V1',role,identity.agentId,identity.principalId,...fields.map(k=>claim[k])]));
 const bytes=Uint8Array.from(signatureHex.match(/../g),x=>parseInt(x,16));
 return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,bytes,data);
}
export function createKnowledgeExchangeAdmission({loadScope,now=()=>Date.now()}={}){
 return async claim=>{
  try{
   if(typeof loadScope!=='function'||!claim||typeof claim!=='object'||Array.isArray(claim)||Object.keys(claim).sort().join(',')!==keys||
    !id(claim.missionId)||!id(claim.workPackageId)||!id(claim.sourceScope)||!hex(claim.sourceRevision)||!hex(claim.reportSha256)||
    !signature(claim.ownerSignature)||!signature(claim.reviewerSignature))return disposition('HOLD');
   claim={...claim};
   const timestamp=Date.parse(claim.observedAt),clock=now();
   if(!Number.isFinite(timestamp)||new Date(timestamp).toISOString()!==claim.observedAt||!Number.isFinite(clock)||timestamp>clock||clock-timestamp>900000)return disposition('HOLD');
   // Only lookup identifiers cross into the trusted authority resolver.
   const scope=await loadScope({missionId:claim.missionId,workPackageId:claim.workPackageId});
   if(!scope||fields.some(k=>scope[k]!==claim[k]))return disposition('HOLD');
   const {owner,reviewer}=scope;
   if(!id(owner?.agentId)||!id(reviewer?.agentId)||!id(owner?.principalId)||!id(reviewer?.principalId)||
    owner.agentId===reviewer.agentId||owner.principalId===reviewer.principalId||!validKey(owner.publicKey)||!validKey(reviewer.publicKey)||
    (owner.publicKey.x===reviewer.publicKey.x&&owner.publicKey.y===reviewer.publicKey.y))return disposition('HOLD');
   const verified=await Promise.all([verify('OWNER',owner,claim,claim.ownerSignature),verify('CHECKER',reviewer,claim,claim.reviewerSignature)]);
   return disposition(verified.every(Boolean)?'REVIEWED_CANDIDATE':'HOLD');
  }catch{return disposition('HOLD');}
 };
}
