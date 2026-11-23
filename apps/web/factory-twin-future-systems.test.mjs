import test from 'node:test';
import assert from 'node:assert/strict';
import {FUTURE_FACTORY_SYSTEMS,makePurchaseSpecification,assessInstallationReadiness,simulateFutureFactoryDevices,selectPhasedAcquisition} from './factory-twin-future-systems.mjs';
test('future-ready plant registry covers every proposed manufacturing device plus specialist systems',()=>{
 const ids=FUTURE_FACTORY_SYSTEMS.map(x=>x.id);
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ['CUT-01','CURE-01','NDT-01','ASSY-01','TEST-01','OT-GW-01','VISION-01','ROBOT-01','AR-01','CAD-01','ENERGY-01','QR-01'])assert.ok(ids.includes(id),id);
 assert.ok(FUTURE_FACTORY_SYSTEMS.every(x=>x.purchaseState==='NOT_PURCHASED'&&x.physicalStatus==='NOT_INSTALLED'));
});
test('RFQ specification is draft-only, supplier-agnostic and has functional and safety criteria',()=>{
 const r=makePurchaseSpecification('CURE-01');
 assert.equal(r.status,'DRAFT_FOR_REVIEW');assert.equal(r.purchaseIssued,false);assert.equal(r.messageSent,false);
 assert.ok(r.requirements.length>2);assert.ok(r.acceptanceEvidence.length>2);
 assert.equal(r.currencyQuote,null);assert.equal(makePurchaseSpecification('FAKE').status,'HOLD');
});
test('user-supplied claims cannot commission a physical device',()=>{
 const r=assessInstallationReadiness('ROBOT-01',{bought:true,installed:true,riskAssessment:true,integratorAcceptance:true,estopTest:true});
 assert.equal(r.status,'HOLD');assert.equal(r.physicallyQualified,false);assert.equal(r.actuationEnabled,false);
 assert.ok(r.missing.length);
});
test('virtual integration provides synthetic contract results without signing real telemetry',()=>{
 const r=simulateFutureFactoryDevices();
 assert.equal(r.status,'SCENARIO');assert.equal(r.virtualAcceptance,'PASS');
 assert.equal(r.liveTelemetryVerified,false);assert.equal(r.writesExecuted,0);
 assert.ok(r.results.every(x=>x.origin==='SIMULATED'&&x.physicallyQualified===false));
});
test('phased equipment selection does not choose vendors or spend money',()=>{
 const r=selectPhasedAcquisition({phase:'pilot'});
 assert.equal(r.status,'PLANNING_ONLY');assert.equal(r.purchaseIssued,false);assert.ok(r.assets.includes('OT-GW-01'));
 assert.equal(selectPhasedAcquisition({phase:'invalid'}).status,'HOLD');
});
