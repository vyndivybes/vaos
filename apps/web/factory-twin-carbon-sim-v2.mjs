import {simulateMultiStageFactory,DEFAULT_MATERIAL_STOCK} from './factory-twin-flow.mjs';
import {normalizeScenario} from './factory-twin-planning.mjs';
export const DEFAULT_CARBON_PROCESS=Object.freeze([
 {id:'cutting',name:'CFRP cutting & ply preparation'},
 {id:'layup',name:'Composite layup'},
 {id:'curing',name:'Batch resin curing'},
 {id:'trimming',name:'CNC trimming & extraction'},
 {id:'inspection',name:'NDT / frame QA'},
 {id:'assembly',name:'Bicycle assembly'},
 {id:'finalQA',name:'Final bicycle inspection'}
]);
const range=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const hold=reason=>({status:'HOLD',reason,productionWriteAuthorized:false,physicalFactoryVerified:false});
export function simulateCarbonFactory(raw={}){
 const input=normalizeScenario(raw);
 const cureBatchSize=raw.cureBatchSize??6,cureCycleMinutes=raw.cureCycleMinutes??180,
  autoclaves=raw.autoclaves??1,availableOperators=raw.availableOperators??10,qaYieldPercent=raw.qaYieldPercent??95,
  reworkPercent=raw.reworkPercent??5,energyKwhPerBatch=raw.energyKwhPerBatch??36,
  energyTariff=raw.energyTariff??9,materialCostPerUnit=raw.materialCostPerUnit??18000,
  laborCostPerUnit=raw.laborCostPerUnit??2500;
 if(!Number.isSafeInteger(autoclaves)||!range(autoclaves,1,20)||
  !Number.isSafeInteger(cureBatchSize)||!range(cureBatchSize,1,100)||
  !range(cureCycleMinutes,1,1440)||!Number.isInteger(availableOperators)||
  !range(availableOperators,0,1000)||!range(qaYieldPercent,0,100)||
  !range(reworkPercent,0,100)||!range(energyKwhPerBatch,0,100000)||
  !range(energyTariff,0,1000)||!range(materialCostPerUnit,0,10000000)||
  !range(laborCostPerUnit,0,10000000))
  return hold('INVALID_PROCESS_PARAMETERS');
 const effectiveMinutes=input.shiftHours*60*input.utilizationPercent/100;
 const batches=Math.floor(effectiveMinutes/cureCycleMinutes)*autoclaves;
 const curedFramesPerShift=batches*cureBatchSize;
 const supply={...DEFAULT_MATERIAL_STOCK,...raw.materialStock};
 if(Object.keys(supply).some(k=>!Object.hasOwn(DEFAULT_MATERIAL_STOCK,k))||
  Object.values(supply).some(v=>!Number.isSafeInteger(v)||v<0||v>100000))return hold('INVALID_MATERIALS');
 // Conservative allocation: one operator per active resource, with assembly teams prioritized by model.
 const staffedAssemblyStations=Math.min(input.stations,availableOperators);
 const constrainedFrames=Math.min(supply.frames,curedFramesPerShift);
 const effectiveStock={...supply,frames:constrainedFrames};
 const flow=simulateMultiStageFactory({...input,stations:staffedAssemblyStations||1,
  materialStock:effectiveStock});
 if(flow.status!=='SCENARIO')return hold('INVALID_ROUTING');
 const assembledPerShift=availableOperators===0?0:flow.completedPerShift;
 const nonconforming=Math.ceil(assembledPerShift*(100-qaYieldPercent)/100);
 const reworkTarget=Math.floor(nonconforming*reworkPercent/100);
 // Rework is a work-in-process hold; we do not invent post-repair acceptance.
 const goodBicyclesPerShift=Math.max(0,assembledPerShift-nonconforming);
 const energyKwhPerShift=batches*energyKwhPerBatch;
 const indicativeUnitCost=goodBicyclesPerShift>0
  ?Math.round((assembledPerShift*(materialCostPerUnit+laborCostPerUnit)+
   energyKwhPerShift*energyTariff)/goodBicyclesPerShift):null;
 const constraints=[
  {name:'Cure batch capacity',capacity:curedFramesPerShift},
  {name:'Available component kits',capacity:Math.min(...Object.values(supply))},
  {name:'Staffed assembly',capacity:staffedAssemblyStations*Math.floor(effectiveMinutes/input.cycleMinutes)},
  {name:'Downstream flow',capacity:assembledPerShift}
 ].sort((a,b)=>a.capacity-b.capacity);
 return {kind:'CARBON_FACTORY_SCENARIO',status:'SCENARIO',input,
  autoclaves,cureBatchSize,cureCycleMinutes,batches,curedFramesPerShift,
  availableOperators,staffedAssemblyStations,assembledPerShift,
  goodBicyclesPerShift,qualityHolds:nonconforming,reworkCandidates:reworkTarget,
  qaYieldPercent,energyKwhPerShift,indicativeUnitCost,
  projectedGoodPerMonth:goodBicyclesPerShift*input.workingDays,
  monthlyShortfall:Math.max(0,input.demandPerMonth-goodBicyclesPerShift*input.workingDays),
  constraint:constraints[0].name,queue:flow.wipAtShiftEnd,
  materialStock:effectiveStock,flow,
  physicalFactoryVerified:false,productionWriteAuthorized:false,complianceCertified:false,
  provenance:'HYPOTHETICAL_PARAMETERS_ONLY',
  caveat:'Simplified batch-capacity and deterministic routing envelope, not validated physical time, scrap/rework clearance, staffing schedule, resin process, or independently calibrated discrete-event model.'};
}
export function compareCarbonScenarios(base={},alternative={}){
 const a=simulateCarbonFactory(base),b=simulateCarbonFactory(alternative);
 if(a.status!=='SCENARIO'||b.status!=='SCENARIO')return hold('INVALID_COMPARISON');
 return {kind:'WHAT_IF',status:'SCENARIO',base:a,alternative:b,
  differenceGoodPerShift:b.goodBicyclesPerShift-a.goodBicyclesPerShift,
  differenceEnergyKwh:b.energyKwhPerShift-a.energyKwhPerShift,
  productionWriteAuthorized:false,physicalFactoryVerified:false};
}
