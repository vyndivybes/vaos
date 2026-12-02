/**
 * Factory twin ontology skeleton. These are reference OBJECT TYPES, not ERP observations.
 * Never infer a released engineering baseline or physical machine from examples.
 */
export const FACTORY_OBJECT_TYPES=Object.freeze([
 {type:'Facility',owner:'Vāyú Shastr',source:'founder layout'},
 {type:'Zone',owner:'VAOS Twin',source:'conceptual scene'},
 {type:'Asset',owner:'VYNDI OS maintenance',source:'signed asset evidence required'},
 {type:'MaterialLot',owner:'VYNDI OS inventory',source:'signed inventory evidence required'},
 {type:'WorkOrder',owner:'VYNDI OS MES',source:'signed work-order evidence required'},
 {type:'EngineeringBaseline',owner:'VIBPE / VEDM',source:'authorized revision evidence required'},
 {type:'QualityInspection',owner:'VYNDI OS QA',source:'signed QA evidence required'},
 {type:'FinishedBicycle',owner:'VYNDI OS MES / dispatch',source:'verified serial provenance required'},
 {type:'AgentFinding',owner:'VAOS JARVIS',source:'evidence-linked, read-only explanation'}
]);
export const BICYCLE_PROCESS_REFERENCE=Object.freeze([
 {step:'frame',title:'Carbon frame / fork',requirements:['Engineering baseline','Incoming QA','Traceable frame ID']},
 {step:'cockpit',title:'Cockpit and steering',requirements:['Assembly instruction','Torque evidence']},
 {step:'drivetrain',title:'Drivetrain and bottom bracket',requirements:['Compatible components','Torque and fit verification']},
 {step:'wheels',title:'Wheel and braking system',requirements:['Wheel build','Brake verification']},
 {step:'finalQA',title:'Final inspection and serial release',requirements:['Inspection record','Authorized release']}
]);
export function normalizeReadOnlyTwinEvidence(packet,{expectedZoneId,now=Date.now(),maxAgeMs=300000}={}){
 if(!packet||typeof packet!=='object'||Array.isArray(packet))return {status:'HOLD',reason:'MISSING_EVIDENCE'};
 if(packet.schemaVersion!=='VAOS_FACTORY_TWIN_OBSERVATION_V1'||packet.readOnly!==true||packet.sourceVerified!==true||
   packet.status!=='OBSERVED'||packet.productionWriteAuthorized!==false)return {status:'HOLD',reason:'UNVERIFIED_SOURCE'};
 if(typeof expectedZoneId!=='string'||packet.zoneId!==expectedZoneId)return {status:'HOLD',reason:'ZONE_SCOPE_MISMATCH'};
 const observed=Date.parse(packet.observedAt);
 if(typeof packet.observedAt!=='string'||!Number.isFinite(observed)||observed>now+30000||now-observed>maxAgeMs)
  return {status:'HOLD',reason:'STALE_OR_INVALID_TIMESTAMP'};
 if(typeof packet.source!=='string'||!/^VYNDI_[A-Z0-9_]{4,80}$/.test(packet.source))
  return {status:'HOLD',reason:'SOURCE_ID_INVALID'};
 // Explicit allowlist keeps telemetry numbers and private ERP rows out of the visual payload.
 const allowed=['assetCount','openWorkOrders','inspectionHolds','materialShortages'];
 const metrics={};
 for(const key of allowed)if(Object.hasOwn(packet.metrics||{},key)){
  const v=packet.metrics[key];
  if(!Number.isSafeInteger(v)||v<0||v>1000000)return {status:'HOLD',reason:'METRIC_INVALID'};
  metrics[key]=v;
 }
 return {status:'OBSERVED',zoneId:expectedZoneId,source:packet.source,observedAt:packet.observedAt,
  metrics,readOnly:true,productionWriteAuthorized:false};
}
export function makeTwinKnowledgeLinks(records=[]){
 // Only explicitly recorded links; never hallucinate graph edges.
 if(!Array.isArray(records))return [];
 const seen=new Set();
 const validId=x=>typeof x==='string'&&x.length>0&&x.length<=100&&x.trim()===x&&x.trim().length>0;
 return records.slice(0,200).filter(x=>x&&validId(x.from)&&validId(x.to)
  &&FACTORY_OBJECT_TYPES.some(t=>t.type===x.fromType)&&FACTORY_OBJECT_TYPES.some(t=>t.type===x.toType)
  &&typeof x.evidenceId==='string'&&/^[a-zA-Z0-9:_-]{8,100}$/.test(x.evidenceId))
  .filter(x=>{const key=JSON.stringify([x.from,x.fromType,x.to,x.toType,x.evidenceId]);if(seen.has(key))return false;seen.add(key);return true;})
  .map(x=>({from:x.from,to:x.to,fromType:x.fromType,toType:x.toType,evidenceId:x.evidenceId}));
}
