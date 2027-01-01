/** Bounded operational truth report from persisted VAOS state. No business action dispatch. */
import {VAOS_WORKFORCE_AGENT_IDS,VAOS_WORKFORCE_QUALIFICATION_FLOOR} from '../platform/runtime/vaos-eight-operating-model.mjs';
import {VYNDI_BRIDGE_ROUTES} from '../packages/contracts/vyndi-write-bridge.mjs';
import {buildStartupSupportBrief} from './startup-support-brief.mjs';

const HOUR=3600000;
const validTime=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(value)
 &&Number.isFinite(Date.parse(value));
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const unique=arr=>new Set(arr).size===arr.length;
function providerEvidence(providerId,raw,now){
 const state=object(raw?.state)&&raw?.providerId===undefined?raw.state:raw;
 const enabled=state?.enabled===true;
 const q=state?.qualification;
 const expires=q?.validUntil;
 const expiryValid=validTime(expires);
 const expiryInFuture=expiryValid&&Date.parse(expires)>now;
 const qualified=q?.state==='qualified'&&expiryInFuture;
 const health=state?.health,healthTime=health?.checkedAt;
 const freshHealth=validTime(healthTime)&&Date.parse(healthTime)<=now
  &&now-Date.parse(healthTime)<= (providerId==='infisical'?70:10)*60000;
 const healthy=health?.status==='healthy'&&freshHealth;
 let status='UNAVAILABLE';
 if(object(state)){
  if(!enabled)status='DISABLED';
  else if(expiryValid&&!expiryInFuture)status='EXPIRED';
  else if(!qualified)status='QUALIFICATION_UNVERIFIED';
  else if(!healthy)status='HEALTH_UNVERIFIED';
  else status='QUALIFIED_HEALTHY_RECORD';
 }
 return {providerId,status,enabledRecord:enabled,
  qualifiedRecord:qualified,healthRecordHealthy:healthy,
  validUntil:expiryValid?new Date(Date.parse(expires)).toISOString():null,
  externalDispatchVerified:false,productionBusinessWritesAuthorized:false};
}

export function buildJarvisOperationalWatch({snapshot,providers={},observedAt}={}){
 if(!validTime(observedAt))throw Error('WATCH_TIME_INVALID');
 const now=Date.parse(observedAt);
 const workforce=snapshot?.workforce;
 const digitalEmployees=workforce?.digitalEmployees||snapshot?.digitalEmployees;
 const responsibilityContracts=workforce?.responsibilityContracts||snapshot?.responsibilityContracts;
 if(!Array.isArray(digitalEmployees)||digitalEmployees.length!==16
  ||!unique(digitalEmployees.map(x=>x?.id))
  ||VAOS_WORKFORCE_AGENT_IDS.some(id=>!digitalEmployees.some(e=>e?.id===id))
  ||!Array.isArray(responsibilityContracts))throw Error('WATCH_WORKFORCE_INCOMPLETE');
 const contracts=new Map(responsibilityContracts.map(c=>[c.id,c]));
 const agents=VAOS_WORKFORCE_AGENT_IDS.map(id=>{
  const e=digitalEmployees.find(x=>x.id===id);
  const contract=contracts.get(e.responsibilityContractId);
  const raw=e.heartbeatAt||e.heartbeat_at||null;
  const recorded=validTime(raw),age=recorded?now-Date.parse(raw):NaN;
  const heartbeatEvidence=recorded&&age>=0&&age<=24*HOUR?'RECENT_RECORDED':
    recorded&&age>24*HOUR?'STALE_RECORDED':'MISSING_OR_INVALID';
  const qualificationLevel=Number.isInteger(e.qualificationLevel)?e.qualificationLevel:null;
  const qualificationRecorded=qualificationLevel!==null
    &&qualificationLevel>=VAOS_WORKFORCE_QUALIFICATION_FLOOR[id];
  const activeRecord=e.status==='ACTIVE';
  return {id,lifecycle:e.status||'UNKNOWN',qualificationLevel,
   qualificationRecorded,heartbeatEvidence,
   contractRecorded:Boolean(contract),
   autonomousActionDeclarations:Array.isArray(contract?.autonomousActions)?contract.autonomousActions.length:0,
   approvalRequiredActionDeclarations:Array.isArray(contract?.approvalRequiredActions)?contract.approvalRequiredActions.length:0,
   runtimeVerified:false,independentlyQualifiedForUnrestrictedWrites:false};
 });
 const readReady=VYNDI_BRIDGE_ROUTES.filter(r=>r.effectClass==='read'&&r.state==='READ_READY').length;
 const writePrepared=VYNDI_BRIDGE_ROUTES.filter(r=>r.effectClass==='mutation'&&r.state==='WRITE_PREPARED').length;
 const productionWriteRoutesEnabled=VYNDI_BRIDGE_ROUTES.filter(r=>r.effectClass==='mutation'&&r.executionEnabled===true).length;
 const providerSummaries=['infisical','windmill'].map(id=>providerEvidence(id,providers?.[id],now));
 const holds=['UNQUALIFIED_PRODUCTION_WRITE_EXECUTORS','SOURCE_AUTHORITY_NOT_INDEPENDENTLY_VERIFIED',
  'AGENT_RUNTIME_LIVENESS_NOT_CERTIFIED'];
 if(agents.some(x=>!x.qualificationRecorded||!x.activeRecord||!x.contractRecorded))holds.push('WORKFORCE_RECORD_HOLD');
 if(agents.some(x=>x.heartbeatEvidence!=='RECENT_RECORDED'))holds.push('HEARTBEAT_EVIDENCE_STALE');
 if(providerSummaries.some(x=>x.status!=='QUALIFIED_HEALTHY_RECORD'))holds.push('PROVIDER_QUALIFICATION_HOLD');
 const canonicalWriteReady=VYNDI_BRIDGE_ROUTES.filter(r=>r.effectClass==='mutation'&&r.executionEnabled===true&&r.actionType==='PEOPLE.CHANGE_EMPLOYEE_MASTER'&&r.state==='WRITE_READY').length;
 // IT21 adds COPILOT.QUERY_VIBPE (read-only) -> 16 reads; write surface unchanged (14 prepared + 1 enabled).
 if(readReady!==16||writePrepared!==14||productionWriteRoutesEnabled!==1||canonicalWriteReady!==1)holds.push('BRIDGE_CONTRACT_DRIFT');
 return {
  schemaVersion:'VAOS_JARVIS_OPERATIONAL_WATCH_V1',
  status:'OPERATING_WITH_HOLDS',observedAt:new Date(now).toISOString(),
  employeeCount:agents.length,agents,
  recentRecordedHeartbeats:agents.filter(x=>x.heartbeatEvidence==='RECENT_RECORDED').length,
  bridge:{routeCount:VYNDI_BRIDGE_ROUTES.length,readReady,writePrepared,productionWriteRoutesEnabled},
  providers:providerSummaries,holds,
  startupSupport:buildStartupSupportBrief({holds,agents,observedAt}),
  autonomousReadMonitoring:'ENABLED_IN_CONTRACT',
  operationalRuntimeCertified:false,productionWriteAuthorized:false,fullyAutonomous:false,
  evidenceType:'PERSISTED_CONTROL_RECORDS_NOT_EXECUTION_CERTIFICATION',
  note:'Live persisted VAOS roster and provider-control records; heartbeat and qualification labels are not proof of live agent cognition or business executor readiness.'
 };
}
