import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateFactoryScenario,normalizeScenario,starterLayout,validateFactoryLayout,
 FACTORY_PROCESS,FACTORY_AGENTS,zoneAgents,factoryReview} from './factory-twin-planning.mjs';
test('starter plan has six separated areas',()=>{
 const r=validateFactoryLayout(starterLayout());assert.equal(r.ok,true);
 assert.equal(FACTORY_PROCESS.length,5);assert.equal(FACTORY_AGENTS.length,8);
});
test('layout rejects duplicates, malicious values and overlaps',()=>{
 const zones=starterLayout();assert.equal(validateFactoryLayout([...zones.slice(0,5),zones[0]]).ok,false);
 assert.equal(validateFactoryLayout(zones.map((z,i)=>i===0?{...z,x:Infinity}:z)).ok,false);
 assert.equal(validateFactoryLayout(zones.map((z,i)=>i===0?{...z,x:zones[1].x,z:zones[1].z}:z)).reason,'ZONES_OVERLAP');
 assert.equal(validateFactoryLayout([{}]).ok,false);
});
test('capacity calculation is deterministic, bounded and non-authorizing',()=>{
 const a=calculateFactoryScenario(),b=calculateFactoryScenario();
 assert.deepEqual(a,b);assert.equal(a.kind,'SCENARIO');assert.equal(a.productionWriteAuthorized,false);
 assert.equal(a.goodPerMonth,a.goodPerShift*22);
 assert.equal(a.shortage,Math.max(0,90-a.goodPerMonth));
});
test('all zero material / yield produces no false production or divide by zero',()=>{
 for(const field of ['materialAvailabilityPercent','firstPassYieldPercent']){
  const result=calculateFactoryScenario({[field]:0});
  assert.equal(result.goodPerShift,0);assert.equal(result.indicativeUnitCost,null);
 }
});
test('inputs clamp, unknown fields are discarded',()=>{
 const x=normalizeScenario({stations:Infinity,shiftHours:-99,cycleMinutes:0,evil:'TOKEN'});
 assert.equal(x.stations,4);assert.equal(x.shiftHours,1);assert.equal(x.cycleMinutes,5);
 assert.equal(Object.hasOwn(x,'evil'),false);
});
test('JARVIS scenario review never claims real data or execution authority',()=>{
 const r=factoryReview('production',{demandPerMonth:500});
 assert.equal(r.source,'USER_INPUT_ONLY');assert.equal(r.actionAuthorized,false);
 assert.ok(r.agents.includes('Manufacturing'));
 assert.ok(zoneAgents('store01').some(a=>a.name==='Inventory'));
});
