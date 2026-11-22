import test from 'node:test';
import assert from 'node:assert/strict';
import {runWindmillProviderHealth, WINDMILL_HEALTH_CANARY_JOB_ID}
  from './windmill-production-health.mjs';
const t=new Date('2026-11-22T21:20:00.000Z');
function fixture(){
 const saved=[];
 const state={providerId:'windmill',enabled:false,
   capabilityEnabled:{'code.execute':false},
   qualification:{state:'qualified',validUntil:'2026-12-22T21:02:09.074Z',
     qualifiedCapabilities:['code.execute'],evidenceRefs:['approved']},
   health:null};
 const providerStore={load:async()=>state,save:async value=>{saved.push(value);return value}};
 const env={VAOS_WINDMILL_HEALTH_CONTROL:'founder-windmill-health-v1',
   WINDMILL_SCOPED_ENABLED:'owner-approved-20261010',WINDMILL_KILL_SWITCH:'false',
   WINDMILL_ADMISSION_ENABLED:'true',WINDMILL_DISPATCH_TOKEN:'dispatcher-secret-test',
   WINDMILL_VERIFY_TOKEN:'separate-readonly-secret-test',
   WINDMILL_BASE_URL:'https://app.windmill.dev',WINDMILL_WORKSPACE:'vaos',
   WINDMILL_ADMISSION:{getByName:()=>({status:async()=>({
     schemaVersion:'vaos.windmill.durable-admission.v1',
     maxConcurrentRuns:1,queuedRuns:0,productionActivation:false,active:null,
   })})}};
 const get=async(url,init)=>{
   assert.equal(init.method,'GET');
   assert.equal(url,'https://app.windmill.dev/api/w/vaos/jobs_u/get/'+WINDMILL_HEALTH_CANARY_JOB_ID);
   return Response.json({id:WINDMILL_HEALTH_CANARY_JOB_ID,
     script_path:'f/vaos/qualification_ping',success:true});
 };
 return{env,providerStore,saved,get};
}
test('live Cloudflare-origin signed Windmill job GET and DO admission alone record healthy',async()=>{
 const x=fixture();
 const r=await runWindmillProviderHealth({
   env:x.env,providerStore:x.providerStore,fetchImpl:x.get,now:()=>t,
   scheduledTime:t.getTime()});
 assert.equal(r.status,'HEALTHY_RECORDED');
 assert.equal(x.saved.length,1);
 assert.equal(x.saved[0].enabled,false);
 assert.equal(x.saved[0].capabilityEnabled['code.execute'],false);
 assert.equal(x.saved[0].health.status,'healthy');
 assert.match(x.saved[0].health.evidenceRef,/cloudflare:vaos:windmill/);
});
test('invalid status, token separation or provider output never marks Windmill healthy',async()=>{
 for(const change of [
    f=>f.env.WINDMILL_KILL_SWITCH='true',
    f=>f.env.WINDMILL_VERIFY_TOKEN=f.env.WINDMILL_DISPATCH_TOKEN,
    f=>f.env.WINDMILL_ADMISSION.getByName=()=>({status:async()=>({
      schemaVersion:'vaos.windmill.durable-admission.v1',
      maxConcurrentRuns:1,queuedRuns:1,productionActivation:false,active:null})}),
    f=>f.get=async()=>Response.json({id:WINDMILL_HEALTH_CANARY_JOB_ID,
      script_path:'f/vaos/unapproved',success:true}),
 ]){
   const x=fixture();change(x);
   const r=await runWindmillProviderHealth({env:x.env,providerStore:x.providerStore,
     fetchImpl:x.get,now:()=>t,scheduledTime:t.getTime()});
   assert.equal(r.status,'HOLD');
   assert.equal(x.saved.length,0);
 }
});
