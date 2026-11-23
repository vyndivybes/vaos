/**
 * Future physical integration contracts. No sensor data is trusted in the browser.
 * LIVE requires a separate server-side authenticated OT/PLM authority adapter.
 * This module validates SIMULATED planning payloads only.
 */
export const FUTURE_OBSERVATION_TYPES=Object.freeze([
 'CAD_REVISION','QR_LOT','VISION_CANDIDATE','ENERGY_METER','ROBOT_STATUS','AR_PROCEDURE'
]);
const templates={
 CAD_REVISION:{device:'CAD-01',payload:{revision:'REV-A',geometryReference:'SYNTHETIC-STEP-REF',approved:false}},
 QR_LOT:{device:'QR-01',payload:{lotId:'SIM-LOT-001',quantity:10,sourceVerified:false}},
 VISION_CANDIDATE:{device:'VISION-01',payload:{defect:'surface_mark',confidence:0.6,humanReviewed:false}},
 ENERGY_METER:{device:'ENERGY-01',payload:{kwh:12.5}},
 ROBOT_STATUS:{device:'ROBOT-01',payload:{state:'OFFLINE_SIMULATION',eStopQualified:false}},
 AR_PROCEDURE:{device:'AR-01',payload:{procedureId:'SIM-SOP-01',registered:false}}
};
const hold=reason=>({status:'HOLD',reason,physicallyVerified:false,actuationEnabled:false,
 qualityReleaseAuthorized:false,productionWriteAuthorized:false});
const keys={
 CAD_REVISION:['revision','geometryReference','approved'],
 QR_LOT:['lotId','quantity','sourceVerified'],
 VISION_CANDIDATE:['defect','confidence','humanReviewed'],
 ENERGY_METER:['kwh'],
 ROBOT_STATUS:['state','eStopQualified'],
 AR_PROCEDURE:['procedureId','registered']
};
const safeId=s=>typeof s==='string'&&/^[A-Za-z0-9:_-]{3,80}$/.test(s);
export function validateFutureObservation(packet){
 if(!packet||packet.schemaVersion!=='VAOS_FUTURE_OBSERVATION_V1'||
  !FUTURE_OBSERVATION_TYPES.includes(packet.type))return hold('SCHEMA_OR_TYPE');
 const def=templates[packet.type];
 if(packet.assetId!==def.device)return hold('DEVICE_TYPE_MISMATCH');
 if(packet.origin!=='SIMULATED')return hold('LIVE_REQUIRES_TRUSTED_SERVER_ADAPTER');
 const p=packet.payload;
 if(!p||typeof p!=='object'||Array.isArray(p)||
  Object.keys(p).length!==keys[packet.type].length||
  Object.keys(p).some(k=>!keys[packet.type].includes(k)))return hold('PAYLOAD_NOT_ALLOWLISTED');
 if(typeof packet.observedAt!=='string'||!Number.isFinite(Date.parse(packet.observedAt)))return hold('TIMESTAMP_INVALID');
 switch(packet.type){
  case 'CAD_REVISION':
   if(!safeId(p.revision)||!safeId(p.geometryReference)||p.approved!==false)return hold('CAD_UNVERIFIED');break;
  case 'QR_LOT':
   if(!safeId(p.lotId)||!Number.isSafeInteger(p.quantity)||p.quantity<0||p.quantity>100000||p.sourceVerified!==false)return hold('LOT_UNVERIFIED');break;
  case 'VISION_CANDIDATE':
   if(!['surface_mark','void','wrinkle','delamination','fiber_misalignment','none'].includes(p.defect)||
    typeof p.confidence!=='number'||!Number.isFinite(p.confidence)||
    p.confidence<0||p.confidence>1||p.humanReviewed!==false)return hold('VISION_UNVERIFIED');break;
  case 'ENERGY_METER':
   if(typeof p.kwh!=='number'||!Number.isFinite(p.kwh)||p.kwh<0||p.kwh>100000)return hold('ENERGY_INVALID');break;
  case 'ROBOT_STATUS':
   if(p.state!=='OFFLINE_SIMULATION'||p.eStopQualified!==false)return hold('ROBOT_NOT_QUALIFIED');break;
  case 'AR_PROCEDURE':
   if(!safeId(p.procedureId)||p.registered!==false)return hold('AR_NOT_QUALIFIED');break;
 }
 return {status:'SIMULATED',type:packet.type,assetId:packet.assetId,
  origin:'SIMULATED',observedAt:packet.observedAt,payload:{...p},
  physicallyVerified:false,actuationEnabled:false,
  qualityReleaseAuthorized:false,productionWriteAuthorized:false};
}
export function makeSyntheticFutureObservations(now='2026-11-23T00:00:00Z'){
 return FUTURE_OBSERVATION_TYPES.map(type=>{
  const t=templates[type];
  return validateFutureObservation({schemaVersion:'VAOS_FUTURE_OBSERVATION_V1',
   type,assetId:t.device,origin:'SIMULATED',observedAt:now,payload:{...t.payload}});
 });
}
