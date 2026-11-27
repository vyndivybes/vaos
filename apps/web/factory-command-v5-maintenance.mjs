import {proposedDeviceById} from './factory-twin-commissioning.mjs';

/** Advisory-only maintenance planning with hypothetical observations and linear condition trend. */
export function evaluateMaintenanceScenario(input){
 const authority={physicalFactoryVerified:false,productionWriteAuthorized:false,maintenanceOrderCreated:false,predictiveModelCalibrated:false};
 const hold=reason=>({status:'HOLD',reason,...authority});
 if(!input||!proposedDeviceById(input.assetId))return hold('UNKNOWN_PROPOSED_ASSET');
 const {assetId,operatingHours,repairHours,failures,horizonHours,repairCost,unitsPerDowntimeHour,
  condition,reviewThreshold,degradationPer100Hours,hoursSinceService,serviceInterval}=input;
 const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 if(![operatingHours,repairHours,horizonHours,hoursSinceService].every(v=>number(v,0,1000000))||
  !number(serviceInterval,1,1000000)||!Number.isSafeInteger(failures)||failures<0||failures>1000000||
  !number(repairCost,0,1000000000)||!number(unitsPerDowntimeHour,0,100000)||
  ![condition,reviewThreshold,degradationPer100Hours].every(v=>number(v,0,100))||
  (failures===0&&repairHours>0)||(failures>0&&operatingHours===0))return hold('INVALID_MAINTENANCE_ASSUMPTIONS');
 const observedHours=operatingHours+repairHours;
 const availability=observedHours>0?operatingHours/observedHours:null;
 const mtbfHours=failures>0?operatingHours/failures:null;
 const mttrHours=failures>0?repairHours/failures:null;
 // Do not extrapolate zero failures as proof of infinite reliability.
 const expectedDowntimeHours=failures>0?horizonHours*repairHours/observedHours:null;
 const expectedFailures=failures>0?horizonHours*failures/observedHours:null;
 const hoursToConditionReview=condition<=reviewThreshold?0:
  degradationPer100Hours>0?(condition-reviewThreshold)*100/degradationPer100Hours:null;
 const hoursToScheduledService=Math.max(0,serviceInterval-hoursSinceService);
 return {status:'SCENARIO',...authority,assetId,mtbfHours,mttrHours,
  availabilityPercent:availability===null?null:availability*100,
  expectedDowntimeHours,expectedFailures,
  estimatedLostOutput:expectedDowntimeHours===null?null:expectedDowntimeHours*unitsPerDowntimeHour,
  estimatedRepairCost:expectedFailures===null?null:expectedFailures*repairCost,
  hoursToConditionReview,hoursToScheduledService,
  nextReviewOperatingHours:Math.min(hoursToScheduledService,hoursToConditionReview??Infinity),
  indicator:hoursToConditionReview===0||hoursToScheduledService===0?'REVIEW_DUE_IN_SCENARIO':'SCENARIO_PLANNING_ONLY',
  provenance:'HYPOTHETICAL_MAINTENANCE_INPUTS_ONLY',
  caveat:'Exposure-based constant-rate extrapolation and linear condition trend, not a calibrated failure prediction or remaining safe life. Use qualified maintenance schedules and independent machine safety procedures.'};
}
