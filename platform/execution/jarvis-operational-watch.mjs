/** Hourly bounded JARVIS production control audit; archives sanitized evidence only. */
import {createSupabaseControlStore} from '../persistence/supabase-store.mjs';
import {createAutomationFabricSupabaseStores} from '../persistence/automation-fabric-supabase-stores.mjs';
import {resolveDurableControlConfig} from '../../apps/web/lib/durable-control-provider.mjs';
import {buildJarvisOperationalWatch} from '../../intelligence/jarvis-operational-watch.mjs';
import {buildStartupInternalDraft,STARTUP_DRAFT_LATEST_KEY,startupDraftHistoryKey} from '../../intelligence/startup-internal-draft.mjs';
import {featureControl} from '../../apps/web/lib/feature-flags.mjs';

export const WATCH_LATEST_KEY='runtime/jarvis-autonomy-watch/latest.json';
export function watchHistoryKey(iso){
 const date=new Date(iso);
 if(!Number.isFinite(date.valueOf())||date.toISOString()!==iso||!iso.endsWith(':00:00.000Z'))
  throw Error('WATCH_HOUR_INVALID');
 return 'runtime/jarvis-autonomy-watch/history/'+iso.slice(0,13)+'Z.json';
}

export async function readJarvisOperationalInputs(env){
 const cfg=resolveDurableControlConfig(env);
 const store=createSupabaseControlStore(cfg);
 const providerStore=createAutomationFabricSupabaseStores(cfg).providerState;
 const [snapshot,infisical,windmill]=await Promise.allSettled([
  store.snapshot(),providerStore.load('infisical'),providerStore.load('windmill')
 ]);
 if(snapshot.status!=='fulfilled')throw Error('WATCH_WORKFORCE_SOURCE_UNAVAILABLE');
 return {snapshot:snapshot.value,providers:{
  infisical:infisical.status==='fulfilled'?infisical.value:null,
  windmill:windmill.status==='fulfilled'?windmill.value:null
 }};
}
export async function runHourlyJarvisWatch({
 env,cron,scheduledTime,control=()=>featureControl(env,'VAOS_OPERATIONAL_WATCH_CONTROL'),
 bucket=env?.VAOS_ARTIFACTS,readInputs=()=>readJarvisOperationalInputs(env)
}={}){
 if(cron!=='0 * * * *')return {status:'SKIP'};
 if(control()!=='hourly-evidence-v1')return {status:'DISABLED'};
 if(typeof bucket?.get!=='function'||typeof bucket?.put!=='function')
  return {status:'HOLD',reason:'WATCH_ARCHIVE_UNAVAILABLE'};
 try{
  if(!Number.isFinite(scheduledTime))throw Error('WATCH_SCHEDULED_TIME_INVALID');
  const date=new Date(scheduledTime);date.setUTCMinutes(0,0,0);
  const observedAt=date.toISOString();
  const history=watchHistoryKey(observedAt);
  const old=await bucket.get(WATCH_LATEST_KEY);
  if(old){
   const record=JSON.parse(await old.text());
   if(record?.schemaVersion!=='VAOS_JARVIS_OPERATIONAL_WATCH_V1'
      ||typeof record.observedAt!=='string'||!Number.isFinite(Date.parse(record.observedAt))
      ||record.productionWriteAuthorized!==false||record.fullyAutonomous!==false)
    throw Error('WATCH_ARCHIVE_INVALID');
   if(record.observedAt>=observedAt)return {status:'ALREADY_ARCHIVED',observedAt};
  }
  const sources=await readInputs();
  if(control()!=='hourly-evidence-v1')return {status:'HOLD',reason:'WATCH_STOPPED'};
  const report=buildJarvisOperationalWatch({...sources,observedAt});
  const bytes=JSON.stringify(report);
  if(bytes.length>16000)throw Error('WATCH_REPORT_OVERSIZE');
  // Persist immutable hourly internal drafts before publishing the report.
  // This is not an authorization to commit any production business record.
  const draft=buildStartupInternalDraft(report);
  const draftBytes=JSON.stringify(draft);
  if(draftBytes.length>16000)throw Error('STARTUP_DRAFT_OVERSIZE');
  const draftHistory=startupDraftHistoryKey(observedAt);
  // Check both immutable histories before any write or pointer publication.
  // A partial retry must match the exact deterministic evidence bytes.
  const [existingDraft,previous]=await Promise.all([bucket.get(draftHistory),bucket.get(history)]);
  if(existingDraft&&await existingDraft.text()!==draftBytes)throw Error('STARTUP_DRAFT_HISTORY_CONFLICT');
  if(previous&&await previous.text()!==bytes)throw Error('WATCH_HISTORY_CONFLICT');
  if(control()!=='hourly-evidence-v1')return {status:'HOLD',reason:'WATCH_STOPPED'};
  if(!existingDraft)await bucket.put(draftHistory,draftBytes,{httpMetadata:{contentType:'application/json'}});
  if(!previous)await bucket.put(history,bytes,{httpMetadata:{contentType:'application/json'}});
  // Read durable evidence back before publishing pointers. Do not advertise
  // partially recorded or mismatched evidence as the latest operational state.
  const [storedDraft,storedWatch]=await Promise.all([bucket.get(draftHistory),bucket.get(history)]);
  if(!storedDraft||!storedWatch||await storedDraft.text()!==draftBytes||await storedWatch.text()!==bytes)
   throw Error('WATCH_HISTORY_READBACK_MISMATCH');
  if(control()!=='hourly-evidence-v1')return {status:'HOLD',reason:'WATCH_STOPPED'};
  await bucket.put(STARTUP_DRAFT_LATEST_KEY,draftBytes,{httpMetadata:{contentType:'application/json'}});
  await bucket.put(WATCH_LATEST_KEY,bytes,{httpMetadata:{contentType:'application/json'}});
  return {status:'ARCHIVED',observedAt,registeredEmployees:report.employeeCount,
   holds:report.holds.length,providers:report.providers.map(x=>({providerId:x.providerId,status:x.status})),
   startupDraftPersisted:true,externalDispatchExecuted:false,productionWriteAuthorized:false};
 }catch{
  return {status:'HOLD',reason:'WATCH_SOURCE_OR_ARCHIVE_UNVERIFIED'};
 }
}
