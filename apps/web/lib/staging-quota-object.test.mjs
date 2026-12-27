import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { StagingQuotaCoordinator, createStagingDoQuotaStore } from './staging-quota-object.mjs';
import { createAiQuotaAdmission } from '../../../platform/services/ai-quota-admission.mjs';
function fixture() {
 const db=new DatabaseSync(':memory:');
 const sql={exec(q,...args){ if(!args.length && !/^SELECT/i.test(q.trim())) {db.exec(q);return;} const s=db.prepare(q); if(/^SELECT/i.test(q.trim())) return {one:()=>s.get(...args)}; s.run(...args); }};
 const ctx={storage:{sql,transactionSync(fn){db.exec('BEGIN');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}}};
 let object=new StagingQuotaCoordinator(ctx);
 const binding={idFromName:n=>n,get:()=>({fetch:(url,init)=>object.fetch(new Request(url,init))})};
 const quota=createAiQuotaAdmission({store:createStagingDoQuotaStore(binding),limits:{tenantDaily:5,userDaily:2,providerDaily:4,operationDaily:3}});
 const claim=(over={})=>quota.claim({tenantId:'vaos-founder',userId:'u1',providerId:'google-gemini',operation:'chat',...over});
 return {claim,restart:()=>{object=new StagingQuotaCoordinator(ctx)},db};
}
test('real validator accepts accurate balances and persists across restart',async()=>{const f=fixture();try{assert.deepEqual((await f.claim()).remainingByScope,{tenant:4,user:1,provider:3,operation:2});f.restart();assert.equal((await f.claim()).allowed,true);assert.equal((await f.claim()).allowed,false);}finally{f.db.close();}});
test('shared scopes enforce limits without charging rejected requests',async()=>{const f=fixture();try{assert.equal((await f.claim({units:2})).allowed,true);assert.equal((await f.claim({userId:'u2',units:2})).allowed,false);assert.equal((await f.claim({userId:'u2'})).allowed,true);assert.equal((await f.claim({userId:'u3',operation:'voice'})).allowed,true);assert.equal((await f.claim({userId:'u4',operation:'voice'})).allowed,false);}finally{f.db.close();}});
test('concurrent reservations cannot exceed provider limit',async()=>{const f=fixture();try{const r=await Promise.all(Array.from({length:10},(_,i)=>f.claim({userId:'u'+i,operation:'op'+i})));assert.equal(r.filter(x=>x.allowed).length,4);}finally{f.db.close();}});
test('other enterprise rejected',async()=>{const f=fixture();try{await assert.rejects(f.claim({tenantId:'other'}));}finally{f.db.close();}});
