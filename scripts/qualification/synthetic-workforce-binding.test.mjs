import test from 'node:test';
import assert from 'node:assert/strict';
import {runSyntheticWorkforce} from './synthetic-workforce-binding.mjs';
const api={execute:async()=>({sourceAuthority:'SYNTHETIC_TEST_ONLY',readOnly:true,actionAuthorized:false,productionWriteAuthorized:false,domain:'cases',total:1,offset:0,rows:[{employeeId:'qa',ref:'SYN-QA-1',revision:'v1',classification:'SYNTHETIC_ISOLATED',record:{itemId:'SYN-1',measurementMicrons:120,minimumMicrons:90,maximumMicrons:110,retestEvidence:true}}]})};
test('native QA executor returns hold with no business effects',async()=>{const r=await runSyntheticWorkforce(api);assert.equal(r.results[0].decision,'HOLD');assert.deepEqual(r.results[0].findings,['MEASUREMENT_OUTSIDE_LIMITS']);assert.equal(r.results[0].businessEffectsExecuted,false);assert.equal(r.qualificationGranted,false);assert.equal(r.coverage.complete,false);});
test('reject live authority',async()=>{await assert.rejects(runSyntheticWorkforce({execute:async()=>({sourceAuthority:'LIVE'})}));});

const readRows=async()=> (await api.execute()).rows;
function pages(rows){
 return {execute:async({offset,limit})=>({...await api.execute(),total:rows.length,offset,rows:rows.slice(offset,offset+limit)})};
}
test('duplicate receipt identity within a page is rejected',async()=>{
 const [row]=await readRows();
 await assert.rejects(runSyntheticWorkforce(pages([row,row])),/SYNTHETIC_CASE_IDENTITY_DUPLICATE/);
});
test('duplicate receipt identity across page boundary is rejected',async()=>{
 const [row]=await readRows();
 const rows=Array.from({length:100},(_,i)=>({...row,ref:'SYN-QA-'+(i+1)}));
 await assert.rejects(runSyntheticWorkforce(pages([...rows,rows[0]])),/SYNTHETIC_CASE_IDENTITY_DUPLICATE/);
});
test('distinct revisions remain separate cases but do not inflate role coverage',async()=>{
 const [row]=await readRows();
 const report=await runSyntheticWorkforce(pages([row,{...row,revision:'v2'}]));
 assert.equal(report.coverage.uniqueCases,2);
 assert.equal(report.coverage.observedRoles,1);
 assert.equal(report.coverage.complete,false);
 assert.equal(report.qualificationGranted,false);
});
test('malformed case row returns an explicit qualification boundary error',async()=>{
 await assert.rejects(runSyntheticWorkforce(pages([null])),/SYNTHETIC_CASE_ROW_INVALID/);
});
