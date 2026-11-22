/**
 * Visual-only factory command center model. No live data, telemetry, external writes,
 * purchases, approvals, machine commands or production-state mutation.
 */
import {FACTORY_ZONES} from './factory-twin-model.mjs';
export const FACTORY_HUD_ZONE_IDS=Object.freeze(FACTORY_ZONES.map(z=>z.id));
export function animatedFlowPosition(elapsedMs){
 const t=Number.isFinite(elapsedMs)?Math.max(0,elapsedMs):0;
 const phase=(t/3000)%5;
 return {segment:Math.floor(phase),progress:phase-Math.floor(phase)};
}
export function buildFactoryHud(flow,{activeZone='production'}={}){
 const valid=flow?.status==='SCENARIO'&&Number.isFinite(flow.completedPerShift)&&
  Array.isArray(flow.stages)&&flow.constraint;
 const zones=FACTORY_ZONES.map(z=>({
  id:z.id,name:z.name,selected:z.id===activeZone,status:'SIMULATED',
  liveTelemetry:false,source:'HYPOTHETICAL_FACTORY_MODEL'
 }));
 if(!valid)return {status:'HOLD',mode:'SIMULATION',liveVerified:false,
  completed:null,wip:null,released:null,bottleneck:null,utilization:null,
  stages:[],zones,qualityKpi:null,oee:null,robotsRunning:null,alerts:[
  {severity:'hold',title:'Simulation unavailable',detail:'Inputs or process evidence are invalid.',mode:'SCENARIO'}]};
 const material=flow.constraint.type==='MATERIAL';
 const alerts=[
  {severity:material?'warning':'info',title:(material?'Material supply':'Station bottleneck'),
   detail:flow.constraint.description,mode:'SCENARIO'},
  {severity:'info',title:'WIP at shift boundary',
   detail:String(flow.wipAtShiftEnd)+' hypothetical kits in process',mode:'SCENARIO'}
 ];
 if(flow.monthlyShortage>0)alerts.push({severity:'warning',title:'Demand shortfall',
  detail:String(flow.monthlyShortage)+' projected bicycles/month',mode:'SCENARIO'});
 return {status:'SCENARIO',mode:'SIMULATION',liveVerified:false,
  completed:flow.completedPerShift,wip:flow.wipAtShiftEnd,released:flow.releasedKits,
  bottleneck:flow.constraint.description,utilization:flow.input.utilizationPercent,
  effectiveMinutes:flow.effectiveMinutes,monthlyFinished:flow.projectedMonthlyFinished,
  qualityKpi:null,oee:null,robotsRunning:null,zones,alerts,
  stages:flow.stages.map(s=>({id:s.id,label:s.name,completed:s.completedWithinShift,
   started:s.startedWithinShift,parallelStations:s.parallelStations,
   queue:s.queueAtShiftEnd,cycleMinutes:s.cycleMinutes})),
  productionWriteAuthorized:false};
}
