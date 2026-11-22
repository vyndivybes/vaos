/**
 * Founder-authorized internal startup support planning from existing hourly
 * JARVIS watch evidence. This is automatic advisory planning, not execution
 * of business transactions or certification of historical simulation rows.
 * No external writes, paid providers or new secrets are needed.
 */
const ACTIONS=Object.freeze([
  Object.freeze({code:'CLASSIFY_SIMULATION_BASELINE',title:'Separate historical simulation from actual opening records',effect:'PREPARE_ONLY',completed:false}),
  Object.freeze({code:'PREPARE_ENGINEERING_EVIDENCE',title:'Draft candidate geometry, BOM and prototype validation register',effect:'PREPARE_ONLY',completed:false}),
  Object.freeze({code:'PREPARE_CASH_AND_SUPPLY_PLAN',title:'Review startup cash runway, supplier options and estimated material demand',effect:'PREPARE_ONLY',completed:false}),
  Object.freeze({code:'PREPARE_FOUNDER_WEEKLY_BRIEF',title:'Organize risks, decisions and next internal startup actions for founder review',effect:'PREPARE_ONLY',completed:false}),
]);
export function buildStartupSupportBrief({holds,agents,observedAt}={}){
 if(!Array.isArray(holds)||holds.length>50||holds.some(x=>typeof x!=='string'||x.length>120)
   ||!Array.isArray(agents)||agents.length>16
   ||typeof observedAt!=='string'||!Number.isFinite(Date.parse(observedAt))||
   !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(observedAt))
  throw Error('STARTUP_SUPPORT_INPUT_INVALID');
 return Object.freeze({
  schemaVersion:'VAOS_INTERNAL_STARTUP_SUPPORT_V1',
  company:'Vāyú Shastr Pvt Ltd',
  mode:'INTERNAL_PREOPERATIONAL',
  observedAt:new Date(observedAt).toISOString(),
  autonomousInternalSupportAllowed:true,
  scope:'READ_ANALYZE_SIMULATE_PREPARE_INTERNAL_DRAFTS',
  watchHolds:holds.length,
  employeesObserved:agents.length,
  nextActions:ACTIONS,
  claimedTasksCompleted:0,
  businessSourceCertified:false,
  productionWriteAuthorized:false,
  externalActionAuthorized:false,
  paidProviderRequired:false,
  note:'Startup preparation can proceed despite commercial ERP certification holds. Existing authenticated role, source, and real-world effect controls remain enforced.',
 });
}
