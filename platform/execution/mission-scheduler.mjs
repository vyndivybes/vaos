import { createMissionConsumer, SAFE_MISSION_JOBS, isMissionBridgeReadAction, safeJobValidated } from './mission-consumer.mjs';
import { buildMissionPlan, VAOS_WORKFORCE_AGENT_IDS } from '../runtime/vaos-eight-operating-model.mjs';

import { runReadOnlyMissionStep } from './mission-step.mjs';
const DAILY_MISSION=/^VAOS-DAILY-WORKFORCE-20\d{2}-\d{2}-\d{2}$/;

function bounded(value) {
  if (!Number.isInteger(value) || value < 1 || value > 8) {
    throw new Error('MISSION_SWEEP_LIMIT_INVALID');
  }
  return value;
}

/**
 * Bounded, restart-safe sweep. One failure is isolated and surfaced.
 * Only the mission consumer's explicitly allowlisted read-only jobs execute.
 */
export async function runScheduledMissionSweep({
  service,
  maxMissions = 4,
  maxHandoffs = 4,
  readDepartment,
  createConsumer = ({ service: instance, readDepartment: reader }) => createMissionConsumer({ service: instance, readDepartment: reader }),
} = {}) {
  if (!service || typeof service.listRunnableMissions !== 'function'
      || typeof service.dispatchMission !== 'function') {
    throw new Error('MISSION_SWEEP_SERVICE_REQUIRED');
  }
  const limit = bounded(maxMissions);
  const handoffLimit = bounded(maxHandoffs);
  const discovered = await service.listRunnableMissions({ limit });
  if (!discovered || !Array.isArray(discovered.missionIds)
      || discovered.missionIds.length > limit
      || discovered.missionIds.some((id) => typeof id !== 'string' || !id.trim())) {
    throw new Error('MISSION_QUEUE_INVALID');
  }
  if (new Set(discovered.missionIds).size !== discovered.missionIds.length) {
    throw new Error('MISSION_QUEUE_DUPLICATE');
  }
  const consumer = createConsumer({ service, readDepartment });
  let processed = 0, submitted = 0, verified = 0, returned = 0, preparedForClosure = 0;
  const failures = [];

  for (const missionId of discovered.missionIds) {
    try {
      // Daily workforce audits depend on changing work-package state. Use the
      // existing single-unit maker/checker checkpoint instead of batching.
      const step=DAILY_MISSION.test(missionId)?await runReadOnlyMissionStep({service,consumer,missionId,allowResubmit:false}):null;
      const consumed = step?.consumed ?? await consumer.consume(missionId, { maxHandoffs: handoffLimit });
      if(!consumed||!Number.isInteger(consumed.submitted)||consumed.submitted<0||consumed.submitted>handoffLimit||
         !Number.isInteger(consumed.returned??0)||(consumed.returned??0)<0||(consumed.returned??0)>handoffLimit)
        throw Error('MISSION_CONSUME_RECEIPT_INVALID');
      submitted += consumed.submitted;
      returned += consumed.returned||0;
      if(consumed.returned>0){
        failures.push({missionId,code:'MISSION_CORRECTION_REQUIRED'});
        continue;
      }
      const reviewed = step?.reviewed ?? await consumer.review(missionId, { maxHandoffs: handoffLimit });
      if(!reviewed||!Number.isInteger(reviewed.verified)||reviewed.verified<0||reviewed.verified>handoffLimit||
         !Number.isInteger(reviewed.returned??0)||(reviewed.returned??0)<0||(reviewed.returned??0)>handoffLimit)
        throw Error('MISSION_REVIEW_RECEIPT_INVALID');
      verified += reviewed.verified;
      returned += reviewed.returned||0;
      if(reviewed.returned>0){
        failures.push({missionId,code:'MISSION_CORRECTION_REQUIRED'});
        continue;
      }
      // Dispatch is assignment only. No domain effects or approval bypass.
      await service.dispatchMission(missionId, { maxAssignments: handoffLimit });
      if (typeof service.snapshot === 'function' && typeof service.prepareMissionClosure === 'function') {
        const current = await service.snapshot(missionId);
        if(current?.mission?.id!==missionId)throw Error('MISSION_CLOSURE_SCOPE_INVALID');
        if (current?.mission?.status === 'ACTIVE' && current?.metrics?.readyForClosure === true) {
          const receipt=await service.prepareMissionClosure(missionId);
          if(receipt?.missionId!==missionId||receipt.status!=='READY_FOR_CLOSURE'||
            !['PREPARED','REPLAY'].includes(receipt.outcome)||
            (receipt.outcome==='PREPARED'&&receipt.requiresHumanApproval!==true))
            throw Error('MISSION_CLOSURE_RECEIPT_INVALID');
          preparedForClosure += 1;
        }
      }
      processed += 1;
    } catch {
      failures.push({
        missionId,
        code: 'MISSION_SWEEP_RECONCILIATION_REQUIRED',
      });
    }
  }
  return {
    processed,
    submitted,
    verified,
    returned,
    preparedForClosure,
    failures,
  };
}

export const STARTUP_DEPARTMENT_JOBS = Object.freeze([
  'PROJECT.TRACK_DEPENDENCY',
  'ENGINEERING.ASSESS_REQUIREMENT',
  'QA.AUDIT_EVIDENCE',
  'RISK.IDENTIFY',
  'SECURITY.ASSESS_ACCESS',
  'KNOWLEDGE.DETECT_GAP',
  'RELEASE.CHECK_OPEN_ITEMS',
  'COMMERCIAL.OBSERVE_PIPELINE',
  'PROCUREMENT.OBSERVE_SHORTAGE',
  'INVENTORY.OBSERVE_STOCK',
  'PRODUCTION.OBSERVE_WIP',
  'MAINTENANCE.OBSERVE_ASSET',
  'FINANCE.OBSERVE_LEDGER',
  'PEOPLE.OBSERVE_WORKFORCE',
  'ENGINEERING.OBSERVE_CONFIGURATION',
]);

// Compare the durable create/replay receipt to the exact catalog-expanded plan
// before admitting any dispatch. SQL uses snake_case; in-process stores may
// use camelCase. Conflicting aliases are never treated as equivalent.
export function planReceiptMatches(receipt, expected) {
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const field=(record,snake,camel)=>{
    if(Object.hasOwn(record,snake)&&Object.hasOwn(record,camel)&&!equal(record[snake],record[camel]))
      throw Error('MISSION_PLAN_ALIAS_CONFLICT');
    return record[snake]??record[camel];
  };
  const mission=receipt?.mission;
  if(!['CREATED','REPLAY'].includes(receipt?.outcome)||!mission||typeof mission!=='object'||
    mission.id!==expected.id||mission.objective!==expected.objective||
    field(mission,'catalog_version','catalogVersion')!==expected.catalogVersion||
    field(mission,'created_by_agent_id','createdByAgentId')!==expected.createdByAgentId||
    !Array.isArray(receipt.workPackages)||receipt.workPackages.length!==expected.workPackages.length)return false;
  const rows=new Map(receipt.workPackages.map(row=>[row?.id,row]));
  if(rows.size!==expected.workPackages.length)return false;
  const fields=[
    ['mission_id','missionId'],['action_type','actionType'],['owner_agent_id','ownerAgentId'],
    ['verifier_agent_ids','verifierAgentIds'],['execution_mode','executionMode'],
    ['human_approval_required','humanApprovalRequired'],['minimum_qualification_level','minimumQualificationLevel'],
    ['depends_on','dependsOn'],['monitoring_interval_minutes','monitoringIntervalMinutes'],['sla_hours','slaHours'],
  ];
  return expected.workPackages.every(wp=>{
    const row=rows.get(wp.id);
    return row&&fields.every(([snake,camel])=>equal(field(row,snake,camel)??null,wp[camel]??null))&&
      row.authority===wp.authority&&row.risk===wp.risk&&row.monitoring===wp.monitoring&&equal(row.kpis,wp.kpis);
  });
}

function dailyPlanInput(date){
 const recovery=['PRODUCTION.OBSERVE_WIP','INVENTORY.OBSERVE_STOCK','PROCUREMENT.OBSERVE_SHORTAGE',
   'PROJECT.TRACK_DEPENDENCY','KNOWLEDGE.DETECT_GAP'];
 return {missionId:'VAOS-DAILY-WORKFORCE-'+date,objective:'Daily governed departmental observations and evidence review for '+date,
   requestedJobs:[...recovery,...STARTUP_DEPARTMENT_JOBS.filter(job=>!recovery.includes(job))]};
}

// Three observed incident missions remain eligible after the rolling window moves.
// One older slot per hourly tick keeps the extra read bounded; no archive scan.
const KNOWN_DAILY_QA_INCIDENTS=Object.freeze(['2026-12-03','2026-12-04','2026-12-05']);
export function dailyQaRecoveryDates(scheduledTime){
 if(!Number.isFinite(scheduledTime)||!Number.isFinite(new Date(scheduledTime+330*60000).getTime()))return [];
 const days=Array.from({length:3},(_,i)=>new Date(scheduledTime+330*60000-(2-i)*86400000).toISOString().slice(0,10));
 const older=KNOWN_DAILY_QA_INCIDENTS.filter(date=>date<days[0]);
 // Deterministic hourly rotation; each named older incident gets an opportunity.
 if(older.length)days.unshift(older[((Math.floor(scheduledTime/3600000)%older.length)+older.length)%older.length]);
 return days;
}

/** One bounded correction per hourly tick using the existing version-checked
 * RESUBMIT transition. Only attributable daily QA audit returns are eligible.
 * Original evidence and independent review remain. */
export async function runDailyQaRecovery({control,service,scheduledTime}={}){
 const safe={readOnly:true,productionWriteAuthorized:false,aiModelInvocations:0};
 if(control!=='daily-readonly-v1')return {...safe,status:'DISABLED'};
 if(!dailyQaRecoveryDates(scheduledTime).length||typeof service?.snapshot!=='function'||typeof service?.transitionHandoff!=='function')return {...safe,status:'HOLD'};
 let unavailable=0;
 // Inspect at most four exact missions, retaining the three recorded incidents.
 for(const date of dailyQaRecoveryDates(scheduledTime)){
  const input=dailyPlanInput(date),missionId=input.missionId;
  let snap;try{snap=await service.snapshot(missionId);}catch{unavailable++;continue;}
  if(snap?.mission?.id!==missionId){unavailable++;continue;}
  if(snap.mission.status!=='ACTIVE')continue;
  if(!Array.isArray(snap.workPackages)||!Array.isArray(snap.handoffs)||!Array.isArray(snap.handoffEvents)){unavailable++;continue;}
  const blocked=snap.workPackages.filter(w=>['BLOCKED','FAILED'].includes(w.status));
  const returns=snap.handoffs.filter(h=>h.status==='RETURNED');
  if(blocked.length!==1||returns.length!==1)continue;
  const h=returns[0],wp=blocked[0];
  if(h.mission_id!==missionId||h.work_package_id!==wp.id||h.to_agent_id!=='qa'||h.requested_job!=='QA.AUDIT_EVIDENCE'||
     !Number.isSafeInteger(h.version)||h.version<1||!safeJobValidated(h,wp)||
     snap.handoffs.some(x=>['ESCALATED','INFORMATION_REQUIRED','REJECTED'].includes(x.status)))continue;
  try{if(!planReceiptMatches({outcome:'REPLAY',mission:snap.mission,workPackages:snap.workPackages},buildMissionPlan(input)))continue;}catch{continue;}
  const events=snap.handoffEvents.filter(e=>e.handoff_id===h.id).sort((a,b)=>Number(a.id)-Number(b.id));
  const last=events.at(-1);
  if(events.some(e=>e.outcome==='RESUBMIT')||last?.outcome!=='REJECT_VERIFICATION'||last.from_status!=='SUBMITTED'||last.to_status!=='RETURNED'||
     last.by_agent_id!=='knowledge'||last.reason!=='Recorded evidence absent, invalid, or inconsistent with current authoritative mission state')continue;
  // Recompute under a new evidence version; never certify the returned report.
  try{
   const receipt=await service.transitionHandoff({handoffId:h.id,expectedVersion:h.version,byAgentId:'qa',outcome:'RESUBMIT',reason:'Recalculate returned daily QA evidence using single-unit verification',evidenceRefs:[]});
   if(receipt?.handoff?.id!==h.id||receipt.handoff.status!=='PENDING'||receipt.handoff.version!==h.version+1)return {...safe,status:'HOLD',missionId,reason:'QA_RESUBMIT_READBACK_UNVERIFIED'};
   return {...safe,status:'RESUBMITTED',missionId,priorEvidenceRetained:true};
  }catch{return {...safe,status:'HOLD',missionId,reason:'QA_RESUBMIT_UNCERTAIN'};}
 }
 return {...safe,status:unavailable?'SOURCE_UNAVAILABLE':'NO_ELIGIBLE_RETURN',unavailable};
}

/** One governed internal observation mission per India civil day. The existing
 * dispatcher is the sixteenth (orchestrator) role; the other fifteen receive
 * one bounded read/analysis assignment each. No inference, ERP mutation, or
 * approval is performed. Reuse the existing 15-minute A01 slot only when idle.
 */
export async function runDailyWorkforceMission({control,service,readDepartment,
  scheduledTime,runSweep=runScheduledMissionSweep}={}){
  const safe={readOnly:true,productionWriteAuthorized:false,aiModelInvocations:0};
  if(control!=='daily-readonly-v1')return {...safe,status:'DISABLED'};
  if(!Number.isFinite(scheduledTime))throw Error('DAILY_WORKFORCE_CLOCK_INVALID');
  if(!service||['planMission','dispatchMission','snapshot','listRunnableMissions'].some(k=>typeof service[k]!=='function')
     ||typeof readDepartment!=='function'||typeof runSweep!=='function')throw Error('DAILY_WORKFORCE_PORT_INVALID');
  const date=new Date(scheduledTime+330*60000).toISOString().slice(0,10);
  const input=dailyPlanInput(date),missionId=input.missionId;
  const plan=buildMissionPlan(input);
  const owners=new Set(plan.workPackages.map(w=>w.ownerAgentId));
  if(plan.workPackages.length!==15||owners.size!==15||
    VAOS_WORKFORCE_AGENT_IDS.filter(id=>id!=='orchestrator').some(id=>!owners.has(id))||
    plan.workPackages.some(w=>!SAFE_MISSION_JOBS.includes(w.actionType)||w.humanApprovalRequired||
      !['ANALYSE','PREPARE'].includes(w.executionMode)||
      !(w.authority<=2||(w.authority===5&&w.executionMode==='ANALYSE'&&isMissionBridgeReadAction(w.actionType)))))
    throw Error('DAILY_WORKFORCE_PLAN_UNSAFE');
  const admitted=await service.planMission(input);
  if(!planReceiptMatches(admitted,plan))throw Error('DAILY_WORKFORCE_PLAN_RECEIPT_INVALID');
  const status=admitted.mission.status;
  const complete=admitted.workPackages.filter(w=>w.status==='COMPLETED').length;
  const result={...safe,missionId,date,plannedDepartments:15,completedDepartments:complete};
  if(['READY_FOR_CLOSURE','COMPLETED'].includes(status)){
    if(complete!==15)throw Error('DAILY_WORKFORCE_CLOSURE_INVALID');
    return {...result,status:'OBSERVATIONS_COMPLETE'};
  }
  if(!['PLANNED','ACTIVE'].includes(status))return {...result,status:'MISSION_NOT_RUNNABLE'};
  if(status==='PLANNED'){
    const dispatch=await service.dispatchMission(missionId,{maxAssignments:1});
    if(dispatch?.missionId!==missionId||!Number.isInteger(dispatch.count)||dispatch.count<0||dispatch.count>1)
      throw Error('DAILY_WORKFORCE_DISPATCH_INVALID');
    return {...result,status:dispatch.count===1?'DISPATCHED':'NO_READY_WORK'};
  }
  // Limit this secondary tick to exactly today's previously admitted mission.
  // The normal hourly sweep remains responsible for historical active work.
  const scoped=Object.freeze({...service,listRunnableMissions:async()=>{
    const found=await service.listRunnableMissions({limit:8});
    if(!Array.isArray(found?.missionIds)||found.missionIds.length>8||
      found.missionIds.some(id=>typeof id!=='string')||new Set(found.missionIds).size!==found.missionIds.length)
      throw Error('DAILY_WORKFORCE_DISCOVERY_INVALID');
    return {missionIds:found.missionIds.includes(missionId)?[missionId]:[]};
  }});
  const sweep=await runSweep({service:scoped,maxMissions:1,maxHandoffs:1,readDepartment});
  if(!Array.isArray(sweep?.failures)||!Number.isSafeInteger(sweep.verified)||sweep.verified<0||sweep.verified>1||
    !Number.isSafeInteger(sweep.submitted)||sweep.submitted<0||sweep.submitted>1)
    throw Error('DAILY_WORKFORCE_SWEEP_INVALID');
  return {...result,status:sweep.failures.length?'CORRECTION_REQUIRED':sweep.verified||sweep.submitted?'PROGRESSED':'NO_NEW_VERIFIED_WORK',
    submitted:sweep.submitted,verified:sweep.verified,failures:sweep.failures.length};
}
