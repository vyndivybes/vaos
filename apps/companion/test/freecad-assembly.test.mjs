import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAssemblyRequest,validateAssemblyReceipt} from '../freecad-assembly.mjs';
const part=(role)=>({role,filename:role+'.step',contentBase64:Buffer.from('ISO-10303-21;\nEND-ISO-10303-21;').toString('base64')});
test('assembly requires explicit common-datum confirmation and all required slots',()=>{
 assert.throws(()=>validateAssemblyRequest({parts:[part('frame'),part('fork'),part('seatpost')]}),/COMMON_DATUM/);
 assert.throws(()=>validateAssemblyRequest({commonDatumConfirmed:true,parts:[part('frame'),part('fork')]}),/REQUIRED_COMPONENT/);
});
test('assembly accepts named STEP parts with unique slots, exact hashes, and no input paths',()=>{
 const rows=validateAssemblyRequest({commonDatumConfirmed:true,parts:[part('frame'),part('fork'),part('seatpost'),part('front_wheel')]});
 assert.deepEqual(rows.map(r=>r.role),['frame','fork','seatpost','front_wheel']);
 assert.ok(rows.every(r=>r.sha256.length===64&&Buffer.isBuffer(r.bytes)));
 assert.throws(()=>validateAssemblyRequest({commonDatumConfirmed:true,parts:[part('frame'),part('fork'),part('seatpost'),part('fork')]}),/DUPLICATE/);
 assert.throws(()=>validateAssemblyRequest({commonDatumConfirmed:true,parts:[{...part('frame'),filename:'../frame.step'},part('fork'),part('seatpost')]}),/FILENAME/);
});
test('a candidate with bad native receipt is rejected and no candidate implies production authorization',()=>{
 assert.throws(()=>validateAssemblyReceipt({worker_ok:false}),/ASSEMBLY/);
 assert.throws(()=>validateAssemblyReceipt({worker_ok:true,shape_valid:true,roundtrip_valid:false,solids:3,roundtrip_solids:3}),/ASSEMBLY/);
 const result=validateAssemblyReceipt({worker_ok:true,shape_valid:true,roundtrip_valid:true,finite:true,solids:3,roundtrip_solids:3,volume_mm3:100,roundtrip_volume_mm3:100,component_count:3});
 assert.equal(result.productionAuthorized,false);
 assert.equal(result.status,'DEVELOPMENT_CANDIDATE');
});
