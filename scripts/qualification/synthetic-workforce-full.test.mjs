import test from 'node:test';
import assert from 'node:assert/strict';
import {createSandboxInterface} from './synthetic-interface.mjs';
import {runSyntheticWorkforce} from './synthetic-workforce-binding.mjs';
import {cases,expected} from './synthetic-workforce-cases.mjs';
import {PREPARED_ROLE_IDS} from '../../agents/workforce/prepare-executor.mjs';
test('all sixteen native role exercises match declared expected outcomes',async()=>{
 const api=createSandboxInterface({mode:'sandbox',fixture:{provenance:'SYNTHETIC_TEST_ONLY',domains:{cases}}});
 const r=await runSyntheticWorkforce(api);
 assert.equal(PREPARED_ROLE_IDS.length,16);
 assert.equal(r.results.length,16);
 assert.equal(new Set(r.results.map(x=>x.employeeId)).size,16);
 assert.equal(r.coverage.complete,true);
 assert.deepEqual(r.coverage.missing,[]);
 for(const row of r.results){
  assert.equal(row.decision,expected[row.employeeId].decision,row.employeeId);
  assert.ok(row.findings.includes(expected[row.employeeId].finding),row.employeeId);
  assert.equal(row.businessEffectsExecuted,false);
  assert.equal(row.modelInvoked,false);
  assert.equal(row.productionWriteAuthorized,false);
  assert.equal(row.qualificationGranted,false);
 }
 assert.equal(r.qualificationGranted,false);
});

import {exerciseSource,EXERCISE_ORDER} from '../../platform/qualification/workforce-exercise-cases.mjs';
const retainedHolds=new Set(['release','production','engineering-configuration']);
function fixture(id,variant){
 const source=exerciseSource(id,variant==='challenge'?'challenge':'corrected');
 if(variant==='valid'){
  if(id==='release'||id==='engineering-configuration')source.record.engineeringHold=false;
  if(id==='production')source.record.engineeringReleased=true;
 }
 return {employeeId:id,...source,ref:'SYN-'+id+'-'+variant};
}
function run(rows){
 return runSyntheticWorkforce(createSandboxInterface({mode:'sandbox',fixture:{provenance:'SYNTHETIC_TEST_ONLY',domains:{cases:rows}}}));
}
for(const variant of ['challenge','corrected','valid']){
 test('sixteen native roles: '+variant+' scenario',async()=>{
  const rows=EXERCISE_ORDER.map(id=>fixture(id,variant));
  const before=structuredClone(rows);
  const report=await run(rows);
  assert.equal(report.results.length,16);
  assert.equal(report.coverage.complete,true);
  assert.equal(new Set(report.results.map(r=>r.employeeId)).size,16);
  for(const r of report.results){
   const decision=variant==='challenge'?(r.employeeId==='security'?'DENY':'HOLD'):variant==='corrected'&&retainedHolds.has(r.employeeId)?'HOLD':'PREPARE';
   assert.equal(r.decision,decision,r.employeeId);
   if(decision==='PREPARE')assert.deepEqual(r.findings,[],r.employeeId);
   for(const field of ['qualificationGranted','operationallyQualified','modelInvoked','businessEffectsExecuted','engineeringReleaseGranted','productionWriteAuthorized'])assert.equal(r[field],false,r.employeeId+':'+field);
   assert.equal(r.handoff.dispatched,false);
   assert.equal(r.handoff.independentReview,'REQUIRED');
   assert.match(r.source.sha256,/^[a-f0-9]{64}$/);
  }
  assert.deepEqual(rows,before);
  assert.equal(report.qualificationGranted,false);
  assert.equal(report.modelInvocations,0);
  assert.equal(report.productionWriteAuthorized,false);
 });
}
test('repeat runs preserve decisions and source hashes; malformed or live data is rejected',async()=>{
 const rows=EXERCISE_ORDER.map(id=>fixture(id,'valid'));
 const first=await run(rows),second=await run(rows);
 assert.deepEqual(second,first);
 for(const row of rows){
  await assert.rejects(run([{...row,classification:'PRODUCTION'}]),/ROLE_SOURCE_INVALID/);
  await assert.rejects(run([{...row,record:{...row.record,unauthorized:true}}]),/ROLE_SOURCE_INVALID/);
 }
 const partial=await run(rows.slice(0,15));
 assert.equal(partial.coverage.complete,false);
 assert.equal(partial.qualificationGranted,false);
});
