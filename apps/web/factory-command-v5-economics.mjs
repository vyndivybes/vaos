/** Make-to-order planning only; amounts in INR, no business writes. */
export function evaluateFactoryInvestment(input={}){
 const {monthlyCapacity,monthlyDemand,netPrice,variableCost,fixedCost,capex}=input??{};
 const quantities=[monthlyCapacity,monthlyDemand], amounts=[netPrice,variableCost,fixedCost,capex];
 const authority={productionWriteAuthorized:false,physicalFactoryVerified:false};
 if(!quantities.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000)||
  !amounts.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000000))
  return {status:'HOLD',reason:'INVALID_INVESTMENT_INPUT',...authority};
 const monthlySales=Math.min(monthlyCapacity,monthlyDemand);
 const margin=netPrice-variableCost;
 const monthlyContribution=monthlySales*margin;
 const monthlyOperatingSurplus=monthlyContribution-fixedCost;
 const breakEvenUnits=margin>0?Math.ceil(fixedCost/margin):null;
 return {status:'SCENARIO',...authority,monthlySales,unservedDemand:monthlyDemand-monthlySales,
  monthlyRevenue:monthlySales*netPrice,monthlyContribution,monthlyOperatingSurplus,breakEvenUnits,
  breakEvenFeasible:breakEvenUnits!==null&&breakEvenUnits<=monthlySales,
  simplePaybackMonths:monthlyOperatingSurplus>0?capex/monthlyOperatingSurplus:null,
  provenance:'HYPOTHETICAL_PARAMETERS_ONLY'};
}

/** Seeded monthly stress envelope: independent uniform assumptions, not empirical probabilities. */
export function simulateInvestmentRisk(input,risk){
 const baseline=evaluateFactoryInvestment(input);
 const authority={productionWriteAuthorized:false,physicalFactoryVerified:false};
 const hold=()=>({status:'HOLD',reason:'INVALID_RISK_ASSUMPTIONS',...authority});
 if(baseline.status!=='SCENARIO'||!risk)return hold();
 const {capacityLoss,demandVariation,costIncrease}=risk;
 if(![capacityLoss,demandVariation,costIncrease].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100))return hold();
 const adjust=(a,b,c)=>({...input,
  monthlyCapacity:Math.floor(input.monthlyCapacity*(1-a/100)),
  monthlyDemand:Math.round(input.monthlyDemand*(1+b/100)),
  variableCost:Math.round(input.variableCost*(1+c/100))});
 if(evaluateFactoryInvestment(adjust(0,demandVariation,costIncrease)).status!=='SCENARIO')return hold();
 const trials=1000;
 let seed=20261127;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const values=[];
 let losses=0,shortfalls=0;
 for(let i=0;i<trials;i++){
  const r=evaluateFactoryInvestment(adjust(random()*capacityLoss,(2*random()-1)*demandVariation,random()*costIncrease));
  if(r.status!=='SCENARIO')return hold();
  values.push(r.monthlyOperatingSurplus);
  if(r.monthlyOperatingSurplus<0)losses++;
  if(r.unservedDemand>0)shortfalls++;
 }
 values.sort((a,b)=>a-b);
 const percentile=p=>values[Math.ceil(p*trials)-1];
 const sensitivity=[
  ['capacity',capacityLoss,0,0],['demand',0,-demandVariation,0],['variable cost',0,0,costIncrease]
 ].map(([factor,a,b,c])=>({factor,surplusDelta:evaluateFactoryInvestment(adjust(a,b,c)).monthlyOperatingSurplus-baseline.monthlyOperatingSurplus}))
 .sort((a,b)=>a.surplusDelta-b.surplusDelta);
 return {status:'SCENARIO',...authority,trials,seed:20261127,
  surplus:{p10:percentile(.1),p50:percentile(.5),p90:percentile(.9)},
  lossPercent:100*losses/trials,shortfallPercent:100*shortfalls/trials,sensitivity,
  provenance:'HYPOTHETICAL_INDEPENDENT_UNIFORM_STRESS_ONLY'};
}
