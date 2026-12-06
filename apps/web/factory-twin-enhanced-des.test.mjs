import test from 'node:test';
import assertNode from 'node:assert/strict';
import enhanced from './factory-twin-enhanced-des.mjs';
const fixture=(overrides={})=>{const stages=["COLD_STORAGE","PLY_CUTTING","KITTING","FRAME_LAYUP","FORK_LAYUP","FRAME_MOULDING","FORK_MOULDING","DEMOULDING","MACHINING","INSPECTION","SURFACE_PREP","PAINTING","DRYING","ASSEMBLY","DISPATCH"];return {seed:12345,targetSaleable:3,grossStarts:3,yieldRate:1,workingDays:3,shiftHours:8,effectiveAvailability:1,autoclaveRate:0,explicitDowntime:false,frameMouldCount:2,forkMouldCount:2,stages:stages.map(stage=>({stage,batchSize:1,maxBatchWaitMin:0,baseDurationMin:2,setupDurationMin:0,scrapRate:0,reworkRate:0})),equipment:stages.map(stage=>({stage,equipmentId:stage,requiredSkill:stage})),operators:stages.map(stage=>({operatorId:stage,skills:[stage],availableAtMin:0})),...overrides}};
const assert=(x,m)=>assertNode.ok(x,m);
const scenarios=[["daily release exact and chronological",e=>{const r=e.runEventDrivenSimulation(fixture({dailyRelease:[1,1,1]}));assert(r.completedSaleableBicycles===3&&r.conserved,"3 conserved");const x=r.eventLog.filter(x=>x.kind==="ORDER_RELEASE");assert(x.length===3&&x[0].timeMin===0&&x[1].timeMin===1440&&x[2].timeMin===2880,"exact daily release");assert(r.eventLog.filter(x=>x.kind==="STAGE_START"&&x.stage==="COLD_STORAGE"&&x.timeMin<1440).length===2,"no early release");}],
["finite WIP and transport actually enforced",e=>{const r=e.runEventDrivenSimulation(fixture({dailyRelease:[3,0,0],bufferCapacity:{COLD_STORAGE:2,PLY_CUTTING:1,ASSEMBLY:2},transport:{capacity:1,durationMin:3}}));assert(r.conserved&&r.completedSaleableBicycles===3,"conserved throughput "+JSON.stringify({n:r.completedSaleableBicycles,wip:r.wipCounts,blocked:r.blockedOutputs}));assert(r.peakBufferOccupancy.COLD_STORAGE<=2&&r.peakBufferOccupancy.PLY_CUTTING<=1&&r.peakBufferOccupancy.ASSEMBLY<=2,"cap exceeded");assert(r.peakTransportInUse===1&&r.eventLog.some(x=>x.kind==="TRANSPORT_START"),"transport absent");const starts=r.eventLog.filter(x=>x.kind==="TRANSPORT_START");const ends=r.eventLog.filter(x=>x.kind==="TRANSPORT_ARRIVE");assert(starts.every(s=>ends.some(z=>z.transferId===s.transferId&&z.timeMin-s.timeMin===3)),"transport latency missing");}],
["BOM consumes stock and prevents phantom production",e=>{const r=e.runEventDrivenSimulation(fixture({dailyRelease:[3,0,0],scenarioBom:{componentKit:1,prepregKit:2},openingInventory:{componentKit:2,prepregKit:4}}));assert(r.completedSaleableBicycles===2&&r.admittedGrossStarts===2&&r.unadmittedOrders===1&&r.conserved,"material limit");assert(r.remainingInventory.componentKit===0&&r.remainingInventory.prepregKit===0,"stock not consumed");}],
["variant genealogy preserves compatible pairs",e=>{const r=e.runEventDrivenSimulation(fixture({dailyRelease:[3,0,0],productVariants:["Road","Gravel","Road"],bufferCapacity:{ASSEMBLY:2}}));assert(r.completedSaleableBicycles===3&&r.finishedGenealogy.every(g=>g.frameVariant===g.forkVariant&&g.frameVariant),"mismatch or deadlock "+r.completedSaleableBicycles);}],
["zero buffer remains blocked and conserved",e=>{const r=e.runEventDrivenSimulation(fixture({dailyRelease:[3,0,0],bufferCapacity:{PLY_CUTTING:0}}));assert(r.completedSaleableBicycles===0&&r.conserved&&r.peakBufferOccupancy.PLY_CUTTING===0&&r.blockedOutputs>0,"blocked inventory lost");}],
["invalid daily release rejected",e=>{let threw=false;try{e.runEventDrivenSimulation(fixture({dailyRelease:[1,1,0]}))}catch{threw=true}assert(threw,"invalid release not rejected");}],
["operator calendar prevents premature starts",e=>{const p=fixture({dailyRelease:[3,0,0]});p.operators.find(x=>x.operatorId==="COLD_STORAGE").shiftStartMin=60;p.operators.find(x=>x.operatorId==="COLD_STORAGE").shiftEndMin=120;const r=e.runEventDrivenSimulation(p);assert(r.conserved&&r.completedSaleableBicycles===3,"calendar throughput");assert(r.eventLog.filter(x=>x.kind==="STAGE_START"&&x.stage==="COLD_STORAGE").every(x=>x.timeMin%1440>=60&&x.timeMin%1440<120),"calendar violation");}],
["missing skill prevents work without losing inventory",e=>{const p=fixture({dailyRelease:[3,0,0]});p.operators=p.operators.filter(x=>x.operatorId!=="ASSEMBLY");const r=e.runEventDrivenSimulation(p);assert(r.conserved&&r.completedSaleableBicycles===0,"skill bypass");}],
["deterministic replay",e=>{const p=fixture({dailyRelease:[1,1,1],bufferCapacity:{ASSEMBLY:2},transport:{capacity:1,durationMin:3}});assert(JSON.stringify(e.runEventDrivenSimulation(p))===JSON.stringify(e.runEventDrivenSimulation(p)),"non-deterministic replay");}]];
for(const [name,fn] of scenarios)test(name,()=>fn(enhanced));

test('failure interrupts active machinery and repair resumes the remaining operation', () => {
  const p = fixture({explicitDowntime: true, grossStarts: 1, targetSaleable: 1});
  for (const equipment of p.equipment) {
    equipment.mtbfHours = 1000;
    equipment.mttrMinutes = 5;
    equipment.pmIntervalMinutes = 10000;
    equipment.pmDurationMinutes = 5;
  }
  p.equipment[0].mtbfHours = 0.4;
  p.stages[0].baseDurationMin = 15;
  const result = enhanced.runEventDrivenSimulation(p);
  const events = result.eventLog.filter(event => event.equipmentId === 'COLD_STORAGE');
  const pause = events.find(event => event.kind === 'STAGE_PAUSE' && event.detail === 'MACHINE_FAILURE');
  assertNode.ok(pause);
  const repair = events.find(event => event.kind === 'REPAIR_COMPLETE' && event.timeMin > pause.timeMin);
  assertNode.equal(repair.timeMin - pause.timeMin, 5);
  assertNode.ok(events.some(event => event.kind === 'STAGE_RESUME' && event.jobId === pause.jobId &&
    event.timeMin === repair.timeMin));
  assertNode.equal(result.completedSaleableBicycles, 1);
  assertNode.ok(result.conserved);
});

test('one cross-skilled operator never holds two active jobs', () => {
  const p = fixture();
  p.operators = [{operatorId: 'OP-FLEX', skills: p.stages.map(stage => stage.stage), availableAtMin: 0}];
  const result = enhanced.runEventDrivenSimulation(p);
  const active = new Set();
  for (const event of result.eventLog) {
    if (event.kind === 'STAGE_START' || event.kind === 'STAGE_RESUME') {
      assertNode.equal(event.operatorId, 'OP-FLEX');
      assertNode.equal(active.size, 0);
      active.add(event.jobId);
    } else if (event.kind === 'STAGE_PAUSE' || event.kind === 'STAGE_COMPLETE') {
      assertNode.ok(active.delete(event.jobId));
    }
  }
  assertNode.equal(active.size, 0);
  assertNode.equal(result.completedSaleableBicycles, 3);
  assertNode.ok(result.conserved);
});
