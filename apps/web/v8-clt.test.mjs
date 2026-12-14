import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeV8PlyBookCLT } from './v8-clt.mjs';

const packet = () => ({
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

test('V8 CLT runs only from a provenance-complete Ply Book and explicit patch/load inputs',()=>{
 const result=analyzeV8PlyBookCLT(packet(),{patchId:'DT',side:'LEFT',loads});
 assert.equal(result.status,'ANALYTICAL_CLT');
 assert.equal(result.configurationId,'ALTITUDE-M');
 assert.equal(result.geometryRevision,'R2');
 assert.equal(result.plyRevision,'R2');
 assert.equal(result.patchId,'DT');
 assert.equal(result.side,'LEFT');
 assert.equal(result.analysis.physicalReleaseAuthorized,false);
 assert.equal(result.analysis.productionWriteAuthorized,false);
 assert.equal(result.analysis.complianceCertified,false);
 assert.equal(result.analysis.plies.length,2);
 assert.ok(result.analysis.A.every(row=>row.every(Number.isFinite)));
});

test('V8 CLT fails closed when material provenance is missing or invalid',()=>{
 const p=packet();delete p.materialEvidence.UD;
 const result=analyzeV8PlyBookCLT(p,{patchId:'DT',side:'LEFT',loads});
 assert.equal(result.status,'HOLD');
 assert.match(result.reason,/provenance/i);
});

test('V8 CLT rejects missing patch, side or incomplete load resultants',()=>{
 assert.equal(analyzeV8PlyBookCLT(packet(),{patchId:'NOPE',side:'LEFT',loads}).status,'HOLD');
 assert.equal(analyzeV8PlyBookCLT(packet(),{patchId:'DT',side:'LEFT',loads:{Nx:1}}).status,'HOLD');
});

test('V8 CLT rejects unverified layup order and keeps release authority false',()=>{
 const p=packet();p.source.plyBook.plies[1].layupOrder=1;
 const result=analyzeV8PlyBookCLT(p,{patchId:'DT',side:'LEFT',loads});
 assert.equal(result.status,'HOLD');
});
