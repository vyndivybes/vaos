import test from 'node:test';
import assert from 'node:assert/strict';
import {runSyntheticFactory} from './synthetic-factory-binding.mjs';
import {createSandboxInterface} from './synthetic-interface.mjs';
const api=createSandboxInterface({mode:'sandbox',fixture:{provenance:'SYNTHETIC_TEST_ONLY',domains:{quality:[{status:'accepted'},{status:'rejected'}]}}});
test('native planner consumes synthetic quality yield',async()=>{const r=await runSyntheticFactory(api,{stations:4,shiftHours:8,cycleMinutes:90,utilizationPercent:75,materialAvailabilityPercent:100,workingDays:22});assert.equal(r.plan.input.firstPassYieldPercent,50);assert.equal(r.plan.goodPerMonth,176);assert.equal(r.productionWriteAuthorized,false);});
test('reject non-synthetic authority',async()=>{await assert.rejects(runSyntheticFactory({execute:async()=>({sourceAuthority:'LIVE'})},{}));});
