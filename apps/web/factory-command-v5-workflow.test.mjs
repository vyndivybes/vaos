import test from 'node:test';
import assert from 'node:assert/strict';
import {getCommandFacility} from './factory-command-v5-facilities.mjs';
import {buildEnhancedScenarioParams} from './factory-twin-enhanced-scenario.mjs';
import engine from './factory-twin-enhanced-des.mjs';
import {buildDesMotionFrames,DES_MOTION_ASSETS,desAnimationDirective} from './factory-command-v5-des-motion.mjs';
import {INDUSTRIAL_LAYOUT} from './factory-twin-industrial-layout.mjs';

const nominal='NOMINAL_300_CONSTRAINED', stress='QUALITY_STRESS_300_CONSTRAINED';

test('workflow projects seeded enhanced DES evidence onto existing workcells',async()=>{
 const module=await import('./factory-command-v5-workbench.mjs');
 assert.equal(typeof module.runManufacturingWorkflow,'function');
 for(const scenario of [nominal,stress]){
  const e=module.runManufacturingWorkflow(scenario);
  const r=engine.runEventDrivenSimulation({...buildEnhancedScenarioParams(scenario),recordEvents:true});
  assert.equal(e.status,'SCENARIO_ONLY');
  for(const id of Object.keys(DES_MOTION_ASSETS))assert.ok(e.motionFrames.some(f=>f.active.includes(id)),id);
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

test('DES motion follows mapped transitions, coalesces ties and stops at the horizon',()=>{
 for(const [id,assetId] of Object.entries(DES_MOTION_ASSETS))assert.equal(INDUSTRIAL_LAYOUT.find(p=>p.id===id)?.assetId,assetId);
 const a='PLY_CUTTING-1',b='MACHINING-1';
 const events=[[1,'STAGE_START',a],[1,'STAGE_START',b],[2,'STAGE_PAUSE',a],[3,'MACHINE_FAILURE',b],
  [4,'REPAIR_COMPLETE',b],[5,'STAGE_RESUME',a],[5,'STAGE_RESUME',b],[6,'STAGE_COMPLETE',a],
  [7,'STAGE_START','ASSEMBLY-1'],[12,'STAGE_COMPLETE',b]]
  .map(([timeMin,kind,equipmentId])=>Object.freeze({timeMin,kind,equipmentId}));
 const frames=buildDesMotionFrames(Object.freeze(events),10);
 assert.deepEqual(frames.map(({timeMin,active})=>[timeMin,active]),
  [[0,[]],[1,[a,b]],[2,[b]],[3,[]],[4,[]],[5,[a,b]],[6,[b]],[7,[b,'ASSEMBLY-1']],[10,[]]]);
 assert.equal(frames.at(-1).ended,true);
 assert.deepEqual(buildDesMotionFrames(events,10),frames);
});

test('All modeled equipment IDs are mapped to canonical physical concept placements',()=>{
 for(const scenario of [nominal,stress]){
  const params=buildEnhancedScenarioParams(scenario);
  assert.deepEqual(Object.keys(DES_MOTION_ASSETS).sort(),params.equipment.map(x=>x.equipmentId).sort());
 }
});
test('DES state separates running, paused, down, repaired, idle and horizon',()=>{
 const id='AUTOCLAVE-1';
 const events=[[0,'STAGE_START'],[2,'STAGE_PAUSE'],[3,'MACHINE_FAILURE'],[4,'REPAIR_COMPLETE'],[5,'STAGE_RESUME'],[6,'STAGE_COMPLETE']]
  .map(([timeMin,kind])=>({timeMin,kind,equipmentId:id}));
 const frames=buildDesMotionFrames(events,8);
 assert.deepEqual(frames.map(f=>f.states[id]??'idle'),['running','paused','down','idle','running','idle','idle']);
 assert.equal(frames.at(-1).ended,true);
 assert.deepEqual(frames.at(-1).active,[]);
 assert.deepEqual(buildDesMotionFrames([],0),[{timeMin:0,active:[],states:{},event:null,ended:true}]);
});
test('DES animation interlocks prevent cycling the autoclave door during a modeled cure and preserve paused mechanisms',()=>{
 const opts={playing:true,reducedMotion:false};
 const frame={active:['AUTOCLAVE-1','PLY_CUTTING-1'],states:{'AUTOCLAVE-1':'running','PLY_CUTTING-1':'running'}};
 assert.equal(desAnimationDirective('AUTOCLAVE-1',frame,opts),'RESET');
 assert.equal(desAnimationDirective('PLY_CUTTING-1',frame,opts),'PLAY');
 assert.equal(desAnimationDirective('PLY_CUTTING-1',{states:{'PLY_CUTTING-1':'paused'}},opts),'PAUSE');
 assert.equal(desAnimationDirective('PLY_CUTTING-1',{states:{'PLY_CUTTING-1':'down'}},opts),'PAUSE');
 assert.equal(desAnimationDirective('PLY_CUTTING-1',{states:{'PLY_CUTTING-1':'idle'}},opts),'RESET');
 assert.equal(desAnimationDirective('PLY_CUTTING-1',frame,{...opts,playing:false}),'PAUSE');
 assert.equal(desAnimationDirective('PLY_CUTTING-1',frame,{...opts,reducedMotion:true}),'RESET');
 assert.equal(desAnimationDirective('AUTOCLAVE-1',null,opts),'PLAY');
});
