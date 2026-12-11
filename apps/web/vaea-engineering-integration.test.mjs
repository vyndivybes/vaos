import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {summarizePatchStacks,evaluateFreecadInspection} from './vaea-workbench/engineering-integration.mjs';
const bundle=readFileSync(new URL('./vaea-workbench/assets/index-CTMyRdsP.js',import.meta.url),'utf8');
test('embedded STEP loader resolves shipped WASM under workbench prefix',()=>{
 assert.ok(bundle.includes('/vaea-workbench/vendor/occt-import-js.wasm'));
 assert.ok(!bundle.includes('`/vendor/occt-import-js.wasm`'));
 assert.ok(existsSync(new URL('./vaea-workbench/vendor/occt-import-js.wasm',import.meta.url)));
});
test('counts physical ply quantities independently by patch and side, never borrowing FI',()=>{
 const rows=summarizePatchStacks([{patchId:'DT',side:'BOTH',quantity:2,thicknessMm:.125},{patchId:'DT',side:'LEFT',quantity:1,thicknessMm:.25},{patchId:'HT',side:'RIGHT',quantity:3,thicknessMm:.2}],{patchId:'DT',side:'LEFT',status:'PASS',orderStatus:'VERIFIED_OML_TO_IML',governing:{failure:{FI:.7}}});
 assert.deepEqual(rows.map(r=>[r.patchId,r.side,r.count,r.thicknessMm,r.failureIndex]),[['DT','LEFT',3,.5,.7],['DT','RIGHT',2,.25,null],['HT','RIGHT',3,.6,null]]);
});
test('missing or invalid ply rows cannot imply approved or zero-thickness laminate',()=>{
 assert.deepEqual(summarizePatchStacks([],null),[]);
 assert.deepEqual(summarizePatchStacks([{patchId:'DT',side:'LEFT',quantity:0,thicknessMm:.125}],null),[]);
 assert.equal(summarizePatchStacks([{patchId:'DT',side:'LEFT',quantity:1,thicknessMm:.125}],{patchId:'DT',side:'LEFT',status:'PASS',governing:{failure:{FI:.5}}})[0].failureIndex,null);
});
test('workbench integration uses actual patch rows and explicit FreeCAD inspection',()=>{
 assert.ok(bundle.includes('renderPatchRequirements'));
 const html=readFileSync(new URL('./vaea-workbench/index.html',import.meta.url),'utf8');
 assert.ok(html.includes('freecadInspectStep'));
 assert.ok(html.includes('freecadHealth'));
});

test('FreeCAD inspection fails closed on invalid geometry and worker failure',()=>{
 const good={worker_ok:true,finite:true,shape_valid:true,roundtrip_valid:true,invalid_solids:0,solids:1,faces:12,volume_mm3:50};
 assert.deepEqual(evaluateFreecadInspection(good),{status:'GEOMETRY_SCREENED',productionAuthorized:false});
 for(const change of [{worker_ok:false},{finite:false},{shape_valid:false},{roundtrip_valid:false},{invalid_solids:1},{solids:0},{volume_mm3:NaN}])assert.deepEqual(evaluateFreecadInspection({...good,...change}),{status:'REVIEW_REQUIRED',productionAuthorized:false});
});
