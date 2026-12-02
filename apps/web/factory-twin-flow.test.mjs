import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_PROCESS_STAGES,DEFAULT_MATERIAL_STOCK,simulateMultiStageFactory} from './factory-twin-flow.mjs';

test('baseline retains 4 assembly stations, 90 minutes and 75% of an 8 hour shift',()=>{
 const result=simulateMultiStageFactory();
 assert.equal(result.input.stations,4);
 assert.equal(result.input.cycleMinutes,90);
 assert.equal(result.input.shiftHours,8);
 assert.equal(result.input.utilizationPercent,75);
 assert.equal(result.effectiveMinutes,360);
 assert.equal(result.kind,'SIMULATED_FLOW');
 assert.equal(result.productionWriteAuthorized,false);
 assert.ok(result.completedPerShift>=0);
 assert.ok(result.completedPerShift<=Math.floor(360/25));
 assert.ok(result.stages.some(x=>x.id==='assembly'&&x.parallelStations===4&&x.cycleMinutes===90));
});
test('empty wheel inventory prevents every bicycle from being started',()=>{
 const r=simulateMultiStageFactory({materialStock:{...DEFAULT_MATERIAL_STOCK,wheelsets:0}});
 assert.equal(r.completedPerShift,0);
 assert.equal(r.releasedKits,0);
 assert.equal(r.constraint.type,'MATERIAL');
 assert.ok(r.materialShortages.some(x=>x.id==='wheelsets'));
});
test('more brake sets cannot reduce completed throughput',()=>{
 const low=simulateMultiStageFactory({materialStock:{...DEFAULT_MATERIAL_STOCK,brakeSets:3}});
 const high=simulateMultiStageFactory({materialStock:{...DEFAULT_MATERIAL_STOCK,brakeSets:24}});
 assert.ok(high.completedPerShift>=low.completedPerShift);
 assert.equal(low.releasedKits,3);
});
test('slower quality stage constrains downstream output and bottleneck',()=>{
 const fast=simulateMultiStageFactory();
 const slowStages=DEFAULT_PROCESS_STAGES.map(x=>x.id==='finalQA'?{...x,cycleMinutes:180}:x);
 const slow=simulateMultiStageFactory({stages:slowStages});
 assert.ok(slow.completedPerShift<fast.completedPerShift);
 assert.equal(slow.constraint.type,'STAGE');
 assert.equal(slow.constraint.stageId,'finalQA');
});
test('finite intermediate buffers and shift boundary produce nonzero WIP, never fabricated finished inventory',()=>{
 const r=simulateMultiStageFactory({materialStock:Object.fromEntries(Object.keys(DEFAULT_MATERIAL_STOCK).map(k=>[k,30]))});
 assert.ok(r.wipAtShiftEnd>=0);
 assert.equal(r.releasedKits,r.completedPerShift+r.wipAtShiftEnd);
 assert.equal(r.remainingStock.frames,30-r.releasedKits);
 assert.ok(r.stages.every(s=>s.completedWithinShift<=s.startedWithinShift));
});
test('invalid cycle times and forged process structure fail closed',()=>{
 const r=simulateMultiStageFactory({stages:[{id:'malicious',cycleMinutes:-1,parallelStations:100000}]});
 assert.equal(r.status,'HOLD');
 assert.equal(r.completedPerShift,null);
 assert.equal(r.productionWriteAuthorized,false);
});
test('scenario cannot request writes or record observed factory data',()=>{
 const r=simulateMultiStageFactory({stations:4,cycleMinutes:90,shiftHours:8,utilizationPercent:75,demandPerMonth:100});
 assert.equal(r.source,'USER_HYPOTHETICAL_INPUT');
 assert.equal(r.actionAuthorized,false);
 assert.equal(r.physicalFactoryVerified,false);
 assert.equal(r.purchaseOrderCreated,false);
 assert.equal(r.monthlyShortage,Math.max(0,100-r.projectedMonthlyFinished));
});

test('parallel station capacity counts whole jobs on each independent machine',()=>{
 const stages=DEFAULT_PROCESS_STAGES.map(x=>x.id==='assembly'?{...x,cycleMinutes:100,parallelStations:4}:x);
 const r=simulateMultiStageFactory({stages});
 assert.equal(r.stages.find(s=>s.id==='assembly').theoreticalPerShift,12);
});
test('released kits reconcile to finished, waiting and processing at shift end',()=>{
 const r=simulateMultiStageFactory({materialAvailabilityPercent:100,materialStock:Object.fromEntries(Object.keys(DEFAULT_MATERIAL_STOCK).map(k=>[k,30]))});
 assert.equal(r.releasedKits,r.completedPerShift+r.queuedAtShiftEnd+r.processingAtShiftEnd);
 assert.equal(r.wipAtShiftEnd,r.queuedAtShiftEnd+r.processingAtShiftEnd);
 assert.ok(r.stages.every(s=>s.startedWithinShift===s.completedWithinShift+s.inProcessAtShiftEnd));
 assert.ok(r.stages.every(s=>s.inProcessAtShiftEnd<=s.parallelStations));
});
test('availability assumption does not falsely identify a specific depleted material',()=>{
 const r=simulateMultiStageFactory({materialAvailabilityPercent:0});
 assert.equal(r.constraint.type,'MATERIAL');
 assert.equal(r.constraint.limitingMaterial,null);
 assert.equal(r.releasedKits,0);
});
test('invalid scenario and non-object material inventory fail closed',()=>{
 assert.equal(simulateMultiStageFactory(null).status,'HOLD');
 assert.equal(simulateMultiStageFactory({materialStock:5}).status,'HOLD');
 assert.equal(simulateMultiStageFactory({materialStock:[]}).status,'HOLD');
});
