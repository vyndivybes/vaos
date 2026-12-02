import test from 'node:test';
import assert from 'node:assert/strict';
import {VAOS_WORKFORCE_AGENT_IDS} from '../platform/runtime/vaos-eight-operating-model.mjs';
import {buildWorkforceAnalytics} from './workforce-analytics.mjs';
import {startupBatch,createPrelaunchDraft} from './prelaunch-workforce.mjs';
import {evaluateTrainingRecord} from '../platform/qualification/workforce-role-training.mjs';
import {capaRetests} from './workforce-evidence.mjs';
import {assessWorkforceOperationalReadiness} from './workforce-operational-readiness.mjs';

const asOf='2026-10-13T12:00:00.000Z';
const row=(id,stamp,q=3,status='PASS')=>({
 id,qualificationLevel:q,qualificationAssessment:{status},
 lastVerifiedActivityAt:stamp,
 lifecycle:'ACTIVE',audit:{status:'UNVERIFIED_NO_REVIEW_LEDGER',passed:null}
});
test('a recorded heartbeat never certifies operational runtime or agent action',()=>{
 const x=assessWorkforceOperationalReadiness([
  row('production','2026-10-13T11:00:00.000Z'),
  row('qa','2026-10-11T08:00:00.000Z'),
  row('project',null,2)
 ],asOf);
 assert.equal(x.recentHeartbeatRecords24h,1);
 assert.equal(x.staleHeartbeatRecords24h,1);
 assert.equal(x.missingOrInvalidHeartbeats,1);
 assert.equal(x.assessmentsMarkedPass,3);
 assert.equal(x.atLeastQ3Recorded,2);
 assert.equal(x.operationalRuntimeCertified,false);
 assert.equal(x.agentDispatchAuthorized,false);
 assert.equal(x.employees[0].heartbeatStatus,'RECENT_HEARTBEAT_RECORD_ONLY');
 assert.equal(x.employees[1].heartbeatStatus,'STALE_HEARTBEAT_RECORD');
 assert.equal(x.employees[2].heartbeatStatus,'HEARTBEAT_MISSING_OR_INVALID');
 assert.equal(x.employees[0].runtimeVerified,false);
 assert.equal(x.employees[0].independentAuditVerified,false);
});
test('future timestamps fail closed rather than seeming recent',()=>{
 const x=assessWorkforceOperationalReadiness([row('security','2026-10-14T00:00:00.000Z',4)],asOf);
 assert.equal(x.recentHeartbeatRecords24h,0);
 assert.equal(x.invalidFutureHeartbeats,1);
 assert.equal(x.employees[0].heartbeatStatus,'HEARTBEAT_MISSING_OR_INVALID');
 assert.equal(x.operationalRuntimeCertified,false);
});
test('assessment pass and lifecycle ACTIVE do not constitute independent audit',()=>{
 const x=assessWorkforceOperationalReadiness([
  row('engineering-configuration','2026-10-13T10:00:00.000Z',4)
 ],asOf);
 assert.equal(x.assessmentsMarkedPass,1);
 assert.equal(x.independentlyAuditedEmployees,0);
 assert.equal(x.employees[0].independentAuditVerified,false);
 assert.equal(x.employees[0].productionWriteAuthorized,false);
});
test('reject duplicate employees or time and invalid coverage',()=>{
 assert.throws(()=>assessWorkforceOperationalReadiness([row('qa',null),row('qa',null)],asOf));
 assert.throws(()=>assessWorkforceOperationalReadiness([], 'not a time'));
 assert.throws(()=>assessWorkforceOperationalReadiness(Array(17).fill(row('qa',null)),asOf));
});

test('complete canonical roster is distinguished from a count of sixteen',()=>{
 const x=assessWorkforceOperationalReadiness(VAOS_WORKFORCE_AGENT_IDS.map(id=>row(id,null)),asOf);
 assert.equal(x.rosterCoverageStatus,'COMPLETE_CANONICAL_ROSTER');
 assert.equal(x.expectedEmployees,16);
 assert.deepEqual(x.missingEmployeeIds,[]);
 assert.deepEqual(x.unexpectedEmployeeIds,[]);
 assert.equal(x.operationalRuntimeCertified,false);
});
test('unknown identity cannot substitute for a missing canonical employee',()=>{
 const ids=VAOS_WORKFORCE_AGENT_IDS.filter(id=>id!=='finance').concat('unknown-role');
 const x=assessWorkforceOperationalReadiness(ids.map(id=>row(id,null,4)),asOf);
 assert.equal(x.registeredEmployees,16);
 assert.equal(x.rosterCoverageStatus,'ROSTER_MISMATCH');
 assert.deepEqual(x.missingEmployeeIds,['finance']);
 assert.deepEqual(x.unexpectedEmployeeIds,['unknown-role']);
 assert.equal(x.employees.find(e=>e.id==='unknown-role').meetsRecordedRoleFloor,false);
 assert.equal(x.agentDispatchAuthorized,false);
});
test('role-specific recorded floor is not equivalent to a universal Q3 threshold',()=>{
 const x=assessWorkforceOperationalReadiness([row('project',null,2),row('security',null,3),row('qa',null,3)],asOf);
 assert.equal(x.rosterCoverageStatus,'ROSTER_MISMATCH');
 assert.equal(x.employees[0].minimumRoleQualificationLevel,2);
 assert.equal(x.employees[0].meetsRecordedRoleFloor,true);
 assert.equal(x.employees[1].minimumRoleQualificationLevel,4);
 assert.equal(x.employees[1].meetsRecordedRoleFloor,false);
 assert.equal(x.employeesMeetingRecordedRoleFloor,2);
 assert.equal(x.employeeCompetenceCertified,false);
});

test('C1: unobserved display placeholders do not establish a complete roster',()=>{
 const x=assessWorkforceOperationalReadiness(VAOS_WORKFORCE_AGENT_IDS.map(id=>({...row(id,null),sourceStatus:id==='qa'?'RECORDED':'NOT_OBSERVED'})),asOf);
 assert.equal(x.registeredEmployees,1);
 assert.equal(x.missingEmployeeIds.length,15);
 assert.equal(x.rosterCoverageStatus,'ROSTER_MISMATCH');
 assert.equal(x.assessmentsMarkedPass,1);
});
test('C2: recorded assessment must satisfy the role floor, chronology and assessor identity',()=>{
 const base={...row('security',null,4),qualificationAssessment:{status:'PASS',targetLevel:3,assessedAt:asOf,assessedBy:'reviewer'}};
 for(const patch of [{targetLevel:3},{targetLevel:4,assessedBy:' '},{targetLevel:4,assessedAt:'2030-01-01T00:00:00Z'}]){
  assert.equal(assessWorkforceOperationalReadiness([{...base,qualificationAssessment:{...base.qualificationAssessment,...patch}}],asOf).employees[0].recordedAssessmentMeetsRoleFloor,false);
 }
 const x=assessWorkforceOperationalReadiness([{...base,qualificationAssessment:{...base.qualificationAssessment,targetLevel:4}}],asOf);
 assert.equal(x.employeesWithRecordedAssessmentAtRoleFloor,1);
 assert.equal(x.employeeCompetenceCertified,false);
});
test('C3: blank engineering configuration revisions are missing knowledge evidence',()=>{
 const input={id:'TRAINING-CONFIG',synthetic:true,expectedRevision:' ',observedRevision:' ',effectivityApproved:true};
 const x=evaluateTrainingRecord('engineering-configuration',input,{environment:'LOCAL_ISOLATED_SYNTHETIC',observedAt:asOf});
 assert.deepEqual(x.findings,['BOM_REVISION_MISSING']);
 assert.equal(x.qualificationGranted,false);
});
test('C4: invalid Q5 and restricted employee cannot enter startup preparation',()=>{
 const snapshot={workforce:{digitalEmployees:VAOS_WORKFORCE_AGENT_IDS.map(id=>({id,status:id==='qa'?'RESTRICTED':'ACTIVE',qualificationLevel:id==='finance'?5:4}))}};
 const drafts=startupBatch({snapshot,objective:'Prepare company startup'});
 assert.equal(drafts.length,14);
 assert.equal(drafts.some(d=>d.employeeId==='finance'||d.employeeId==='qa'),false);
 assert.equal(drafts.every(d=>d.actionControls.businessEffectExecuted===false),true);
});
test('C5: invalid observed counts fail closed and blank source fields remain missing',()=>{
 const base={employeeId:'finance',actionType:'FINANCE.OBSERVE_LEDGER',objective:'Prepare startup'};
 for(const count of [-1,NaN,1.5,undefined])assert.throws(()=>createPrelaunchDraft({...base,observation:{status:'OBSERVED',count}}),/OBSERVATION_COUNT_INVALID/);
 const x=createPrelaunchDraft({...base,inputs:{quoteRef:' '},observation:{status:'OBSERVED',count:0}});
 assert.equal(x.missingInputs.includes('quoteRef'),true);
 assert.equal(x.sourceState,'EMPTY_LEDGER');
 assert.equal(x.actionControls.businessEffectExecuted,false);
});
test('C6: incomplete workforce history is never advertised as complete',()=>{
 const input={schemaVersion:'VAOS_WORKFORCE_OVERVIEW_V1',observedAt:asOf,readOnly:true,employees:[]};
 const empty=buildWorkforceAnalytics(input);
 assert.equal(empty.summary.verifiedHistoryComplete,false);
 assert.equal(empty.summary.verifiedHistoryObservedEmployees,0);
 const all=VAOS_WORKFORCE_AGENT_IDS.map(id=>({id,name:id,work:{planned:0,ready:0,inProgress:0,completed:0,blocked:0,failed:0,cancelled:0,total:0},workItems:[],verifiedClosures:[]}));
 const complete=buildWorkforceAnalytics({...input,employees:all});
 assert.equal(complete.summary.verifiedHistoryComplete,true);
 assert.equal(complete.summary.verifiedHistoryObservedEmployees,16);
 assert.equal(complete.actionAuthorized,false);
});
test('C7: correction supersedes earlier passing retest; new independent retest required',()=>{
 const cases=[{id:'c1',openedAt:'2026-10-01T00:00:00Z'}];
 const pass={id:'r1',capaId:'c1',kind:'RETEST_PASS',occurredAt:'2026-10-02T00:00:00Z',owner:'qa',reviewer:'risk',evidenceRefs:['fixture'],evidenceSha256:'a'.repeat(64),note:'fixture'};
 const correction={...pass,id:'r2',kind:'CORRECTION',occurredAt:'2026-10-03T00:00:00Z'};
 const closed={...pass,id:'r3',kind:'CLOSED',occurredAt:'2026-10-05T00:00:00Z',retestEventId:'r1'};
 assert.throws(()=>capaRetests('qa',[pass,correction,closed],cases,asOf),/CAPA_CLOSURE_SUPERSEDED_RETEST/);
 const newPass={...pass,id:'r4',occurredAt:'2026-10-04T00:00:00Z'};
 assert.equal(capaRetests('qa',[pass,correction,newPass,{...closed,retestEventId:'r4'}],cases,asOf).events.length,4);
});
test('C8: partial and stale audit reviews do not establish full current scope or authority',()=>{
 const evidence={...row('qa',null),audit:{status:'RECORDED_INDEPENDENT_REVIEWS',history:[{}],passed:1,pages:[{status:'PASS',overdue:true,result:{reviewedAt:asOf}},{status:'EVIDENCE_NOT_CONNECTED'}]}};
 const x=assessWorkforceOperationalReadiness([evidence],asOf);
 assert.equal(x.employeesWithCompleteCurrentAuditScopeRecorded,0);
 assert.equal(x.operationalRuntimeCertified,false);
 assert.equal(x.agentDispatchAuthorized,false);
 assert.equal(x.actionAuthorized,false);
});
