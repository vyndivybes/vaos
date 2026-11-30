import {VAOS_WORKFORCE_AGENT_IDS,VAOS_WORKFORCE_QUALIFICATION_FLOOR} from '../platform/runtime/vaos-eight-operating-model.mjs';
/** Founder-only workforce readiness diagnostic. LastVerifiedActivityAt from the
 * SQL projection is a persisted heartbeat timestamp, not proof that an AI
 * employee is running a job or has independently passed a live competence test.
 */
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const ID=/^[a-z][a-z0-9-]{0,63}$/;
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&
 /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(x);
const HOUR=60*60*1000;
export function assessWorkforceOperationalReadiness(employees=[],observedAt){
 if(!Array.isArray(employees)||employees.length>16||!iso(observedAt))
  throw Error('WORKFORCE_READINESS_INPUT_INVALID');
 const time=Date.parse(observedAt),seen=new Set(),observedIds=new Set();
 const mapped=employees.map(row=>{
  if(!isObject(row)||typeof row.id!=='string'||!ID.test(row.id)||seen.has(row.id))
   throw Error('WORKFORCE_READINESS_EMPLOYEE_INVALID');
  seen.add(row.id);
  const sourceObserved=row.sourceStatus!=='NOT_OBSERVED';
  if(sourceObserved)observedIds.add(row.id);
  const raw=row.lastVerifiedActivityAt;
  const valid=iso(raw),age=valid?time-Date.parse(raw):NaN;
  const future=valid&&age<0;
  const recent=sourceObserved&&valid&&!future&&age<=24*HOUR;
  const stale=sourceObserved&&valid&&!future&&age>24*HOUR;
  const auditVerified=sourceObserved&&row.audit?.status==='RECORDED_INDEPENDENT_REVIEWS'&&
   Array.isArray(row.audit.history)&&row.audit.history.length>0&&
   Number.isSafeInteger(row.audit.passed)&&row.audit.passed>0;
  const minimumRoleQualificationLevel=VAOS_WORKFORCE_AGENT_IDS.includes(row.id)?VAOS_WORKFORCE_QUALIFICATION_FLOOR[row.id]:null;
  const meetsRecordedRoleFloor=sourceObserved&&minimumRoleQualificationLevel!==null&&Number.isInteger(row.qualificationLevel)&&row.qualificationLevel>=minimumRoleQualificationLevel&&row.qualificationLevel<=4;
  const assessment=row.qualificationAssessment;
  const recordedAssessmentMeetsRoleFloor=meetsRecordedRoleFloor&&assessment?.status==='PASS'&&Number.isInteger(assessment.targetLevel)&&assessment.targetLevel>=minimumRoleQualificationLevel&&assessment.targetLevel<=4&&iso(assessment.assessedAt)&&Date.parse(assessment.assessedAt)<=time&&typeof assessment.assessedBy==='string'&&assessment.assessedBy.trim().length>0;
  const completeCurrentAuditScopeRecorded=auditVerified&&Array.isArray(row.audit.pages)&&row.audit.pages.length>0&&row.audit.pages.every(p=>p.status==='PASS'&&p.overdue===false&&iso(p.result?.reviewedAt)&&Date.parse(p.result.reviewedAt)<=time);
  return Object.freeze({
   id:row.id,
   sourceObserved,
   recordedAssessmentMeetsRoleFloor,
   completeCurrentAuditScopeRecorded,
   minimumRoleQualificationLevel,
   meetsRecordedRoleFloor,
   heartbeatStatus:recent?'RECENT_HEARTBEAT_RECORD_ONLY':stale?'STALE_HEARTBEAT_RECORD':'HEARTBEAT_MISSING_OR_INVALID',
   heartbeatAt:(recent||stale)?new Date(Date.parse(raw)).toISOString():null,
   futureHeartbeatInvalid:future,
   assessmentMarkedPass:sourceObserved&&row.qualificationAssessment?.status==='PASS',
   qualificationQ3Plus:sourceObserved&&Number.isInteger(row.qualificationLevel)&&row.qualificationLevel>=3&&row.qualificationLevel<=4,
   independentAuditVerified:auditVerified,
   runtimeVerified:false,
   operationallyCommissioned:false,
   productionWriteAuthorized:false
  });
 });
 const count=pred=>mapped.filter(pred).length;
 const missingEmployeeIds=VAOS_WORKFORCE_AGENT_IDS.filter(id=>!observedIds.has(id));
 const unexpectedEmployeeIds=[...seen].filter(id=>!VAOS_WORKFORCE_AGENT_IDS.includes(id)).sort();
 return Object.freeze({
  schemaVersion:'VAOS_WORKFORCE_OPERATIONAL_EVIDENCE_V1',
  status:'RUNTIME_AND_INDEPENDENT_AUDIT_HOLD',
  observedAt,
  employees:Object.freeze(mapped),
  registeredEmployees:observedIds.size,
  expectedEmployees:VAOS_WORKFORCE_AGENT_IDS.length,
  rosterCoverageStatus:missingEmployeeIds.length||unexpectedEmployeeIds.length?'ROSTER_MISMATCH':'COMPLETE_CANONICAL_ROSTER',
  missingEmployeeIds:Object.freeze(missingEmployeeIds),
  unexpectedEmployeeIds:Object.freeze(unexpectedEmployeeIds),
  employeesMeetingRecordedRoleFloor:count(e=>e.meetsRecordedRoleFloor),
  employeesWithRecordedAssessmentAtRoleFloor:count(e=>e.recordedAssessmentMeetsRoleFloor),
  employeesWithCompleteCurrentAuditScopeRecorded:count(e=>e.completeCurrentAuditScopeRecorded),
  recentHeartbeatRecords24h:count(e=>e.heartbeatStatus==='RECENT_HEARTBEAT_RECORD_ONLY'),
  staleHeartbeatRecords24h:count(e=>e.heartbeatStatus==='STALE_HEARTBEAT_RECORD'),
  missingOrInvalidHeartbeats:count(e=>e.heartbeatStatus==='HEARTBEAT_MISSING_OR_INVALID'),
  invalidFutureHeartbeats:count(e=>e.futureHeartbeatInvalid),
  assessmentsMarkedPass:count(e=>e.assessmentMarkedPass),
  atLeastQ3Recorded:count(e=>e.qualificationQ3Plus),
  independentlyAuditedEmployees:count(e=>e.independentAuditVerified),
  operationalRuntimeCertified:false,
  employeeCompetenceCertified:false,
  agentDispatchAuthorized:false,actionAuthorized:false,
  note:'Recorded PASS assessment, ACTIVE lifecycle and heartbeat timestamps do not establish verified runtime liveness, departmental audit completion, or unsupervised permission.'
 });
}
