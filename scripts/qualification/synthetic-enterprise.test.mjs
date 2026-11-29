import test from 'node:test';
import assert from 'node:assert/strict';
import {createSyntheticEnterprise} from './synthetic-enterprise.mjs';
const fixture={provenance:'SYNTHETIC_TEST_ONLY',domains:{production:[{id:'SYN-1',status:'shipped'}],quality:[{id:'SYN-2',status:'rejected'}]}};
test('explicit sandbox only',()=>assert.throws(()=>createSyntheticEnterprise({mode:'production',fixture})));
test('reject untrusted provenance',()=>assert.throws(()=>createSyntheticEnterprise({mode:'sandbox',fixture:{...fixture,provenance:'LIVE'}})));
test('bounded read and provenance',()=>{const p=createSyntheticEnterprise({mode:'sandbox',fixture});const r=p.read('production');assert.equal(r.rows.length,1);assert.equal(r.sourceAuthority,'SYNTHETIC_TEST_ONLY');assert.equal(r.productionWriteAuthorized,false);assert.equal(r.actionAuthorized,false);});
test('reject unknown domains and invalid pagination',()=>{const p=createSyntheticEnterprise({mode:'sandbox',fixture});assert.throws(()=>p.read('unknown'));assert.throws(()=>p.read('quality',{limit:101}));});
test('snapshot is isolated and no write interface exists',()=>{const f=structuredClone(fixture);const p=createSyntheticEnterprise({mode:'sandbox',fixture:f});f.domains.production[0].status='changed';const r=p.read('production');r.rows[0].status='other';assert.equal(p.read('production').rows[0].status,'shipped');assert.equal(p.write,undefined);});
