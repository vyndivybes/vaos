/** Portable, deliberately non-certified projection of Factory V5 practice records. */
const STATES=new Set(['In progress','QA hold','Material review','Rework','Retest','Released in scenario']);
const safeText=(value,max=160)=>typeof value==='string'&&value.trim()&&value.trim().length<=max?value.trim():null;
export function buildScenarioPassport({frame,material,record,generatedAt=new Date().toISOString()}={}){
 const authority={physicalFactoryVerified:false,productionWriteAuthorized:false,complianceCertified:false};
 const serial=safeText(frame?.serial,40);
 if(!serial||!/^DEMO-F[0-9]{3}$/.test(serial)||typeof generatedAt!=='string'||!Number.isFinite(Date.parse(generatedAt)))
  return {status:'HOLD',reason:'INVALID_SCENARIO_IDENTITY',...authority};
 const state=STATES.has(record?.qa)?record.qa:STATES.has(frame.state)?frame.state:'QA hold';
 const ref=safeText(record?.reference);
 const history=Array.isArray(record?.history)?record.history.filter(x=>STATES.has(x)).slice(-100):[];
 const days=Number.isSafeInteger(material?.days)?material.days:null;
 const outHours=Number.isFinite(material?.outHours)&&material.outHours>=0?material.outHours:null;
 const batch=safeText(frame.batch);
 const gaps=['Verified engineering configuration and BOM','Material supplier and acceptance certificates',
  'Approved ply book and layup record','Verified cure controller record','Machining and finish inspection',
  'Assembly component serials and torque records','Reviewed structural and final test reports',
  'Verified quality release','Dispatch and delivery evidence','Warranty and service history','End-of-life and environmental evidence'];
 if(!batch)gaps.unshift('Cure batch identity');
 if(!ref)gaps.unshift('Local practice inspection reference');
 return {
  schema:'VAOS_FACTORY_SCENARIO_PASSPORT_V1',status:'SCENARIO_DRAFT',...authority,
  provenance:'REFERENCE_FIXTURE_AND_UNVERIFIED_LOCAL_PRACTICE',generatedAt:new Date(generatedAt).toISOString(),
  identity:{frameSerial:serial,bicycleSerial:state==='Released in scenario'?'BIKE-'+serial:null,
   model:safeText(frame.model),workOrder:safeText(frame.order)},
  material:{prepregLot:safeText(frame.lot),referenceLocation:safeText(material?.location),
   daysToExpiryInReference:days,outHoursInReference:outHours,expiredInReference:days===null?null:days<0,
   reviewHold:typeof material?.review==='boolean'?material.review:null},
  manufacturing:{plyKit:safeText(frame.kit),mouldRevision:safeText(frame.mould),cureBatch:batch,
   referenceWorkcell:safeText(frame.stage),approvedBomRevision:null,verifiedCureRecord:null,
   assemblyTorqueRecord:null},
  quality:{practiceState:state,reference:ref,practiceHistory:history,verifiedRelease:false,verifiedTestReports:null},
  lifecycle:{dispatchRecord:null,deliveryRecord:null,warrantyRecord:null,serviceHistory:null,endOfLifeRecord:null},
  gaps,notice:'Practice export only. Not a genuine product passport, release certificate, live VYNDI OS record or regulatory compliance declaration. Attachments are intentionally excluded.'
 };
}
