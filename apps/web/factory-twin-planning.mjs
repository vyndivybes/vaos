/**
 * VAOS Factory Twin planning kernel.
 * Deterministic, no network, payment, actuation, inventory mutation or authority.
 * Quantities below are user-supplied scenario values, never observed production data.
 */
import {FACTORY_ZONES} from './factory-twin-model.mjs';
const bounded=(value,min,max,fallback)=>Number.isFinite(Number(value))?Math.min(max,Math.max(min,Number(value))):fallback;
export const STARTER_SCENARIO=Object.freeze({
 stations:4,shiftHours:8,cycleMinutes:90,utilizationPercent:75,workingDays:22,
 materialAvailabilityPercent:90,firstPassYieldPercent:95,downtimePercent:5,
 demandPerMonth:90,unitMaterialCost:18000,unitLaborCost:2500,energyCostPerShift:1200,
});
export function normalizeScenario(raw={}){
 const s={...STARTER_SCENARIO};
 for(const [key,lo,hi] of [
  ['stations',1,60],['shiftHours',1,24],['cycleMinutes',5,1440],
  ['utilizationPercent',1,100],['workingDays',1,31],
  ['materialAvailabilityPercent',0,100],['firstPassYieldPercent',0,100],
  ['downtimePercent',0,100],['demandPerMonth',0,100000],
  ['unitMaterialCost',0,10000000],['unitLaborCost',0,1000000],
  ['energyCostPerShift',0,1000000]
 ])s[key]=bounded(raw[key]??s[key],lo,hi,s[key]);
 s.stations=Math.round(s.stations);s.workingDays=Math.round(s.workingDays);
 return s;
}
export function calculateFactoryScenario(raw={}){
 const s=normalizeScenario(raw);
 const scheduledMinutes=s.stations*s.shiftHours*60;
 const runtimeFactor=(s.utilizationPercent/100)*(1-s.downtimePercent/100);
 const theoreticalPerShift=Math.floor(scheduledMinutes/s.cycleMinutes);
 const possibleStarts=Math.floor(scheduledMinutes*runtimeFactor/s.cycleMinutes);
 const startsAfterMaterial=Math.floor(possibleStarts*s.materialAvailabilityPercent/100);
 const goodPerShift=Math.floor(startsAfterMaterial*s.firstPassYieldPercent/100);
 const goodPerMonth=goodPerShift*s.workingDays;
 const shortage=Math.max(0,s.demandPerMonth-goodPerMonth);
 const surplus=Math.max(0,goodPerMonth-s.demandPerMonth);
 const approximateCost=s.unitMaterialCost+s.unitLaborCost+(goodPerShift>0?s.energyCostPerShift/goodPerShift:0);
 const bottleneck=[
  {label:'Assembly cycle',loss:Math.max(0,theoreticalPerShift-possibleStarts)},
  {label:'Material availability',loss:Math.max(0,possibleStarts-startsAfterMaterial)},
  {label:'First-pass yield',loss:Math.max(0,startsAfterMaterial-goodPerShift)},
 ].sort((a,b)=>b.loss-a.loss)[0];
 return Object.freeze({kind:'SCENARIO',readOnly:true,productionWriteAuthorized:false,
  input:s,theoreticalPerShift,possibleStarts,goodPerShift,goodPerMonth,shortage,surplus,
  indicativeUnitCost:goodPerShift?Math.round(approximateCost):null,
  constraint:bottleneck.label,lossUnits:bottleneck.loss,
  caveat:'Independent parallel assembly stations assumed; no staffing, BOM lead-time, queueing, routing or machine validation.'});
}
export const FACTORY_PROCESS=Object.freeze([
 ['receiving','store01','GRN / approved receipt'],
 ['store01','quality','Incoming inspection'],
 ['quality','production','Released material'],
 ['production','finished','Assembly and final QA'],
 ['finished','dispatch','Packing and shipment']
]);
export const FACTORY_AGENTS=Object.freeze([
 {name:'Inventory',zones:['receiving','store01','finished'],scope:'Stock reconciliation and shortage analysis'},
 {name:'Procurement',zones:['receiving','store01'],scope:'Draft replenishment; approval required before purchase'},
 {name:'Quality',zones:['quality','production'],scope:'Inspection evidence, NCR and CAPA investigation'},
 {name:'Manufacturing',zones:['production'],scope:'WIP, cycle time and production scheduling'},
 {name:'Engineering / VIBPE',zones:['production','quality'],scope:'Configuration, released BOM and design change evidence'},
 {name:'Maintenance',zones:['production'],scope:'Asset health, downtime and planned maintenance'},
 {name:'Dispatch',zones:['finished','dispatch'],scope:'FG stock and shipment preparation'},
 {name:'JARVIS Supervisor',zones:FACTORY_ZONES.map(z=>z.id),scope:'Cross-department evidence reconciliation and recommendations'}
]);
export function zoneAgents(id){return FACTORY_AGENTS.filter(a=>a.zones.includes(id))}
export function validateFactoryLayout(input){
 if(!Array.isArray(input)||input.length!==FACTORY_ZONES.length)return {ok:false,reason:'ZONE_COUNT_MISMATCH'};
 const known=new Set(FACTORY_ZONES.map(z=>z.id));const used=new Set();
 const normalized=[];
 for(const item of input){
  if(!item||!known.has(item.id)||used.has(item.id))return {ok:false,reason:'ZONE_ID_INVALID'};
  used.add(item.id);
  if(![item.x,item.z,item.w,item.d].every(v=>typeof v==='number'&&Number.isFinite(v)))return {ok:false,reason:'GEOMETRY_INVALID'};
  if(Math.abs(item.x)>60||Math.abs(item.z)>60||item.w<1||item.w>30||item.d<1||item.d>30)return {ok:false,reason:'GEOMETRY_OUT_OF_RANGE'};
  normalized.push({id:item.id,x:item.x,z:item.z,w:item.w,d:item.d});
 }
 for(let i=0;i<normalized.length;i++)for(let j=i+1;j<normalized.length;j++){
  const a=normalized[i],b=normalized[j];
  if(Math.abs(a.x-b.x)<(a.w+b.w)/2-.01&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.01)
   return {ok:false,reason:'ZONES_OVERLAP',zones:[a.id,b.id]};
 }
 return {ok:true,layout:normalized};
}
export function starterLayout(){return FACTORY_ZONES.map(({id,x,z,w,d})=>({id,x,z,w,d}))}
export function factoryReview(zoneId,raw){
 const s=calculateFactoryScenario(raw);const agents=zoneAgents(zoneId);
 return {kind:'SIMULATED_DECISION_SUPPORT',status:'SCENARIO',source:'USER_INPUT_ONLY',
  headline:s.shortage?'Planning shortage of '+s.shortage+' bicycles/month under hypothetical settings':'Hypothetical capacity covers the specified monthly demand.',
  findings:['Main modeled loss: '+s.constraint+' ('+s.lossUnits+' units/shift).',
   'Projected good assemblies: '+s.goodPerMonth+' per '+s.input.workingDays+' modeled shifts.',
   'No observed MES, IoT, quality or inventory source is used.'],
  agents:agents.map(a=>a.name),actionAuthorized:false,productionWriteAuthorized:false};
}
