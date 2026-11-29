import test from 'node:test';
import assert from 'node:assert/strict';
import {runSyntheticWorkforce} from './synthetic-workforce-binding.mjs';
const api={execute:async()=>({sourceAuthority:'SYNTHETIC_TEST_ONLY',readOnly:true,actionAuthorized:false,productionWriteAuthorized:false,domain:'cases',total:1,offset:0,rows:[{employeeId:'qa',ref:'SYN-QA-1',revision:'v1',classification:'SYNTHETIC_ISOLATED',record:{itemId:'SYN-1',measurementMicrons:120,minimumMicrons:90,maximumMicrons:110,retestEvidence:true}}]})};
test('native QA executor returns hold with no business effects',async()=>{const r=await runSyntheticWorkforce(api);assert.equal(r.results[0].decision,'HOLD');assert.deepEqual(r.results[0].findings,['MEASUREMENT_OUTSIDE_LIMITS']);assert.equal(r.results[0].businessEffectsExecuted,false);assert.equal(r.qualificationGranted,false);assert.equal(r.coverage.complete,false);});
test('reject live authority',async()=>{await assert.rejects(runSyntheticWorkforce({execute:async()=>({sourceAuthority:'LIVE'})}));});
