import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIVE_FACTORY_BASELINE,FACTORY_BASELINE_SCHEMA,proposeFactoryBaselineRevision,validateFactoryBaseline} from './factory-twin-baseline.mjs';
test('VAOS industry baseline is enabled for planning, not physical operation',()=>{
 assert.equal(ACTIVE_FACTORY_BASELINE.status,'ACTIVE_FOR_SIMULATION');
 assert.equal(ACTIVE_FACTORY_BASELINE.version,'1.0.0');
 assert.equal(ACTIVE_FACTORY_BASELINE.process.stations,4);
 assert.equal(ACTIVE_FACTORY_BASELINE.process.cycleMinutes,90);
 assert.equal(ACTIVE_FACTORY_BASELINE.process.shiftHours,8);
 assert.equal(ACTIVE_FACTORY_BASELINE.process.utilizationPercent,75);
 assert.equal(ACTIVE_FACTORY_BASELINE.controls.machineWritesAllowed,false);
 assert.equal(ACTIVE_FACTORY_BASELINE.controls.sourceVerified,false);
});
test('versioned baseline revision requires evidence and cannot grant physical authority',()=>{
 const review=proposeFactoryBaselineRevision(ACTIVE_FACTORY_BASELINE,{
  version:'1.1.0',changeTicket:'ECO-2026-0001',reviewedBy:'Engineering Lead',
  modifications:{stations:6}});
 assert.equal(review.status,'CHANGE_REVIEW_REQUIRED');
 assert.equal(review.proposed.process.stations,6);
 assert.equal(review.proposed.controls.machineWritesAllowed,false);
 assert.equal(review.activeVersion,'1.0.0');
 assert.equal(ACTIVE_FACTORY_BASELINE.process.stations,4);
});
test('invalid revisions fail closed',()=>{
 for(const change of [
  {version:'1.0.0',changeTicket:'ECO-2026-0001',reviewedBy:'Lead',modifications:{stations:6}},
  {version:'1.1.0',changeTicket:'ECO-2026-0001',reviewedBy:'Lead',modifications:{machineWritesAllowed:true}},
  {version:'1.1.0',changeTicket:'ECO-2026-0001',reviewedBy:'Lead',modifications:{cycleMinutes:-1}},
  {version:'1.1.0',changeTicket:'',reviewedBy:'Lead',modifications:{stations:6}}
 ]){
  assert.equal(proposeFactoryBaselineRevision(ACTIVE_FACTORY_BASELINE,change).status,'HOLD');
 }
});
test('baseline schema identity is exact and unverified upgrades are not activated',()=>{
 assert.equal(FACTORY_BASELINE_SCHEMA,'VAOS_FACTORY_BASELINE_V1');
 assert.equal(validateFactoryBaseline({...ACTIVE_FACTORY_BASELINE,version:'invalid'}).ok,false);
});
