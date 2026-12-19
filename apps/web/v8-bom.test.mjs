import test from 'node:test';
import assert from 'node:assert/strict';
import {validateV8BomPacket,createV8BomManufacturingEvidence,verifyV8BomManufacturingEvidence} from './v8-bom.mjs';

const source=()=>({
 configurationId:'VYNDI-ALTITUDE-M',revision:'R1',size:'M',scopeConfirmed:true,cadSha256:'a'.repeat(64),
 plyBook:{schema:'VYNDI_PLY_BOOK_V1',configurationId:'VYNDI-ALTITUDE-M',revision:'R1',plies:[
  {id:'P1',patchId:'DT',materialId:'UD-T700S',orientationDeg:0,thicknessMm:.2,quantity:1,side:'BOTH',surface:'OML',layupOrder:1},
  {id:'P2',patchId:'DT',materialId:'UD-T700S',orientationDeg:90,thicknessMm:.2,quantity:1,side:'BOTH',surface:'IML',layupOrder:2}
 ]},
 materialCards:{'UD-T700S':{E1GPa:134,E2GPa:9,G12GPa:5,nu12:.3,source:'Supplier datasheet T700S Rev 1'}},
 materialDensity:{'UD-T700S':1.55},patchAreas:{'DT:LEFT':100000,'DT:RIGHT':100000},
 bom:{items:[{id:'FRAME-001',qty:1,massG:1200,description:'Composite frame assembly'},{id:'BB-001',qty:1,massG:null,description:'Bottom bracket insert'}]}
});
const packet=()=>({schema:'VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1',source:source(),
 materialEvidence:{'UD-T700S':{supplier:'Supplier A',datasheetRevision:'Rev 1',datasheetSha256:'b'.repeat(64),sourceDocument:'T700S-technical-data.pdf'}},
 bomEvidence:{
  'FRAME-001':{supplier:'Supplier B',supplierPartNumber:'FR-100',revision:'A',unitOfMeasure:'each',sourceDocument:'frame-drawing.pdf',sourceSha256:'c'.repeat(64)},
  'BB-001':{supplier:'Supplier C',supplierPartNumber:'BB-22',revision:'2',unitOfMeasure:'each',sourceDocument:'insert-spec.pdf',sourceSha256:'d'.repeat(64)}
 }});
const sourceFileSha256='e'.repeat(64);

test('native BOM admission binds explicit source references to canonical BOM rows and revisions',()=>{
 const result=validateV8BomPacket(packet(),{sourceFileSha256});
 assert.equal(result.status,'READY_FOR_ENGINEERING_REVIEW');
 assert.equal(result.bomRows.length,2);
 assert.equal(result.productionAuthorized,false);
 assert.equal(result.procurementAuthorized,false);
 assert.match(result.evidenceBoundary,/not independently verified/);
});

test('missing or malformed supplier references fail closed',()=>{
 const p=packet();delete p.bomEvidence['BB-001'];
 assert.equal(validateV8BomPacket(p,{sourceFileSha256}).status,'HOLD');
 const q=packet();q.bomEvidence['BB-001'].sourceSha256='bad';
 assert.equal(validateV8BomPacket(q,{sourceFileSha256}).status,'HOLD');
 assert.throws(()=>validateV8BomPacket(packet(),{sourceFileSha256:'bad'}));
});

test('empty BOM cannot be represented as complete evidence',()=>{
 const p=packet();p.source.bom.items=[];
 assert.throws(()=>validateV8BomPacket(p,{sourceFileSha256}));
});

test('evidence is content addressed and invalidates when BOM, CAD or Ply Book revision changes',async()=>{
 const p=packet();
 const evidence=await createV8BomManufacturingEvidence(p,{sourceFileSha256});
 assert.equal((await verifyV8BomManufacturingEvidence(evidence,p,{sourceFileSha256})).valid,true);
 const changedBom=structuredClone(p);changedBom.source.bom.items[0].qty=2;
 await assert.rejects(()=>verifyV8BomManufacturingEvidence(evidence,changedBom,{sourceFileSha256}));
 const changedCad=structuredClone(p);changedCad.source.cadSha256='f'.repeat(64);
 await assert.rejects(()=>verifyV8BomManufacturingEvidence(evidence,changedCad,{sourceFileSha256}));
 const changedPly=structuredClone(p);changedPly.source.plyBook.revision='R2';changedPly.source.revision='R2';
 await assert.rejects(()=>verifyV8BomManufacturingEvidence(evidence,changedPly,{sourceFileSha256}));
});

test('evidence digest detects tampering and authority flags stay false',async()=>{
 const evidence=await createV8BomManufacturingEvidence(packet(),{sourceFileSha256});
 assert.equal(evidence.productionAuthorized,false);
 assert.equal(evidence.procurementAuthorized,false);
 const tampered=structuredClone(evidence);tampered.references[0].supplier='Altered';
 await assert.rejects(()=>verifyV8BomManufacturingEvidence(tampered,packet(),{sourceFileSha256}));
});

test('manufacturing outputs are labelled development scenarios and do not claim measured output',async()=>{
 const evidence=await createV8BomManufacturingEvidence(packet(),{sourceFileSha256,scenario:{starts:10,trimWastePct:10,minutesPerPly:2}});
 assert.equal(evidence.projection.status,'DEVELOPMENT_SCENARIO');
 assert.equal(evidence.projection.productionAuthorized,false);
 assert.equal(evidence.projection.monthlyPrepregKg,null);
 assert.equal(evidence.projection.physicalPlyCount,4);
});
