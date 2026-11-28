import test from 'node:test';
import assert from 'node:assert/strict';
import {VAOS_WORKFORCE_AGENT_IDS,VAOS_WORKFORCE_QUALIFICATION_FLOOR} from '../../../platform/runtime/vaos-eight-operating-model.mjs';
import {buildJarvisOperationalWatch} from '../../../intelligence/jarvis-operational-watch.mjs';
import {runHourlyJarvisWatch,watchHistoryKey,WATCH_LATEST_KEY} from '../../../platform/execution/jarvis-operational-watch.mjs';
import {STARTUP_DRAFT_LATEST_KEY,startupDraftHistoryKey,buildStartupInternalDraft} from '../../../intelligence/startup-internal-draft.mjs';
import {createJarvisOperationalWatchHandler} from './jarvis-operational-watch.mjs';
import {DEFAULT_API_HANDLERS,createCloudflareApp} from '../cloudflare-worker.mjs';
import {createSessionToken,SESSION_COOKIE} from '../lib/auth.mjs';

const stamp='2026-11-22T17:00:00.000Z',date=Date.parse(stamp);
const employees=VAOS_WORKFORCE_AGENT_IDS.map(id=>({
 id,status:'ACTIVE',qualificationLevel:VAOS_WORKFORCE_QUALIFICATION_FLOOR[id],
 heartbeatAt:'2026-11-22T16:00:00.000Z',responsibilityContractId:id+'-contract'
}));
const contracts=VAOS_WORKFORCE_AGENT_IDS.map(id=>({
 id:id+'-contract',autonomousActions:[],approvalRequiredActions:['PROJECT.ESCALATE_RISK']
}));
const snapshot={workforce:{digitalEmployees:employees,responsibilityContracts:contracts}};
const provider={enabled:true,capabilityEnabled:{'code.execute':true},
 qualification:{state:'qualified',validUntil:'2026-12-30T00:00:00.000Z'},
 health:{status:'healthy',checkedAt:'2026-11-22T16:59:00.000Z'},
 credentials:{secret:'NEVER_EXPOSE'}};
const inputs={snapshot,providers:{infisical:provider,windmill:provider}};

test('real autonomy watch reports 16 persisted roles and the exact 30 bridge contracts without granting writes',()=>{
 const out=buildJarvisOperationalWatch({...inputs,observedAt:stamp});
 assert.equal(out.schemaVersion,'VAOS_JARVIS_OPERATIONAL_WATCH_V1');
 assert.equal(out.employeeCount,16);assert.equal(out.agents.length,16);
 assert.equal(out.bridge.readReady,15);assert.equal(out.bridge.writePrepared,15);
 assert.equal(out.bridge.productionWriteRoutesEnabled,0);
 assert.equal(out.productionWriteAuthorized,false);
 assert.equal(out.fullyAutonomous,false);
 assert.equal(out.autonomousReadMonitoring,'ENABLED_IN_CONTRACT');
 assert.equal(out.startupSupport.mode,'INTERNAL_PREOPERATIONAL');
 assert.equal(out.startupSupport.company,'Vāyú Shastr Pvt Ltd');
 assert.equal(out.startupSupport.externalActionAuthorized,false);
 assert.equal(out.startupSupport.productionWriteAuthorized,false);
 assert.ok(out.startupSupport.nextActions.length>=3);
 assert.equal(out.operationalRuntimeCertified,false);
 assert.equal(out.status,'OPERATING_WITH_HOLDS');
 assert.ok(out.holds.includes('UNQUALIFIED_PRODUCTION_WRITE_EXECUTORS'));
 assert.equal(JSON.stringify(out).includes('NEVER_EXPOSE'),false);
});
test('watch downgrades expired or disabled providers and stale/missing heartbeats without inventing health',()=>{
 const stale={...snapshot,workforce:{...snapshot.workforce,
  digitalEmployees:employees.map((e,i)=>i===0?{...e,heartbeatAt:'2026-10-01T00:00:00.000Z'}:e)}};
 const out=buildJarvisOperationalWatch({
  snapshot:stale,observedAt:stamp,
  providers:{infisical:{...provider,enabled:false},windmill:{...provider,qualification:{state:'qualified',validUntil:'2026-11-01T00:00:00Z'}}}
 });
 assert.equal(out.providers.find(x=>x.providerId==='infisical').status,'DISABLED');
 assert.equal(out.providers.find(x=>x.providerId==='windmill').status,'EXPIRED');
 assert.equal(out.agents.filter(x=>x.heartbeatEvidence==='STALE_RECORDED').length,1);
 assert.equal(out.fullyAutonomous,false);
});
test('unknown or partial workforce is held rather than reported as healthy',()=>{
 assert.throws(()=>buildJarvisOperationalWatch({snapshot:{workforce:{digitalEmployees:employees.slice(1),responsibilityContracts:contracts}},providers:{},observedAt:stamp}),/WATCH_WORKFORCE_INCOMPLETE/);
 assert.throws(()=>buildJarvisOperationalWatch({snapshot,providers:{},observedAt:'invalid'}),/WATCH_TIME_INVALID/);
});
test('hourly watch archives sanitized evidence once and never calls a business executor',async()=>{
 const objects=new Map(), calls=[];
 const bucket={get:async k=>objects.has(k)?{text:async()=>objects.get(k)}:null,
  put:async(k,v)=>{calls.push(k);objects.set(k,v)}};
 const run=()=>runHourlyJarvisWatch({cron:'0 * * * *',scheduledTime:date,
  control:()=> 'hourly-evidence-v1',bucket,readInputs:async()=>inputs});
 const a=await run();assert.equal(a.status,'ARCHIVED');
 assert.deepEqual(calls,[startupDraftHistoryKey(stamp),STARTUP_DRAFT_LATEST_KEY,watchHistoryKey(stamp),WATCH_LATEST_KEY]);
 assert.equal((await run()).status,'ALREADY_ARCHIVED');
 assert.equal(calls.length,4);
 const draft=JSON.parse(objects.get(STARTUP_DRAFT_LATEST_KEY));
 assert.equal(draft.autonomousInternalWritePolicyApproved,true);
 assert.equal(draft.purchaseCommitted,false);
 assert.ok(draft.drafts.some(x=>x.state==='AWAITING_FOUNDER_APPROVAL'));
 assert.equal(JSON.stringify(draft).includes('NEVER_EXPOSE'),false);
 const stored=JSON.parse(objects.get(WATCH_LATEST_KEY));
 assert.equal(stored.productionWriteAuthorized,false);
 assert.equal(JSON.stringify(stored).includes('NEVER_EXPOSE'),false);
 assert.equal(JSON.stringify(stored).includes('credentials'),false);
});
test('watch skips non-hourly cron, disabled controls and unavailable R2 without doing IO',async()=>{
 let reads=0;
 for(const [cron,control,bucket,expected] of [
  ['5,15,25,35,45,55 * * * *',()=> 'hourly-evidence-v1',{},'SKIP'],
  ['0 * * * *',()=> 'off',{},'DISABLED'],
  ['0 * * * *',()=> 'hourly-evidence-v1',{},'HOLD']
 ]){
  const r=await runHourlyJarvisWatch({cron,scheduledTime:date,control,bucket,readInputs:async()=>{reads++;return inputs}});
  assert.equal(r.status,expected);
 }
 assert.equal(reads,0);
});
test('founder-only watch API reads one archived snapshot with no mutation route',async()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/jarvis-operational-watch'],'function');
 const report=buildJarvisOperationalWatch({...inputs,observedAt:stamp});
 const handler=createJarvisOperationalWatchHandler();
 const app=createCloudflareApp({apiHandlers:{'/api/jarvis-operational-watch':handler},
  assetFetcher:async()=>new Response('',{status:404}),
  runtimeEnv:{VAOS_ARTIFACTS:{get:async key=>({text:async()=>JSON.stringify(key===WATCH_LATEST_KEY?report:buildStartupInternalDraft(report))})}}});
 const req=({email='shyamsundhar1982@gmail.com',method='GET',query=''}={})=>
  new Request('https://vaos.example/api/jarvis-operational-watch'+query,{method,
   headers:{...(email?{cookie:SESSION_COOKIE+'='+createSessionToken(email)}:{})}});
 assert.equal((await app.fetch(req({email:null}))).status,401);
 assert.equal((await app.fetch(req({email:'intruder@invalid.example'}))).status,401);
 assert.equal((await app.fetch(req({method:'POST'}))).status,405);
 assert.equal((await app.fetch(req({query:'?force=true'}))).status,422);
 const res=await app.fetch(req());assert.equal(res.status,200);
 const payload=(await res.json()).data;
 assert.equal(payload.employeeCount,16);
 assert.equal(payload.startupInternalDraft.schemaVersion,'VAOS_INTERNAL_STARTUP_DRAFT_V1');
 assert.equal(payload.startupInternalDraft.externalDispatchExecuted,false);
});

test('complete active workforce with valid contracts does not trigger a false roster hold',()=>{
 const report=buildJarvisOperationalWatch({...inputs,observedAt:stamp});
 assert.equal(report.holds.includes('WORKFORCE_RECORD_HOLD'),false);
 const missing={...snapshot,workforce:{...snapshot.workforce,digitalEmployees:employees.map((e,i)=>i===0?{...e,status:'INACTIVE'}:e)}};
 assert.equal(buildJarvisOperationalWatch({snapshot:missing,providers:inputs.providers,observedAt:stamp}).holds.includes('WORKFORCE_RECORD_HOLD'),true);
 assert.equal(report.operationalRuntimeCertified,false);
});
