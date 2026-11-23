import test from 'node:test';
import assert from 'node:assert/strict';
import {FUTURE_OBSERVATION_TYPES,validateFutureObservation,makeSyntheticFutureObservations} from './factory-twin-future-adapters.mjs';
test('future observations cover CAD, traceability, camera, energy, AR and robot-status read-only adapters',()=>{
 for(const key of ['CAD_REVISION','QR_LOT','VISION_CANDIDATE','ENERGY_METER','ROBOT_STATUS','AR_PROCEDURE'])
  assert.ok(FUTURE_OBSERVATION_TYPES.includes(key));
 const result=makeSyntheticFutureObservations();
 assert.equal(result.length,6);
 assert.ok(result.every(x=>x.status==='SIMULATED'&&x.physicallyVerified===false));
});
test('client-supplied live claims cannot turn virtual records into verified evidence',()=>{
 const x=validateFutureObservation({schemaVersion:'VAOS_FUTURE_OBSERVATION_V1',type:'ENERGY_METER',origin:'LIVE',assetId:'ENERGY-01',observedAt:'2026-11-23T00:00:00Z',payload:{kwh:12.5},verified:true});
 assert.equal(x.status,'HOLD');assert.equal(x.productionWriteAuthorized,false);
});
test('synthetic inputs must be typed and bounded and cannot authorize a machine command',()=>{
 const x=validateFutureObservation({schemaVersion:'VAOS_FUTURE_OBSERVATION_V1',type:'ENERGY_METER',origin:'SIMULATED',assetId:'ENERGY-01',observedAt:'2026-11-23T00:00:00Z',payload:{kwh:12.5}});
 assert.equal(x.status,'SIMULATED');assert.equal(x.productionWriteAuthorized,false);
 assert.equal(validateFutureObservation({...x,payload:{kwh:-1}}).status,'HOLD');
 assert.equal(validateFutureObservation({...x,payload:{kwh:1,plcCommand:'write'}}).status,'HOLD');
});
test('vision candidate and robot/AR statuses do not certify QA or operational safety',()=>{
 const r=makeSyntheticFutureObservations();
 assert.ok(r.every(x=>x.qualityReleaseAuthorized===false&&x.actuationEnabled===false));
});
