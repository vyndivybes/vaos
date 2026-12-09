import { ORIGINAL_VAOS_AGENT_IDS, VYNDI_OPERATIONAL_AGENT_IDS, VAOS_WORKFORCE_AGENT_IDS } from '../platform/runtime/vaos-eight-operating-model.mjs';

// Reuse the existing six-times-hourly trigger: zero additional Cron Trigger slots.
export const AGENT_EXCHANGE_TRIGGER='5,15,25,35,45,55 * * * *';
function reportKind(cron,when){
  if(cron!==AGENT_EXCHANGE_TRIGGER&&cron!=='*/5 * * * *')return null;
  const hour=when.getUTCHours(),minute=when.getUTCMinutes();
  if(hour===2&&minute===35)return 'daily'; // 08:05 IST, previous day
  if(hour===2&&minute===45&&when.getUTCDay()===1)return 'weekly'; // Monday 08:15 IST
  if(hour===3&&minute===5&&when.getUTCDate()===1)return 'monthly'; // 1st 08:35 IST
  return null;
}

const MS_DAY=86400000;
const shiftDay=(day,offset)=>new Date(Date.parse(day+'T00:00:00Z')+offset*MS_DAY).toISOString().slice(0,10);
const cleanStatus=(value)=>typeof value==='string'&&/^[A-Z][A-Z0-9_]{0,39}$/.test(value)?value:'NOT_RECORDED';
const safeCount=(value)=>Number.isSafeInteger(value)&&value>=0&&value<=1000000000?value:null;
const validInstant=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;

export function liveReportPeriod(now){
  // VyndiOS rejects enterprise BI dates later than its current UTC day.
  const day=new Date(now).toISOString().slice(0,10);
  return {kind:'daily',from:day,to:day,date:day};
}

export function periodForCron(cron,scheduledTime){
  const when=new Date(scheduledTime);
  if(!Number.isFinite(when.getTime()))throw Error('EXCHANGE_SCHEDULE_INVALID');
  const kind=reportKind(cron,when);
  if(!kind)return null;
  // Reports follow the India civil calendar, not the Cloudflare host timezone.
  const day=new Date(when.getTime()+330*60000).toISOString().slice(0,10);
  if(kind==='daily'){
    const prev=shiftDay(day,-1);
    return {kind,from:prev,to:prev,date:day};
  }
  if(kind==='weekly'){
    const previousSunday=shiftDay(day,-1);
    return {kind,from:shiftDay(previousSunday,-6),to:previousSunday,date:day};
  }
  const firstCurrent=day.slice(0,7)+'-01';
  const previousLast=shiftDay(firstCurrent,-1);
  return {kind,from:previousLast.slice(0,7)+'-01',to:previousLast,date:day};
}

export const exchangeLatestKey=kind=>{
  if(!['daily','weekly','monthly'].includes(kind))throw Error('EXCHANGE_PERIOD_INVALID');
  return 'runtime/jarvis-exchange/v1/latest/'+kind+'.json';
};
export const exchangeHistoryKey=period=>{
  if(!['daily','weekly','monthly'].includes(period?.kind)||
    !/^\d{4}-\d{2}-\d{2}$/.test(period?.date||''))throw Error('EXCHANGE_PERIOD_INVALID');
  return 'runtime/jarvis-exchange/v1/'+period.kind+'/'+period.date+'.json';
};


/** Archive only verified handoff lineage already admitted by workforce analytics.
 * This is evidence of governed role outputs/reviews, not model inference, a newly
 * authored period narrative, an independent signature, or memory promotion. */
function workforceReportEvidence({vaos,period,observedAt,live}){
  const roster=new Set(VAOS_WORKFORCE_AGENT_IDS);
  const rows=new Map((vaos?.employees||[]).filter(e=>roster.has(e?.id)).map(e=>[e.id,e]));
  const shift=live?0:330*60000;
  const first=Date.parse(period.from+'T00:00:00Z')-shift;
  const end=Date.parse(period.to+'T00:00:00Z')+MS_DAY-shift;
  const now=Date.parse(observedAt),asOf=Date.parse(vaos?.observedAt);
  const instant=Math.min(now,asOf);
  const safeId=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,300}$/.test(x);
  const validPeriod=Number.isFinite(first)&&Number.isFinite(end)&&end>first&&end-first<=31*MS_DAY;
  const readable=e=>validPeriod&&e?.sourceStatus==='RECORDED'&&
    ['VERIFIED_EMPLOYEE_HANDOFF_REPORTS','NO_VERIFIED_EMPLOYEE_REPORTS'].includes(e?.reports?.status)&&Array.isArray(e.reports.reports)&&e.reports.reports.length<=200;
  const known=VAOS_WORKFORCE_AGENT_IDS.filter(id=>readable(rows.get(id)));
  const authored=new Map(),reviewed=new Map(),seen=new Set();
  for(const id of known){
    const row=rows.get(id);
    for(const v of row.reports.reports){
      const created=Date.parse(v?.createdAt),verified=Date.parse(v?.verifiedAt);
      if(v?.author!==id||!roster.has(v?.reviewer)||v.reviewer===id||
        ![v.id,v.handoffId,v.workPackageId,v.actionType].every(safeId)||
        !/^[a-f0-9]{64}$/.test(v.reportSha256||'')||
        !Number.isFinite(created)||!Number.isFinite(verified)||!Number.isFinite(instant)||
        created>verified||verified>instant||verified<first||verified>=end||seen.has(v.id))continue;
      seen.add(v.id);
      const proof={id:v.id,handoffId:v.handoffId,workPackageId:v.workPackageId,
        actionType:v.actionType,reviewer:v.reviewer,verifiedAt:validInstant(v.verifiedAt),reportSha256:v.reportSha256};
      authored.set(id,[...(authored.get(id)||[]),proof]);
      reviewed.set(v.reviewer,(reviewed.get(v.reviewer)||0)+1);
    }
  }
  const complete=known.length===roster.size;
  return {status:complete?'RECORDED_ROLE_EVIDENCE':known.length?'PARTIAL_ROLE_EVIDENCE':'REPORT_SOURCE_UNAVAILABLE',
    expectedRoles:roster.size,observedRoles:known.length,
    periodTimezone:live?'UTC':'Asia/Kolkata',verifiedReportCount:known.length?seen.size:null,
    employeesWithVerifiedAuthorship:authored.size,employeesWithVerifiedCheckerReviews:reviewed.size,
    independentSignatureVerified:false,semanticMemoryUpdated:false,productionWriteAuthorized:false,
    employees:VAOS_WORKFORCE_AGENT_IDS.map(id=>{
      const reports=authored.get(id)||[],checks=reviewed.get(id)||0,observed=known.includes(id);
      return {id,status:observed?'SOURCE_RECORDED':'SOURCE_NOT_OBSERVED',
        authoredReportCount:observed?reports.length:null,
        checkerReviewCount:complete||checks>0?checks:null,
        reports};
    })};
}

/** Only bounded evidence metadata is archived. No raw CRM, HR, finance, document or chat rows. */
export function buildExchangeReport({period,observedAt,vaos=null,vyndi=null,live=false}){
  if(!period||!['daily','weekly','monthly'].includes(period.kind)||
     !validInstant(observedAt))throw Error('EXCHANGE_REPORT_INVALID');
  const vaosVerified=vaos?.schemaVersion==='VAOS_FOUNDER_ANALYTICS_V1'&&
    Array.isArray(vaos.employees)&&validInstant(vaos.observedAt);
  const vyndiVerified=vyndi?.schemaVersion==='VYNDI_ENTERPRISE_BI_V1'&&
    vyndi.readOnly===true&&vyndi.scope==='all'&&
    vyndi.period?.from===period.from&&vyndi.period?.to===period.to&&Array.isArray(vyndi.departments);
  const vaosRecords=new Map((vaosVerified?vaos.employees:[])
    .filter(e=>ORIGINAL_VAOS_AGENT_IDS.includes(e?.id)).map(e=>[e.id,e]));
  const vyndiRecords=new Map((vyndiVerified?vyndi.departments:[])
    .filter(e=>VYNDI_OPERATIONAL_AGENT_IDS.includes(e?.employeeId)).map(e=>[e.employeeId,e]));
  const agents=[
    ...ORIGINAL_VAOS_AGENT_IDS.map(id=>{
      const row=vaosRecords.get(id);
      const present=row?.sourceStatus==='RECORDED';
      return {
        id,system:'VAOS',status:present?'OBSERVED':'HOLD',
        agentAuthored:false,provenance:live?'LIVE_WORKFORCE_OBSERVATION':'SCHEDULED_WORKFORCE_OBSERVATION',
        observedAt:present?validInstant(vaos.observedAt):null,
        sourceAuthority:'VAOS_WORKFORCE_OVERVIEW_V1',
        lifecycle:present?cleanStatus(row.lifecycle):'NOT_OBSERVED',
        work:{total:present?safeCount(row.work?.total):null,
          blocked:present?safeCount(row.work?.blocked):null,
          failed:present?safeCount(row.work?.failed):null},
        shortcoming:present?(safeCount(row.work?.blocked)>0?'BLOCKED_WORK_RECORDED':'AGENT_RUNTIME_NOT_INDEPENDENTLY_VERIFIED'):'WORKFORCE_RECORD_UNAVAILABLE',
        jarvisReceipt:live?'PRESENTED_FOR_REVIEW':'ARCHIVED_FOR_REVIEW',acknowledged:false,
      };
    }),
    ...VYNDI_OPERATIONAL_AGENT_IDS.map(id=>{
      const row=vyndiRecords.get(id);
      const sourceStatus=cleanStatus(row?.status);
      const observed=Boolean(row)&&!['UNAVAILABLE','HOLD','NOT_RECORDED','UNKNOWN','NOT_OBSERVED','SOURCE_UNAVAILABLE'].includes(sourceStatus);
      return {
        id,system:'VYNDI OS',status:observed?'OBSERVED':'HOLD',
        agentAuthored:false,provenance:'SIGNED_ENTERPRISE_BI_OBSERVATION',
        observedAt:observed?validInstant(observedAt):null,
        sourceAuthority:'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI',
        sourceStatus,work:{total:null,blocked:null,failed:null},
        shortcoming:observed?'AGENT_EXECUTION_NOT_INDEPENDENTLY_VERIFIED':'DEPARTMENT_EVIDENCE_UNAVAILABLE',
        jarvisReceipt:live?'PRESENTED_FOR_REVIEW':'ARCHIVED_FOR_REVIEW',acknowledged:false,
      };
    })
  ];
  const observedAgents=agents.filter(agent=>agent.status==='OBSERVED').length;
  const heldAgents=agents.length-observedAgents;
  return {
    schemaVersion:'VAOS_AGENT_EXCHANGE_V1',
    period:{...period},generatedAt:validInstant(observedAt),
    workforceHandoffEvidence:workforceReportEvidence({vaos:vaosVerified?vaos:null,period,observedAt,live}),
    reportingMode:live?'ON_DEMAND_OBSERVER_DIGEST_NOT_AGENT_AUTHORED':'SCHEDULED_OBSERVER_DIGEST_NOT_AGENT_AUTHORED',
    readOnly:true,productionWriteAuthorized:false,
    sources:{
      vaos:{status:vaosVerified?'OBSERVED':'HOLD',authority:'GOVERNED_POSTGRES_WORK_PACKAGES',
        observedAt:vaosVerified?validInstant(vaos.observedAt):null},
      vyndi:{status:vyndiVerified?'OBSERVED':'HOLD',authority:'SIGNED_VYNDI_READ_BRIDGE',
        observedAt:vyndiVerified?validInstant(observedAt):null}
    },
    summary:{registeredSlots:agents.length,observedAgents,heldAgents,
      businessKpisCertified:false,forecastsCertified:false,verifiedLearningImprovements:0},
    agents,
    jarvis:{delivery:live?'PRESENTED_FOR_FOUNDER_REVIEW':'ARCHIVED_FOR_FOUNDER_REVIEW',acknowledgement:'NOT_OBSERVED',
      semanticMemoryUpdated:false,reviewRequired:true,memoryCandidatesPromoted:0,
      cognitiveImprovementVerified:false,multimodalQualified:false,
      note:'Observed source snapshots are not agent-authored messages or evidence of autonomous learning. Semantic memory and cognitive changes require independent verification.'}
  };
}
