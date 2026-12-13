import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
 VYNDI_BI_DOMAINS,FACTORY_BI_BINDINGS,makeFactoryBiProjection,
 buildFactoryBiUrl,readFactoryEnterpriseBi
} from './factory-command-v5-business-bi.mjs';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const NOW=Date.parse('2026-11-23T12:00:00Z');
const source=(sourceTable,periodEventCount=0,extras={})=>({
 sourceTable,status:'OBSERVED',periodEventCount,currentSourceCount:periodEventCount,
 currentAttentionCount:0,undatedCount:0,excludedTrainingCount:0,
 unclassifiedOriginCount:0,records:[],statusDistribution:[],...extras
});
const report=(employeeId,sources)=>({
 employeeId,status:sources[0]?.status||'UNAVAILABLE',sourceTable:sources[0]?.sourceTable,
 sources,coverage:{status:'PARTIAL_OR_UNAVAILABLE',observed:sources.filter(x=>x.status==='OBSERVED').length,expected:sources.length}
});
const packet=(departments,observedAt='2026-11-23T11:59:00Z')=>({data:{
 schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',
 period:{from:'2026-10-25',to:'2026-11-23'},observedAt,departments
}});
test('canonical 16 VYNDI OS business domains and eight factory departments have separate bounded source assignments',()=>{
 assert.equal(VYNDI_BI_DOMAINS.length,16);
 assert.equal(new Set(VYNDI_BI_DOMAINS.map(x=>x.employeeId)).size,16);
 assert.equal(FACTORY_BI_BINDINGS.length,8);
 assert.equal(FACTORY_BI_BINDINGS.find(x=>x.id==='receiving').sources[0].table,'vyndi_goods_receipts');
 assert.equal(FACTORY_BI_BINDINGS.find(x=>x.id==='quality').sources[0].table,'vyndi_quality_ncrs');
 assert.equal(FACTORY_BI_BINDINGS.find(x=>x.id==='dispatch').sources[0].table,'vyndi_shipments');
 assert.equal(FACTORY_BI_BINDINGS.find(x=>x.id==='utilities').sources.length,0);
 assert.ok(FACTORY_BI_BINDINGS.find(x=>x.id==='finished').contextOnly);
});
test('signed enterprise read distinguishes QA and GRN records from physical factory certification',()=>{
 const result=makeFactoryBiProjection(packet([
  report('qa',[source('vyndi_quality_ncrs',3,{statusDistribution:[{status:'open',count:3}]}),
   source('vyndi_quality_capas',2),source('vyndi_quality_inspections',7)]),
  report('procurement',[source('vyndi_purchase_orders',5),source('vyndi_goods_receipts',4),source('vyndi_supplier_invoices',2)]),
  report('inventory',[source('epr_inventory_ledger',6),source('vyndi_inventory_balance',8)]),
  report('commercial',[source('vyndi_sales_orders',2),source('vyndi_shipments',1)])
 ]),{now:NOW});
 assert.equal(result.status,'PARTIAL');
 assert.equal(result.domains.find(x=>x.employeeId==='qa').status,'OBSERVED');
 assert.equal(result.factoryDepartments.find(x=>x.id==='quality').status,'BUSINESS_OBSERVED');
 assert.equal(result.factoryDepartments.find(x=>x.id==='receiving').status,'BUSINESS_OBSERVED');
 assert.equal(result.factoryDepartments.find(x=>x.id==='dispatch').status,'BUSINESS_OBSERVED');
 assert.equal(result.factoryDepartments.find(x=>x.id==='finished').status,'CONTEXT_ONLY');
 assert.equal(result.factoryDepartments.find(x=>x.id==='utilities').status,'NOT_COMMISSIONED');
 assert.equal(result.physicalFactoryVerified,false);
 assert.equal(result.agentHealthVerified,false);
 assert.equal(result.writesAuthorized,false);
 assert.equal(result.exhaustivePeriod,false);
});
test('unavailable, stale and malformed source reads fail closed with unknown not zero',()=>{
 const missing=makeFactoryBiProjection(null,{now:NOW});
 assert.equal(missing.status,'HOLD');
 assert.equal(missing.domains.find(x=>x.employeeId==='qa').periodCount,null);
 assert.equal(missing.factoryDepartments.find(x=>x.id==='receiving').periodCount,null);
 const stale=makeFactoryBiProjection(packet([
  report('production',[source('epr_production_job_cards',12)])
 ],'2026-11-23T10:00:00Z'),{now:NOW});
 assert.equal(stale.status,'STALE');
 assert.equal(stale.factoryDepartments.find(x=>x.id==='assembly').status,'STALE');
 for(const bad of [
  packet([report('qa',[source('vyndi_quality_ncrs',3)])],'2026-11-24T10:00:00Z'),
  {data:{...packet([]).data,readOnly:false}},
  packet([report('qa',[source('vyndi_quality_ncrs',3)]),report('qa',[source('vyndi_quality_ncrs',1)])]),
  packet([report('qa',[source('vyndi_quality_ncrs',-1)])])
 ])assert.equal(makeFactoryBiProjection(bad,{now:NOW}).status,'HOLD');
});
test('a valid zero-source-row read remains observed zero; pending/source samples cannot be extrapolated',()=>{
 const x=makeFactoryBiProjection(packet([report('production',[source('epr_production_job_cards',0)])]),{now:NOW});
 const domain=x.domains.find(d=>d.employeeId==='production');
 assert.equal(domain.status,'OBSERVED');
 assert.equal(domain.periodCount,0);
 assert.equal(domain.exhaustivePeriod,false);
 assert.equal(x.factoryDepartments.find(d=>d.id==='assembly').periodCount,0);
 assert.equal(x.factoryDepartments.find(d=>d.id==='assembly').physicalVerified,false);
});
test('enterprise BI reader uses authenticated, date-bounded GET and never mutates',async()=>{
 const url=buildFactoryBiUrl('2026-10-25','2026-11-23');
 assert.equal(url,'/api/enterprise-bi?from=2026-10-25&to=2026-11-23&limit=5');
 assert.throws(()=>buildFactoryBiUrl('2030-99-99','2026-11-23'),/DATE/);
 let args;
 const r=await readFactoryEnterpriseBi({
  from:'2026-10-25',to:'2026-11-23',
  fetcher:async (path,options)=>{args={path,options};return {ok:true,json:async()=>packet([])};}
 });
 assert.equal(r.data.schemaVersion,'VYNDI_ENTERPRISE_BI_V1');
 assert.equal(args.options.credentials,'same-origin');
 assert.equal(args.options.cache,'no-store');
 assert.equal(args.options.method,'GET');
});
test('factory dashboard renders connected eight-department source states and all 16 BI domains',async()=>{
 const [html,js,ui,css,pkg]=await Promise.all([
  read('./factory-command-v5.html'),read('./factory-command-v5.mjs'),
  read('./factory-command-v5-business-ui.mjs'),
  read('./factory-command-v5.css'),read('../../package.json')
 ]);
 for(const id of ['command-business-bi','command-bi-status','command-bi-dept-grid','command-bi-domain-grid',
  'command-bi-detail','command-bi-refresh','command-bi-jump'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(js,/setupFactoryBusinessBi\(/);
 assert.match(ui,/readFactoryEnterpriseBi\(/);
 assert.match(ui,/makeFactoryBiProjection\(/);
 assert.match(ui,/renderBusinessBi\(/);
 assert.match(ui,/selectedBusinessDomain/);
 assert.match(css,/\.command-business-bi/);
 assert.ok(JSON.parse(pkg).scripts['test:web'].startsWith('node scripts/run-suite.mjs web && '));
 assert.ok((await read('../../scripts/suites/web.txt')).split(/\r?\n/).includes('apps/web/factory-command-v5-business-bi.test.mjs'));
});
test('P04 pairs approved demand only with the latest completed month with a governed sales close',async()=>{
 const {projectFactorySalesEvidence}=await import('./factory-command-v5-business-bi.mjs');
 const {answerFactoryQuery}=await import('./factory-command-v5-jarvis.mjs');
 const observedAt='2026-12-06T10:00:00Z',now=Date.parse(observedAt);
 const period={from:'2026-11-07',to:'2026-12-06'};
 const months=Array.from({length:36},(_,i)=>({month:new Date(Date.UTC(2026,8+i,1)).toISOString().slice(0,7),planMonth:i+1,units:4}));
 const approvedOperatingProjection={schemaVersion:'VYNDI_APPROVED_OPERATING_PROJECTION_V1',readOnly:true,status:'MODELED_APPROVED_PLAN',planId:'test-only',revision:2,approvedAt:'2026-09-01T00:00:00Z',horizonMonths:36,horizonStart:'2026-09',approvedScenario:'base',scenarios:['base','delayed','stress'].map(scenario=>({scenario,months})),closedDemandStatus:'OBSERVED',closedDemand:[{month:'2026-11',units:0,closeId:'test-close',revision:3},{month:'2026-12',units:99,closeId:'open-month',revision:1}],managementActualsStatus:'OBSERVED',managementActuals:[{planMonth:3,units:88,verified:true,revision:1}]};
 const packet={data:{schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',period,observedAt,departments:[],approvedOperatingProjection}};
 const project=(window=period,time=now)=>projectFactorySalesEvidence(packet,window,{now:time});
 const e=project();
 const {describeDemand}=await import('./v8-plan-review.mjs');
 months[3].units=0;
 const dec=project();
 const {demandSummary}=await import("./executive-evidence.mjs");
 const live=demandSummary(packet,period,now);
 assert.match(live.text,/2026-12 · approved base plan 0 units/);
 assert.match(live.text,/Latest closed sales 2026-11/);
 assert.equal(demandSummary(packet,period,now+16*60000),null);
 assert.equal(demandSummary(packet,{...period,to:"2026-12-05"},now),null);
 assert.equal(dec.plannedUnits,4);
 assert.equal(dec.outlook.units,0);
 assert.deepEqual(dec.outlook.next,{month:'2027-01',units:4});
 const report=describeDemand(dec,148);
 assert.match(report,/target minus plan 300/);
 assert.match(report,/median minus plan 148/);
 assert.match(report,/closed sales 2026-11 · 0 units/);
 assert.match(report,/variance -4/);
 months[4].units=null;
 assert.match(describeDemand(project(),148),/Future demand incomplete/);
 months[3].units=null;
 assert.match(describeDemand(project(),148),/Current approved demand unavailable/);
 months[3].units=months[4].units=4;
 assert.deepEqual([e.status,e.month,e.plannedUnits,e.closedSalesUnits,e.varianceUnits,e.planRevision,e.closeRevision],['OBSERVED','2026-11',4,0,-4,2,3]);
 assert.equal(project(period,now+16*60_000).status,'STALE');
 assert.equal(project({...period,to:'2026-12-05'}).status,'HOLD');
 const answer=answerFactoryQuery('JARVIS, show plan vs actual?',{salesEvidence:()=>e});
 assert.equal(answer.status,'OBSERVED');
 assert.equal(answer.panel,'command-sales-evidence');
 assert.equal(answer.productionWriteAuthorized,false);
 assert.equal(answer.physicalFactoryVerified,false);
 assert.match(answer.answer,/not factory release/i);
 const unavailable=answerFactoryQuery('plan vs actual',{salesEvidence:()=>project(period,now+16*60_000)});
 assert.equal(unavailable.status,'HOLD');
 assert.equal(unavailable.panel,answer.panel);
 assert.match(unavailable.answer,/stale/);
 assert.doesNotMatch(unavailable.answer,/units/);
 assert.equal(answerFactoryQuery('plan vs actual and release bicycles').kind,null);
 approvedOperatingProjection.closedDemandStatus='HOLD';
 assert.deepEqual([project().status,project().closedSalesUnits,project().varianceUnits],['PLANNED',null,null]);
 approvedOperatingProjection.approvedAt='2026-12-07T00:00:00Z';
 assert.equal(project().status,'HOLD');
});
