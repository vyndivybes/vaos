import test from 'node:test';
import assert from 'node:assert/strict';
import {FACTORY_SOURCE_BINDINGS,projectFactoryThread,createFactoryInvestigation,buildFounderDraft} from './factory-twin-intelligence-v2.mjs';
import {resolveOperationsThreadRecord,calculateReferenceSchedule} from './factory-command-v5-operations.mjs';
import {runSoftPlcCommissioningCycle} from './factory-twin-soft-plc.mjs';
import {assessMaintenance,validateDeviceEnvelope} from './factory-twin-commissioning.mjs';
import {makeTwinKnowledgeLinks} from './factory-twin-ontology.mjs';
import {simulateMultiStageFactory} from './factory-twin-flow.mjs';
test('digital thread declares canonical source ownership without inventing records',()=>{
 assert.ok(FACTORY_SOURCE_BINDINGS.some(x=>x.object==='EngineeringBaseline'&&x.owner.includes('VIBPE')));
 assert.ok(FACTORY_SOURCE_BINDINGS.some(x=>x.object==='MaterialLot'));
 const thread=projectFactoryThread();
 assert.equal(thread.status,'HOLD');assert.equal(thread.verifiedRecords,0);
 assert.ok(thread.sources.every(x=>x.status==='SOURCE_UNVERIFIED'));
});
test('source assertions supplied by the browser are never accepted as verified observations',()=>{
 const thread=projectFactoryThread({observed:true,sourceVerified:true,
  records:[{serial:'CARBON-1',sourceVerified:true}]});
 assert.equal(thread.verifiedRecords,0);assert.equal(thread.status,'HOLD');
});
test('JARVIS answers stock shortage and bottlenecks from scenario with provenance',()=>{
 const sim=simulateMultiStageFactory({materialStock:{frames:0,wheelsets:20,drivetrainKits:20,brakeSets:20,packingSets:20}});
 const answer=createFactoryInvestigation({question:'Why is assembly delayed?',zoneId:'production',flow:sim});
 assert.equal(answer.authority,'ADVISORY_ONLY');assert.equal(answer.source,'SIMULATED_INPUTS');
 assert.match(answer.answer,/0.*bicycle|material/i);
 assert.equal(answer.actionsExecuted,0);
});
test('unknown serials cannot invent quality or engineering history',()=>{
 const answer=createFactoryInvestigation({question:'Show serial number VS-123456 history',zoneId:'quality',flow:simulateMultiStageFactory()});
 assert.equal(answer.status,'HOLD');assert.match(answer.answer,/not available|unverified/i);
 assert.equal(answer.evidence.length,0);
});
test('purchase and external communications are draft-only with explicit founder gate',()=>{
 const r=buildFounderDraft('Prepare replenishment request for frames',simulateMultiStageFactory());
 assert.equal(r.status,'DRAFT_AWAITING_FOUNDER');assert.equal(r.purchaseIssued,false);
 assert.equal(r.messageSent,false);assert.equal(r.productionWriteAuthorized,false);
});


test('A3: serial projections reject duplicate, truncated and unrelated records; graph preserves exact IDs',()=>{
 const frame={serial:'FRAME-1',sourceMode:'VERIFIED_LIVE',physicalFactoryVerified:true,sourceReceipt:'receipt-1'};
 const base={sourceMode:'VERIFIED_LIVE',authority:'VYNDI_OS',frames:[frame]};
 assert.equal(resolveOperationsThreadRecord(base,'FRAME-1').mode,'VERIFIED_LIVE');
 for(const input of [{...base,frames:[frame,frame]},{...base,truncated:true},{...base,frames:[frame,{...frame,serial:'FRAME-2'}]}])assert.equal(resolveOperationsThreadRecord(input,'FRAME-1'),null);
 const edge={from:'FRAME-1',to:'WO-1',fromType:'FinishedBicycle',toType:'WorkOrder',evidenceId:'evidence-123'};
 assert.equal(makeTwinKnowledgeLinks([edge,edge,{...edge,from:'x'.repeat(101)},{...edge,to:' '}]).length,1);
});
test('A4: late simulated interlock trip is not a completed safe cooldown',()=>{
 const r=runSoftPlcCommissioningCycle({fault:'ESTOP_PRESSED',injectAtMinute:239,holdMinutes:240});
 assert.equal(r.status,'SCENARIO');
 assert.equal(r.faultTripVerified,true);
 assert.equal(r.finalState,'FAULT_ABORT_COOLDOWN');
 assert.equal(r.safeCooldownComplete,false);
 assert.equal(r.failSafeVerified,false);
 assert.equal(r.actuationEnabled,false);
 assert.equal(r.doorUnlockPermitted,false);
});
test('A5: schedule allocates only queued work and rejects missing input',()=>{
 const r=calculateReferenceSchedule({queued:0,missedSlots:0,paintDown:false,operators:10});
 assert.equal(r.scheduledThisShift,0);
 assert.equal(r.remaining,0);
 assert.equal(calculateReferenceSchedule(null),null);
 const b=calculateReferenceSchedule({queued:10,missedSlots:0,paintDown:true,operators:10});
 assert.equal(b.scheduledThisShift,0);
 assert.equal(b.remaining,10);
});
test('A6: out-of-range samples, unbounded history and invalid gateway time never certify equipment',()=>{
 const baseline={calibrated:true,deviceId:'TRIM-01',metric:'vibrationMmS',mean:1.5,stdDev:0.3,approvedEvidenceId:'QA-BASELINE-001',n:60};
 assert.equal(assessMaintenance('TRIM-01',[1,2,Number.MAX_VALUE],baseline).status,'UNCALIBRATED');
 assert.equal(assessMaintenance('TRIM-01',[1,2,3],{...baseline,mean:101}).status,'UNCALIBRATED');
 assert.equal(assessMaintenance('TRIM-01',Array(10001).fill(1),baseline).status,'UNCALIBRATED');
 const sample={schemaVersion:'VAOS_FACTORY_DEVICE_V1',deviceId:'TRIM-01',origin:'LIVE',observedAt:'2026-11-23T00:00:00Z',sequence:1,unitSystem:'SI',readings:{vibrationMmS:1}};
 const trust={qualifiedGateway:true,verifiedTransport:true,signatureVerified:true,deviceId:'TRIM-01'};
 assert.equal(validateDeviceEnvelope(sample,{now:NaN,trust}).status,'HOLD');
});
test('A7: spatial reasoning rejects malformed, inconsistent and unknown-zone scenario inputs',()=>{
 const flow=simulateMultiStageFactory();
 assert.equal(createFactoryInvestigation({question:'capacity',flow}).status,'SCENARIO');
 for(const invalid of [{status:'SCENARIO',completedPerShift:1},{...flow,releasedKits:flow.releasedKits+1},{...flow,source:'LIVE'}]){
  assert.equal(createFactoryInvestigation({question:'capacity',flow:invalid}).status,'HOLD');
  assert.match(buildFounderDraft('Review planning',invalid).message,/No validated simulation/);
 }
 assert.equal(createFactoryInvestigation({question:'capacity',zoneId:'unknown',flow}).status,'HOLD');
});
test('A8: integrated simulated workflow keeps all production, release and physical control boundaries',()=>{
 const flow=simulateMultiStageFactory();
 const thread=projectFactoryThread({sourceVerified:true,records:[{}]});
 const answer=createFactoryInvestigation({question:'capacity',flow:{...flow,projectedMonthlyFinished:flow.projectedMonthlyFinished+1}});
 const draft=buildFounderDraft('Prepare planning review',flow);
 const late=runSoftPlcCommissioningCycle({fault:'DOOR_LOCK_DROP',injectAtMinute:239,holdMinutes:240});
 assert.equal(thread.status,'HOLD');
 assert.equal(answer.status,'HOLD');
 assert.equal(draft.purchaseIssued,false);
 assert.equal(draft.messageSent,false);
 assert.equal(late.failSafeVerified,false);
 assert.equal(late.actuationEnabled,false);
 assert.ok([flow,thread,answer,draft,late].every(x=>x.productionWriteAuthorized===false));
});
