import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeV8PlyBookCLT,createV8CLTTraceabilityEvidence,verifyV8CLTTraceabilityEvidence} from './v8-clt.mjs';

const packet=()=>({
 schema:'VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1',
 source:{
  configurationId:'ALTITUDE-M',revision:'R2',size:'M',scopeConfirmed:true,cadSha256:'a'.repeat(64),
  plyBook:{schema:'VYNDI_PLY_BOOK_V1',configurationId:'ALTITUDE-M',revision:'R2',plies:[
   {id:'P-01',patchId:'DT',materialId:'UD',orientationDeg:0,thicknessMm:0.2,quantity:1,side:'BOTH',surface:'OML',layupOrder:1},
   {id:'P-02',patchId:'DT',materialId:'UD',orientationDeg:90,thicknessMm:0.2,quantity:1,side:'BOTH',surface:'IML',layupOrder:2}
  ]},
  materialCards:{UD:{E1Pa:135000000000,E2Pa:9000000000,G12Pa:5000000000,nu12:0.3,source:'supplier datasheet rev A'}},
  bom:{items:[]},patchAreas:{DT:40000},materialDensity:{UD:1.5}
 },
 materialEvidence:{UD:{supplier:'Example supplier',datasheetRevision:'A',sourceDocument:'datasheet-A.pdf',datasheetSha256:'b'.repeat(64)}}
});
const loads={Nx:1000,Ny:0,Nxy:0,Mx:0,My:0,Mxy:0};
const resultFor=p=>analyzeV8PlyBookCLT(p,{patchId:'DT',side:'LEFT',loads});

test('CAD/Ply/CLT evidence verifies against the exact current source revisions',async()=>{
 const p=packet(),result=resultFor(p),evidence=await createV8CLTTraceabilityEvidence(p,result);
 assert.equal(evidence.schema,'VAOS_V8_CAD_PLY_CLT_TRACEABILITY_V1');
 assert.equal(evidence.binding.cadSha256,p.source.cadSha256);
 assert.equal((await verifyV8CLTTraceabilityEvidence(evidence,p,result)).status,'CURRENT');
 assert.equal(evidence.productionAuthorized,false);
 assert.equal(evidence.releaseAuthorized,false);
});

test('geometry revision, Ply Book revision and CAD digest changes invalidate prior CLT evidence',async()=>{
 const p=packet(),result=resultFor(p),evidence=await createV8CLTTraceabilityEvidence(p,result);
 for(const mutate of [
  q=>{q.source.revision='R3';},
  q=>{q.source.plyBook.revision='R3';},
  q=>{q.source.cadSha256='c'.repeat(64);}
 ]){
  const changed=packet();mutate(changed);
  const status=await verifyV8CLTTraceabilityEvidence(evidence,changed,result);
  assert.equal(status.status,'INVALIDATED');
 }
});

test('patch, side, load or analytical-result changes invalidate evidence',async()=>{
 const p=packet(),result=resultFor(p),evidence=await createV8CLTTraceabilityEvidence(p,result);
 const changedResult={...result,loads:{...result.loads,Nx:2000}};
 assert.equal((await verifyV8CLTTraceabilityEvidence(evidence,p,changedResult)).status,'INVALIDATED');
 assert.equal((await verifyV8CLTTraceabilityEvidence(evidence,p,{...result,side:'RIGHT'})).status,'INVALIDATED');
 assert.equal((await verifyV8CLTTraceabilityEvidence({...evidence,evidenceSha256:'0'.repeat(64)},p,result)).status,'INVALIDATED');
});

test('traceability export rejects HOLD packets and non-analytical results',async()=>{
 const p=packet();delete p.materialEvidence.UD;
 await assert.rejects(()=>createV8CLTTraceabilityEvidence(p,{status:'ANALYTICAL_CLT'}),/provenance/i);
 await assert.rejects(()=>createV8CLTTraceabilityEvidence(packet(),{status:'HOLD'}),/completed analytical CLT/i);
});
