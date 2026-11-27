import {makeSyntheticTelemetry,proposedDeviceById,SENSOR_LIMITS} from './factory-twin-commissioning.mjs';
import {FUTURE_FACTORY_SYSTEMS,assessInstallationReadiness,makePurchaseSpecification} from './factory-twin-future-systems.mjs';
import {makeSyntheticFutureObservations,validateFutureObservation} from './factory-twin-future-adapters.mjs';

const authority=()=>({physicalFactoryVerified:false,liveTelemetryVerified:false,actuationEnabled:false,productionWriteAuthorized:false,writesExecuted:0});
const hold=reason=>({status:'HOLD',reason,...authority()});
const validClock=n=>Number.isFinite(n)&&n>=0&&n<=8640000000000000;
export function reviewOtPracticePacket(packet,now=Date.now()){
 if(!validClock(now)||!packet||typeof packet!=='object'||Array.isArray(packet))return hold('INVALID_PACKET');
 if(packet.origin!=='SIMULATED')return hold('LIVE_REQUIRES_AUTHENTICATED_SERVER_GATEWAY');
 const t=typeof packet.observedAt==='string'?Date.parse(packet.observedAt):NaN;
 if(!Number.isFinite(t)||t>now+30000||now-t>120000)return hold('STALE_OR_INVALID_TIMESTAMP');
 if(packet.schemaVersion==='VAOS_FUTURE_OBSERVATION_V1'){
  const result=validateFutureObservation(packet);
  return result.status==='SIMULATED'?{...result,...authority()}:hold(result.reason);
 }
 if(packet.schemaVersion!=='VAOS_FACTORY_DEVICE_V1')return hold('INVALID_SCHEMA');
 const device=proposedDeviceById(packet.deviceId);
 if(!device||packet.unitSystem!=='SI'||!Number.isSafeInteger(packet.sequence)||packet.sequence<1||
  !packet.readings||typeof packet.readings!=='object'||Array.isArray(packet.readings))return hold('INVALID_DEVICE_ENVELOPE');
 const entries=Object.entries(packet.readings);
 if(!entries.length||entries.length>device.sensorPlan.length||entries.some(([k,v])=>{
  const range=SENSOR_LIMITS[k];
  return !device.sensorPlan.includes(k)||!range||typeof v!=='number'||!Number.isFinite(v)||v<range[0]||v>range[1];
 }))return hold('INVALID_SENSOR_READINGS');
 return {status:'SIMULATED',deviceId:device.id,observedAt:packet.observedAt,sequence:packet.sequence,readings:Object.fromEntries(entries),...authority()};
}
export function buildOtCommissioningReview(id,now=Date.now()){
 const asset=FUTURE_FACTORY_SYSTEMS.find(x=>x.id===id);
 if(!asset||!validClock(now))return hold('UNKNOWN_ASSET_OR_INVALID_TIME');
 const device=proposedDeviceById(id);
 const future=makeSyntheticFutureObservations(new Date(now).toISOString()).find(x=>x.assetId===id);
 const virtualCheck=device?reviewOtPracticePacket(makeSyntheticTelemetry(id,now),now):
  future?reviewOtPracticePacket({schemaVersion:'VAOS_FUTURE_OBSERVATION_V1',type:future.type,assetId:id,origin:'SIMULATED',observedAt:future.observedAt,payload:future.payload},now):
  {status:'NOT_APPLICABLE',...authority()};
 return {schemaVersion:'VAOS_OT_COMMISSIONING_REVIEW_V1',status:'HOLD',...authority(),
  generatedAt:new Date(now).toISOString(),source:'PROPOSED_SYSTEMS_AND_SYNTHETIC_CONTRACTS',
  systems:FUTURE_FACTORY_SYSTEMS.map(x=>({id:x.id,name:x.name,phase:x.phase,dataInterface:x.dataInterface,physicalStatus:x.physicalStatus,physicallyQualified:false,actuationEnabled:false})),
  selected:assessInstallationReadiness(id),virtualCheck,purchaseDraft:makePurchaseSpecification(id),
  notice:'Offline review only. No OPC UA, MQTT, SCADA or PLC connection established. No installation, calibration, network or independent safety evidence verified. Physical control remains disabled.'};
}
