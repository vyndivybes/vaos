import test from 'node:test';
import assert from 'node:assert/strict';
import {createRobotSimulation,ROBOT_CELLS} from './factory-robot-simulation.mjs';
test('vendor-specific catalog is scenario-only with no hardware authority',()=>{
 assert.deepEqual(ROBOT_CELLS.map(x=>x.payloadKg),[7,5,25]);
 assert.deepEqual(ROBOT_CELLS.map(x=>x.reachM),[.911,1.3,1.831]);
 assert.ok(ROBOT_CELLS.every(x=>x.physicalAuthorized===false));
});
test('cleanroom and store sort and issue the exact requested material; reject duplicates and missing stock',()=>{
 const s=createRobotSimulation();
 for(const [cell,item] of [['ply','PLY-DEMO-01'],['store','KIT-DEMO-01']]){
  assert.equal(s.submit(cell,'issue',item).ok,false);
  assert.equal(s.submit(cell,'store',item).ok,true);
  assert.equal(s.submit(cell,'store',item).ok,false);
  for(let i=0;i<4;i++)s.step(cell);
  assert.equal(s.snapshot()[cell].inventory[0].item,item);
  assert.equal(s.submit(cell,'issue',item).ok,true);
  for(let i=0;i<4;i++)s.step(cell);
  assert.equal(s.snapshot()[cell].inventory.length,0);
  assert.equal(s.snapshot()[cell].handover,item);
  assert.equal(s.submit(cell,'issue',item).ok,false);
 }
});
test('paint sequence requires synthetic fixture admission and ends in inspection hold',()=>{
 const s=createRobotSimulation();
 assert.equal(s.submit('paint','coat','FRAME-DEMO-01').ok,false);
 assert.equal(s.submit('paint','coat','FRAME-DEMO-01',{fixtureReady:true}).ok,true);
 for(let i=0;i<4;i++)s.step('paint');
 assert.equal(s.snapshot().paint.status,'INSPECTION_HOLD');
 assert.equal(s.submit('paint','coat','FRAME-DEMO-01',{fixtureReady:true}).ok,false);
});
test('invalid task, item, material, and hardware requests fail without changing state',()=>{
 const s=createRobotSimulation(),before=s.snapshot();
 for(const args of [['store','store','unknown'],['ply','store','KIT-DEMO-01'],['paint','issue','FRAME-DEMO-01'],['store','store','KIT-DEMO-01',{physicalAuthorized:true}]]){
  assert.equal(s.submit(...args).ok,false);
 }
 assert.deepEqual(s.snapshot(),before);
});
