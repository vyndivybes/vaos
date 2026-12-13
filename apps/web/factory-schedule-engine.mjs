import {compareCarbonScenarios} from './factory-twin-carbon-sim-v2.mjs';

export function calculateReferenceSchedule(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return null;
 const {queued,missedSlots,paintDown,operators}=input;
 if(typeof paintDown!=='boolean'||![queued,missedSlots,operators].every(Number.isInteger)||queued<0||queued>1000||
  missedSlots<0||missedSlots>2||operators<0||operators>1000)return null;
 const scenario=compareCarbonScenarios({},{availableOperators:operators});
 if(scenario.status!=='SCENARIO')return null;
 const {base,alternative}=scenario;
 const cureLimit=Math.max(0,alternative.curedFramesPerShift-missedSlots*alternative.cureBatchSize);
 const perShift=paintDown?0:Math.min(cureLimit,alternative.goodBicyclesPerShift);
 const scheduledThisShift=Math.min(queued,perShift);
 return {baseline:base.goodBicyclesPerShift,perShift,scheduledThisShift,remaining:queued-scheduledThisShift,
  shifts:queued===0?0:perShift?Math.ceil(queued/perShift):null};
}
