import test from 'node:test';
import assert from 'node:assert/strict';
import {FACTORY_SOURCE_BINDINGS,projectFactoryThread,createFactoryInvestigation,buildFounderDraft} from './factory-twin-intelligence-v2.mjs';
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
