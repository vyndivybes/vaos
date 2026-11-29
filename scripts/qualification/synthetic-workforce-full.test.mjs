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
