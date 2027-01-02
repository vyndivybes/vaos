import {checkRenewal} from './windmill-renewal-20270102.mjs';
const digests=new Map([[18442846108,"sha256:9c6409a45b253fef5d6df93d493ea0b92118ddaa5a693c736e49659981c1fecd"],[18442327154,"sha256:026a6d8927316628c0d93c48c7387ffd7a1449b1c805cfd4bee9fa9b9cdda4c2"],[18442362187,"sha256:ffa5b03123002818dc01c7b481405433590089e2455f6424f55322e11583213e"]]);
import {test} from 'node:test';
const fixture={
  "state": {
    "providerId": "windmill",
    "enabled": true,
    "capabilityEnabled": {
      "code.execute": true
    },
    "activation": {
      "authorized": false
    },
    "qualificationScope": {
      "l5Qualified": false,
      "scriptPaths": [
        "f/vaos/qualification_ping"
      ],
      "automaticRetry": false,
      "maxConcurrentRuns": 1,
      "businessWritesAllowed": false,
      "fullEmployeeExecutionQualified": false
    },
    "qualification": {
      "scope": "f/vaos/qualification_ping",
      "state": "qualified",
      "validUntil": "2026-12-22T21:02:09.074Z",
      "releaseGate": "FRESH_CLOUDFLARE_ORIGIN_ADMISSION_AND_HEALTH_REQUIRED",
      "evidenceRefs": [
        "test:fixture"
      ],
      "qualifiedCapabilities": [
        "code.execute"
      ],
      "restrictedCapabilities": []
    }
  },
  "rows": [
    {
      "stage": "ephemeral-live",
      "checkId": "synthetic-ping-and-job-readback",
      "evidenceClass": "live"
    },
    {
      "stage": "staging",
      "checkId": "independent-seven-gate-assessment",
      "evidenceClass": "live"
    },
    {
      "stage": "staging",
      "checkId": "cloudflare-distinct-scoped-credentials",
      "evidenceClass": "live"
    },
    {
      "stage": "contract",
      "checkId": "adapter-and-security-suite",
      "evidenceClass": "automated"
    },
    {
      "stage": "ephemeral-live",
      "checkId": "credential-isolation",
      "evidenceClass": "live"
    },
    {
      "stage": "staging",
      "checkId": "durable-singleton-admission",
      "evidenceClass": "live"
    },
    {
      "stage": "staging",
      "checkId": "cancellation-and-restart-recovery",
      "evidenceClass": "live"
    },
    {
      "stage": "staging",
      "checkId": "kill-switch",
      "evidenceClass": "live"
    },
    {
      "stage": "production",
      "checkId": "rollback-drill",
      "evidenceClass": "live"
    },
    {
      "stage": "production",
      "checkId": "owner-qualification-approval",
      "evidenceClass": "manual"
    },
    {
      "stage": "production",
      "checkId": "owner-qualification-approval",
      "evidenceClass": "manual"
    },
    {
      "stage": "ephemeral-live",
      "checkId": "current-credential-read-isolation",
      "evidenceClass": "live"
    },
    {
      "stage": "ephemeral-live",
      "checkId": "current-synthetic-ping-and-readback",
      "evidenceClass": "live"
    },
    {
      "stage": "production",
      "checkId": "current-independent-get-verification",
      "evidenceClass": "live"
    },
    {
      "stage": "production",
      "checkId": "owner-scoped-renewal-20261123",
      "evidenceClass": "manual"
    }
  ]
};
fixture.rows=fixture.rows.map(row=>({...row,providerId:'windmill',capability:'code.execute',outcome:'pass',evidenceRefs:['test:fixture'],authorityRef:'test:fixture',recordedAt:'2026-11-22T21:02:09.074Z'}));
import assert from 'node:assert/strict';
const runs=[
 ['current-synthetic-ping-and-readback',53240777830,18442846108,'windmill-synthetic-live-qualification','one-synthetic-job'],
 ['current-independent-get-verification',53240885375,18442327154,'windmill-independent-operational-qualification','independent-readback'],
 ['current-credential-read-isolation',53241039836,18442362187,'windmill-infisical-credential-preflight','credential-read-only']
];


for(const mode of ['ok','denied','skipped','expired','wrongActor','wrongBranch','tamper','missingPing','busy','stale','wrongSha','activeProduction','scopeChange']){
 test(mode,async()=>{
 const db=structuredClone(fixture);let saves=0;
 const fetchImpl=async(url,opt)=>{
 let body;
 if(url.startsWith('https://app.windmill.dev/')){
 assert.equal(opt.method,'GET');
 return Response.json({id:'01a2d465-9dd1-04e5-f1f1-62f8b5fd8437',script_path:'f/vaos/qualification_ping',success:mode!=='missingPing'});
 }else if(url.includes('github.com/')){
 let [kind,id,suffix]=url.split('/actions/')[1].split('/');
 const run=runs.find(x=>x[1]==id||x[2]==id);
 body=kind==='artifacts'?{workflow_run:{id:run[1]},expired:mode==='expired',digest:mode==='tamper'?'bad':digests.get(+id)}:suffix?{jobs:[{name:run?.[4]||'verify-renewal',conclusion:mode==='skipped'?'skipped':'success',steps:[{name:'Verify renewal evidence',conclusion:'success'}]}]}:{created_at:new Date(Date.now()-(mode==="stale"?100000000:100)).toISOString(),head_repository:{full_name:'vyndivybes/vaos'},actor:{login:mode==='wrongActor'?'other':'vyndivybes'},path:'.github/workflows/'+(run?.[3]||'windmill-renew-20270102')+'.yml',head_branch:mode==='wrongBranch'?'other':'main',event:'workflow_dispatch',run_attempt:1,conclusion:'success',head_sha:'e39b426b80eefd6fb74b49feac62761ebd1a3936'};
 }else{
 if(mode==='denied')return new Response('',{status:401});
 const {operation,payload}=JSON.parse(opt.body);
 switch(operation){
 case 'providerStateGet':body=db.state;break;
 case 'qualificationEvidenceList':body=db.rows;break;
 case 'qualificationEvidenceAppend':db.rows.push(payload.record);body={outcome:'APPENDED',record:payload.record};break;
 case 'providerStatePut':saves++;db.state=payload.state;body={outcome:'SAVED',state:db.state};break;
 default:throw Error(operation);
 }}
 return Response.json(body);
 };
 let claimed=false;
 const env={SUPABASE_URL:'https://jjzycduoujbmiegqfiud.supabase.co',VAOS_FEDERATED_GITHUB_TOKEN:'test',VAOS_DB_RPC_SECRET:'test',
 WINDMILL_DISPATCH_TOKEN:'dispatch',WINDMILL_VERIFY_TOKEN:'mockVerify',WINDMILL_KILL_SWITCH:'false',WINDMILL_ADMISSION_ENABLED:'true',
 WINDMILL_SCOPED_ENABLED:'owner-approved-20261010',WINDMILL_BASE_URL:'https://app.windmill.dev',WINDMILL_WORKSPACE:'vaos',
 WINDMILL_ADMISSION:{getByName:()=>({status:async()=>({schemaVersion:'vaos.windmill.durable-admission.v1',maxConcurrentRuns:1,queuedRuns:mode==='busy'?1:0,active:null,productionActivation:false})})},
 VAOS_ARTIFACTS:{put:async()=>claimed?null:(claimed=true)}};
 if(mode==='scopeChange')db.state.qualificationScope.businessWritesAllowed=true;
 if(mode==='activeProduction')db.state.activation.authorized=true;
 const go=()=>checkRenewal(env,{fetchImpl,id:'123456789',sha:mode==='wrongSha'?'f'.repeat(40):'e39b426b80eefd6fb74b49feac62761ebd1a3936'});
 if(mode==='ok'){assert.equal(await go(),'VERIFIED');assert.equal(await go(),'ALREADY_CLAIMED');assert.equal(db.state.activation.authorized,false);assert.equal(db.state.qualificationScope.businessWritesAllowed,false);}else await assert.rejects(go);
 assert.equal(saves,mode==='ok'?1:0);});
}

