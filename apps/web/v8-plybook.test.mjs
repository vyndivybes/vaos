import test from 'node:test';
import assert from 'node:assert/strict';
import {validateV8PlyBookPacket,buildV8PlyBookEvidenceBundle,verifyV8PlyBookEvidenceBundle} from './v8-plybook.mjs';

const source=()=>({
 configurationId:'VYNDI-ALTITUDE-M',revision:'R1',size:'M',scopeConfirmed:true,cadSha256:'a'.repeat(64),
 plyBook:{schema:'VYNDI_PLY_BOOK_V1',configurationId:'VYNDI-ALTITUDE-M',revision:'R1',plies:[
  {id:'P1',patchId:'DT',materialId:'UD-T700S',orientationDeg:0,thicknessMm:.2,quantity:1,side:'BOTH',surface:'OML',layupOrder:1},
  {id:'P2',patchId:'DT',materialId:'UD-T700S',orientationDeg:90,thicknessMm:.2,quantity:1,side:'BOTH',surface:'IML',layupOrder:2}
 ]},
 materialCards:{'UD-T700S':{E1GPa:134,E2GPa:9,G12GPa:5,nu12:.3,source:'Supplier datasheet T700S Rev 1'}},
 materialDensity:{'UD-T700S':1.55},bom:{items:[]},patchAreas:{}
});
const evidence=()=>({'UD-T700S':{supplier:'Supplier A',datasheetRevision:'Rev 1',datasheetSha256:'b'.repeat(64),sourceDocument:'T700S-technical-data.pdf',lotId:'LOT-2026-01'}});
const packet=()=>({schema:'VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1',source:source(),materialEvidence:evidence()});

test('controlled Ply Book packet validates explicit CAD, scope, revision, rows and material provenance',()=>{
 const result=validateV8PlyBookPacket(packet());
 assert.equal(result.status,'READY_FOR_ENGINEERING_REVIEW');
 assert.equal(result.definition.productionAuthorized,false);
 assert.equal(result.patchInventory.length,2);
 assert.ok(result.materials.every(m=>m.provenanceStatus==='VERIFIED_REFERENCE'));
});

test('missing material source evidence holds provenance without inventing a default',()=>{
 const p=packet();delete p.materialEvidence['UD-T700S'];
 const result=validateV8PlyBookPacket(p);
 assert.equal(result.status,'HOLD');
 assert.equal(result.materials[0].provenanceStatus,'INVALID_SOURCE_EVIDENCE');
 assert.equal(result.definition.productionAuthorized,false);
});

test('invalid CAD digest, unconfirmed scope, missing ply order and material card fail closed',()=>{
 for(const mutate of [
  p=>p.source.cadSha256='not-a-hash',
  p=>p.source.scopeConfirmed=false,
  p=>delete p.source.plyBook.plies[0].layupOrder,
  p=>delete p.source.materialCards['UD-T700S']
 ]){const p=packet();mutate(p);assert.throws(()=>validateV8PlyBookPacket(p));}
});

test('supplier identity, datasheet revision and content digest are all required for verified provenance',()=>{
 const p=packet();p.materialEvidence['UD-T700S'].datasheetSha256='invalid';
 const result=validateV8PlyBookPacket(p);
 assert.equal(result.status,'HOLD');
 assert.equal(result.materials[0].provenanceStatus,'INVALID_SOURCE_EVIDENCE');
});

test('evidence bundle is content-addressed, tamper-evident and never grants release authority',async()=>{
 const bundle=await buildV8PlyBookEvidenceBundle(packet(),{sourceFileSha256:'c'.repeat(64)});
 const verified=await verifyV8PlyBookEvidenceBundle(bundle);
 assert.equal(verified.valid,true);
 assert.equal(bundle.productionAuthorized,false);
 assert.equal(bundle.definitionPacket.definition.releaseAuthorized,false);
 const tampered=structuredClone(bundle);tampered.materialProvenance[0].lotId='ALTERED';
 await assert.rejects(()=>verifyV8PlyBookEvidenceBundle(tampered));
});

test('evidence export requires a valid digest of the imported source file',async()=>{
 await assert.rejects(()=>buildV8PlyBookEvidenceBundle(packet(),{sourceFileSha256:'invalid'}));
});
