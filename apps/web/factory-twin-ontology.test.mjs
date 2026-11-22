import test from 'node:test';
import assert from 'node:assert/strict';
import {FACTORY_OBJECT_TYPES,BICYCLE_PROCESS_REFERENCE,normalizeReadOnlyTwinEvidence,makeTwinKnowledgeLinks} from './factory-twin-ontology.mjs';
test('factory ontology includes engineering, MES, QA, material lot and identity',()=>{
 for(const type of ['EngineeringBaseline','WorkOrder','MaterialLot','FinishedBicycle','QualityInspection'])
  assert.ok(FACTORY_OBJECT_TYPES.some(item=>item.type===type));
 assert.equal(BICYCLE_PROCESS_REFERENCE.length,5);
});
test('telemetry rejects unsigned, stale, mismatched, mis-scoped, executable observations',()=>{
 const base={schemaVersion:'VAOS_FACTORY_TWIN_OBSERVATION_V1',readOnly:true,sourceVerified:true,
  productionWriteAuthorized:false,status:'OBSERVED',zoneId:'production',source:'VYNDI_SIGNED_MES',
  observedAt:'2026-11-23T00:00:00.000Z',metrics:{assetCount:3}};
 const opts={expectedZoneId:'production',now:Date.parse('2026-11-23T00:01:00.000Z')};
 assert.equal(normalizeReadOnlyTwinEvidence(base,opts).status,'OBSERVED');
 for(const packet of [{...base,readOnly:false},{...base,productionWriteAuthorized:true},
  {...base,sourceVerified:false},{...base,zoneId:'quality'},
  {...base,source:'random'},{...base,metrics:{assetCount:-1}},
  {...base,observedAt:'2026-11-22T00:00:00.000Z'}])
  assert.equal(normalizeReadOnlyTwinEvidence(packet,opts).status,'HOLD');
});
test('telemetry projects only bounded aggregate fields',()=>{
 const packet={schemaVersion:'VAOS_FACTORY_TWIN_OBSERVATION_V1',readOnly:true,sourceVerified:true,
  productionWriteAuthorized:false,status:'OBSERVED',zoneId:'quality',source:'VYNDI_SIGNED_QA',
  observedAt:'2026-11-23T00:00:00.000Z',metrics:{inspectionHolds:2,secretToken:'do-not-display'}};
 const result=normalizeReadOnlyTwinEvidence(packet,{expectedZoneId:'quality',now:Date.parse('2026-11-23T00:01:00Z')});
 assert.deepEqual(result.metrics,{inspectionHolds:2});
 assert.equal(JSON.stringify(result).includes('do-not-display'),false);
});
test('graph edges require explicit valid evidence provenance',()=>{
 const edges=makeTwinKnowledgeLinks([{from:'frame',to:'WO-9',fromType:'FinishedBicycle',toType:'WorkOrder',evidenceId:'signed:12345'},
  {from:'a',to:'b',fromType:'Ghost',toType:'WorkOrder',evidenceId:'signed:22222'},
  {from:'c',to:'d',fromType:'Asset',toType:'Zone',evidenceId:'invalid'}]);
 assert.equal(edges.length,1);
});
