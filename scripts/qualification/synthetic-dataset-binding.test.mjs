import test from 'node:test';
import assert from 'node:assert/strict';
import {bindSyntheticDataset} from './synthetic-dataset-binding.mjs';
import {runSyntheticFactory} from './synthetic-factory-binding.mjs';
const fixture={provenance:'SYNTHETIC_TEST_ONLY',domains:{quality_inspections:[{result:'PASS',provenance:'SYNTHETIC_TEST_ONLY'},{result:'REJECT',provenance:'SYNTHETIC_TEST_ONLY'}]}};
test('maps SQLite quality rows to native planner',async()=>{const r=await runSyntheticFactory(bindSyntheticDataset(fixture),{materialAvailabilityPercent:100});assert.equal(r.plan.input.firstPassYieldPercent,50);assert.equal(r.plan.goodPerMonth,176);});
test('rejects unknown result or non-synthetic row',()=>{for(const row of [{result:'UNKNOWN',provenance:'SYNTHETIC_TEST_ONLY'},{result:'PASS',provenance:'LIVE'}])assert.throws(()=>bindSyntheticDataset({...fixture,domains:{quality_inspections:[row]}}));});
