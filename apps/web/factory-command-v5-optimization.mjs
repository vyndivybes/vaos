import {simulateCarbonFactory} from './factory-twin-carbon-sim-v2.mjs';

/** Bounded incremental equipment search. No purchase, staffing or production authority. */
export function optimizeFactoryResources(base,limits){
 const authority={productionWriteAuthorized:false,physicalFactoryVerified:false};
 const hold=reason=>({status:'HOLD',reason,...authority});
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!base||!limits)return hold('INVALID_RESOURCE_ASSUMPTIONS');
 const {autoclaves,stations,availableOperators}=base;
 const {target,maxAutoclaves,maxStations,autoclaveCost,stationCost,budget}=limits;
 if(!integer(autoclaves,1,20)||!integer(stations,1,60)||!integer(availableOperators,0,1000)||
 !integer(maxAutoclaves,autoclaves,20)||!integer(maxStations,stations,60)||
 !integer(target,0,1000000)||![autoclaveCost,stationCost,budget].every(v=>integer(v,0,1000000000)))
  return hold('INVALID_RESOURCE_ASSUMPTIONS');
 const current=simulateCarbonFactory(base);
 if(current.status!=='SCENARIO')return hold('INVALID_BASELINE');
 const candidate=(a,s,capex,result)=>({autoclaves:a,stations:s,incrementalCapex:capex,
  monthlyOutput:result.projectedGoodPerMonth,shortfall:Math.max(0,target-result.projectedGoodPerMonth),
  energyKwhPerShift:result.energyKwhPerShift,constraint:result.constraint,queue:result.queue});
 const baseline=candidate(autoclaves,stations,0,current);
 const candidates=[baseline];
 // Existing idle stations may remain; only add stations that the fixed operator pool can staff.
 const stationCeiling=Math.max(stations,Math.min(maxStations,availableOperators));
 for(let a=autoclaves;a<=maxAutoclaves;a++)for(let s=stations;s<=stationCeiling;s++){
  if(a===autoclaves&&s===stations)continue;
  const capex=(a-autoclaves)*autoclaveCost+(s-stations)*stationCost;
  if(capex>budget)continue;
  const result=simulateCarbonFactory({...base,autoclaves:a,stations:s});
  if(result.status!=='SCENARIO')return hold('INVALID_CANDIDATE');
  candidates.push(candidate(a,s,capex,result));
 }
 candidates.sort((a,b)=>a.shortfall-b.shortfall||a.incrementalCapex-b.incrementalCapex||
  a.energyKwhPerShift-b.energyKwhPerShift||a.autoclaves-b.autoclaves||a.stations-b.stations);
 const recommendation=candidates[0];
 return {status:'SCENARIO',...authority,baseline,recommendation,target,budget,
  evaluatedCandidates:candidates.length,demandMet:recommendation.shortfall===0,
  provenance:'HYPOTHETICAL_INCREMENTAL_EQUIPMENT_SEARCH'};
}
