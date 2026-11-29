import {createSupabaseControlStore} from '../persistence/supabase-store.mjs';
import {resolveDurableControlConfig} from '../../apps/web/lib/durable-control-provider.mjs';
import {featureControl} from '../../apps/web/lib/feature-flags.mjs';
import {startupDraftHistoryKey} from '../../intelligence/startup-internal-draft.mjs';
import {syncVyndiInternalDrafts} from './vyndi-internal-draft-sync.mjs';

export const STARTUP_DRAFT_SYNC_LATEST_KEY='runtime/startup-internal/sync/latest.json';
const syncHistoryKey=iso=>'runtime/startup-internal/sync/'+iso.slice(0,13)+'Z.json';

/** Exactly one hourly reconciled internal-draft sync, never a blind retry. */
export async function runHourlyVyndiInternalDraftSync({
 env,cron,scheduledTime,
 control=()=>featureControl(env,'VAOS_STARTUP_DRAFT_SYNC_CONTROL'),
 bucket=env?.VAOS_ARTIFACTS,
 signer=()=>createSupabaseControlStore(resolveDurableControlConfig(env)),
 serviceBinding=env?.VYNDI,
 sync=syncVyndiInternalDrafts,
}={}){
 if(cron!=='0 * * * *')return{status:'SKIP'};
 if(control()!=='founder-signed-internal-v1')return{status:'DISABLED'};
 if(!Number.isFinite(scheduledTime)||!bucket||typeof bucket.get!=='function'
   ||typeof bucket.put!=='function'||!serviceBinding||typeof serviceBinding.fetch!=='function')
  return{status:'HOLD',reason:'INTERNAL_SYNC_BINDING_MISSING'};
 const date=new Date(scheduledTime);date.setUTCMinutes(0,0,0);
 const observedAt=date.toISOString();
 const historyKey=syncHistoryKey(observedAt);
 let failureStage='HISTORY_READ';
 try{
   const previous=await bucket.get(historyKey);
   if(previous){
     const prior=JSON.parse(await previous.text());
     if(prior?.status==='PASS'&&prior.observedAt===observedAt&&
        prior.persistedCount===6&&prior.externalDispatchExecuted===false)
       return{status:'ALREADY_SYNCED',observedAt};
     return{status:'HOLD',reason:'INTERNAL_SYNC_PRIOR_AMBIGUOUS_OUTCOME'};
   }
   failureStage='DRAFT_READ';
   const obj=await bucket.get(startupDraftHistoryKey(observedAt));
   if(!obj)throw Error('INTERNAL_SYNC_DRAFT_SOURCE_MISSING');
   const draft=JSON.parse(await obj.text());
   if(draft?.generatedAt!==observedAt)throw Error('INTERNAL_SYNC_DRAFT_HOUR_MISMATCH');
   if(control()!=='founder-signed-internal-v1')throw Error('INTERNAL_SYNC_REVOKED');
   failureStage='SIGNER_SETUP';
   const signingPort=signer();
   failureStage='ADMISSION';
   // Conditional creation is the durable fence; a crash or ambiguous remote
   // outcome must not permit another same-hour dispatch.
   const admission=await bucket.put(historyKey,JSON.stringify({
     schemaVersion:'VAOS_VYNDI_INTERNAL_DRAFT_SYNC_V1',status:'HOLD',observedAt,
     reason:'INTERNAL_SYNC_ATTEMPT_ADMITTED',externalDispatchExecuted:false,purchaseCommitted:false,
   }),{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
   if(admission===null)return{status:'HOLD',reason:'INTERNAL_SYNC_PRIOR_AMBIGUOUS_OUTCOME'};
   if(control()!=='founder-signed-internal-v1')throw Error('INTERNAL_SYNC_REVOKED');
   failureStage='CANONICAL_SYNC';
   const result=await sync({draft,signer:signingPort,serviceBinding});
   failureStage='RECEIPT_VALIDATION';
   if(result.status!=='PASS'||result.persistedCount!==6||
      result.externalDispatchExecuted!==false||result.purchaseCommitted!==false||
      result.operationalErpWritesEnabled!==false)
      throw Error('INTERNAL_SYNC_PROOF_INVALID');
   const receipt=Object.freeze({
     schemaVersion:'VAOS_VYNDI_INTERNAL_DRAFT_SYNC_V1',
     status:'PASS',observedAt,
     persistedCount:6,classification:'INTERNAL_DRAFT',
     recordIds:result.recordIds,
     externalDispatchExecuted:false,purchaseCommitted:false,
     operationalErpWritesEnabled:false,authority:'signed-vyndi-internal-draft-v1',
   });
   const bytes=JSON.stringify(receipt);
   failureStage='HISTORY_ARCHIVE';
   await bucket.put(historyKey,bytes,{httpMetadata:{contentType:'application/json'}});
   failureStage='LATEST_ARCHIVE';
   await bucket.put(STARTUP_DRAFT_SYNC_LATEST_KEY,bytes,{httpMetadata:{contentType:'application/json'}});
   return {status:'PASS',observedAt,persistedCount:6,
     externalDispatchExecuted:false,productionErpWritesEnabled:false};
 }catch(error){
   const upstreamHttpStatus=failureStage==='CANONICAL_SYNC'&&error?.code==='VYNDI_INTERNAL_DRAFT_SOURCE_UNVERIFIED'&&Number.isInteger(error.httpStatus)&&error.httpStatus>=400&&error.httpStatus<=599?error.httpStatus:undefined;
   // No blind replay after uncertain remote effects. Investigate source and
   // canonical VYNDI readback first; never claim persisted evidence on error.
   const safe={schemaVersion:'VAOS_VYNDI_INTERNAL_DRAFT_SYNC_V1',
     status:'HOLD',observedAt,reason:'INTERNAL_SYNC_NOT_INDEPENDENTLY_VERIFIED',failureStage,
     ...(upstreamHttpStatus===undefined?{}:{upstreamHttpStatus}),
     externalDispatchExecuted:false,purchaseCommitted:false};
   try{await bucket.put(STARTUP_DRAFT_SYNC_LATEST_KEY,JSON.stringify(safe),
     {httpMetadata:{contentType:'application/json'}})}catch{}
   return{status:'HOLD',reason:'INTERNAL_SYNC_NOT_INDEPENDENTLY_VERIFIED'};
 }
}
