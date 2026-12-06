import test from 'node:test';
import assert from 'node:assert/strict';
import {getCommandFacility} from './factory-command-v5-facilities.mjs';
import {buildEnhancedScenarioParams} from './factory-twin-enhanced-scenario.mjs';
import engine from './factory-twin-enhanced-des.mjs';

const nominal='NOMINAL_300_CONSTRAINED', stress='QUALITY_STRESS_300_CONSTRAINED';

test('workflow projects seeded enhanced DES evidence onto existing workcells',async()=>{
 const module=await import('./factory-command-v5-workbench.mjs');
 assert.equal(typeof module.runManufacturingWorkflow,'function');
 for(const scenario of [nominal,stress]){
  const e=module.runManufacturingWorkflow(scenario);
  const r=engine.runEventDrivenSimulation({...buildEnhancedScenarioParams(scenario),recordEvents:true});
  assert.equal(e.status,'SCENARIO_ONLY');
  assert.equal(e.conserved,true);
  assert.deepEqual(e.assembly.map(s=>s.id),['ASSEMBLY-1','ASSEMBLY-2','ASSEMBLY-3','ASSEMBLY-4']);
  for(const row of [...e.stages,...e.assembly]){
   assert.ok(getCommandFacility(row.zone));
   const events=r.eventLog.filter(ev=>ev.kind==='STAGE_COMPLETE'&&(row.id?ev.equipmentId===row.id:ev.stage===row.stage));
   assert.equal(row.jobs,events.length);
   assert.equal(row.units,events.reduce((n,ev)=>n+ev.items.length,0)/(row.stage==='ASSEMBLY'?2:1));
  }
  assert.equal(e.dispatch.saleable,r.completedSaleableBicycles);
  assert.equal(e.dispatch.sampled,r.destructiveSamplesTaken);
  assert.equal(e.dispatch.scrapped,r.scrappedBikes);
  assert.equal(e.dispatch.completed,e.dispatch.saleable+e.dispatch.sampled+e.dispatch.scrapped);
  assert.deepEqual(e.example,r.finishedGenealogy[0]);
  assert.equal(e.example.frameVariant,e.example.forkVariant);
  assert.ok(e.stages.filter(s=>/^(FRAME|FORK)_(LAYUP|MOULDING)$/.test(s.stage)).every(s=>s.units>0));
  assert.equal(e.stages.filter(s=>/^(FRAME|FORK)_(LAYUP|MOULDING)$/.test(s.stage)).length,4);
  assert.equal(e.dispatch.sampled>0,scenario===stress);
 }
 assert.throws(()=>module.runManufacturingWorkflow('OTHER'),/Unknown enhanced scenario/);
});
