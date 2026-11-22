/**
 * VAOS factory industry-reference standard for Vāyú Shastr.
 * ACTIVE means planning/default software feature only, never physical source
 * verification, statutory certification, machine actuation or product release.
 */
export const FACTORY_BASELINE_SCHEMA='VAOS_FACTORY_BASELINE_V1';
export const ACTIVE_FACTORY_BASELINE=Object.freeze({
 schemaVersion:FACTORY_BASELINE_SCHEMA,
 id:'VAYU-SHASTR-CARBON-FACTORY',
 version:'1.0.0',
 status:'ACTIVE_FOR_SIMULATION',
 owner:'Vāyú Shastr Pvt Ltd',
 architecture:'ISO-23247',
 industrialConnectivity:'IEC-62541-OPC-UA-READ-ONLY-PROPOSED',
 otCybersecurity:'ISA-IEC-62443-REFERENCE',
 machinerySafety:'ISO-12100-ISO-13849-1-REFERENCE',
 productTesting:'ISO-4210-REFERENCE',
 process:Object.freeze({stations:4,cycleMinutes:90,shiftHours:8,utilizationPercent:75}),
 controls:Object.freeze({
  simulatedFactoryEnabled:true,
  physicalGatewayConnected:false,sourceVerified:false,
  machineWritesAllowed:false,robotMotionEnabled:false,
  productionReleaseAllowed:false,purchaseIssueAllowed:false,
  externalCommunicationAllowed:false
 }),
 engineeringStatus:'PROPOSED_EQUIPMENT_UNCOMMISSIONED',
 changeControl:'APPROVED_ECO_REQUIRED_FOR_NEW_BASELINE'
});
const revisionPattern=/^\d+\.\d+\.\d+$/;
const safeNumber=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
export function validateFactoryBaseline(value){
 if(!value||value.schemaVersion!==FACTORY_BASELINE_SCHEMA||!revisionPattern.test(String(value.version||''))||
 value.architecture!=='ISO-23247'||value.controls?.simulatedFactoryEnabled!==true||
 Object.keys(ACTIVE_FACTORY_BASELINE.controls).some(k=>value.controls[k]!==ACTIVE_FACTORY_BASELINE.controls[k])||
 !safeNumber(value.process?.stations,1,60)||!Number.isInteger(value.process.stations)||
 !safeNumber(value.process?.cycleMinutes,5,1440)||
 !safeNumber(value.process?.shiftHours,1,24)||!safeNumber(value.process?.utilizationPercent,1,100))
 return {ok:false,reason:'INVALID_BASELINE_OR_AUTHORITY'};
 return {ok:true,reason:null};
}
function compareVersion(a,b){
 const x=a.split('.').map(Number),y=b.split('.').map(Number);
 for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i]);
 return 0;
}
export function proposeFactoryBaselineRevision(active=ACTIVE_FACTORY_BASELINE,request={}){
 const hold=reason=>({status:'HOLD',reason,activated:false});
 if(!validateFactoryBaseline(active).ok)return hold('INVALID_CURRENT_BASELINE');
 const {version,changeTicket,reviewedBy,modifications}=request;
 if(!revisionPattern.test(String(version||''))||compareVersion(version,active.version)<=0)
  return hold('VERSION_MUST_INCREMENT');
 if(typeof changeTicket!=='string'||!/^ECO-[A-Za-z0-9-]{6,60}$/.test(changeTicket)||
 typeof reviewedBy!=='string'||reviewedBy.trim().length<4||reviewedBy.length>120)
  return hold('CHANGE_REVIEW_EVIDENCE_REQUIRED');
 if(!modifications||typeof modifications!=='object'||Array.isArray(modifications)||
 !Object.keys(modifications).length||
 Object.keys(modifications).some(k=>!['stations','cycleMinutes','shiftHours','utilizationPercent'].includes(k)))
  return hold('UNAUTHORIZED_OR_EMPTY_MODIFICATIONS');
 const proposed={...active,version,status:'PROPOSED_FOR_REVIEW',
  process:{...active.process,...modifications},controls:{...active.controls}};
 if(!validateFactoryBaseline(proposed).ok)return hold('INVALID_PROPOSED_BASELINE');
 return {status:'CHANGE_REVIEW_REQUIRED',activeVersion:active.version,
  proposed,changeTicket,reviewedBy,activated:false,
  requiredEvidence:'Engineering change approval, simulation regression, qualified source mappings and independent safety assessment if physical configuration changes'};
}
