const fail=(code)=>{throw new TypeError(code);};
const integer=(value,name,{min=0,max=Number.MAX_SAFE_INTEGER}={})=>{
 if(!Number.isSafeInteger(value)||value<min||value>max)fail(`CALCULATION_INPUT_INVALID:${name}`);
 return value;
};
const finite=(value,name,{min=-Number.MAX_VALUE,max=Number.MAX_VALUE}={})=>{
 if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)fail(`CALCULATION_INPUT_INVALID:${name}`);
 return value;
};
const unit=(value)=>{
 if(typeof value!=='string'||!value.trim()||value.length>24)fail('CALCULATION_UNIT_INVALID');
 return value.trim();
};

export function calculateUnfulfilledDemand({ordered,fulfilled,unit:measure}){
 integer(ordered,'ordered');integer(fulfilled,'fulfilled');const u=unit(measure);
 if(fulfilled>ordered)fail('CALCULATION_INCONSISTENT_QUANTITY');
 return {value:ordered-fulfilled,unit:u};
}
export function calculateMaterialShortage({required,available,unit:measure}){
 integer(required,'required');integer(available,'available');const u=unit(measure);
 return {value:Math.max(0,required-available),unit:u};
}
export function reconcileInventory({opening,receipts,issues,unit:measure}){
 integer(opening,'opening');integer(receipts,'receipts');integer(issues,'issues');const u=unit(measure);
 const total=opening+receipts;
 if(!Number.isSafeInteger(total)||issues>total)fail('CALCULATION_INCONSISTENT_QUANTITY');
 return {value:total-issues,unit:u};
}
export function calculateTrialBalanceDifference({debitPaise,creditPaise}){
 integer(debitPaise,'debitPaise');integer(creditPaise,'creditPaise');
 const differencePaise=debitPaise-creditPaise;
 if(!Number.isSafeInteger(differencePaise))fail('CALCULATION_OVERFLOW');
 return {differencePaise,balanced:differencePaise===0};
}
export function calculateAttendanceExceptions({scheduled,present}){
 integer(scheduled,'scheduled');integer(present,'present');
 if(present>scheduled)fail('CALCULATION_INCONSISTENT_QUANTITY');
 return {value:scheduled-present,unit:'people'};
}
export function calculateNominalAxialStress({loadN,areaMm2}){
 finite(loadN,'loadN',{min:0});finite(areaMm2,'areaMm2',{min:Number.MIN_VALUE});
 const stressMPa=Math.round((loadN/areaMm2)*1000)/1000;
 if(!Number.isFinite(stressMPa))fail('CALCULATION_OVERFLOW');
 return {stressMPa,certifiedAllowable:false};
}
export function calculateAxialStrain({elongationMm,initialLengthMm}){
 finite(elongationMm,'elongationMm');finite(initialLengthMm,'initialLengthMm',{min:Number.MIN_VALUE});
 const strain=elongationMm/initialLengthMm;
 if(!Number.isFinite(strain))fail('CALCULATION_OVERFLOW');
 return {strain,dimensionless:true,certifiedAllowable:false};
}
const LENGTH_UNITS=new Set(['mm','cm','m','in','ft']);
export function calculateSquaredDistance3d({pointA,pointB,unit:measure}){
 const u=unit(measure);if(!LENGTH_UNITS.has(u))fail('CALCULATION_DIMENSION_INVALID');
 if(!Array.isArray(pointA)||!Array.isArray(pointB)||pointA.length!==3||pointB.length!==3)fail('CALCULATION_GEOMETRY_INVALID');
 const deltas=pointA.map((a,i)=>finite(a,`pointA${i}`)-finite(pointB[i],`pointB${i}`));
 const value=deltas.reduce((sum,n)=>sum+n*n,0);
 if(!Number.isFinite(value))fail('CALCULATION_OVERFLOW');
 return {value,unit:`${u}²`};
}
export function calculateParallelCapacity({stations,minutesPerShift,days,utilizationPct,minutesPerUnit}){
 integer(stations,'stations',{min:1});integer(minutesPerShift,'minutesPerShift',{min:1});integer(days,'days',{min:1});
 integer(utilizationPct,'utilizationPct',{max:100});integer(minutesPerUnit,'minutesPerUnit',{min:1});
 const numerator=BigInt(stations)*BigInt(minutesPerShift)*BigInt(days)*BigInt(utilizationPct);
 const denominator=100n*BigInt(minutesPerUnit);
 const result=numerator/denominator;
 if(result>BigInt(Number.MAX_SAFE_INTEGER))fail('CALCULATION_OVERFLOW');
 return {value:Number(result),unit:'units',scenarioOnly:true};
}
export function calculateCycleTime({availableMinutes,completedUnits}){
 finite(availableMinutes,'availableMinutes',{min:Number.MIN_VALUE});integer(completedUnits,'completedUnits',{min:1});
 const value=availableMinutes/completedUnits;if(!Number.isFinite(value))fail('CALCULATION_OVERFLOW');
 return {value,unit:'minutes/unit'};
}
export function calculateTaktTime({availableMinutes,customerDemand}){
 finite(availableMinutes,'availableMinutes',{min:Number.MIN_VALUE});integer(customerDemand,'customerDemand',{min:1});
 const value=availableMinutes/customerDemand;if(!Number.isFinite(value))fail('CALCULATION_OVERFLOW');
 return {value,unit:'minutes/unit'};
}
export function calculateUtilization({usedMinutes,availableMinutes}){
 finite(usedMinutes,'usedMinutes',{min:0});finite(availableMinutes,'availableMinutes',{min:Number.MIN_VALUE});
 if(usedMinutes>availableMinutes)fail('CALCULATION_INCONSISTENT_QUANTITY');
 return {value:usedMinutes/availableMinutes*100,unit:'percent'};
}
export function calculateRiskExposure({probabilityPct,impactScore}){
 finite(probabilityPct,'probabilityPct',{min:0,max:100});integer(impactScore,'impactScore',{min:1,max:5});
 return {value:probabilityPct*impactScore,unit:'risk-points'};
}
export function assessQualitySample({sampleSize,rejected,allowedRejects}){
 integer(sampleSize,'sampleSize',{min:1});integer(rejected,'rejected',{max:sampleSize});integer(allowedRejects,'allowedRejects',{max:sampleSize});
 return {decision:rejected<=allowedRejects?'PASS':'HOLD',accepted:sampleSize-rejected,actionAuthorized:false};
}
export function isMaintenanceDue({currentRunHours,lastServiceHours,intervalHours}){
 finite(currentRunHours,'currentRunHours',{min:0});finite(lastServiceHours,'lastServiceHours',{min:0});finite(intervalHours,'intervalHours',{min:Number.MIN_VALUE});
 if(lastServiceHours>currentRunHours)fail('CALCULATION_INCONSISTENT_QUANTITY');
 const elapsedHours=currentRunHours-lastServiceHours;
 return {due:elapsedHours>=intervalHours,elapsedHours,remainingHours:Math.max(0,intervalHours-elapsedHours),unit:'hours',actionAuthorized:false};
}
export function calculateMovingAverage({observations,unit:measure}){
 const u=unit(measure);
 if(!Array.isArray(observations)||observations.length<1||observations.length>1000)fail('CALCULATION_OBSERVATIONS_INVALID');
 const values=observations.map((value,index)=>finite(value,`observation${index}`));
 const value=values.reduce((sum,item)=>sum+item,0)/values.length;
 if(!Number.isFinite(value))fail('CALCULATION_OVERFLOW');
 return {value,unit:u,validatedPrediction:false};
}

/** Unbiased sample variance for observations in a single declared unit. */
export function calculateSampleVariance({observations,unit:measure}){
 const u=unit(measure);
 if(!Array.isArray(observations)||observations.length<2||observations.length>1000)fail('CALCULATION_OBSERVATIONS_INVALID');
 let mean=0,sumSquaredDeviation=0,count=0;
 for(const [index,raw] of observations.entries()){
  const value=finite(raw,`observation${index}`);count++;
  const delta=value-mean;mean+=delta/count;
  const secondDelta=value-mean;sumSquaredDeviation+=delta*secondDelta;
  if(!Number.isFinite(mean)||!Number.isFinite(sumSquaredDeviation))fail('CALCULATION_OVERFLOW');
 }
 const value=sumSquaredDeviation/(count-1);
 if(!Number.isFinite(value)||value<0)fail('CALCULATION_OVERFLOW');
 return {value,unit:`${u}²`,sampleSize:count,validatedStatistic:false};
}

/** Linear trend projection for equally spaced observations; not a validated production forecast. */
export function forecastLinearTrend({observations,horizon,unit:measure}){
 const u=unit(measure);integer(horizon,'horizon',{min:1,max:10000});
 if(!Array.isArray(observations)||observations.length<2||observations.length>1000)fail('CALCULATION_OBSERVATIONS_INVALID');
 const values=observations.map((value,index)=>finite(value,`observation${index}`));
 const count=values.length,meanX=(count-1)/2;let meanY=0;
 values.forEach((value,index)=>{meanY+=(value-meanY)/(index+1);if(!Number.isFinite(meanY))fail('CALCULATION_OVERFLOW');});
 let covariance=0,xVariance=0;
 for(let index=0;index<count;index++){
  const centeredX=index-meanX;covariance+=centeredX*(values[index]-meanY);xVariance+=centeredX*centeredX;
  if(!Number.isFinite(covariance))fail('CALCULATION_OVERFLOW');
 }
 const slope=covariance/xVariance,intercept=meanY-slope*meanX;
 const value=intercept+slope*(count-1+horizon);
 if(!Number.isFinite(value))fail('CALCULATION_OVERFLOW');
 return {value,unit:u,horizon,method:'ORDINARY_LEAST_SQUARES_TREND',validatedPrediction:false};
}
