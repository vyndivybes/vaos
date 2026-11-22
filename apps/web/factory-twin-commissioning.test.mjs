import test from 'node:test';
import assert from 'node:assert/strict';
import {
 PROPOSED_EQUIPMENT,proposedDeviceById,makeSyntheticTelemetry,validateDeviceEnvelope,
 assessMaintenance,reviewVisualInspection,evaluateRobotCommissioning,
 evaluateArCommissioning,simulateWorkcell,enforceReadOnlySafety
} from './factory-twin-commissioning.mjs';

test('proposed carbon bicycle facility covers carbon processing and bicycle final assembly',()=>{
 const types=new Set(PROPOSED_EQUIPMENT.map(e=>e.stage));
 for(const stage of ['cutting','layup','curing','trim','inspection','assembly','environment'])assert.ok(types.has(stage));
 assert.ok(PROPOSED_EQUIPMENT.every(e=>e.mode==='PROPOSED'&&e.zoneId&&e.sensorPlan.length));
 assert.ok(PROPOSED_EQUIPMENT.some(e=>e.hazards.includes('dust')));
});
test('synthetic telemetry is never treated as live physically verified equipment',()=>{
 const device=PROPOSED_EQUIPMENT.find(e=>e.stage==='curing');
 const sample=makeSyntheticTelemetry(device.id,1000);
 assert.equal(sample.origin,'SIMULATED');
 assert.equal(validateDeviceEnvelope(sample,{now:1000}).status,'SIMULATED');
 assert.equal(validateDeviceEnvelope({...sample,origin:'LIVE'},{now:1000}).status,'HOLD');
});
test('reject stale, wrong-device, unsigned, non-allowlisted or replayed frames',()=>{
 const d=PROPOSED_EQUIPMENT[0];
 const raw={schemaVersion:'VAOS_FACTORY_DEVICE_V1',deviceId:d.id,origin:'LIVE',observedAt:'2026-11-23T00:00:00Z',sequence:7,
  readings:{temperatureC:25},unitSystem:'SI'};
 const now=Date.parse('2026-11-23T00:00:30Z');
 assert.equal(validateDeviceEnvelope(raw,{now}).status,'HOLD');
 assert.equal(validateDeviceEnvelope(raw,{now,trust:{verifiedTransport:true,deviceId:d.id}}).status,'HOLD');
 assert.equal(validateDeviceEnvelope({...raw,sequence:8},{now,trust:{verifiedTransport:true,deviceId:d.id,qualifiedGateway:true},previousSequence:8}).status,'HOLD');
 assert.equal(validateDeviceEnvelope({...raw,deviceId:'unknown'},{now,trust:{verifiedTransport:true,deviceId:'unknown',qualifiedGateway:true}}).status,'HOLD');
});
test('maintenance requires independently calibrated healthy baseline',()=>{
 const d=PROPOSED_EQUIPMENT.find(e=>e.stage==='trim' && e.sensorPlan.includes('vibrationMmS'));
 assert.equal(assessMaintenance(d.id,[10,11,12]).status,'UNCALIBRATED');
 const baseline={calibrated:true,deviceId:d.id,metric:'vibrationMmS',mean:1.5,stdDev:0.3,approvedEvidenceId:'QA-BASELINE-001',n:60};
 const out=assessMaintenance(d.id,[1.6,1.7,1.8],baseline);
 assert.equal(out.status,'SIMULATION_ONLY');
 assert.equal(out.maintenanceOrderCreated,false);
 assert.equal(assessMaintenance(d.id,[100,100],{...baseline,deviceId:'wrong'}).status,'UNCALIBRATED');
});
test('visual inspection never automatically accepts or rejects a real carbon frame',()=>{
 const r=reviewVisualInspection({defect:'void',confidence:0.95,assetId:'FRAME-TEST-001'});
 assert.equal(r.decision,'HUMAN_REVIEW_REQUIRED');
 assert.equal(r.productionReleaseAuthorized,false);
 assert.equal(r.verifiedAiInspection,false);
});
test('robot and AR commissioning remain blocked with synthetic evidence and approvals',()=>{
 const gate=evaluateRobotCommissioning({riskAssessment:true,estopTest:true,guardValidation:true,operatorTraining:true});
 assert.equal(gate.actuationEnabled,false);
 assert.equal(gate.status,'HOLD');
 const ar=evaluateArCommissioning({registrationEvidence:true,procedureApproved:true,operatorTraining:true});
 assert.equal(ar.status,'HOLD');assert.equal(ar.hardwareCommissioned,false);
});
test('robot digital workcell simulation is numerical and cannot produce commands',()=>{
 const r=simulateWorkcell({reachMm:600,targetDistanceMm:500,toolEnvelopeMm:80});
 assert.equal(r.kind,'SIMULATION');assert.equal(r.externalCommands,0);
 assert.equal(r.reachFeasible,true);
 assert.equal(simulateWorkcell({reachMm:100,targetDistanceMm:500}).reachFeasible,false);
});
test('global factory actuation protection always fails closed',()=>{
 for(const action of ['robot.move','plc.write','oven.setpoint','release.frame','purchase.issue'])
  assert.deepEqual(enforceReadOnlySafety(action),{allowed:false,reason:'PHYSICAL_AND_BUSINESS_WRITES_DISABLED'});
});
