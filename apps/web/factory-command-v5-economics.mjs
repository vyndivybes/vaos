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
