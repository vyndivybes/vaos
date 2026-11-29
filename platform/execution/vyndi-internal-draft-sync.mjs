import {
  VYNDI_BRIDGE_AUDIENCE, VYNDI_BRIDGE_KEY_ID, VYNDI_BRIDGE_METHOD,
  VYNDI_BRIDGE_PATH, VYNDI_BRIDGE_PROTOCOL_VERSION,
  VYNDI_BRIDGE_SERVICE_IDENTITY, canonicalBridgeSignatureInput,
} from './vyndi-read-bridge-client.mjs';

export const VYNDI_INTERNAL_DRAFT_ACTION='STARTUP.PERSIST_INTERNAL_DRAFT';
export const VYNDI_INTERNAL_DRAFT_APPROVAL='founder:internal-startup-writes:20261123';
const allowed=new Set([
 'SIMULATION_CLASSIFICATION_REGISTER','ENGINEERING_EVIDENCE_REGISTER',
 'CASH_RUNWAY_REVIEW','FOUNDER_INTERNAL_ACTION_PLAN',
 'PURCHASE_REQUEST_DRAFT','SUPPLIER_OUTREACH_DRAFT',
]);
const held=new Set(['PURCHASE_REQUEST_DRAFT','SUPPLIER_OUTREACH_DRAFT']);
const fail=(code)=>Object.assign(new Error(code),{code,retryable:false});
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');

function validatedDraft(draft,at){
 if(draft?.schemaVersion!=='VAOS_INTERNAL_STARTUP_DRAFT_V1'
  ||draft.mode!=='INTERNAL_PREOPERATIONAL'
  ||draft.classification!=='INTERNAL_DRAFT'
  ||draft.company!=='Vāyú Shastr Pvt Ltd'
  ||draft.autonomousInternalWritePolicyApproved!==true
  ||draft.externalDispatchExecuted!==false
  ||draft.purchaseCommitted!==false
  ||draft.productionBusinessWriteExecuted!==false
  ||draft.modelInvoked!==false
  ||draft.createdBy!=='VAOS_JARVIS_HOURLY_CONTROL'
  ||draft.status!=='PERSISTABLE_INTERNAL_DRAFT'
  ||typeof draft.generatedAt!=='string'
  ||!/^\d{4}-\d\d-\d\dT\d\d:00:00\.000Z$/.test(draft.generatedAt)
  ||!Number.isFinite(Date.parse(draft.generatedAt))
  ||Date.parse(draft.generatedAt)>at+60000
  ||at-Date.parse(draft.generatedAt)>24*3600000
  ||!Array.isArray(draft.drafts)||draft.drafts.length!==6
  ||new Set(draft.drafts.map(x=>x?.code)).size!==6
  ||draft.drafts.some(x=>!allowed.has(x?.code)||typeof x.title!=='string'
    ||x.title.length<1||x.title.length>160
    ||typeof x.content!=='string'||x.content.length<8||x.content.length>8000
    ||x.effect!==(held.has(x.code)?(x.code==='PURCHASE_REQUEST_DRAFT'?'PURCHASE_COMMITMENT':'EXTERNAL_COMMUNICATION'):'INTERNAL')
    ||x.state!==(held.has(x.code)?'AWAITING_FOUNDER_APPROVAL':'DRAFT_PREPARED')
    ||x.completed!==false||x.released!==false||x.externalDispatchExecuted!==false))
 throw fail('INTERNAL_DRAFT_SOURCE_INVALID');
 return draft.drafts;
}

/** Exact internal-only signed execution; no arbitrary ERP route or retry. */
export async function syncVyndiInternalDrafts({
 draft, signer, serviceBinding,
 now=()=>Date.now(),nonce=()=>crypto.randomUUID().replace(/-/g,''),
}={}){
 const at=now(),records=validatedDraft(draft,at);
 if(typeof signer?.signVyndiBridgeRequest!=='function'||
    typeof serviceBinding?.fetch!=='function')throw fail('VYNDI_INTERNAL_DRAFT_PORT_MISSING');
 const hour=draft.generatedAt.slice(0,13).replace(/[-:]/g,'')+'00Z';
 const recordIds=[];
 for(const record of records){
   const recordId='VAOS-DRAFT-'+hour+'-'+record.code;
   const intentId='internal-draft:'+hour+':'+record.code;
   const missionId='startup-hourly:'+hour;
   const body=JSON.stringify({
     protocolVersion:VYNDI_BRIDGE_PROTOCOL_VERSION,
     serviceIdentity:VYNDI_BRIDGE_SERVICE_IDENTITY,audience:VYNDI_BRIDGE_AUDIENCE,
     method:VYNDI_BRIDGE_METHOD,path:VYNDI_BRIDGE_PATH,purpose:'write-execute',
     actionType:VYNDI_INTERNAL_DRAFT_ACTION,employeeId:'orchestrator',
     intentId,executionJobId:'startup-job:'+hour+':'+record.code,
     approvalId:VYNDI_INTERNAL_DRAFT_APPROVAL,missionId,
     idempotencyKey:'vaos-internal-'+hour+'-'+record.code,
     input:{
       recordId,category:record.code,title:record.title,content:record.content,
       classification:'INTERNAL_DRAFT',state:record.state,
     },
   });
   const timestamp=String(at),requestNonce=nonce();
   const bodySha256=await sha(body);
   const signed=await signer.signVyndiBridgeRequest({
     keyId:VYNDI_BRIDGE_KEY_ID,
     canonical:canonicalBridgeSignatureInput({timestamp,nonce:requestNonce,bodySha256}),
   });
   if(signed?.keyId!==VYNDI_BRIDGE_KEY_ID||typeof signed.signature!=='string'||!signed.signature)
     throw fail('VYNDI_INTERNAL_DRAFT_SIGNING_FAILED');
   let response;
   try{
     response=await serviceBinding.fetch('https://vyndi.service'+VYNDI_BRIDGE_PATH,{
       method:'POST',headers:{
         'content-type':'application/json','cache-control':'no-store',
         'x-vaos-key-id':signed.keyId,'x-vaos-timestamp':timestamp,
         'x-vaos-nonce':requestNonce,'x-vaos-body-sha256':bodySha256,
         'x-vaos-signature':signed.signature,
       },
       body,
     });
   }catch{throw fail('VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED');}
   if(!response?.ok){
     const error=fail('VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED');
     if(Number.isInteger(response?.status)&&response.status>=400&&response.status<=599)error.httpStatus=response.status;
     throw error;
   }
   let result;
   try{result=await response.json()}catch{throw fail('VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED');}
   const expectedSha=await sha(record.content);
   if(result?.ok!==true||result.effectClass!=='internal-draft-mutation'||
      result.sourceAuthority!=='persist_vaos_internal_draft'||
      result.classification!=='INTERNAL_DRAFT'||
      result.recordId!==recordId||result.category!==record.code||
      result.state!==record.state||result.revision!==1||
      result.contentSha256!==expectedSha||
      result.externalDispatchExecuted!==false||
      result.purchaseCommitted!==false||result.operationalErpWritesEnabled!==false)
    throw fail('VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED');
   recordIds.push(recordId);
 }
 return Object.freeze({status:'PASS',persistedCount:recordIds.length,
   recordIds:Object.freeze(recordIds),externalDispatchExecuted:false,
   purchaseCommitted:false,operationalErpWritesEnabled:false,
   classification:'INTERNAL_DRAFT',sourceAuthority:'persist_vaos_internal_draft'});
}
