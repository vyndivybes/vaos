import test from 'node:test';
import assert from 'node:assert/strict';
import {VAOS_WORKFORCE_AGENT_IDS} from '../platform/runtime/vaos-eight-operating-model.mjs';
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