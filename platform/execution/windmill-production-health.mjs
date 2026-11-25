import {createGovernedHttpTransport} from './governed-http-transport.mjs';
import {featureControl} from '../../apps/web/lib/feature-flags.mjs';
import {resolveDurableControlConfig} from '../../apps/web/lib/durable-control-provider.mjs';
import {createAutomationFabricSupabaseStores} from '../persistence/automation-fabric-supabase-stores.mjs';

// Immutable source job from successful main CI, then separately verified by
// independent GET-only verifier (runs 45067331479 and 45067824380).
export const WINDMILL_HEALTH_CANARY_JOB_ID='01a204f9-299e-2ba0-f1c1-628f7591fc16';
const SCRIPT='f/vaos/qualification_ping';
const URL='https://app.windmill.dev/api/w/vaos/jobs_u/get/'+WINDMILL_HEALTH_CANARY_JOB_ID;
const failure=reason=>({status:'HOLD',reason,productionActivation:false});
const validSecret=v=>typeof v==='string'&&v.length>=8;

export async function runWindmillProviderHealth({
 env,providerStore,
 fetchImpl=fetch,now=()=>new Date(),scheduledTime,
 control=()=>featureControl(env,'VAOS_WINDMILL_HEALTH_CONTROL')
}={}){
 if(control()!=='founder-windmill-health-v1')return {status:'DISABLED',productionActivation:false};
 if(!env || !Number.isFinite(scheduledTime))return failure('WINDMILL_PRODUCTION_CONFIG_HOLD');
 const configurationProblems=[
   ...(!validSecret(env.WINDMILL_DISPATCH_TOKEN)?['DISPATCH_CREDENTIAL_MISSING']:[]),
   ...(!validSecret(env.WINDMILL_VERIFY_TOKEN)?['VERIFY_CREDENTIAL_MISSING']:[]),
   ...(validSecret(env.WINDMILL_DISPATCH_TOKEN)&&env.WINDMILL_DISPATCH_TOKEN===env.WINDMILL_VERIFY_TOKEN?['CREDENTIALS_NOT_DISTINCT']:[]),
   ...(env.WINDMILL_SCOPED_ENABLED!=='owner-approved-20261010'?['OWNER_SCOPE_DISABLED']:[]),
   ...(env.WINDMILL_ADMISSION_ENABLED!=='true'?['ADMISSION_DISABLED']:[]),
   ...(env.WINDMILL_KILL_SWITCH!=='false'?['KILL_SWITCH_NOT_OPEN']:[]),
   ...(env.WINDMILL_BASE_URL!=='https://app.windmill.dev'||env.WINDMILL_WORKSPACE!=='vaos'?['PROVIDER_ENDPOINT_INVALID']:[]),
 ];
 if(configurationProblems.length)return {...failure('WINDMILL_PRODUCTION_CONFIG_HOLD'),configurationProblems};
 const checked=now();
 if(!(checked instanceof Date)||!Number.isFinite(checked.getTime()) ||
     Math.abs(checked.getTime()-scheduledTime)>300000)
   return failure('WINDMILL_HEALTH_CLOCK_UNVERIFIED');
 let stage='WINDMILL_PROVIDER_STATE_LOAD_FAILED';
 try{
   let store=providerStore;
   if(!store){
     const cfg=resolveDurableControlConfig(env);
     store=createAutomationFabricSupabaseStores({
       url:cfg.url,serverSecret:cfg.serverSecret
     }).providerState;
   }
   if(typeof store?.load!=='function'||typeof store?.save!=='function')
     return failure('WINDMILL_PROVIDER_STATE_PORT_MISSING');
   const state=await store.load('windmill');
   if(state?.providerId!=='windmill' ||
     state.qualification?.state!=='qualified' ||
     !state.qualification.qualifiedCapabilities?.includes('code.execute') ||
     !Number.isFinite(Date.parse(state.qualification.validUntil)) ||
     Date.parse(state.qualification.validUntil)<=checked.getTime() ||
     typeof state.enabled!=='boolean' ||
     state.capabilityEnabled?.['code.execute']!==state.enabled)
     return failure('WINDMILL_PROVIDER_QUALIFICATION_NOT_ELIGIBLE');

   const ns=env.WINDMILL_ADMISSION;
   if(typeof ns?.getByName!=='function')
     return failure('WINDMILL_DURABLE_ADMISSION_UNAVAILABLE');
   stage='WINDMILL_DURABLE_ADMISSION_RPC_FAILED';
   const snapshot=await ns.getByName('vaos-windmill-global-v1').status();
   if(snapshot?.schemaVersion!=='vaos.windmill.durable-admission.v1' ||
      snapshot.maxConcurrentRuns!==1 || snapshot.queuedRuns!==0 ||
      snapshot.productionActivation!==false || snapshot.active!==null)
     return failure('WINDMILL_DURABLE_ADMISSION_NOT_EMPTY');

   stage='WINDMILL_INDEPENDENT_PROVIDER_REQUEST_FAILED';
   const transport=createGovernedHttpTransport({
     allowedOrigins:['https://app.windmill.dev'],fetchImpl,maxResponseBytes:8192,
   });
   let remote;
   try{
     remote=await transport.request({
       url:URL,method:'GET',
       headers:{Authorization:'Bearer '+env.WINDMILL_VERIFY_TOKEN,Accept:'application/json'},
       timeoutMs:10000,allowedResponseTypes:['application/json'],
     });
   }catch(error){
     if(error?.code==='GOV_HTTP_REDIRECT_BLOCKED')return failure('WINDMILL_INDEPENDENT_PROVIDER_REDIRECT_BLOCKED');
     if(error?.code==='GOV_HTTP_TIMEOUT')return failure('WINDMILL_INDEPENDENT_PROVIDER_TIMEOUT');
     if(['GOV_HTTP_RESPONSE_INVALID_JSON','GOV_HTTP_CONTENT_TYPE_REJECTED','GOV_HTTP_RESPONSE_TOO_LARGE'].includes(error?.code))
       return failure('WINDMILL_INDEPENDENT_PROVIDER_RECEIPT_INVALID');
     throw error;
   }
   if(remote.status===401||remote.status===403)
     return failure('WINDMILL_INDEPENDENT_PROVIDER_READBACK_FORBIDDEN');
   if(remote.status!==200)return failure('WINDMILL_INDEPENDENT_PROVIDER_READBACK_FAILED');
   const value=remote.body;
   if(value?.id!==WINDMILL_HEALTH_CANARY_JOB_ID ||
     value.script_path!==SCRIPT || value.success!==true || value.canceled===true)
     return failure('WINDMILL_INDEPENDENT_PROVIDER_RECEIPT_INVALID');

   const ref='cloudflare:vaos:windmill:cron:'+scheduledTime;
   const next={...state,health:{status:'healthy',checkedAt:checked.toISOString(),evidenceRef:ref}};
   stage='WINDMILL_HEALTH_PERSISTENCE_UNVERIFIED';
   const saved=await store.save(next);
   if(saved?.providerId!=='windmill' ||
      saved.enabled!==state.enabled ||
      saved.capabilityEnabled?.['code.execute']!==state.capabilityEnabled['code.execute'] ||
      saved.health?.status!=='healthy' ||
      saved.health.evidenceRef!==ref)
     return failure('WINDMILL_HEALTH_PERSISTENCE_UNVERIFIED');
   return Object.freeze({
     status:'HEALTHY_RECORDED',providerId:'windmill',
     evidenceRef:ref,checkedAt:checked.toISOString(),
     productionActivation:false,businessWritesAllowed:false,
     approvedScript:SCRIPT,providerEnabled:saved.enabled,
   });
 }catch{
   // Never log provider bodies, tokens, credentials or raw exceptions.
   return failure(stage);
 }
}
