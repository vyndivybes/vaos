import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProviderControlPlane} from '../../platform/execution/provider-control-plane.mjs';
import {createProviderQualificationEngine} from '../../platform/execution/provider-qualification-engine.mjs';
import {createAutomationFabricSupabaseStores} from '../../platform/persistence/automation-fabric-supabase-stores.mjs';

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
async function github(path){
 const r=await fetch('https://api.github.com/repos/vyndivybes/vaos/actions/'+path,
 {headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN},redirect:'error'});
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
 }
}
async function renew(stores,approval){
 const manifest=JSON.parse(readFileSync('integrations/windmill/provider-manifest.json'));
 const store=stores.providerState;
 const before=await store.load(providerId);
 assert.equal(before.activation.authorized,false);
 assert.deepEqual(before.qualificationScope,{l5Qualified:false,scriptPaths:['f/vaos/qualification_ping'],
  automaticRetry:false,maxConcurrentRuns:1,businessWritesAllowed:false,fullEmployeeExecutionQualified:false});
 assert.equal(before.qualification.validUntil,'2026-12-22T21:02:09.074Z');
 assert.equal(before.qualification.state,'qualified');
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
   console.log('Verified scoped renewal',write.qualification.validUntil);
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

const env=process.env;
const mode=process.argv[2];
const workflow='.github/workflows/windmill-renew-20270102.yml';
if(mode==='--verify'){
 assert.equal(env.GITHUB_REPOSITORY,'vyndivybes/vaos');
 assert.equal(env.GITHUB_REF,'refs/heads/main');
 assert.equal(env.GITHUB_EVENT_NAME,'workflow_dispatch');
 assert.equal(env.GITHUB_ACTOR,'vyndivybes');
 assert.equal(env.CONFIRM,'RENEW_PING_ONLY_365');
 await verify();
 console.log('Reviewed three live evidence runs. No database access.');
}else{
 assert.equal(mode,'--apply');
 const id=process.argv[3];
 assert.match(id||'',/^\d+$/);
 const approval=await github('runs/'+id);
 assert.equal(approval.path,workflow);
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
 assert.ok(env.VAOS_DB_RPC_SECRET,'Authorized VAOS operator environment required');
 const stores=createAutomationFabricSupabaseStores({
  url:'https://jjzycduoujbmiegqfiud.supabase.co',serverSecret:env.VAOS_DB_RPC_SECRET,
  fetchImpl:(url,options)=>fetch(url,{...options,redirect:'error'})
 });
 await renew(stores,'https://github.com/vyndivybes/vaos/actions/runs/'+id);
}
