/**
 * Deterministic, finite-shift bicycle production flow (scenario only).
 * Each released kit moves sequentially through stations with FIFO queues and
 * finite parallel resources. Work cannot finish before upstream operations.
 * No production/ERP/OT writes, observed data or external side effects.
 */
import {normalizeScenario} from './factory-twin-planning.mjs';

export const DEFAULT_PROCESS_STAGES=Object.freeze([
 {id:'kitting',name:'Material kitting',cycleMinutes:15,parallelStations:1},
 {id:'framePrep',name:'Frame preparation',cycleMinutes:30,parallelStations:2},
 {id:'drivetrain',name:'Drivetrain / brakes',cycleMinutes:45,parallelStations:2},
 {id:'assembly',name:'Final bicycle assembly',cycleMinutes:90,parallelStations:4},
 {id:'finalQA',name:'Final QA / torque checks',cycleMinutes:25,parallelStations:1},
 {id:'packing',name:'Packaging & dispatch readiness',cycleMinutes:20,parallelStations:1}
].map(x=>Object.freeze(x)));
export const DEFAULT_MATERIAL_STOCK=Object.freeze({
 frames:20,wheelsets:20,drivetrainKits:20,brakeSets:20,packingSets:20
});
const hold=reason=>({kind:'SIMULATED_FLOW',status:'HOLD',reason,completedPerShift:null,
 productionWriteAuthorized:false,actionAuthorized:false,physicalFactoryVerified:false});
const validInt=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
function stagesFrom(raw,scenario){
 if(raw!=null&&!Array.isArray(raw))return null;
 const stages=(raw??DEFAULT_PROCESS_STAGES).map(x=>({...x}));
 // Baseline assembly inputs remain adjustable in the existing scenario panel.
 if(raw==null){
  const assembly=stages.find(s=>s.id==='assembly');
  assembly.parallelStations=scenario.stations;
  assembly.cycleMinutes=scenario.cycleMinutes;
 }
 return stages;
}
export function simulateMultiStageFactory(raw={}){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return hold('INVALID_SCENARIO');
 if(raw.materialStock!=null&&(typeof raw.materialStock!=='object'||Array.isArray(raw.materialStock)))return hold('INVALID_MATERIAL_STOCK');
 const input=normalizeScenario(raw);
 const stages=stagesFrom(raw.stages,input);
 const validStages=Array.isArray(stages)&&stages.length===DEFAULT_PROCESS_STAGES.length&&
 stages.every((s,i)=>s.id===DEFAULT_PROCESS_STAGES[i].id&&
 validInt(s.cycleMinutes,1,1440)&&validInt(s.parallelStations,1,60));
 if(!validStages)return hold('INVALID_PROCESS_STAGES');
 const stock={...DEFAULT_MATERIAL_STOCK,...raw.materialStock};
 if(Object.keys(stock).some(k=>!Object.hasOwn(DEFAULT_MATERIAL_STOCK,k))||
 Object.keys(DEFAULT_MATERIAL_STOCK).some(k=>!validInt(stock[k],0,100000)))return hold('INVALID_MATERIAL_STOCK');
 // The founder's 75% utilization is the total net-effective shift factor; do not deduct downtime twice.
 const effectiveMinutes=input.shiftHours*60*input.utilizationPercent/100;
 const stageCapacities=stages.map(s=>({...s,
  theoreticalPerShift:Math.floor(effectiveMinutes/s.cycleMinutes)*s.parallelStations}));
 const assembly=stageCapacities.find(s=>s.id==='assembly');
 const constrainedSupply=Math.floor(assembly.theoreticalPerShift*input.materialAvailabilityPercent/100);
 const stockCap=Math.min(...Object.values(stock));
 // Bounded admission at shift start. No imaginary replenishment within the shift.
 const releasedKits=Math.min(stockCap,constrainedSupply,1000);
 const machines=stages.map(s=>Array(s.parallelStations).fill(0));
 const records=stageCapacities.map(s=>({id:s.id,name:s.name,parallelStations:s.parallelStations,
  cycleMinutes:s.cycleMinutes,theoreticalPerShift:s.theoreticalPerShift,
  startedWithinShift:0,completedWithinShift:0,queueAtShiftEnd:0,inProcessAtShiftEnd:0}));
 let completedPerShift=0,firstCompletionMinute=null,lastCompletionMinute=null;
 for(let kit=0;kit<releasedKits;kit++){
  let available=0;
  for(let j=0;j<stages.length;j++){
   const s=stages[j],resources=machines[j],minFree=Math.min(...resources);
   const index=resources.indexOf(minFree);
   const start=Math.max(available,minFree),finish=start+s.cycleMinutes;
   resources[index]=finish;
   if(start<effectiveMinutes)records[j].startedWithinShift++;
   if(finish<=effectiveMinutes)records[j].completedWithinShift++;
   else if(start<effectiveMinutes)records[j].inProcessAtShiftEnd++;
   else if(available<=effectiveMinutes)records[j].queueAtShiftEnd++;
   available=finish;
  }
  if(available<=effectiveMinutes){
   completedPerShift++;
   firstCompletionMinute ??=available;
   lastCompletionMinute=available;
  }
 }
 const limitingStage=stageCapacities.reduce((a,b)=>b.theoreticalPerShift<a.theoreticalPerShift?b:a);
 const constraint=stockCap<limitingStage.theoreticalPerShift||constrainedSupply<limitingStage.theoreticalPerShift
 ?{type:'MATERIAL',stageId:null,description:'Insufficient complete material kits / availability',
    maxStarts:releasedKits,limitingMaterial:stockCap<=constrainedSupply?Object.keys(stock).find(k=>stock[k]===stockCap)||null:null}
 :{type:'STAGE',stageId:limitingStage.id,description:limitingStage.name,
    theoreticalPerShift:limitingStage.theoreticalPerShift};
 const workingDays=input.workingDays;
 const projectedMonthlyFinished=completedPerShift*workingDays;
 const materialShortages=Object.entries(stock).filter(([,n])=>n<assembly.theoreticalPerShift)
 .map(([id,onHand])=>({id,onHand,shortfall:assembly.theoreticalPerShift-onHand}));
 const remainingStock=Object.fromEntries(Object.entries(stock).map(([id,n])=>[id,n-releasedKits]));
 return {kind:'SIMULATED_FLOW',status:'SCENARIO',source:'USER_HYPOTHETICAL_INPUT',
 readOnly:true,productionWriteAuthorized:false,actionAuthorized:false,physicalFactoryVerified:false,
 purchaseOrderCreated:false,input,stages:records,effectiveMinutes,materialShortages,
 releasedKits,completedPerShift,wipAtShiftEnd:releasedKits-completedPerShift,
 queuedAtShiftEnd:records.reduce((sum,s)=>sum+s.queueAtShiftEnd,0),
 processingAtShiftEnd:records.reduce((sum,s)=>sum+s.inProcessAtShiftEnd,0),
 firstCompletionMinute,lastCompletionMinute,remainingStock,constraint,
 projectedMonthlyFinished,monthlyShortage:Math.max(0,input.demandPerMonth-projectedMonthlyFinished),
 caveat:'Cold-start deterministic FIFO flow with separate station pools, full BOM kit issued at release, no replenishment, changeovers, separate downtime losses, stochastic failures, rework, shift-to-shift WIP carryover, resource sharing or validated factory timings. Intermediate queues are modeled without physical buffer capacity limits.'};
}
