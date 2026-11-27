import {simulateCarbonFactory} from './factory-twin-carbon-sim-v2.mjs';

/** Electricity and prepreg cutting-waste planning envelope; not a product LCA. */
export function evaluateFactorySustainability(base,assumptions){
 const authority={productionWriteAuthorized:false,physicalFactoryVerified:false,lifecycleFootprintCertified:false};
 const hold=reason=>({status:'HOLD',reason,...authority});
 const bounded=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 if(!base||!assumptions||!integer(base.autoclaves,1,20)||!integer(base.stations,1,60)||
  !integer(base.availableOperators,0,1000)||!integer(base.cureBatchSize,1,100)||!integer(base.workingDays,1,31))
  return hold('INVALID_CAPACITY_INPUT');
 const {cureKwhPerBatch,storageKwh,cuttingKwh,machiningKwh,paintKwh,assemblyKwh,otherKwh,tariff,gridFactor,prepregKg,cutWastePercent}=assumptions;
 if(![cureKwhPerBatch,storageKwh,cuttingKwh,machiningKwh,paintKwh,assemblyKwh,otherKwh,prepregKg].every(v=>bounded(v,0,100000))||
  !bounded(tariff,0,1000)||!bounded(gridFactor,0,10)||!bounded(cutWastePercent,0,100))return hold('INVALID_SUSTAINABILITY_INPUT');
 const result=simulateCarbonFactory({...base,energyKwhPerBatch:cureKwhPerBatch});
 if(result.status!=='SCENARIO')return hold('INVALID_CAPACITY_MODEL');
 const curingKwh=result.energyKwhPerShift;
 const auxiliaryLoads={storage:storageKwh,cutting:cuttingKwh,machining:machiningKwh,painting:paintKwh,assembly:assemblyKwh,other:otherKwh};
 const auxiliaryKwh=Object.values(auxiliaryLoads).reduce((sum,v)=>sum+v,0);
 const totalKwh=curingKwh+auxiliaryKwh;
 const cuttingWasteKg=prepregKg*cutWastePercent/100;
 const shift={curingKwh,auxiliaryKwh,totalKwh,electricityCost:totalKwh*tariff,gridEmissionsKg:totalKwh*gridFactor,
  prepregInputKg:prepregKg,cuttingWasteKg,remainingPrepregKg:prepregKg-cuttingWasteKg};
 const days=result.input.workingDays;
 const month=Object.fromEntries(Object.entries(shift).map(([k,v])=>[k,v*days]));
 const goodPerShift=result.goodBicyclesPerShift;
 const ratio=n=>goodPerShift>0?n/goodPerShift:null;
 return {status:'SCENARIO',...authority,provenance:'HYPOTHETICAL_ELECTRICITY_AND_CUTTING_WASTE_ONLY',
  workingDays:days,goodPerShift,goodPerMonth:goodPerShift*days,cureBatchesPerShift:result.batches,auxiliaryLoads,shift,month,
  intensity:{kwhPerGoodBicycle:ratio(totalKwh),electricityCostPerGoodBicycle:ratio(shift.electricityCost),
   gridEmissionsKgPerGoodBicycle:ratio(shift.gridEmissionsKg),cuttingWasteKgPerGoodBicycle:ratio(cuttingWasteKg)},
  exclusions:'Repeated modeled shifts; supplied electricity factor only. Excludes embodied materials, transport, fuels, process emissions, off-shift consumption, rework and other scrap. Cutting waste is a separate input estimate, not a reconciled factory mass balance or audited product carbon footprint.'};
}
