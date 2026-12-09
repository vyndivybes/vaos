import test from 'node:test';
import assert from 'node:assert/strict';
import {createRobotSimulation,ROBOT_CATALOG} from './factory-robot-material-flow.mjs';
test('three robot candidates are scenario-only with independent task lanes',()=>{
 assert.equal(ROBOT_CATALOG.length,3);
 assert.equal(new Set(ROBOT_CATALOG.map(x=>x.id)).size,3);
 assert.ok(ROBOT_CATALOG.every(x=>x.physicalAuthorized===false));
});
test('receive, identify, allocate, retrieve and handover conserve exact lot quantity',()=>{
 const sim=createRobotSimulation();
 assert.equal(sim.receive({id:'LOT-A',kind:'material',sku:'PREPREG-A',qty:4}).ok,true);
 assert.equal(sim.receive({id:'LOT-A',kind:'material',sku:'PREPREG-A',qty:4}).ok,false);
 assert.equal(sim.request({id:'REQ-1',kind:'material',sku:'PREPREG-A',qty:2}).ok,true);
 assert.equal(sim.request({id:'REQ-2',kind:'material',sku:'PREPREG-A',qty:3}).ok,false);
 const s=sim.snapshot();
 assert.equal(s.inventory[0].qty,4);assert.equal(s.inventory[0].reserved,2);
 assert.equal(sim.handover('REQ-1').ok,true);
 assert.equal(sim.handover('REQ-1').ok,false);
 assert.equal(sim.snapshot().inventory[0].qty,2);
});
test('ply kits cannot mix regions or revisions, and missing stock stays unavailable',()=>{
 const sim=createRobotSimulation();
 assert.equal(sim.receive({id:'PLY-A',kind:'ply',sku:'FRAME-R56-Z1-45',qty:3}).ok,true);
 assert.equal(sim.request({id:'P1',kind:'ply',sku:'FRAME-R56-Z2-45',qty:1}).ok,false);
 assert.equal(sim.request({id:'P2',kind:'ply',sku:'FRAME-R56-Z1-45',qty:2}).ok,true);
 assert.equal(sim.handover('P2').ok,true);
 assert.equal(sim.snapshot().inventory[0].qty,1);
});
test('paint sequence is interlocked, simulation only, and replay safe',()=>{
 const sim=createRobotSimulation();
 assert.equal(sim.coat({id:'COAT1',part:'FRAME-01',fixtureReady:false,boothReady:true,recipe:'DEMO'}).ok,false);
 assert.equal(sim.coat({id:'COAT1',part:'FRAME-01',fixtureReady:true,boothReady:true,recipe:'DEMO'}).ok,true);
 assert.equal(sim.coat({id:'COAT1',part:'FRAME-01',fixtureReady:true,boothReady:true,recipe:'DEMO'}).ok,false);
 assert.equal(sim.snapshot().physicalAuthorized,false);
 assert.equal(sim.snapshot().jobs[0].state,'SIMULATED_COMPLETE');
});
test('bad quantities, missing inputs and external command fields are rejected',()=>{
 const sim=createRobotSimulation();
 for(const qty of [0,-1,1.2,Infinity])assert.equal(sim.receive({id:'L',kind:'ply',sku:'X',qty}).ok,false);
 assert.equal(sim.receive({id:'L',kind:'ply',sku:'X',qty:1,physicalAuthorized:true}).ok,false);
 assert.equal(sim.request(null).ok,false);
 assert.equal(sim.snapshot().inventory.length,0);
});
