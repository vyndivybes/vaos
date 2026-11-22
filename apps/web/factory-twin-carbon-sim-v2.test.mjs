import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateCarbonFactory,compareCarbonScenarios,DEFAULT_CARBON_PROCESS} from './factory-twin-carbon-sim-v2.mjs';
test('default carbon plant uses 4 assembly stations and baseline shift',()=>{
 const r=simulateCarbonFactory();
 assert.equal(r.status,'SCENARIO');assert.equal(r.input.stations,4);
 assert.equal(r.input.cycleMinutes,90);assert.equal(r.input.shiftHours,8);
 assert.equal(r.physicalFactoryVerified,false);assert.equal(r.productionWriteAuthorized,false);
});
test('batch cure constrains product output to available cured frames',()=>{
 const small=simulateCarbonFactory({cureBatchSize:1,cureCycleMinutes:360});
 const large=simulateCarbonFactory({cureBatchSize:12,cureCycleMinutes:120});
 assert.ok(small.goodBicyclesPerShift<=large.goodBicyclesPerShift);
 assert.equal(small.curedFramesPerShift,1);
});
test('zero labor, stock or yield prevents finished goods',()=>{
 for(const x of [{availableOperators:0},{materialStock:{frames:0}},{qaYieldPercent:0}]){
  const r=simulateCarbonFactory(x);
  assert.equal(r.goodBicyclesPerShift,0);
 }
});
test('quality losses and energy produce indicative costs without falsely certifying manufacturing',()=>{
 const r=simulateCarbonFactory({qaYieldPercent:80,reworkPercent:15});
 assert.ok(r.goodBicyclesPerShift<=r.assembledPerShift);
 assert.ok(Number.isFinite(r.energyKwhPerShift));
 assert.ok(r.indicativeUnitCost===null||Number.isFinite(r.indicativeUnitCost));
 assert.equal(r.complianceCertified,false);
});
test('comparison results and process validations fail closed',()=>{
 const r=compareCarbonScenarios({}, {availableOperators:1});
 assert.equal(r.kind,'WHAT_IF');assert.equal(r.productionWriteAuthorized,false);
 assert.equal(simulateCarbonFactory({cureBatchSize:-4}).status,'HOLD');
 assert.ok(DEFAULT_CARBON_PROCESS.length>=5);
});
