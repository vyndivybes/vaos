// One-time candidate. No HTTP handler. Called only by a reviewed scheduled deployment.
import assert from 'node:assert/strict';
import manifest from '../../integrations/windmill/provider-manifest.json' with {type:'json'};
import {createGovernedHttpTransport} from './governed-http-transport.mjs';
import {createProviderControlPlane} from './provider-control-plane.mjs';
import {createProviderQualificationEngine} from './provider-qualification-engine.mjs';
import {createAutomationFabricSupabaseStores} from '../persistence/automation-fabric-supabase-stores.mjs';

const digests=new Map([[18442846108,"sha256:9c6409a45b253fef5d6df93d493ea0b92118ddaa5a693c736e49659981c1fecd"],[18442327154,"sha256:026a6d8927316628c0d93c48c7387ffd7a1449b1c805cfd4bee9fa9b9cdda4c2"],[18442362187,"sha256:ffa5b03123002818dc01c7b481405433590089e2455f6424f55322e11583213e"]]);
const verifiedJob='01a2d465-9dd1-04e5-f1f1-62f8b5fd8437';
const providerId='windmill', capability='code.execute';
const target={providerId,capability};
const checks={
 contract:['adapter-and-security-suite'],
 'ephemeral-live':['credential-isolation','synthetic-ping-and-job-readback','current-synthetic-ping-and-readback','current-credential-read-isolation'],
 staging:['cancellation-and-restart-recovery','cloudflare-distinct-scoped-credentials','durable-singleton-admission','independent-seven-gate-assessment','kill-switch'],
 production:['owner-qualification-approval','rollback-drill','current-independent-get-verification','owner-scoped-renewal-20270102']
};
const profile={...target,schemaVersion:'vaos.provider-qualification-profile.v1',validForDays:365,
 stages:Object.entries(checks).map(([stage,ids])=>({stage,checks:ids.map(id=>({id,
 requiredEvidenceClass:id.startsWith('owner-')?'manual':stage==='contract'?'automated':'live'}))}))};

// This one-time renewal is bound to the reviewed January 2 runs only.
const runs=[
 ['current-synthetic-ping-and-readback',53240777830,18442846108,'windmill-synthetic-live-qualification','one-synthetic-job'],
 ['current-independent-get-verification',53240885375,18442327154,'windmill-independent-operational-qualification','independent-readback'],
 ['current-credential-read-isolation',53241039836,18442362187,'windmill-infisical-credential-preflight','credential-read-only']
];
async function renew(stores,approval){
 const store=stores.providerState;
 const before=await store.load(providerId);
 assert.equal(before.activation.authorized,false);
 assert.equal(before.enabled,true);
 assert.equal(before.capabilityEnabled[capability],true);
 assert.deepEqual(before.qualificationScope,{l5Qualified:false,scriptPaths:['f/vaos/qualification_ping'],
  automaticRetry:false,maxConcurrentRuns:1,businessWritesAllowed:false,fullEmployeeExecutionQualified:false});
 assert.equal(before.qualification.validUntil,'2026-12-22T21:02:09.074Z');
 assert.equal(before.qualification.state,'qualified');
 assert.equal(before.qualification.scope,'f/vaos/qualification_ping');
 assert.equal(before.qualification.releaseGate,'FRESH_CLOUDFLARE_ORIGIN_ADMISSION_AND_HEALTH_REQUIRED');
 assert.deepEqual(before.qualification.restrictedCapabilities,[]);
 assert.deepEqual(before.qualification.qualifiedCapabilities,[capability]);
 const controlPlane=createProviderControlPlane({providers:[manifest],stateStore:{
  load:async()=>structuredClone(before),
  save:async next=>{
   assert.deepEqual(await store.load(providerId),before);
   const write=structuredClone(before);
   write.qualification.validUntil=next.qualification.validUntil;
   write.qualification.evidenceRefs=next.qualification.evidenceRefs;
   assert.ok(Math.abs(Date.parse(write.qualification.validUntil)-Date.now()-365*86400000)<60000);
   await store.save(write);
   assert.deepEqual(await store.load(providerId),write);
   return write;
  }
 }});
 await controlPlane.restore();
 const engine=createProviderQualificationEngine({controlPlane,profiles:[profile],evidenceStore:stores.qualificationEvidence});
 const restore=()=>engine.restoreEvidence({archivalOnlyCheckIds:['owner-scoped-renewal-20261123']});
 await restore();
 const fresh=runs.map(([checkId,id,aid])=>({checkId,evidenceClass:'live',authorityRef:'github-actions:'+id,
  evidenceRefs:['https://github.com/vyndivybes/vaos/actions/runs/'+id,'github:artifact:'+aid]}));
 fresh.push({checkId:'owner-scoped-renewal-20270102',evidenceClass:'manual',authorityRef:approval,evidenceRefs:[approval]});
 // Check existing gates before appending any new records.
 const pending=new Set(fresh.map(row=>row.checkId));
 for(const [id,check] of Object.entries(engine.assess(providerId,capability).checks)){
  if(!pending.has(id))assert.equal(check.status,'PASSED','Unmet prerequisite: '+id);
 }
 for(const row of fresh)await engine.recordEvidence({...target,...row,outcome:'pass'});
 await restore();
 const result=engine.assess(providerId,capability);
 assert.ok(result.readyForQualification);
 for(const row of fresh)assert.deepEqual(result.checks[row.checkId].evidenceRefs,row.evidenceRefs);
 await engine.qualify({...target,authorityRef:approval,reason:'365 days for qualification_ping only. Production remains unauthorized.'});
}


export async function checkRenewal(env,{id,sha,fetchImpl=fetch,now=Date.now()}={}){
 assert.match(id||'',/^[1-9][0-9]{6,18}$/);
 assert.match(sha||'',/^[a-f0-9]{40}$/);
 assert.equal(env.SUPABASE_URL,'https://jjzycduoujbmiegqfiud.supabase.co');
 assert.ok(env.VAOS_FEDERATED_GITHUB_TOKEN && env.VAOS_DB_RPC_SECRET && env.WINDMILL_VERIFY_TOKEN);
 assert.equal(env.WINDMILL_KILL_SWITCH,'false');
 assert.equal(env.WINDMILL_ADMISSION_ENABLED,'true');
 assert.equal(env.WINDMILL_SCOPED_ENABLED,'owner-approved-20261010');
 assert.equal(env.WINDMILL_WORKSPACE,'vaos');
 assert.equal(env.WINDMILL_BASE_URL,'https://app.windmill.dev');
 assert.ok(env.WINDMILL_DISPATCH_TOKEN && env.WINDMILL_DISPATCH_TOKEN!==env.WINDMILL_VERIFY_TOKEN);
 const fetchSafe=(url,options)=>fetchImpl(url,{...options,redirect:'error',signal:AbortSignal.timeout(9000)});
 async function github(path){
 const r=await fetchSafe('https://api.github.com/repos/vyndivybes/vaos/actions/'+path,
 {headers:{'User-Agent':'vaos-windmill-approval',Authorization:'Bearer '+env.VAOS_FEDERATED_GITHUB_TOKEN},redirect:'error'});
 assert.equal(r.status,200);
 return r.json();
}
async function verify(){
 for(const [,id,artifact,workflow,job] of runs){
  const run=await github('runs/'+id);
  assert.equal(run.path,'.github/workflows/'+workflow+'.yml');
  assert.equal(run.event,'workflow_dispatch');
  assert.equal(run.head_branch,'main');
  assert.equal(run.head_sha,'e39b426b80eefd6fb74b49feac62761ebd1a3936');
  assert.equal(run.conclusion,'success');
  assert.equal(run.run_attempt,1);
  assert.ok((await github('runs/'+id+'/jobs')).jobs.some(j=>j.name===job&&j.conclusion==='success'));
  const a=await github('artifacts/'+artifact);
  assert.equal(a.workflow_run.id,id);
  assert.equal(a.expired,false);
  assert.equal(a.digest,digests.get(artifact));
 }
}

 const workflow='.github/workflows/windmill-renew-20270102.yml';
 const approval=await github('runs/'+id);
 assert.equal(approval.path,workflow);
 assert.equal(approval.head_sha,sha);
 const age=now-Date.parse(approval.created_at);
 assert.ok(age>=0 && age<86400000);
 assert.equal(approval.head_repository.full_name,'vyndivybes/vaos');
 assert.equal(approval.head_branch,'main');
 assert.equal(approval.event,'workflow_dispatch');
 assert.equal(approval.actor.login,'vyndivybes');
 assert.equal(approval.run_attempt,1);
 assert.equal(approval.conclusion,'success');
 const jobs=await github('runs/'+id+'/jobs');
 assert.ok(jobs.jobs.some(j=>j.name==='verify-renewal'&&j.conclusion==='success'&&
  j.steps.some(step=>step.name==='Verify renewal evidence'&&step.conclusion==='success')));
 await verify();

 const admission=await env.WINDMILL_ADMISSION.getByName('vaos-windmill-global-v1').status();
 assert.equal(admission.schemaVersion,'vaos.windmill.durable-admission.v1');
 assert.equal(admission.productionActivation,false);
 assert.equal(admission.maxConcurrentRuns,1);
 assert.equal(admission.active,null);
 assert.equal(admission.queuedRuns,0);
 const transport=createGovernedHttpTransport({allowedOrigins:['https://app.windmill.dev'],fetchImpl,maxResponseBytes:8192});
 const resp=await transport.request({url:'https://app.windmill.dev/api/w/vaos/jobs_u/get/'+verifiedJob,
  method:'GET',headers:{Authorization:'Bearer '+env.WINDMILL_VERIFY_TOKEN,Accept:'application/json'},
  timeoutMs:9000,allowedResponseTypes:['application/json']});
 assert.equal(resp.status,200);
 assert.equal(resp.body.id,verifiedJob);
 assert.equal(resp.body.script_path,'f/vaos/qualification_ping');
 assert.equal(resp.body.success,true);
 assert.notEqual(resp.body.canceled,true);
 const stores=createAutomationFabricSupabaseStores({url:env.SUPABASE_URL,serverSecret:env.VAOS_DB_RPC_SECRET,fetchImpl:fetchSafe});
 const claim=await env.VAOS_ARTIFACTS.put('runtime/windmill/renewal-20270102.claim',JSON.stringify({id,sha}),{onlyIf:{etagDoesNotMatch:'*'}});
 if(!claim)return 'ALREADY_CLAIMED';
 await renew(stores,'https://github.com/vyndivybes/vaos/actions/runs/'+id);
 return 'VERIFIED';
}
