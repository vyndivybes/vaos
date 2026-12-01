// Failure records are diagnostics, never authority to release a fence.
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const SHA=/^[a-f0-9]{40}$/;
const PROVIDERS=new Set(['cloudflare-workers-ai','cloudflare-workers-ai-vision','cloudflare-aura','cloudflare-workers-document','cloudflare-workers-ai-translation','google-gemini','none']);
const OPERATIONS=new Set(['generation','vision','speech','document-conversion','translation']);
const STATES=new Set(['NONE','ACQUIRE_UNKNOWN','DENIED','ACQUIRED','RELEASED']);
const OUTCOMES=new Set(['NOT_DISPATCHED','CONFIRMED_NO_EFFECT','UNKNOWN']);
const CODES=new Set(['AI_FENCE_REQUIRED','AI_FENCE_BUSY','AI_FENCE_UNAVAILABLE','AI_FENCE_RELEASE_UNVERIFIED','AI_FENCE_OUTCOME_UNRESOLVED','AI_TELEMETRY_UNAVAILABLE','AI_TELEMETRY_UNVERIFIED','NO_AUTHORIZED_PROVIDER','PROVIDER_UNAUTHORIZED','ZERO_COST_UNVERIFIED','ZERO_COST_EVIDENCE_INVALID','PAID_FALLBACK_BLOCKED','PAID_USAGE_REJECTED','QUOTA_EXHAUSTED','QUOTA_UNAVAILABLE','QUOTA_CLAIM_INVALID','GATEWAY_TIMEOUT','GATEWAY_ABORTED','GATEWAY_CANCELLED_CONFIRMED','GATEWAY_CONCURRENCY_LIMIT','PROVIDER_CANCELLATION_UNSUPPORTED','PROVIDER_OUTCOME_UNKNOWN','PROVIDER_RESULT_INVALID','PROVIDER_UNAVAILABLE','PROVIDER_REJECTED','PROVIDER_FAILURE']);
export async function recordAiFailureDiagnostic({bucket,version,event}={}){
 const a=event?.attributes;
 if(a?.['vaos.ai.status']!=='failed'||a?.['vaos.ai.cost.evidence_class']!=='live')return null;
 if(!UUID.test(version?.id??'')||!SHA.test(version?.tag??'')||!UUID.test(event?.eventId??'')||typeof bucket?.put!=='function'||typeof bucket?.get!=='function'||!PROVIDERS.has(a['vaos.ai.provider'])||!OPERATIONS.has(a['gen_ai.operation.name'])||typeof event.occurredAt!=='string'||!Number.isFinite(Date.parse(event.occurredAt)))throw Error('AI_FAILURE_DIAGNOSTIC_INVALID');
 const record=Object.freeze({schemaVersion:'vaos.ai.failure-diagnostic.v1',eventId:event.eventId,versionId:version.id,sourceSha:version.tag,occurredAt:new Date(event.occurredAt).toISOString(),provider:a['vaos.ai.provider'],operation:a['gen_ai.operation.name'],status:'failed',evidenceClass:'live',errorCode:CODES.has(a['error.type'])?a['error.type']:'UNCLASSIFIED',causeCode:CODES.has(a['vaos.ai.fence.cause'])?a['vaos.ai.fence.cause']:null,fenceState:STATES.has(a['vaos.ai.fence.state'])?a['vaos.ai.fence.state']:'UNKNOWN',providerOutcome:OUTCOMES.has(a['vaos.ai.provider.outcome'])?a['vaos.ai.provider.outcome']:'UNKNOWN'});
 const key='qualification/ai-execution/v1/'+version.id+'/'+event.eventId+'.json';
 const body=JSON.stringify(record);
 await bucket.put(key,body,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
 const persisted=await bucket.get(key);
 if(!persisted||persisted.size!==new TextEncoder().encode(body).length||typeof persisted.text!=='function'){
  if(persisted)throw Error('AI_FAILURE_DIAGNOSTIC_CONFLICT');
  throw Error('AI_FAILURE_DIAGNOSTIC_UNVERIFIED');
 }
 if(await persisted.text()!==body)throw Error('AI_FAILURE_DIAGNOSTIC_CONFLICT');
 return record;
}
