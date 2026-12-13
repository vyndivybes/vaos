/**
 * Factory commissioning reference model, not a live machine gateway.
 * Production-safe boundary: no side-effect imports, no network I/O, no commands.
 * Physical protections are independent from VAOS and cannot be bypassed by this module.
 */
const equipment=[
 ['CUT-01','CNC fabric cutter','cutting','store01',['rollId','humidityPercent','bladeCycles'],['blade','dust']],
 ['LAY-01','Carbon layup and ply verification station','layup','production',['ambientTemperatureC','humidityPercent','layupMinutes'],['resin','ergonomic']],
 ['CURE-01','Instrumented heated mould / curing press','curing','production',['temperatureC','pressureBar','cycleSeconds'],['heat','pressure']],
 ['TRIM-01','Enclosed CNC trim and dust extraction','trim','production',['spindleRpm','vibrationMmS','dustExtractPa'],['dust','spindle']],
 ['NDT-01','Ultrasonic / visual NDT bench','inspection','quality',['inspectionMinutes','ambientTemperatureC'],['misclassification']],
 ['QC-01','Dimensional and frame QA metrology','inspection','quality',['inspectionMinutes','ambientTemperatureC'],['misclassification']],
 ['BOND-01','Bonding and finishing bench','layup','production',['humidityPercent','ambientTemperatureC','bondMinutes'],['resin','fumes']],
 ['PAINT-01','Finishing / coating booth','trim','production',['airflowMps','ambientTemperatureC','humidityPercent'],['fumes','flammable']],
 ['ASSY-01','Bicycle assembly and torque station','assembly','production',['torqueNm','cycleSeconds','toolCycles'],['pinch','assembly']],
 ['TEST-01','Frame and bicycle mechanical validation rig','inspection','quality',['loadN','displacementMm','cycleSeconds'],['stored_energy','fracture']],
 ['FG-01','Serialized finished bicycle storage','assembly','finished',['ambientTemperatureC','humidityPercent'],['handling']],
 ['ENV-01','Ambient and extraction monitoring','environment','quality',['ambientTemperatureC','humidityPercent','dustExtractPa'],['air_quality']]
];
const zoneFor=id=>equipment.find(row=>row[0]===id);
export const PROPOSED_EQUIPMENT=Object.freeze(equipment.map(([id,name,stage,zoneId,sensorPlan,hazards])=>Object.freeze({
 id,name,stage,zoneId,sensorPlan:Object.freeze(sensorPlan),hazards:Object.freeze(hazards),
 mode:'PROPOSED',procured:false,installed:false,commissioned:false,physicalInterlockVerified:false,
 telemetryProtocol:'OPC_UA_OR_MQTT_VIA_QUALIFIED_EDGE_GATEWAY',
 safetyOwner:'Independent qualified machine/integrator safety system'
})));
export const SENSOR_LIMITS=Object.freeze({
 temperatureC:[-30,400],ambientTemperatureC:[-10,65],humidityPercent:[0,100],
 pressureBar:[0,200],vibrationMmS:[0,100],dustExtractPa:[-10000,10000],
 spindleRpm:[0,100000],airflowMps:[0,50],torqueNm:[0,600],
 loadN:[0,500000],displacementMm:[-500,500],
 cycleSeconds:[0,86400],toolCycles:[0,100000000],bladeCycles:[0,100000000],
 bondMinutes:[0,1440],layupMinutes:[0,1440],inspectionMinutes:[0,1440],
 rollId:[0,1000000]
});
export function proposedDeviceById(id){return PROPOSED_EQUIPMENT.find(x=>x.id===id)||null}
export function makeSyntheticTelemetry(id,now=Date.now()){
 const device=proposedDeviceById(id);if(!device)return null;
 const readings={};
 for(const key of device.sensorPlan){
  const [min,max]=SENSOR_LIMITS[key]||[0,1];
  readings[key]=Math.round(((min+max)/2)*100)/100;
 }
 return Object.freeze({schemaVersion:'VAOS_FACTORY_DEVICE_V1',deviceId:id,origin:'SIMULATED',
  observedAt:new Date(now).toISOString(),sequence:1,unitSystem:'SI',readings,
  safetyStatus:'NOT_COMMISSIONED',productionWriteAuthorized:false});
}
const hold=(reason)=>({status:'HOLD',reason,physicalVerified:false,productionWriteAuthorized:false});
// Both incoming frames and persisted observations must match the equipment sensor plan.
export function checkDeviceReadings(device,values){
 if(!values||typeof values!=='object'
  ||Array.isArray(values))return {reason:'READINGS_INVALID'};
 const entries=Object.entries(values);
 if(entries.length===0||entries.length>20)return {reason:'READINGS_INVALID'};
 const permitted=new Set(device.sensorPlan);
 const readings={};
 for(const [name,value] of entries){
  const bounds=SENSOR_LIMITS[name];
  if(!permitted.has(name)||!bounds||typeof value!=='number'||!Number.isFinite(value)||
   value<bounds[0]||value>bounds[1])return {reason:'READING_NOT_ALLOWED'};
  readings[name]=value;
 }
 return {readings};
}
export function validateDeviceEnvelope(packet,{now=Date.now(),trust=null,previousSequence=-1}={}){
 if(!packet||packet.schemaVersion!=='VAOS_FACTORY_DEVICE_V1')return hold('SCHEMA_INVALID');
 const device=proposedDeviceById(packet.deviceId);
 if(!device)return hold('UNKNOWN_DEVICE');
 if(packet.origin==='SIMULATED')return {status:'SIMULATED',deviceId:device.id,
  readings:{},physicalVerified:false,productionWriteAuthorized:false};
 if(packet.origin!=='LIVE')return hold('ORIGIN_INVALID');
 // trust MUST be supplied by independently authenticated server gateway, never from packet.
 if(trust?.qualifiedGateway!==true||trust?.verifiedTransport!==true||
  trust?.signatureVerified!==true||trust?.deviceId!==device.id)return hold('GATEWAY_NOT_QUALIFIED');
 if(!Number.isFinite(now)||!Number.isSafeInteger(previousSequence)||previousSequence< -1)return hold('INVALID_GATEWAY_CLOCK_OR_SEQUENCE');
 const t=Date.parse(packet.observedAt);
 if(typeof packet.observedAt!=='string'||!Number.isFinite(t)||t>now+30000||now-t>120000)return hold('STALE_FRAME');
 if(!Number.isSafeInteger(packet.sequence)||packet.sequence<0||packet.sequence<=previousSequence)return hold('REPLAY_OR_SEQUENCE');
 if(packet.unitSystem!=='SI')return hold('READINGS_INVALID');
 const {readings,reason}=checkDeviceReadings(device,packet.readings);
 if(reason)return hold(reason);
 return {status:'OBSERVED',deviceId:device.id,observedAt:packet.observedAt,
  sequence:packet.sequence,readings,physicalVerified:true,productionWriteAuthorized:false};
}
export function assessMaintenance(deviceId,history=[],baseline=null){
 if(!proposedDeviceById(deviceId))return {status:'UNKNOWN_DEVICE',maintenanceOrderCreated:false};
 if(!baseline||baseline.calibrated!==true||baseline.deviceId!==deviceId||
 !Number.isInteger(baseline.n)||baseline.n<30||
 !Number.isFinite(baseline.mean)||!Number.isFinite(baseline.stdDev)||baseline.stdDev<=0||
 !/^[a-zA-Z0-9:_-]{8,100}$/.test(String(baseline.approvedEvidenceId||''))||
 !proposedDeviceById(deviceId).sensorPlan.includes(baseline.metric))
 return {status:'UNCALIBRATED',reason:'Independent time-series validation and baseline approval required',maintenanceOrderCreated:false};
 const bounds=SENSOR_LIMITS[baseline.metric];
 if(!bounds||baseline.mean<bounds[0]||baseline.mean>bounds[1])return {status:'UNCALIBRATED',reason:'Baseline mean outside sensor envelope',maintenanceOrderCreated:false};
 if(!Array.isArray(history)||history.length<3||history.length>10000||history.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<bounds[0]||x>bounds[1]))
 return {status:'UNCALIBRATED',reason:'Valid sample history required',maintenanceOrderCreated:false};
 const avg=history.reduce((a,b)=>a+b,0)/history.length;
 const deviation=(avg-baseline.mean)/baseline.stdDev;
 if(!Number.isFinite(deviation))return {status:'UNCALIBRATED',reason:'Nonfinite maintenance score',maintenanceOrderCreated:false};
 return {status:'SIMULATION_ONLY',deviceId,metric:baseline.metric,
  score:Number(deviation.toFixed(2)),indicator:Math.abs(deviation)>=3?'REVIEW':'WITHIN_BASELINE',
  reason:'Calibration inputs are supplied, not independently proven against physical machine data',
  maintenanceOrderCreated:false,productionWriteAuthorized:false};
}
const defects=new Set(['void','delamination','wrinkle','porosity','crack','fiber_misalignment','surface_mark','none']);
export function reviewVisualInspection(input={}){
 const valid=defects.has(input.defect)&&typeof input.confidence==='number'&&
 Number.isFinite(input.confidence)&&input.confidence>=0&&input.confidence<=1;
 return {status:valid?'CANDIDATE_FOR_REVIEW':'INVALID_CANDIDATE',
  defect:valid?input.defect:null,confidence:valid?input.confidence:null,
  assetId:typeof input.assetId==='string'?input.assetId.slice(0,80):null,
  decision:'HUMAN_REVIEW_REQUIRED',verifiedAiInspection:false,
  productionReleaseAuthorized:false,modelCalibrated:false,
  requirement:'Representative labelled production images, holdout validation, QA sign-off and traceability'};
}
export function evaluateRobotCommissioning(evidence={}){
 const checks=['riskAssessment','estopTest','guardValidation','operatorTraining','toolingValidated',
 'safetyPlcIndependent','integratorAcceptance','physicalRobotInstalled'];
 return {status:'HOLD',actuationEnabled:false,remoteControlEnabled:false,
  evidenceChecklist:checks.map(key=>({key,provided:evidence[key]===true,qualified:false})),
  reason:'No independent functional safety verification or physical commissioning evidence'};
}
export function evaluateArCommissioning(evidence={}){
 const checks=['registrationEvidence','procedureApproved','operatorTraining','hardwareInstalled',
 'spatialAccuracyVerified','safeFallbackVerified','humanValidation'];
 return {status:'HOLD',hardwareCommissioned:false,
  evidenceChecklist:checks.map(key=>({key,provided:evidence[key]===true,qualified:false})),
  reason:'AR instructions must be validated on actual equipment and by an authorized human'};
}
export function simulateWorkcell(input={}){
 const n=(x,def)=>typeof x==='number'&&Number.isFinite(x)?Math.max(0,Math.min(10000,x)):def;
 const reach=n(input.reachMm,600),distance=n(input.targetDistanceMm,500),tool=n(input.toolEnvelopeMm,0);
 return {kind:'SIMULATION',reachFeasible:distance+tool<=reach,reachMm:reach,
  targetDistanceMm:distance,toolEnvelopeMm:tool,collisionValidated:false,
  safetyValidated:false,externalCommands:0,productionWriteAuthorized:false};
}
export function enforceReadOnlySafety(_action){
 return {allowed:false,reason:'PHYSICAL_AND_BUSINESS_WRITES_DISABLED'};
}
