import {normalizeApprovedProjection,planActualVariance} from './vyndi-enterprise-dashboard.mjs';

/**
 * VAOS Factory Command V5 / VYNDI OS Enterprise BI connector.
 * 
 * Authority: existing founder-only /api/enterprise-bi, which signs its
 * read-only VYNDI bridge request on the server. This browser module never
 * receives keys, creates a second source authority, or issues business writes.
 *
 * Never confuse a database read with proof of factory commissioning,
 * equipment condition, inventory location, AI activity or physical output.
 * Heterogeneous source tables overlap; cross-source counts are NEVER summed.
 */
const domain=(employeeId,name,primaryTable)=>Object.freeze({employeeId,name,primaryTable});
export const VYNDI_BI_DOMAINS=Object.freeze([
 domain('orchestrator','Enterprise governance','vyndi_audit_events'),
 domain('project','Project management','vyndi_program_tasks'),
 domain('vibpe','VIBPE engineering','vyndi_engineering_baselines'),
 domain('risk','Enterprise risk','vyndi_risk_intelligence'),
 domain('knowledge','Knowledge control','vyndi_engineering_documents'),
 domain('release','Quality release','vyndi_quality_releases'),
 domain('qa','Quality assurance','vyndi_quality_ncrs'),
 domain('commercial','Commercial & CRM','vyndi_sales_orders'),
 domain('procurement','Procurement & GRN','vyndi_purchase_orders'),
 domain('inventory','Inventory','epr_inventory_ledger'),
 domain('production','Production & MES','epr_production_job_cards'),
 domain('maintenance','Maintenance','vyndi_maintenance_work_orders'),
 domain('finance','Finance & Tally','epr_finance_journals'),
 domain('people','HR & People','vyndi_people_records'),
 domain('engineering-configuration','Engineering configuration','vyndi_engineering_change_orders'),
 domain('security','Identity & security','vyndi_access_events')
]);
const binding=(id,name,sources,note,contextOnly=false)=>Object.freeze({
 id,name,sources:Object.freeze(sources.map(s=>Object.freeze(s))),note,contextOnly
});
/**
 * Exactly VYNDI OS's approved table names from vaos-enterprise-bi-read.ts.
 * Mapping is deliberately source-granular; Factory Twin zones are illustrative.
 */
export const FACTORY_BI_BINDINGS=Object.freeze([
 binding('receiving','Receiving & GRN',[
  {employeeId:'procurement',table:'vyndi_goods_receipts',label:'Goods receipts'},
  {employeeId:'procurement',table:'vyndi_supplier_invoices',label:'Supplier invoices'}
 ],'A source receipt is not a physically inspected delivery or verified three-way match.'),
 binding('store01','Store 01 · Raw materials',[
  {employeeId:'inventory',table:'epr_inventory_ledger',label:'Inventory ledger'},
  {employeeId:'inventory',table:'vyndi_inventory_balance',label:'Inventory balance'}
 ],'Inventory tables are enterprise-wide; dedicated Store 01 quantity or bin location is not certified.',true),
 binding('quality','Inspection & QA',[
  {employeeId:'qa',table:'vyndi_quality_ncrs',label:'Quality NCRs'},
  {employeeId:'qa',table:'vyndi_quality_capas',label:'Corrective actions'},
  {employeeId:'qa',table:'vyndi_quality_inspections',label:'Inspections'},
  {employeeId:'release',table:'vyndi_quality_releases',label:'Release evidence'}
 ],'Quality records are business evidence; a product or machine is not physically released by a database read.'),
 binding('assembly','Bicycle assembly',[
  {employeeId:'production',table:'epr_production_job_cards',label:'Production job cards'},
  {employeeId:'production',table:'epr_production_job_card_lines',label:'Job-card lines'}
 ],'Job cards are not measured machine throughput or confirmed assembly operations.'),
 binding('finished','Finished goods',[
  {employeeId:'inventory',table:'vyndi_inventory_balance',label:'Enterprise inventory balance'}
 ],'Enterprise inventory balances are not identified as finished-bike stock or serialized release.',true),
 binding('dispatch','Packing & Dispatch',[
  {employeeId:'commercial',table:'vyndi_shipments',label:'Shipments'},
  {employeeId:'commercial',table:'vyndi_sales_orders',label:'Sales orders'}
 ],'Shipment records are not a carrier delivery confirmation; packing equipment remains unverified.'),
 binding('maintenance','Maintenance',[
  {employeeId:'maintenance',table:'vyndi_maintenance_work_orders',label:'Maintenance work orders'},
  {employeeId:'maintenance',table:'vyndi_maintenance_plans',label:'Maintenance plans'}
 ],'Maintenance records do not establish equipment installation, sensor health or predictive readiness.'),
 binding('utilities','Utilities & Energy',[],
  'No approved dedicated utility-meter, electricity/energy or compressor telemetry source is commissioned.')
]);
export const MAX_SOURCE_AGE_MS=15*60_000;
const MAX_FUTURE_MS=120_000;
const FIELDS=['status','date'];
const nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
const validDate=(s)=>{
 if(typeof s!=='string'||! /^\d{4}-\d{2}-\d{2}$/.test(s))return false;
 const d=new Date(s+'T00:00:00Z');
 return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===s;
};
export function buildFactoryBiUrl(from,to){
 if(!validDate(from)||!validDate(to)||from>to||
  Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z')>366*86400000)throw Error('INVALID_BI_DATE_WINDOW');
 return '/api/enterprise-bi?from='+encodeURIComponent(from)+'&to='+encodeURIComponent(to)+'&limit=5';
}
export async function readFactoryEnterpriseBi({from,to,fetcher=fetch}={}){
 const url=buildFactoryBiUrl(from,to);
 const response=await fetcher(url,{
  method:'GET',credentials:'same-origin',cache:'no-store',
  headers:{Accept:'application/json'}
 });
 if(!response.ok)throw Error('VYNDI_BI_SOURCE_UNAVAILABLE');
 const packet=await response.json();
 if(!packet?.data||typeof packet.data!=='object')throw Error('VYNDI_BI_SOURCE_SHAPE');
 return packet;
}
const sampleFrom=r=>(Array.isArray(r?.records)?r.records:[]).slice(0,5).map(item=>{
 const date=typeof item?.date==='string'&&item.date.length<=20?item.date:null;
 const status=typeof item?.status==='string'&&item.status.length<=72?item.status:'Status unrecorded';
 return {date,status};
});
const sourceHold=(table,reason='No independently observed signed source')=>({
 table,status:'HOLD',periodCount:null,currentCount:null,attentionCount:null,
 undatedCount:null,trainingCount:null,unknownOriginCount:null,
 distribution:[],sample:[],reason
});
function projectSource(row){
 const table=row?.sourceTable;
 if(typeof table!=='string'||!/^[_a-z][_a-z0-9]{0,95}$/.test(table))throw Error('BI_SOURCE_TABLE_INVALID');
 if(row.status!=='OBSERVED')return sourceHold(table,row?.reason||'Source unavailable');
 for(const n of ['periodEventCount','currentSourceCount','currentAttentionCount','undatedCount',
 'excludedTrainingCount','unclassifiedOriginCount']){
  if(!nonnegative(row[n]))throw Error('BI_SOURCE_COUNT_INVALID');
 }
 if(!Array.isArray(row.statusDistribution)||row.statusDistribution.length>100||
  row.statusDistribution.some(s=>typeof s?.status!=='string'||s.status.length>80||!nonnegative(s.count)))throw Error('BI_STATUS_DISTRIBUTION_INVALID');
 if(!Array.isArray(row.records)||row.records.length>100)throw Error('BI_SAMPLE_OVERFLOW');
 return {
  table,status:'OBSERVED',periodCount:row.periodEventCount,
  currentCount:row.currentSourceCount,attentionCount:row.currentAttentionCount,
  undatedCount:row.undatedCount,trainingCount:row.excludedTrainingCount,
  unknownOriginCount:row.unclassifiedOriginCount,
  distribution:row.statusDistribution.slice(0,12).map(s=>({status:s.status,count:s.count})),
  sample:sampleFrom(row),reason:null
 };
}
const holdDomain=d=>({...d,status:'HOLD',periodCount:null,currentCount:null,attentionCount:null,
 sourceStates:[],sample:[],distribution:[],partial:true,exhaustivePeriod:false});
const holdFactory=d=>({...d,status:d.sources.length?'HOLD':'NOT_COMMISSIONED',periodCount:null,
 primarySource:null,sourceStates:[],physicalVerified:false});
const HOLD=Object.freeze({status:'HOLD',observedAt:null,physicalFactoryVerified:false,
 agentHealthVerified:false,writesAuthorized:false,exhaustivePeriod:false});
const scopeStatus=(count,expected)=>count===0?'HOLD':count===expected?'OBSERVED':'PARTIAL';
export function makeFactoryBiProjection(packet,{now=Date.now()}={}){
 const data=packet?.data??packet;
 const fallback=()=>({
  ...HOLD,domains:VYNDI_BI_DOMAINS.map(holdDomain),
  factoryDepartments:FACTORY_BI_BINDINGS.map(holdFactory),
  observedFamilies:0,expectedFamilies:VYNDI_BI_DOMAINS.length,
  period:null,sourceType:'SIGNED_VYNDI_OS_BUSINESS_RECORDS',
  reason:'Signed enterprise BI unavailable or structurally invalid'
 });
 if(data?.schemaVersion!=='VYNDI_ENTERPRISE_BI_V1'||data.readOnly!==true||
  data.scope!=='all'||!Array.isArray(data.departments)||
  data.departments.length>VYNDI_BI_DOMAINS.length||
  !validDate(data.period?.from)||!validDate(data.period?.to)||
  data.period.from>data.period.to)return fallback();
 const observedAt=typeof data.observedAt==='string'?Date.parse(data.observedAt):NaN;
 const current=Number.isFinite(now)?now:Date.now();
 if(!Number.isFinite(observedAt)||observedAt<0||observedAt>current+MAX_FUTURE_MS)return fallback();
 const stale=current-observedAt>MAX_SOURCE_AGE_MS;
 try{
  const indexes=new Map(),perEmployee=new Map();
  for(const row of data.departments){
   const id=row?.employeeId;
   const def=VYNDI_BI_DOMAINS.find(x=>x.employeeId===id);
   if(!def||indexes.has(id)||!Array.isArray(row.sources)||row.sources.length>18)throw Error('BI_DOMAIN_INVALID');
   indexes.set(id,row);
   const sources=new Map();
   for(const raw of row.sources){
    const projected=projectSource(raw);
    if(sources.has(projected.table))throw Error('BI_DUPLICATE_SOURCE');
    sources.set(projected.table,projected);
   }
   // An OBSERVED primary source must be the canonical VYNDI source authority.
   const primary=sources.get(def.primaryTable)||sourceHold(def.primaryTable);
   perEmployee.set(id,{primary,sources});
  }
  const domains=VYNDI_BI_DOMAINS.map(d=>{
   const p=perEmployee.get(d.employeeId);
   if(!p)return holdDomain(d);
   const primary=p.primary;
   const observed=primary.status==='OBSERVED';
   const all=[...p.sources.values()];
   return {...d,status:observed?'OBSERVED':'HOLD',
    periodCount:observed?primary.periodCount:null,
    currentCount:observed?primary.currentCount:null,
    attentionCount:observed?primary.attentionCount:null,
    sourceStates:all.slice(0,18),
    distribution:observed?primary.distribution:[],sample:observed?primary.sample:[],
    partial:!observed||all.some(x=>x.status!=='OBSERVED'),exhaustivePeriod:false};
  });
  const factories=FACTORY_BI_BINDINGS.map(d=>{
   if(!d.sources.length)return holdFactory(d);
   const states=d.sources.map(s=>{
    const source=perEmployee.get(s.employeeId)?.sources.get(s.table)||sourceHold(s.table);
    return {employeeId:s.employeeId,label:s.label,...source};
   });
   const primary=states[0];
   const directlyObserved=primary.status==='OBSERVED';
   const status=stale?'STALE':
    directlyObserved?(d.contextOnly?'CONTEXT_ONLY':'BUSINESS_OBSERVED'):'HOLD';
   return {...d,status,periodCount:directlyObserved&&!d.contextOnly?primary.periodCount:null,
    primarySource:directlyObserved?primary.table:null,
    sourceStates:states,physicalVerified:false};
  });
  const count=domains.filter(x=>x.status==='OBSERVED').length;
  return {status:stale?'STALE':scopeStatus(count,domains.length),
   domains,factoryDepartments:factories,
   observedFamilies:count,expectedFamilies:domains.length,
   observedAt:new Date(observedAt).toISOString(),period:{...data.period},
   sourceType:'SIGNED_VYNDI_OS_BUSINESS_RECORDS',reason:stale?'Read is stale':null,
   physicalFactoryVerified:false,agentHealthVerified:false,
   writesAuthorized:false,exhaustivePeriod:false};
 }catch{return fallback()}
}

// Use the existing signed business projection. A job card or quality-release
// row is not a saleable bicycle, and zero source rows is not zero production.
export function factoryOperationalRibbon(projection){
 const valid=projection?.sourceType==='SIGNED_VYNDI_OS_BUSINESS_RECORDS'&&
  ['OBSERVED','PARTIAL'].includes(projection.status)&&
  Number.isSafeInteger(projection.observedFamilies)&&projection.observedFamilies>=0&&projection.observedFamilies<=16;
 const jobs=valid&&Array.isArray(projection.domains)?projection.domains.find(d=>d.employeeId==='production'&&d.primaryTable==='epr_production_job_cards'&&d.status==='OBSERVED'):null;
 const count=Number.isSafeInteger(jobs?.periodCount)&&jobs.periodCount>=0?jobs.periodCount:null;
 return Object.freeze({targetPerMonth:300,horizonMonths:36,acceptedActual:null,attainmentPct:null,
  observedFamilies:valid?projection.observedFamilies:null,jobCardRows:count,
  sourceState:valid?projection.status:projection?.status==='STALE'?'STALE':'HOLD',
  productionWriteAuthorized:false,physicalFactoryVerified:false});
}

/** The approved horizon is separate from the rolling departmental row window. */
export function projectFactorySalesEvidence(packet,requestedPeriod,{now=Date.now()}={}){
 const hold={status:'HOLD',month:null,plannedUnits:null,closedSalesUnits:null,varianceUnits:null};
 const source=makeFactoryBiProjection(packet,{now});
 if(!source.observedAt||!requestedPeriod||source.period.from!==requestedPeriod.from||source.period.to!==requestedPeriod.to)return hold;
 if(source.status==='STALE')return {...hold,status:'STALE'};
 let plan;
 try{plan=normalizeApprovedProjection(packet.data.approvedOperatingProjection)}catch{return hold}
 if(!plan||Date.parse(plan.approvedAt)>Date.parse(source.observedAt))return hold;
 const asOf=new Date(source.observedAt).toISOString().slice(0,7);
 const months=plan.scenarios.find(s=>s.scenario===plan.approvedScenario).months;
 const current=months.find(m=>m.month===asOf);
 const future=months.filter(m=>m.month>asOf);
 const next=future.find(m=>nonnegative(m.units)&&m.units>0);
 const outlook=nonnegative(current?.units)?{
  month:asOf,units:current.units,scenario:plan.approvedScenario,
  complete:future.every(m=>nonnegative(m.units)),
  next:next?{month:next.month,units:next.units}:null,
  end:months.at(-1).month
 }:null;
 const close=plan.closedDemand.filter(r=>r.month<asOf&&nonnegative(r.units)&&r.closeId.trim())
  .sort((a,b)=>b.month.localeCompare(a.month))[0];
 const row=months.find(m=>m.month===(close?.month??asOf));
 if(!nonnegative(row?.units))return hold;
 return {...hold,outlook,status:close?'OBSERVED':'PLANNED',month:row.month,plannedUnits:row.units,
  closedSalesUnits:close?.units??null,varianceUnits:planActualVariance(close?.units,row.units),
  planRevision:plan.revision,closeRevision:close?.revision??null,observedAt:source.observedAt};
}

export function describeFactorySalesEvidence(e){
 if(e?.status==='STALE')return 'Unavailable: the signed VYNDI OS snapshot is stale. Refresh Business BI.';
 if(!['OBSERVED','PLANNED'].includes(e?.status))return 'Unavailable: no qualified approved demand plan and sales evidence from the signed VYNDI OS read.';
 const actual=e.status==='OBSERVED'
  ? 'Observed closed sales: '+e.closedSalesUnits+' units (close revision '+e.closeRevision+'); actual minus plan: '+e.varianceUnits+' units.'
  : 'Closed sales and variance unavailable; missing is not zero.';
 return e.month+' · Planned demand: '+e.plannedUnits+' units (approved revision '+e.planRevision+'). '+actual+
  ' Signed VYNDI OS snapshot: '+e.observedAt+'. Sales are not factory release or simulated output.';
}
