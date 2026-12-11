import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {summarizePatchStacks,evaluateFreecadInspection,isolateHistoricalCalculator} from './vaea-workbench/engineering-integration.mjs';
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

test('historical calculator is isolated from active origin and network',()=>{
 const html=readFileSync(new URL('./vaea-workbench/index.html',import.meta.url),'utf8');
 assert.ok(html.includes('id="historicalCalculatorFrame"'));
 assert.ok(html.includes('sandbox="allow-scripts"'));
 assert.ok(!html.includes('sandbox="allow-scripts allow-same-origin"'));
 const isolated=isolateHistoricalCalculator('<html><head><script>1</script></head></html>');
 assert.ok(isolated.indexOf('Content-Security-Policy')<isolated.indexOf('<script>'));
 assert.ok(isolated.includes('connect-src &apos;none&apos;'));
 assert.ok(isolated.includes('form-action &apos;none&apos;'));
});
test('component studio includes actual STEP replacement slots and candidate outputs',()=>{
 const html=readFileSync(new URL('./vaea-workbench/index.html',import.meta.url),'utf8');
 for(const role of ['frame','fork','seatpost','front_wheel','rear_wheel','stem','handlebar','crankset','saddle','front_brake','rear_brake','bottom_bracket'])assert.ok(html.includes('data-freecad-component="'+role+'"'));
 for(const id of ['freecadCommonDatum','freecadAssembleVariant','freecadLoadCandidate','freecadDownloadCandidate','freecadDownloadEvidence'])assert.ok(html.includes('id="'+id+'"'));
});
test('patch calculator is rerendered on suite updates and stale material solutions are invalidated',()=>{
 assert.ok(bundle.includes('renderPatchRequirements(X(`plyRequirementRows`),{plyBook:p,laminateAnalysis:w})'));
 assert.ok(bundle.includes('A={...A,...r},w=null,F()'));
});