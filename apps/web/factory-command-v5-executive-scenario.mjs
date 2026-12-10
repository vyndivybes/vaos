/** Local, read-only ERP demand / discrete-event simulation / cash scenario.
 * No actual financial statement, delivery SLA, approved investment or OT result.
 * Each modeled month resets factory state, inventory and WIP. Cash alone carries.
 */
import engine from './factory-twin-enhanced-des.mjs';
import {buildEnhancedScenarioParams} from './factory-twin-enhanced-scenario.mjs';
const bounded=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const units=v=>Number.isSafeInteger(v)&&v>=0&&v<=600;
const seeds=Object.freeze([912345,101001,201001]);
const monthKey=/^\d{4}-(0[1-9]|1[0-2])$/;
function monthAt(month,offset){const [y,m]=month.split('-').map(Number);return new Date(Date.UTC(y,m-1+offset,1)).toISOString().slice(0,7)}
const grossFor=demand=>Math.min(350,Math.ceil(demand/.95));
export function normalizeExecutiveDemand({source,manualUnits,now=Date.now()}={}){
 if(!Number.isFinite(now))throw Error('PLAN_TIME_INVALID');
 const next=monthAt(new Date(now).toISOString().slice(0,7),1);
 if(source!==undefined){
  if(!source||!Number.isSafeInteger(source.planRevision)||source.planRevision<1||!Array.isArray(source.plan)||source.plan.length!==36||
   !Number.isFinite(Date.parse(source.observedAt))||Date.parse(source.observedAt)>now||now-Date.parse(source.observedAt)>15*60000||
   source.plan.some((r,i)=>!monthKey.test(r?.month??'')||!units(r.planUnits)||r.month!==monthAt(source.plan[0].month,i)))throw Error('PLAN_UNAVAILABLE_OR_STALE');
  const months=source.plan.filter(r=>r.month>=next).map(r=>({month:r.month,units:r.planUnits}));
  if(!months.length)throw Error('PLAN_NO_FORWARD_MONTHS');
  return {kind:'APPROVED_DEMAND_REFERENCE',revision:source.planRevision,observedAt:source.observedAt,months};
 }
 if(!units(manualUnits))throw Error('DEMAND_INVALID');
 return {kind:'USER_ASSUMPTIONS',months:Array.from({length:36},(_,i)=>({month:monthAt(next,i),units:manualUnits}))};
}
export function buildExecutiveDesParams(demand,seed,unitB=false){
 if(!units(demand)||!Number.isSafeInteger(seed)||seed<0||seed>4294967295||typeof unitB!=='boolean')throw Error('DEMAND_OR_SEED_INVALID');
 if(demand===0)return null;
 const p=buildEnhancedScenarioParams('NOMINAL_300_CONSTRAINED',seed);
 const grossStarts=grossFor(demand);
 p.grossStarts=grossStarts;p.recordEvents=false;
 p.dailyRelease=Array.from({length:p.workingDays},(_,i)=>i<p.workingDays-1?Math.floor(grossStarts/(p.workingDays-1))+(i<grossStarts%(p.workingDays-1)?1:0):0);
 p.openingInventory={frameKit:grossStarts,forkKit:grossStarts,componentKit:grossStarts};
 if(unitB){
  const base=p.equipment.find(e=>e.equipmentId==='AUTOCLAVE-1');
  if(!base)throw Error('AUTOCLAVE_BASE_MISSING');
  p.equipment.push({...base,equipmentId:'AUTOCLAVE-2'});
  p.operators.push({operatorId:'OP-AUTOCLAVE-2',skills:['AUTOCLAVE'],availableAtMin:0});
 }
 return p;
}
function validateEconomics(e){
 const fields=['priceInr','prepregPerStartInr','otherPerStartInr','perSaleInr','fixedMonthlyInr','unitBCapexInr','unitBMonthlyInr'];
 if(!e||fields.some(k=>!bounded(e[k],0,1e9))||!bounded(e.openingCashInr,-1e12,1e12)||!bounded(e.prepregChangePct,-100,500))throw Error('ECONOMICS_INPUT_REQUIRED');
 return Object.fromEntries([...fields,'openingCashInr','prepregChangePct'].map(k=>[k,e[k]]));
}
const money=x=>Math.round(x*100)/100;
export function calculateExecutiveCash({demand,grossStarts,saleable,openingCash,economics,unitB,firstMonth}){
 const e=validateEconomics(economics);
 if(!units(demand)||!Number.isSafeInteger(grossStarts)||grossStarts<0||grossStarts>350||
  !Number.isSafeInteger(saleable)||saleable<0||saleable>grossStarts||!bounded(openingCash,-1e14,1e14)||
  typeof unitB!=='boolean'||typeof firstMonth!=='boolean')throw Error('CASH_SCENARIO_INVALID');
 const sold=Math.min(saleable,demand),revenue=money(sold*e.priceInr);
 const materialSpend=money(grossStarts*(e.prepregPerStartInr*(unitB?1+e.prepregChangePct/100:1)+e.otherPerStartInr));
 const variableSpend=money(sold*e.perSaleInr),fixedSpend=money(e.fixedMonthlyInr+(unitB?e.unitBMonthlyInr:0));
 const capex=unitB&&firstMonth?money(e.unitBCapexInr):0;
 const netCash=money(revenue-materialSpend-variableSpend-fixedSpend-capex);
 return {grossStarts,saleable,sold,revenue,materialSpend,variableSpend,fixedSpend,capex,netCash,
  openingCash,closingCash:money(openingCash+netCash),unfulfilled:demand-sold,fulfillmentPct:demand?100*sold/demand:null};
}
function validateDemand(d){
 if(!d||!['USER_ASSUMPTIONS','APPROVED_DEMAND_REFERENCE'].includes(d.kind)||!Array.isArray(d.months)||!d.months.length||d.months.length>36||
  d.months.some((r,i)=>!monthKey.test(r?.month??'')||!units(r.units)||r.month!==monthAt(d.months[0].month,i)))throw Error('DEMAND_INVALID');
 if(d.kind==='APPROVED_DEMAND_REFERENCE'&&(!Number.isSafeInteger(d.revision)||d.revision<1||!Number.isFinite(Date.parse(d.observedAt))))throw Error('PLAN_REFERENCE_INVALID');
}
export async function runExecutiveScenario({demand,economics,onProgress=()=>{},yieldControl=async()=>{}}){
 validateDemand(demand);const e=validateEconomics(economics);
 // Snapshot inputs to prevent edits while yielding to the browser.
 const d=structuredClone(demand),cache=new Map();
 const unique=[...new Set(d.months.map(r=>r.units).filter(Boolean))];
 const total=unique.length*seeds.length*2;let simulationRuns=0;
 for(const n of unique){
  const arms=[];
  for(const unitB of [false,true]){
   const outputs=[];
   for(const seed of seeds){
    const p=buildExecutiveDesParams(n,seed,unitB);
    const result=engine.runEventDrivenSimulation(p);
    if(!result.conserved||!Number.isSafeInteger(result.completedSaleableBicycles)||result.completedSaleableBicycles<0||result.completedSaleableBicycles>p.grossStarts)throw Error('DES_CONSERVATION_REQUIRED');
    outputs.push(result.completedSaleableBicycles);simulationRuns++;
    onProgress({completed:simulationRuns,total});await yieldControl();
   }
   const sorted=[...outputs].sort((a,b)=>a-b);
   arms.push({grossStarts:grossFor(n),saleable:sorted[1],minSaleable:sorted[0],maxSaleable:sorted[2],outputs});
  }
  cache.set(n,arms);
 }
 let baseCash=e.openingCashInr,variantCash=e.openingCashInr;
 const months=d.months.map((r,i)=>{
  const zero={grossStarts:0,saleable:0,minSaleable:0,maxSaleable:0,outputs:[0,0,0]};
  const [a,b]=cache.get(r.units)??[zero,zero];
  const calc=(arm,openingCash,unitB)=>({...arm,...calculateExecutiveCash({demand:r.units,grossStarts:arm.grossStarts,saleable:arm.saleable,openingCash,economics:e,unitB,firstMonth:i===0})});
  const baseline=calc(a,baseCash,false),variant=calc(b,variantCash,true);
  baseCash=baseline.closingCash;variantCash=variant.closingCash;
  return {month:r.month,demand:r.units,baseline,variant,cashDelta:money(variantCash-baseCash)};
 });
 return {schemaVersion:'vaos.executive-des-cash-scenario.v1',status:'SCENARIO_ONLY',demand:d,economics:e,
  simulationRuns,seeds:[...seeds],months,productionWriteAuthorized:false,procurementAuthorized:false,physicalOtAuthorized:false,
  actualFinancialsVerified:false,deliverySlaVerified:false,physicalFactoryVerified:false,
  methodology:'Constrained nominal DES, 22 working days, 9.5h shift, 75% effective availability, 95% nominal yield, gross starts capped at 350. Three seeds per unique nonzero demand and arm; median saleable output drives immediate cash sales capped at demand. Unit B duplicates reference autoclave and operator, no geometry or capacity certification. Material cash purchases for all planned gross starts; no WIP, stock, receivables, taxes, debt, depreciation or financing carryover. Only cash carries between months.'};
}
