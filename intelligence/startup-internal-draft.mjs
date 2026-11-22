/**
 * Deterministic autonomous founder startup work-product generation.
 * Produces internal drafts from sanitized watch evidence; NEVER transmits
 * externally, posts business transactions, or invents source measurements.
 */
const KEY_PREFIX='runtime/startup-internal/drafts/';
export const STARTUP_DRAFT_LATEST_KEY=KEY_PREFIX+'latest.json';

export function startupDraftHistoryKey(iso){
 const date=new Date(iso);
 if(typeof iso!=='string'||!Number.isFinite(date.valueOf())||date.toISOString()!==iso
   ||!iso.endsWith(':00:00.000Z'))throw Error('STARTUP_DRAFT_HOUR_INVALID');
 return KEY_PREFIX+iso.slice(0,13)+'Z.json';
}
const draftRecord=(code,title,content,effect='INTERNAL',state='DRAFT_PREPARED')=>
 Object.freeze({code,title,content,effect,state,completed:false,
  released:false,externalDispatchExecuted:false});
export function buildStartupInternalDraft(report){
 const s=report?.startupSupport;
 const date=report?.observedAt;
 if(report?.schemaVersion!=='VAOS_JARVIS_OPERATIONAL_WATCH_V1'
   ||report?.productionWriteAuthorized!==false||report?.fullyAutonomous!==false
   ||s?.schemaVersion!=='VAOS_INTERNAL_STARTUP_SUPPORT_V1'
   ||s?.mode!=='INTERNAL_PREOPERATIONAL'
   ||s?.company!=='Vāyú Shastr Pvt Ltd'
   ||s?.observedAt!==date
   ||s?.productionWriteAuthorized!==false||s?.externalActionAuthorized!==false
   ||s?.businessSourceCertified!==false
   ||!Array.isArray(report.holds)||report.holds.length>50
   ||report.holds.some(h=>typeof h!=='string'||!/^[A-Z][A-Z0-9_]{1,119}$/.test(h)))
  throw Error('STARTUP_DRAFT_SOURCE_INVALID');
 try{startupDraftHistoryKey(date);}catch{throw Error('STARTUP_DRAFT_SOURCE_INVALID');}
 const holds=[...new Set(report.holds)].sort();
 const drafts=[
  draftRecord('SIMULATION_CLASSIFICATION_REGISTER',
   'Historical simulation and opening baseline register',
   'Historical business records are founder-declared simulation only. Identify individual row IDs and new actual-source evidence before any actual business posting. Current watch holds: '+(holds.join(', ')||'none reported')+'.'),
  draftRecord('ENGINEERING_EVIDENCE_REGISTER',
   'Candidate engineering configuration evidence register',
   'Prepare a candidate geometry, controlled BOM, tooling and prototype-test evidence checklist. No approved design release, measured clearance or certified allowables are inferred.'),
  draftRecord('CASH_RUNWAY_REVIEW',
   'Startup cash and supply planning worksheet',
   'Prepare a cash runway and supplier-options worksheet; authoritative opening cash, quotations and purchase source records must be obtained before computing actuals.'),
  draftRecord('FOUNDER_INTERNAL_ACTION_PLAN',
   'Internal founder decision and exception register',
   'Prioritize source-classification, engineering validation and operating readiness holds. Update only the internal planning register; record owner and evidence before closing tasks.'),
  draftRecord('PURCHASE_REQUEST_DRAFT',
   'Purchase requisition draft awaiting approval',
   'Prepare item, quantity, unit, quote, source and proposed budget fields only. No PO issuance, supplier commitment or payment without authenticated founder approval.',
   'PURCHASE_COMMITMENT','AWAITING_FOUNDER_APPROVAL'),
  draftRecord('SUPPLIER_OUTREACH_DRAFT',
   'Supplier outreach message awaiting approval',
   'Prepare an email/RFQ message internally with a reviewed NDA and engineering evidence scope. Do not send, invite, publish or disclose before founder approval.',
   'EXTERNAL_COMMUNICATION','AWAITING_FOUNDER_APPROVAL'),
 ];
 return Object.freeze({
  schemaVersion:'VAOS_INTERNAL_STARTUP_DRAFT_V1',
  mode:'INTERNAL_PREOPERATIONAL',
  company:'Vāyú Shastr Pvt Ltd',
  classification:'INTERNAL_DRAFT',
  generatedAt:date,
  sourceWatchSchemaVersion:report.schemaVersion,
  sourceHolds:holds,
  status:'PERSISTABLE_INTERNAL_DRAFT',
  createdBy:'VAOS_JARVIS_HOURLY_CONTROL',
  autonomousInternalWritePolicyApproved:true,
  externalDispatchExecuted:false,
  purchaseCommitted:false,
  productionBusinessWriteExecuted:false,
  modelInvoked:false,
  drafts,
 });
}
