import test from 'node:test';
import assert from 'node:assert/strict';
import {FACTORY_ZONES,getZone,describeZone} from './factory-twin-model.mjs';
test('six factory zones have unique identifiers and safe visual geometry',()=>{
 assert.equal(FACTORY_ZONES.length,6);
 assert.equal(new Set(FACTORY_ZONES.map(x=>x.id)).size,6);
 assert.ok(FACTORY_ZONES.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.z)&&x.w>0&&x.d>0));
});
test('unknown stations cannot be selected',()=>assert.equal(getZone('unknown'),null));
test('unverified or synthetic source remains HOLD',()=>{
 assert.equal(describeZone('receiving').status,'HOLD');
 assert.equal(describeZone('store01',{schemaVersion:'VAOS_FACTORY_TWIN_OBSERVATION_V1',readOnly:true,zoneId:'store01',status:'OBSERVED',sourceVerified:false,observedAt:new Date().toISOString()}).status,'HOLD');
 assert.equal(describeZone('quality',{schemaVersion:'VAOS_FACTORY_TWIN_OBSERVATION_V1',readOnly:false,zoneId:'quality',status:'OBSERVED',sourceVerified:true,observedAt:new Date().toISOString()}).status,'HOLD');
});
test('verified, scoped read-only observation cannot authorize writes',()=>{
 const status=describeZone('production',{schemaVersion:'VAOS_FACTORY_TWIN_OBSERVATION_V1',readOnly:true,zoneId:'production',status:'OBSERVED',sourceVerified:true,observedAt:'2026-11-23T00:00:00Z',source:'VYNDI_SIGNED_MES'});
 assert.equal(status.status,'OBSERVED');
 assert.equal(status.productionWriteAuthorized,false);
 assert.equal(describeZone('dispatch',{schemaVersion:'VAOS_FACTORY_TWIN_OBSERVATION_V1',readOnly:true,zoneId:'production',status:'OBSERVED',sourceVerified:true,observedAt:'2026-11-23T00:00:00Z'}).status,'HOLD');
});
