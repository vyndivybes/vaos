/**
 * Future factory integration planning. Configuration is illustrative and vendor-neutral.
 * No vendor order, equipment installation, credential provisioning, or actuation.
 */
import {PROPOSED_EQUIPMENT,makeSyntheticTelemetry,validateDeviceEnvelope} from './factory-twin-commissioning.mjs';
const commonRequirements=Object.freeze([
 'Complete OEM technical specification, manual and utility requirements',
 'Machine safety risk assessment and safeguards suitable for the installed location',
 'Factory acceptance test (FAT), site acceptance test (SAT) and operator training plan',
 'Calibration, measurement uncertainty, service and spare-parts support arrangements',
 'Documented data interface, firmware support, role access and lifecycle maintenance'
]);
const acceptance=Object.freeze([
 'Founder-approved vendor and total-cost quotation before purchase',
 'OEM serial/firmware, certificate and approved equipment register',
 'Independent installation, electrical, mechanical and site safety acceptance',
 'Traceable sensor calibration and witnessed process performance checks',
 'Qualified identity-bound read-only source and signed evidence lineage',
 'Operational procedure, training and maintenance documentation'
]);
const stages=Object.freeze([
 ['OT-GW-01','Read-only OT edge gateway','pilot','OT integration', ['OPC UA client, signed/verified upstream identity, store-and-forward, immutable audit','Network isolation: no inbound public PLC or safety interfaces','Timestamp monotonicity, replay prevention and TLS/mTLS']],
 ['VISION-01','Calibrated carbon defect camera and lighting','expand','QA / computer vision',['Controlled lighting and calibrated optics','Representative labelled carbon-surface defects and holdout validation','Human QA confirmation; subsurface defects require qualified NDT']],
 ['ROBOT-01','Guarded robotic material handling cell','advanced','Robotics',['ISO 10218-1/-2 current applicable editions and independent integrator study','Independent safety PLC, guarding, E-stop and teach-mode commissioning','Offline digital workcell simulation and qualified path validation']],
 ['AR-01','AR maintenance and training device','advanced','AR / training',['Approved spatial registration, controlled work instructions and fallback','Operator usability and spatial alignment acceptance','Read-only overlays; no automatic process or safety authority']],
 ['CAD-01','Approved engineering CAD/PLM adapter','pilot','Engineering / product twin',['Authorized STEP/GLB reference exports and revision identifiers','Immutable approved BOM, engineering change and serial applicability','Read-only file ingestion and model origin evidence']],
 ['ENERGY-01','Energy metering / power monitor','expand','Utilities / energy',['Electrical installation by competent engineer and calibration','Per-meter mapping to machine identity and time provenance','Read-only energy observations with bounded measurement units']],
 ['QR-01','Barcode/QR material traceability scanner','pilot','Store 01 / MES',['Controlled material, lot, batch and frame serial namespace','Confirmed VYNDI OS ownership and offline retry/reconciliation','Authorized traceability workflow with audit and label validation']]
]);
export const FUTURE_FACTORY_SYSTEMS=Object.freeze([
 ...PROPOSED_EQUIPMENT.map(x=>Object.freeze({
  id:x.id,name:x.name,phase:['CURE-01','QC-01','ENV-01'].includes(x.id)?'pilot':
    ['CUT-01','LAY-01','ASSY-01','NDT-01','TEST-01'].includes(x.id)?'expand':'advanced',
  domain:x.stage,requirements:Object.freeze([...commonRequirements,
   'Proposed sensors: '+x.sensorPlan.join(', '),
   'Hazards for independent assessment: '+x.hazards.join(', ')]),
  acceptanceEvidence:acceptance,
  dataInterface:'READ_ONLY_GATEWAY_PROPOSED',
  purchaseState:'NOT_PURCHASED',physicalStatus:'NOT_INSTALLED',
  physicallyQualified:false,actuationEnabled:false
 })),
 ...stages.map(([id,name,phase,domain,requirements])=>Object.freeze({
  id,name,phase,domain,requirements:Object.freeze([...requirements,...commonRequirements]),
  acceptanceEvidence:acceptance,
  dataInterface:'FUTURE_SCOPED_READ_ONLY_CONTRACT',
  purchaseState:'NOT_PURCHASED',physicalStatus:'NOT_INSTALLED',
  physicallyQualified:false,actuationEnabled:false
 }))
]);
export function makePurchaseSpecification(id){
 const x=FUTURE_FACTORY_SYSTEMS.find(x=>x.id===id);
 if(!x)return {status:'HOLD',reason:'UNKNOWN_EQUIPMENT',purchaseIssued:false,messageSent:false};
 return {schemaVersion:'VAOS_FACTORY_RFQ_PREPARE_V1',status:'DRAFT_FOR_REVIEW',
  equipmentId:x.id,name:x.name,phase:x.phase,requirements:[...x.requirements],
  acceptanceEvidence:[...x.acceptanceEvidence],
  vendor:null,currencyQuote:null,priceEstimated:false,
  purchaseIssued:false,messageSent:false,productionWriteAuthorized:false,
  founderApprovalRequired:true,
  disclaimer:'Vendor and cost are unknown; machine suitability and compliance require an independent competent review'};
}
export function assessInstallationReadiness(id,_suppliedClaims={}){
 const x=FUTURE_FACTORY_SYSTEMS.find(x=>x.id===id);
 if(!x)return {status:'HOLD',reason:'UNKNOWN_EQUIPMENT',physicallyQualified:false,actuationEnabled:false,missing:[]};
 return {status:'HOLD',equipmentId:id,physicalStatus:x.physicalStatus,
  physicallyQualified:false,actuationEnabled:false,
  missing:[...x.acceptanceEvidence],
  reason:'No independently authenticated real OEM, calibration, installation and safety evidence connected'};
}
export function simulateFutureFactoryDevices(){
 const results=PROPOSED_EQUIPMENT.map(x=>{
  const sample=makeSyntheticTelemetry(x.id,Date.parse('2026-11-23T00:00:00Z'));
  const checked=validateDeviceEnvelope(sample,{now:Date.parse('2026-11-23T00:00:00Z')});
  return {deviceId:x.id,origin:'SIMULATED',contractStatus:checked.status,
   physicallyQualified:false};
 });
 return {status:'SCENARIO',virtualAcceptance:results.every(x=>x.contractStatus==='SIMULATED')?'PASS':'HOLD',
  source:'SYNTHETIC_DEVICE_FRAMES',results,
  liveTelemetryVerified:false,physicalFactoryVerified:false,writesExecuted:0,
  statement:'Synthetic schema checks are not live gateway, machine, process or independent safety certification'};
}
export function selectPhasedAcquisition({phase}={}){
 if(!['pilot','expand','advanced'].includes(phase))
  return {status:'HOLD',reason:'UNKNOWN_PHASE',purchaseIssued:false};
 const assets=FUTURE_FACTORY_SYSTEMS.filter(x=>x.phase===phase).map(x=>x.id);
 return {status:'PLANNING_ONLY',phase,assets,purchaseIssued:false,
  purchaseAuthorized:false,totalCost:null,
  notes:'Selections are phase candidates only; quotations, funding and founder approval required before acquisition'};
}
