import test from 'node:test';import assert from 'node:assert/strict';
import {createSessionToken,SESSION_COOKIE} from '../lib/auth.mjs';
import {createBusinessAdvisorHandler,parsePublicNewsFeed} from './business-advisor.mjs';
import {syntheticAiGovernance} from '../../../platform/testing/ai-governance-fixture.mjs';
const mk=(question='Recommend a better procurement plan',lang='en',email='shyamsundhar1982@gmail.com')=>({
 method:'GET',url:'https://vaos.test/api/business-advisor?q='+encodeURIComponent(question)+'&lang='+lang,
 headers:{cookie:email?SESSION_COOKIE+'='+createSessionToken(email):''},
 env:{...syntheticAiGovernance(),VAOS_VOICE_CONTROL:'founder-readonly-browser-v1'}});
const capture=()=>{const x={code:200,body:null};const res={setHeader(){return res},status(code){x.code=code;return res},json(data){x.body=data;return res}};return {x,res}};
const sources=(q)=>({execute:async job=>{
 const data=job.actionType==='COMMERCIAL.OBSERVE_PIPELINE'
  ?{records:[{id:'x',status:'confirmed',units:4,customer_name:'PRIVATE NAME'}]}
  :{records:[{id:'a',shortage_quantity:2}]};
 const authority={'COMMERCIAL.OBSERVE_PIPELINE':'listSalesOrders','PROCUREMENT.OBSERVE_SHORTAGE':'getConfiguredDemandShortages',
 'INVENTORY.OBSERVE_STOCK':'getAuthoritativeInventory','PRODUCTION.OBSERVE_WIP':'getProductionJobCards'}[job.actionType];
 return {actionType:job.actionType,sourceAuthority:authority,data};
 }});
test('founder signed session, read-only method, strict language and rejection of write commands',async()=>{
 let reads=0;const handler=createBusinessAdvisorHandler({getReader:()=>{reads++;return sources()}});
 for(const [req,expected] of [[mk('Forecast demand','en',''),401],[mk('Recommend procurement','en','other@example.com'),401],
  [{...mk(),method:'POST'},405],[mk('Approve all purchases'),422],[mk('Forecast demand','xx'),422]]){
  const {x,res}=capture();await handler(req,res);assert.equal(x.code,expected);
 }assert.equal(reads,0);
});
test('simulated forecasts are explicitly hypothetical, no sensitive sales data in output',async()=>{
 const handler=createBusinessAdvisorHandler({getReader:()=>sources()});
 const {x,res}=capture();await handler(mk('What if demand grows 25%? Recommend a better plan'),res);
 assert.equal(x.code,200);assert.equal(x.body.data.readOnly,true);
 assert.equal(x.body.data.actionAuthorized,false);
 assert.match(x.body.data.answer,/5 units/);
 assert.ok(!JSON.stringify(x.body).includes('PRIVATE NAME'));
 assert.equal(x.body.data.forecastQualified,false);
});
test('external comparison fetch sends only pre-selected public topic; headlines have links but no assumed truth',async()=>{
 const outgoing=[];
 const rss='<?xml version="1.0"?><rss><channel><item><title>Cycle industry investment watch</title><link>https://news.google.com/rss/articles/abc123</link><pubDate>Mon, 12 Oct 2026 09:00:00 GMT</pubDate></item></channel></rss>';
 const handler=createBusinessAdvisorHandler({getReader:()=>sources(),now:()=>new Date('2026-10-13T10:00:00Z'),fetchImpl:async url=>{
  outgoing.push(url);return {ok:true,headers:{get:()=> 'application/rss+xml'},text:async()=>rss};}});
 const {x,res}=capture();await handler(mk('Compare our confidential sourcing rates with the market', 'en'),res);
 assert.equal(x.code,200);assert.equal(outgoing.length,1);
 assert.ok(outgoing[0].startsWith('https://news.google.com/rss/search?'));
 assert.ok(!outgoing[0].includes('secret'));
 assert.match(x.body.data.answer,/headline-level context/);
 assert.equal(x.body.data.webSources[0].url,'https://news.google.com/rss/articles/abc123');
});
test('unavailable Web stays explicit, not a fabricated competitor comparison',async()=>{
 const h=createBusinessAdvisorHandler({getReader:()=>sources(),fetchImpl:async()=>{throw Error('offline');}});
 const {res,x}=capture();await h(mk('Compare suppliers on the web'),res);
 assert.equal(x.code,200);
 assert.match(x.body.data.answer,/No independently qualifying current public sources/);
});
test('Indic translation only appears when verified numerals remain unchanged; language fallback remains English',async()=>{
 let calls=0;
 const h=createBusinessAdvisorHandler({getReader:()=>sources(),
  claim:async()=>({allowed:true,remaining:0}),
  translate:async(_ai,original,lang)=>{calls++;return original.replace('Business review','व्यवसाय समीक्षा');}});
 const req=mk('What if demand grows 25%? Recommend a better plan','hi');req.env.AI={run:async()=>{} };req.env.VAOS_ARTIFACTS={};
 const {res,x}=capture();await h(req,res);
 assert.equal(x.code,200);assert.equal(x.body.data.language,'hi');assert.equal(x.body.data.translationQualified,true);
 assert.ok(x.body.data.answer.includes('व्यवसाय समीक्षा'));assert.equal(calls,1);
});
test('RSS parser discards untrusted outbound domains and oversized or malformed feeds',()=>{
 const doc='<rss><item><title>Item 1</title><link>https://evil.example/redirect</link></item><item><title>Approved case</title><link>https://news.google.com/rss/articles/a1</link></item></rss>';
 const parsed=parsePublicNewsFeed(doc);assert.equal(parsed.length,1);
 assert.equal(parsed[0].title,'Approved case');
 assert.deepEqual(parsePublicNewsFeed('x'.repeat(150000)),[]);
});

test('model-assisted planning ranks only bounded observations and never makes business decisions',async()=>{
 const calls=[];
 const handler=createBusinessAdvisorHandler({getReader:()=>sources(),claim:async()=>({allowed:true,remaining:2}),
  fetchImpl:async()=>{throw Error('offline')},
 });
 const req0=mk('Recommend a better procurement plan and compare alternatives');req0.env.AI={
  run:async(model,params)=>{
   calls.push({model,prompt:params.prompt});
   return {response:JSON.stringify({choice:1,reason:'Conservative stock and shortage reconciliation should precede procurement changes.'})};
  }
 };req0.env.VAOS_ARTIFACTS={};
 const {x,res}=capture();await handler(req0,res);
 assert.equal(x.code,200);
 assert.equal(x.body.data.agenticRecommendation,'MODEL_ASSISTED_UNVERIFIED');
 assert.match(x.body.data.answer,/option 1/i);
 assert.equal(x.body.data.actionAuthorized,false);
 assert.equal(calls.length,1);
 assert.ok(!calls[0].prompt.includes('PRIVATE NAME'));
});

test('Google News RSS links with safe oc query suffix are retained as externally unverified sources',()=>{
 const feed='<rss><item><title>Bicycle manufacturing report</title><link>https://news.google.com/rss/articles/abc123?oc=5</link></item></rss>';
 assert.equal(parsePublicNewsFeed(feed)[0].url,'https://news.google.com/rss/articles/abc123');
});

test('business advice returns deterministic non-executing verify/diagnose/compare/decide cycle and qualified forecast HOLD',async()=>{
 const handler=createBusinessAdvisorHandler({getReader:()=>sources(),fetchImpl:async()=>{throw Error('offline')}});
 const {res,x}=capture();
 await handler(mk('Recommend a better group operating plan and forecast six months'),res);
 assert.equal(x.code,200);
 assert.equal(x.body.data.planningCycle.authority,'READ_ONLY_ADVISORY');
 assert.equal(x.body.data.planningCycle.actionAuthorized,false);
 assert.equal(x.body.data.planningCycle.automationExecuted,false);
 assert.deepEqual(x.body.data.planningCycle.steps.map(s=>s.phase),['VERIFY','DIAGNOSE','COMPARE','DECIDE']);
 assert.equal(x.body.data.planningCycle.forecastReadiness.qualified,false);
 assert.equal(x.body.data.planningCycle.forecastReadiness.projection,null);
 assert.ok(x.body.data.planningCycle.holds.includes('GROUP_ELIMINATION_UNVERIFIED'));
 assert.match(x.body.data.answer,/PLAN GATES/);
 assert.match(x.body.data.answer,/FORECAST QUALIFICATION/);
 assert.ok(!JSON.stringify(x.body.data).includes('PRIVATE NAME'));
});
test('missing signed sources never trigger model-directed business writes',async()=>{
 const handler=createBusinessAdvisorHandler({getReader:()=>({execute:async()=>{throw Error('backend offline')}}),
  fetchImpl:async()=>{throw Error('offline')}});
 const {res,x}=capture();await handler(mk('Plan production bottlenecks'),res);
 assert.equal(x.code,200);
 assert.equal(x.body.data.status,'HOLD');
 assert.equal(x.body.data.planningCycle.state,'EVIDENCE_INCOMPLETE');
 assert.equal(x.body.data.planningCycle.actionAuthorized,false);
 assert.match(x.body.data.answer,/DATA GAPS/);
});

test('public research provenance reports multi-publisher, fresh, still unverified headline context',async()=>{
 const xml='<?xml version="1.0"?><rss><channel>'+
  '<item><title>Indian bicycle supply chain update</title><link>https://news.google.com/rss/articles/abcd100</link><pubDate>Mon, 12 Oct 2026 09:00:00 GMT</pubDate><source url="https://source-a.example">Trade Bulletin</source></item>'+
  '<item><title>Manufacturing lead-time trends</title><link>https://news.google.com/rss/articles/abcd101</link><pubDate>Sun, 11 Oct 2026 09:00:00 GMT</pubDate><source url="https://source-b.example">Industry Report</source></item>'+
  '</channel></rss>';
 const handler=createBusinessAdvisorHandler({getReader:()=>sources(),
  now:()=>new Date('2026-10-13T10:00:00Z'),
  fetchImpl:async()=>({ok:true,headers:{get:()=> 'application/rss+xml'},text:async()=>xml})});
 const {res,x}=capture();await handler(mk('Compare suppliers with current industry news'),res);
 assert.equal(x.code,200);
 assert.equal(x.body.data.publicResearch.status,'MULTI_PUBLISHER_HEADLINES');
 assert.equal(x.body.data.publicResearch.items.length,2);
 assert.equal(x.body.data.publicResearch.verifiedMarketBenchmark,false);
 assert.match(x.body.data.answer,/RESEARCH QUALITY/);
 assert.ok(x.body.data.publicResearch.items.every(x=>x.url.startsWith('https://news.google.com/')));
});
test('old unverified web stories are rejected before reaching founder answer',async()=>{
 const rss='<?xml version="1.0"?><rss><item><title>Old bicycle market report</title><link>https://news.google.com/rss/articles/old123</link><pubDate>Mon, 11 Sep 2023 09:00:00 GMT</pubDate></item></rss>';
 const handler=createBusinessAdvisorHandler({getReader:()=>sources(),
  now:()=>new Date('2026-10-13T10:00:00Z'),
  fetchImpl:async()=>({ok:true,headers:{get:()=> 'application/xml'},text:async()=>rss})});
 const {res,x}=capture();await handler(mk('Compare suppliers with current market news'),res);
 assert.equal(x.body.data.publicResearch.items.length,0);
 assert.equal(x.body.data.publicResearch.status,'PUBLIC_EVIDENCE_UNAVAILABLE');
 assert.doesNotMatch(x.body.data.answer,/Old bicycle market report/);
});

test('founder performance question composes authorized ERP samples with bounded VEDM/VIBPE evidence and conditional six-month outlook',async()=>{
 const sha='a'.repeat(40);
 const base='https://github.com/vayu-shastr/veloxis-engineering-design-manual/blob/'+sha+'/CURRENT_CONFIGURATION_STATUS.md';
 let checked=0;
 const h=createBusinessAdvisorHandler({getReader:()=>({execute:async job=>{
   const authority={'COMMERCIAL.OBSERVE_PIPELINE':'listSalesOrders',
    'PROCUREMENT.OBSERVE_SHORTAGE':'getConfiguredDemandShortages',
    'PRODUCTION.OBSERVE_WIP':'getProductionJobCards','FINANCE.OBSERVE_LEDGER':'getFinanceLedger'}[job.actionType];
   const data=job.actionType==='COMMERCIAL.OBSERVE_PIPELINE'
    ?{records:[{id:'safe',status:'confirmed',units:2,customer_name:'PRIVATE NAME'}]}
    :job.actionType==='FINANCE.OBSERVE_LEDGER'?{ledger:[],journals:[]}
    :{records:[{id:'a',shortage_quantity:2}]};
   return {actionType:job.actionType,sourceAuthority:authority,data};
  }}),
  getEngineering:async ({req})=>{checked++;assert.equal(req.method,'GET');return {
   status:'OBSERVED',authorityScope:'VEDM_CURRENT_CONFIGURATION',
   kpModules:['KP-13'],sources:[{repository:'vayu-shastr/veloxis-engineering-design-manual',
   path:'CURRENT_CONFIGURATION_STATUS.md',url:base}]};},
  fetchImpl:async()=>{throw Error('offline')}});
 const {x,res}=capture();
 await h(mk('performance identify main risk recommend a better operating plan and provide a 6 month forecast'),res);
 assert.equal(x.code,200);
 assert.equal(checked,1);
 assert.match(x.body.data.answer,/RISK RANKING/);
 assert.match(x.body.data.answer,/SIX-MONTH OPERATING OUTLOOK/);
 assert.equal(x.body.data.decisionSupport.scenarios.length,3);
 assert.equal(x.body.data.decisionSupport.forecastCertification,'HOLD');
 assert.equal(x.body.data.actionAuthorized,false);
 assert.equal(x.body.data.technicalSources[0].url,base);
 assert.ok(!JSON.stringify(x.body.data).includes('PRIVATE NAME'));
 assert.ok(x.body.data.answer.length<7500);
 assert.ok(x.body.data.spokenAnswer.length<450);
});

test('hands-free industry brief speaks source-attributed fresh headlines, never invented benchmarks',async()=>{
 const feed='<?xml version="1.0"?><rss><channel>'+
  '<item><title>Avionics industry qualification bulletin</title><link>https://news.google.com/rss/articles/aab321</link><pubDate>Thu, 05 Nov 2026 02:00:00 GMT</pubDate><source>Industry Review</source></item>'+
  '<item><title>Aircraft MRO suppliers report new expansion</title><link>https://news.google.com/rss/articles/bbc321</link><pubDate>Wed, 04 Nov 2026 02:00:00 GMT</pubDate><source>Aviation Press</source></item>'+
  '</channel></rss>';
 let requestedUrl;
 const h=createBusinessAdvisorHandler({getReader:()=>sources(),
  now:()=>new Date('2026-11-05T06:00:00.000Z'),
  fetchImpl:async url=>{requestedUrl=String(url);return new Response(feed,{headers:{'Content-Type':'application/rss+xml'}});}});
 const {res,x}=capture();
 await h(mk('What is the latest aerospace avionics industry news?'),res);
 assert.equal(x.code,200);
 assert.equal(new URL(requestedUrl).searchParams.get('q'),'India aerospace avionics and aircraft maintenance industry');
 assert.equal(x.body.data.publicResearch.items.length,2);
 assert.match(x.body.data.spokenAnswer,/Avionics industry qualification bulletin/);
 assert.match(x.body.data.spokenAnswer,/Aircraft MRO suppliers report/);
 assert.match(x.body.data.spokenAnswer,/unverified/i);
 assert.equal(x.body.data.actionAuthorized,false);
 assert.equal(x.body.data.publicResearch.verifiedMarketBenchmark,false);
 assert.equal(x.body.data.publicResearch.verifiedSupplierPrice,false);
 assert.ok(x.body.data.spokenAnswer.length<=450);
});
test('unavailable market RSS is spoken as unavailable, never synthesized as current fact',async()=>{
 const h=createBusinessAdvisorHandler({getReader:()=>sources(),
  fetchImpl:async()=>{throw Error('provider down');}});
 const {res,x}=capture();
 await h(mk('What is the latest aerospace industry news?'),res);
 assert.equal(x.code,200);
 assert.match(x.body.data.spokenAnswer,/no current|could not|unavailable/i);
 assert.doesNotMatch(x.body.data.spokenAnswer,/2026 market grew|verified market share/i);
});

test('public aerospace news does not invoke business ERP or fill the result with business review',async()=>{
 let businessReads=0;
 const feed='<?xml version="1.0"?><rss><channel><item><title>Aircraft MRO industry developments</title><link>https://news.google.com/rss/articles/abcd123</link><pubDate>Thu, 05 Nov 2026 02:00:00 GMT</pubDate><source>Industry Journal</source></item></channel></rss>';
 const h=createBusinessAdvisorHandler({
  getReader:()=>{businessReads++;throw Error('No ERP required for external news');},
  now:()=>new Date('2026-11-05T06:00:00Z'),
  fetchImpl:async()=>new Response(feed,{headers:{'content-type':'application/rss+xml'}}),
 });
 const {res,x}=capture();await h(mk('Hey JARVIS, what is the latest aerospace and avionics industry news?'),res);
 assert.equal(x.code,200);assert.equal(businessReads,0);
 assert.equal(x.body.data.sourceSystem,'BUSINESS_ADVISORY');
 assert.equal(x.body.data.status,'OBSERVED');
 assert.equal(x.body.data.actionAuthorized,false);
 assert.match(x.body.data.answer,/Aircraft MRO industry developments/);
 assert.doesNotMatch(x.body.data.answer,/production-critical shortage|SIX-MONTH OPERATING OUTLOOK|KEY EVIDENCE/);
 assert.equal(x.body.data.webSources.length,1);
});
test('when news feed is unreachable JARVIS reports an external research HOLD, not a VYNDI PO recommendation',async()=>{
 let businessReads=0;
 const h=createBusinessAdvisorHandler({getReader:()=>{businessReads++;throw Error('Do not read ERP');},
  fetchImpl:async()=>{throw Error('public news provider unavailable');}});
 const {res,x}=capture();await h(mk('What is the latest aerospace and avionics industry news?'),res);
 assert.equal(x.code,200);assert.equal(businessReads,0);
 assert.equal(x.body.data.status,'HOLD');
 assert.match(x.body.data.answer,/public|industry|research/i);
 assert.match(x.body.data.answer,/unavailable|no current/i);
 assert.doesNotMatch(x.body.data.answer,/clear production-critical shortage lines/i);
 assert.equal(x.body.data.actionAuthorized,false);
});


test('startup planning is useful without ERP history and AI can challenge a plan without private inputs',async()=>{
 const calls=[];let erp=0;
 const h=createBusinessAdvisorHandler({getReader:()=>{erp++;throw Error('offline')},claim:async()=>({allowed:true,remaining:2})});
 const req=mk('What should I do today to advance my company?');
 req.env.AI={run:async(model,params)=>{calls.push(params.prompt);return {response:JSON.stringify({priority:'CASH',rationale:'Protect limited resources before making commitments.',feedback:'Check customer willingness to pay and validate the assumptions with interviews.'})}}};
 req.env.VAOS_ARTIFACTS={};
 const {x,res}=capture();await h(req,res);
 assert.equal(x.code,200);assert.equal(erp,0);
 const d=x.body.data;
 assert.equal(d.status,'STARTUP_ADVISORY');assert.equal(d.actionAuthorized,false);
 assert.equal(d.startupPlan.milestones.length,3);assert.equal(d.startupPlan.outlooks.length,3);
 assert.equal(d.startupPlan.forecastQualified,false);
 assert.equal(d.startupPlan.aiReview.priority,'CASH');
 assert.equal(d.agenticRecommendation,'MODEL_ASSISTED_UNVERIFIED');
 assert.equal(calls.length,1);assert.ok(!calls[0].includes('advance my company'));
 assert.match(d.answer,/conditional/i);
});
test('startup planning survives a denied AI quota and rejects invalid model claims',async()=>{
 const req=mk('Plan startup cash runway and projections');let invoked=0;
 req.env.AI={run:async()=>{invoked++;return{response:JSON.stringify({priority:'CASH',rationale:'Guaranteed profit of 50 percent.',feedback:'Automatically execute payments now.'})}}};
 req.env.VAOS_ARTIFACTS={};
 for(const allowed of [false,true]){
  const h=createBusinessAdvisorHandler({getReader:()=>{throw Error('must not read ERP')},claim:async()=>({allowed})});
  const {x,res}=capture();await h(req,res);
  assert.equal(x.code,200);assert.equal(x.body.data.status,'STARTUP_ADVISORY');
  assert.equal(x.body.data.startupPlan.aiReview,null);
  assert.equal(x.body.data.agenticRecommendation,'DETERMINISTIC_ONLY');
  assert.equal(x.body.data.startupPlan.forecastQualified,false);
  assert.ok(!x.body.data.answer.includes('Guaranteed profit'));
 }
 assert.equal(invoked,1);
});


test('explicit VYNDI versus AI comparison keeps signed evidence, general guidance and unavailable sources separate',async()=>{
 const jobs=[],prompts=[];
 const h=createBusinessAdvisorHandler({getReader:()=>({execute:async job=>{
  jobs.push(job.actionType);
  if(job.actionType==='PRODUCTION.OBSERVE_WIP')throw Error('offline');
  if(job.actionType==='FINANCE.OBSERVE_LEDGER')return {actionType:job.actionType,sourceAuthority:'getAccountingWorkbench',data:{ledger:[],journals:[]}};
  return sources().execute(job);
 }}),claim:async()=>({allowed:true,remaining:2})});
 const req=mk('Compare VYNDI OS data with AI knowledge and report startup priorities');
 req.env.AI={run:async(model,p)=>{prompts.push(p.prompt);return {response:JSON.stringify({priority:'CASH',rationale:'Protect limited resources until the evidence is reconciled.',feedback:'Validate the customer problem before expanding the prototype scope.'})}}};
 req.env.VAOS_ARTIFACTS={};
 const {res,x}=capture();await h(req,res);
 assert.equal(x.code,200);
 const d=x.body.data;
 assert.equal(d.status,'STARTUP_ADVISORY');
 assert.equal(d.comparison.schemaVersion,'VAOS_VYNDI_AI_COMPARISON_V1');
 assert.equal(d.comparison.rows.length,5);
 assert.equal(jobs.length,5);
 assert.equal(d.comparison.rows.find(r=>r.domain==='production').evidenceState,'SOURCE_UNAVAILABLE');
 assert.equal(d.comparison.rows.find(r=>r.domain==='finance').evidenceState,'NO_SELECTED_RECORDS');
 assert.equal(d.comparison.rows.find(r=>r.domain==='commercial').evidenceState,'OBSERVED_BOUNDED');
 assert.equal(d.comparison.rows.find(r=>r.domain==='commercial').sourceAuthority,'listSalesOrders');
 assert.ok(d.comparison.rows.every(r=>r.actualsCertified===false&&r.actionAuthorized===false));
 assert.equal(d.comparison.aiReview.priority,'CASH');
 assert.ok(prompts[0].includes('SOURCE_COVERAGE'));
 assert.ok(!prompts[0].includes('PRIVATE NAME'));
 assert.ok(!prompts[0].includes('VYNDI OS data'));
 assert.match(d.answer,/VYNDI.*AI/i);
 assert.equal(d.forecastQualified,false);
 assert.equal(d.actionAuthorized,false);
});
test('comparison remains useful with all sources and model unavailable without inventing evidence',async()=>{
 const h=createBusinessAdvisorHandler({getReader:()=>{throw Error('offline')}});
 const {res,x}=capture();await h(mk('Compare VYNDI OS data with AI knowledge and report'),res);
 assert.equal(x.code,200);
 assert.equal(x.body.data.comparison.rows.length,5);
 assert.ok(x.body.data.comparison.rows.every(r=>r.evidenceState==='SOURCE_UNAVAILABLE'&&r.recordsObserved===null));
 assert.equal(x.body.data.comparison.aiReview,null);
 assert.match(x.body.data.answer,/conditional/i);
});

test('innovation report proposes measurable low-cost experiments without inventing ROI or root causes',async()=>{
 const h=createBusinessAdvisorHandler({getReader:()=>{throw Error('offline')}});
 const {res,x}=capture();await h(mk('Find innovation and value addition opportunities for VYNDI'),res);
 assert.equal(x.code,200);
 const d=x.body.data;
 assert.equal(d.innovation.schemaVersion,'VAOS_STARTUP_INNOVATION_V1');
 assert.equal(d.innovation.opportunities.length,5);
 assert.ok(d.innovation.opportunities.every(o=>o.hypothesis&&o.experiment&&o.metric&&o.expectedValue&&o.baseline===null&&o.measuredResult===null&&o.estimatedSavingsINR===null&&o.rootCauseVerified===false&&o.actionAuthorized===false));
 assert.match(d.answer,/innovation opportunities/i);
 assert.match(d.answer,/digital twin/i);
 assert.equal(d.innovation.benefitsVerified,false);
 assert.equal(d.actionAuthorized,false);
});

test('natural founder launch and operating questions return concrete first-week actions without ERP or model availability',async()=>{
 const h=createBusinessAdvisorHandler({getReader:()=>{throw Error('ERP must not gate startup advice')}});
 for(const q of ['How do I start and run my company?','How should I run my business?','Help me start my company','What is my startup feedback today?']){
  const {x,res}=capture();await h(mk(q),res);
  assert.equal(x.code,200,q);assert.equal(x.body.data.status,'STARTUP_ADVISORY',q);
  assert.match(x.body.data.answer,/FIRST WEEK/);
  assert.match(x.body.data.answer,/evidence/i);
  assert.equal(x.body.data.startupPlan.actualsVerified,false);
  assert.equal(x.body.data.actionAuthorized,false);
 }
 const {x,res}=capture();await h(mk('Help me start my company and approve a purchase order'),res);
 assert.equal(x.code,422);
});
