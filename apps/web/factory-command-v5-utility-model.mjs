/** Conceptual utility dependencies and input-driven energy scenarios.
 * No MEP survey, equipment ratings, utility capacity or physical authority inferred.
 */
import {INDUSTRIAL_LAYOUT} from './factory-twin-industrial-layout.mjs';
import {makeFactoryBiProjection} from './factory-command-v5-business-bi.mjs';
import {normalizeApprovedProjection} from './vyndi-enterprise-dashboard.mjs';
export const UTILITY_OVERLAY_GROUPS=Object.freeze(['electrical','pneumatic','vacuum','thermal','extraction','controls']);
export const UTILITY_COLORS=Object.freeze({electrical:'#f2c66d',pneumatic:'#82d8ff',vacuum:'#c2a5ff',thermal:'#ef9372',extraction:'#80d7b4',controls:'#d0dce7'});
// UTIL-01 is only a generic concept anchor. None of these edges denotes a
// routed cable, pipe, installed asset, validated pressure or process setpoint.
const specs=[
 ['electrical','el-mcc',1,['COLD_STORAGE-1','PLY_CUTTING-1','AUTOCLAVE-1']],
 ['electrical','el-mcc',2,['FRAME_MOULDING-1','FRAME_MOULDING-2','FORK_MOULDING-1','MACHINING-1','PAINTING-1','DRYING-1']],
 ['pneumatic','air-loop',2,['FRAME_MOULDING-1','FRAME_MOULDING-2','FORK_MOULDING-1','PAINTING-1']],
 ['vacuum','vac-skid',1,['FRAME_LAYUP-1','FRAME_LAYUP-2','FRAME_LAYUP-3','FRAME_LAYUP-4','FORK_LAYUP-1','FORK_LAYUP-2']],
 ['thermal','th-ahu',1,['COLD_STORAGE-1','CLEAN-01','PLY_CUTTING-1']],
 ['thermal','th-chiller',2,['AUTOCLAVE-1','FRAME_MOULDING-1','FRAME_MOULDING-2','FORK_MOULDING-1']],
 ['extraction','ex-dust',2,['MACHINING-1','DEMOULDING-1','DEMOULDING-2','SURFACE_PREP-1']],
 ['extraction','ex-paint',2,['PAINTING-1']],
 ['controls','ct-plc',1,['PLY_CUTTING-1','AUTOCLAVE-1']],
 ['controls','ct-plc',2,['FRAME_MOULDING-1','FRAME_MOULDING-2','FORK_MOULDING-1','MACHINING-1','INSPECTION-1','DRYING-1']],
 ['controls','ct-scada',3,['ASSEMBLY-1','ASSEMBLY-2','ASSEMBLY-3','ASSEMBLY-4','DISPATCH-1']]
];
const placements=new Set(INDUSTRIAL_LAYOUT.map(p=>p.id));
const edges=Object.freeze(specs.flatMap(([group,supplyId,phase,targets])=>targets.map(toEquipmentId=>{
 if(!placements.has('UTIL-01')||!placements.has(toEquipmentId))throw Error('UTILITY_CONCEPT_PLACEMENT_MISSING');
 return Object.freeze({group,supplyId,phase,fromEquipmentId:'UTIL-01',toEquipmentId,
  routeStatus:'CONCEPTUAL_DEPENDENCY_NOT_ROUTED_MEP',physicalVerified:false});
})));
export function utilityTopology(phase,group=null){
 if(![1,2,3].includes(phase)||(group!==null&&!UTILITY_OVERLAY_GROUPS.includes(group)))return [];
 return edges.filter(e=>e.phase<=phase&&(group===null||e.group===group));
}
// Only consumers with an entered electrical input rating are eligible.
// Distribution panels, conduits and passive receivers are not electrical loads.
export const UTILITY_LOAD_IDS=Object.freeze(['air-comp','air-dryer','vac-skid','th-ahu','th-chiller','th-dehum','th-cold','ex-dust','ex-paint','ex-ir','pr-auto','pr-cut','pr-press','pr-cnc','pr-fork','pr-ndt','ct-plc','ct-daq','ct-hmi','ct-scada']);
const bounded=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
export function estimateUtilityLoad(required,inputs,tariff=null){
 const base={connectedKw:null,energyKwh:null,costInr:null,missing:[],physicalVerified:false,sizingAuthorized:false,productionWriteAuthorized:false};
 const invalid=()=>({...base,status:'HOLD_INVALID_INPUT'});
 if(!Array.isArray(required)||!required.length||new Set(required).size!==required.length||
    required.some(id=>!UTILITY_LOAD_IDS.includes(id))||!Array.isArray(inputs)||
    (tariff!==null&&!bounded(tariff,0,1000)))return invalid();
 const seen=new Set();let kw=0,kwh=0;
 for(const row of inputs){
  if(!row||!required.includes(row.id)||seen.has(row.id)||!Number.isSafeInteger(row.quantity)||!bounded(row.quantity,1,1000)||
   !bounded(row.ratedInputKw,0,10000)||!bounded(row.hours,0,744)||!bounded(row.dutyFactor,0,1))return invalid();
  seen.add(row.id);
  kw+=row.quantity*row.ratedInputKw;kwh+=row.quantity*row.ratedInputKw*row.hours*row.dutyFactor;
 }
 const missing=required.filter(id=>!seen.has(id));
 if(!seen.size)return {...base,status:'HOLD_NO_INPUTS',missing};
 return {...base,status:missing.length?'PARTIAL_SCENARIO':'SCENARIO_INPUTS_COMPLETE',missing,connectedKw:kw,
  energyKwh:kwh,costInr:tariff===null?null:kwh*tariff};
}
export function projectUtilityPhasePlan(packet,requestedPeriod,{now=Date.now()}={}){
 const hold={status:'HOLD',phases:[],physicalActual:null,designTargetPerMonth:300};
 const source=makeFactoryBiProjection(packet,{now});
 if(!source.observedAt||source.status==='STALE'||!requestedPeriod||source.period.from!==requestedPeriod.from||
   source.period.to!==requestedPeriod.to)return hold;
 let plan;try{plan=normalizeApprovedProjection(packet?.data?.approvedOperatingProjection)}catch{return hold}
 if(!plan||Date.parse(plan.approvedAt)>Date.parse(source.observedAt))return hold;
 const months=plan.scenarios.find(s=>s.scenario===plan.approvedScenario)?.months;
 if(!months||months.some(m=>!Number.isSafeInteger(m.units)||m.units<0))return hold;
 return {...hold,status:'APPROVED_PLAN_ONLY',revision:plan.revision,observedAt:source.observedAt,
  phases:[1,2,3].map(phase=>{
   const rows=months.slice((phase-1)*12,phase*12),units=rows.map(r=>r.units);
   return {phase,from:rows[0].month,to:rows.at(-1).month,minUnits:Math.min(...units),maxUnits:Math.max(...units),
    totalUnits:units.reduce((a,b)=>a+b,0)};
  })};
}
