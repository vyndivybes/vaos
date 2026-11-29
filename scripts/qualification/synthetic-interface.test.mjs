import test from 'node:test';
import assert from 'node:assert/strict';
import {createSandboxInterface} from './synthetic-interface.mjs';
const fixture={provenance:'SYNTHETIC_TEST_ONLY',domains:{quality:[{id:'SYN-1'}]}};
test('only explicit sandbox mode',()=>assert.throws(()=>createSandboxInterface({mode:'live',fixture})));
test('read route preserves authority',async()=>{const api=createSandboxInterface({mode:'sandbox',fixture});const r=await api.execute({operation:'read',domain:'quality'});assert.equal(r.sourceAuthority,'SYNTHETIC_TEST_ONLY');assert.equal(r.rows.length,1);assert.equal(r.productionWriteAuthorized,false);});
test('mutations and unknown operations rejected',async()=>{const api=createSandboxInterface({mode:'sandbox',fixture});await assert.rejects(api.execute({operation:'write',domain:'quality'}));await assert.rejects(api.execute({operation:'agent'}));});
test('health does not claim agent qualification',async()=>{const api=createSandboxInterface({mode:'sandbox',fixture});const r=await api.execute({operation:'health'});assert.equal(r.agentRuntimeConnected,false);assert.equal(r.actionAuthorized,false);});
