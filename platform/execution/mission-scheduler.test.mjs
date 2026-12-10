import { CRONS, planScheduledRoutes } from '../../apps/web/lib/scheduled-routing.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { runScheduledMissionSweep, runDailyWorkforceMission, STARTUP_DEPARTMENT_JOBS, runDailyQaRecovery } from './mission-scheduler.mjs';
import { buildMissionPlan, VAOS_WORKFORCE_AGENT_IDS } from '../runtime/vaos-eight-operating-model.mjs';

test('scheduler discovers bounded active missions and runs maker then independent reviewer', async () => {
  const steps = [];
  const service = {
    async listRunnableMissions(input) { steps.push(['list', input.limit]); return { missionIds: ['m-1', 'm-2'] }; },
    async dispatchMission(id, options) { steps.push(['dispatch', id, options.maxAssignments]); return { count: 0 }; },
  };
  const result = await runScheduledMissionSweep({
    service,
    maxMissions: 2,
    maxHandoffs: 3,
    createConsumer: () => ({
      async consume(id, opts) { steps.push(['consume', id, opts.maxHandoffs]); return { submitted: 1, unsupported: 0, returned: 0 }; },
      async review(id, opts) { steps.push(['review', id, opts.maxHandoffs]); return { verified: 1, returned: 0 }; },
    }),
  });
  assert.equal(result.processed, 2);
  assert.equal(result.verified, 2);
  assert.equal(result.returned, 0);
  assert.deepEqual(steps.slice(0,4), [
    ['list', 2], ['consume', 'm-1', 3], ['review', 'm-1', 3], ['dispatch', 'm-1', 3],
  ]);
});

test('one mission failure does not abort other missions or suppress its error', async () => {
  const service = {
    async listRunnableMissions() { return { missionIds: ['m-1', 'm-2'] }; },
    async dispatchMission() { return { count: 0 }; },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume(id) { if (id === 'm-1') throw new Error('FAIL_CLOSED'); return { submitted: 1 }; },
      async review() { return { verified: 0, returned: 0 }; },
    }),
  });
  assert.equal(result.processed, 1);
  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0].missionId, 'm-1');
  assert.equal(result.failures[0].code, 'MISSION_SWEEP_RECONCILIATION_REQUIRED');
});

test('scheduler rejects unsupported mission discovery payload and unbounded requests', async () => {
  const service = { async listRunnableMissions() { return { missionIds: ['m-1', 'm-1'] }; }, async dispatchMission() { return { count: 0 }; } };
  await assert.rejects(runScheduledMissionSweep({ service }), /MISSION_QUEUE_DUPLICATE/);
  await assert.rejects(runScheduledMissionSweep({ service, maxMissions: 500 }), /MISSION_SWEEP_LIMIT_INVALID/);
});


test('Cloudflare schedules bounded worker execution without exposing a public runner route', async () => {
  const { readFile } = await import('node:fs/promises');
  const wrangler = JSON.parse(await readFile(new URL('../../wrangler.jsonc', import.meta.url), 'utf8'));
  assert.deepEqual(wrangler.triggers.crons,[CRONS.a01,CRONS.health]);
  assert.deepEqual(planScheduledRoutes({cron:CRONS.health,scheduledTime:Date.UTC(2026,11,10,0,0)}),[CRONS.health,CRONS.hourly]);
  for(const minute of [7,22,37,52])assert.deepEqual(planScheduledRoutes({cron:CRONS.a01,scheduledTime:Date.UTC(2026,11,10,0,minute)}),[CRONS.a01]);
  const worker = await readFile(new URL('../../apps/web/cloudflare-worker.mjs', import.meta.url), 'utf8');
  assert.match(worker, /async scheduled\(/);
  assert.match(worker, /runScheduledMissionSweep/);
  assert.match(worker,/maxMissions:\s*2,\s*maxHandoffs:\s*2/,'two independent missions and handoffs in bounded hourly sweep');
  assert.match(worker,/runHourlyJarvisWatch/,'watch runs without granting business writes');
  assert.doesNotMatch(worker, /'\/api\/run-agent'/);
});


test('scheduler prepares a fully verified mission for human closure without marking it complete', async () => {
  const events = [];
  const service = {
    async listRunnableMissions() { return { missionIds: ['mission-001'] }; },
    async dispatchMission() { events.push('dispatch'); return { count: 0 }; },
    async snapshot() { events.push('snapshot'); return { mission: { id:'mission-001',status: 'ACTIVE' }, metrics: { readyForClosure: true } }; },
    async prepareMissionClosure(id) { events.push('prepare:' + id); return { outcome: 'PREPARED', missionId:id,status: 'READY_FOR_CLOSURE',requiresHumanApproval:true }; },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume() { return { submitted: 1 }; },
      async review() { return { verified: 1 }; },
    }),
  });
  assert.deepEqual(events, ['dispatch', 'snapshot', 'prepare:mission-001']);
  assert.equal(result.preparedForClosure, 1);
});

test('scheduler does not prepare a mission with incomplete verification', async () => {
  let prepared = 0;
  const service = {
    async listRunnableMissions() { return { missionIds: ['mission-002'] }; },
    async dispatchMission() { return { count: 0 }; },
    async snapshot() { return { mission: { id:'mission-002',status: 'ACTIVE' }, metrics: { readyForClosure: false } }; },
    async prepareMissionClosure() { prepared++; },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume() { return { submitted: 0 }; },
      async review() { return { verified: 0 }; },
    }),
  });
  assert.equal(result.preparedForClosure, 0);
  assert.equal(prepared, 0);
});

test('manual RUN_SAFE completion is recovered by scheduled closure preparation without resubmitting work', async () => {
  const events = [];
  const service = {
    async listRunnableMissions() { return { missionIds: ['risk-qual'] }; },
    async dispatchMission() { events.push('dispatch'); return { outcome: 'NO_READY_WORK', count: 0 }; },
    async snapshot() {
      events.push('snapshot');
      return { mission: { id:'risk-qual',status: 'ACTIVE' }, metrics: { readyForClosure: true } };
    },
    async prepareMissionClosure(missionId) {
      events.push('prepare:' + missionId);
      return { outcome: 'PREPARED', missionId,status: 'READY_FOR_CLOSURE',requiresHumanApproval:true };
    },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume() { events.push('consume'); return { submitted: 0, unsupported: 0 }; },
      async review() { events.push('review'); return { verified: 0, returned: 0 }; },
    }),
  });
  assert.deepEqual(events, ['consume','review','dispatch','snapshot','prepare:risk-qual']);
  assert.equal(result.processed, 1);
  assert.equal(result.preparedForClosure, 1);
  assert.equal(result.submitted, 0);
  assert.equal(result.verified, 0);
});

test('P1B6 governed correction stops review and dispatch for that mission while independent work continues',async()=>{
 const calls=[];
 const result=await runScheduledMissionSweep({
  service:{async listRunnableMissions(){return {missionIds:['m-1','m-2']};},
   async dispatchMission(id){calls.push('dispatch:'+id);return {count:0};}},
  createConsumer:()=>({
   async consume(id){calls.push('consume:'+id);return {submitted:0,returned:id==='m-1'?1:0};},
   async review(id){calls.push('review:'+id);return {verified:0};}
  })
 });
 assert.deepEqual(calls,['consume:m-1','consume:m-2','review:m-2','dispatch:m-2']);
 assert.equal(result.returned,1);assert.equal(result.failures.length,1);
 assert.equal(result.failures[0].code,'MISSION_CORRECTION_REQUIRED');
});
test('P1B6 substituted closure readback or failed receipt never counts prepared closure',async()=>{
 for(const invalid of ['wrong-mission','unconfirmed']){
  let prepares=0;
  const result=await runScheduledMissionSweep({
   service:{async listRunnableMissions(){return {missionIds:['m-1']};},
    async dispatchMission(){return {count:0};},
    async snapshot(){return {mission:{id:invalid==='wrong-mission'?'m-2':'m-1',status:'ACTIVE'},metrics:{readyForClosure:true}};},
    async prepareMissionClosure(){prepares++;return {outcome:'UNKNOWN'};}},
   createConsumer:()=>({async consume(){return {submitted:0};},async review(){return {verified:0};}})
  });
  assert.equal(result.preparedForClosure,0);assert.equal(result.failures.length,1);
  assert.equal(prepares,invalid==='wrong-mission'?0:1);
 }
});

const dailyTime=Date.parse('2026-12-01T19:07:00.000Z');
function dailyFixture(status='PLANNED',change=x=>x){
 const calls=[];
 const service={
  async planMission(input){calls.push(['plan',input.missionId]);const plan=buildMissionPlan(input);
   return change({outcome:'CREATED',mission:{...plan,status},workPackages:plan.workPackages.map(w=>({...w,status:status==='READY_FOR_CLOSURE'?'COMPLETED':'PLANNED'}))});},
  async dispatchMission(id,opts){calls.push(['dispatch',id,opts.maxAssignments]);return {missionId:id,count:1};},
  async snapshot(id){return {mission:{id,status:'ACTIVE'}};},
  async listRunnableMissions(){return {missionIds:['another-mission','VAOS-DAILY-WORKFORCE-2026-12-02']};}
 };
 return {calls,service};
}
test('daily workforce creates one stable India-day mission for fifteen qualified departmental roles; orchestrator dispatches',async()=>{
 const {service,calls}=dailyFixture();
 const out=await runDailyWorkforceMission({control:'daily-readonly-v1',service,readDepartment:()=>{},scheduledTime:dailyTime});
 assert.equal(out.status,'DISPATCHED');assert.equal(out.missionId,'VAOS-DAILY-WORKFORCE-2026-12-02');
 assert.equal(out.plannedDepartments,15);assert.equal(out.productionWriteAuthorized,false);assert.equal(out.aiModelInvocations,0);
 const plan=buildMissionPlan({missionId:out.missionId,objective:'daily',requestedJobs:STARTUP_DEPARTMENT_JOBS});
 assert.deepEqual(plan.workPackages.map(w=>w.ownerAgentId).sort(),VAOS_WORKFORCE_AGENT_IDS.filter(x=>x!=='orchestrator').sort());
 assert.deepEqual(calls,[['plan',out.missionId],['dispatch',out.missionId,1]]);
});
test('daily workforce replay uses bounded same-day maker/checker sweep, never another mission',async()=>{
 const {service,calls}=dailyFixture('ACTIVE');
 const out=await runDailyWorkforceMission({control:'daily-readonly-v1',service,readDepartment:()=>{},scheduledTime:dailyTime,
  runSweep:async input=>{
    assert.deepEqual(await input.service.listRunnableMissions(),{missionIds:['VAOS-DAILY-WORKFORCE-2026-12-02']});
    assert.equal(input.maxMissions,1);assert.equal(input.maxHandoffs,1);
    return {failures:[],submitted:1,verified:1};
  }});
 assert.equal(out.status,'PROGRESSED');assert.equal(out.verified,1);assert.equal(calls.length,1);
});
test('daily workforce cannot dispatch a tampered plan, a disabled schedule, or a terminal mission',async()=>{
 const bad=dailyFixture('PLANNED',r=>({...r,workPackages:r.workPackages.map((w,i)=>i===0?{...w,humanApprovalRequired:true}:w)}));
 await assert.rejects(runDailyWorkforceMission({control:'daily-readonly-v1',service:bad.service,readDepartment:()=>{},scheduledTime:dailyTime}),/DAILY_WORKFORCE_PLAN_RECEIPT_INVALID/);
 assert.equal(bad.calls.length,1);
 assert.equal((await runDailyWorkforceMission({control:'off'})).status,'DISABLED');
 const done=dailyFixture('READY_FOR_CLOSURE');
 const out=await runDailyWorkforceMission({control:'daily-readonly-v1',service:done.service,readDepartment:()=>{},scheduledTime:dailyTime});
 assert.equal(out.status,'OBSERVATIONS_COMPLETE');assert.equal(out.completedDepartments,15);assert.equal(done.calls.length,1);
});

test('daily workforce never bypasses durable runnable-mission admission',async()=>{
 const {service}=dailyFixture('ACTIVE');service.listRunnableMissions=async()=>({missionIds:['another-mission']});
 const out=await runDailyWorkforceMission({control:'daily-readonly-v1',service,readDepartment:()=>{},scheduledTime:dailyTime,
  runSweep:async input=>{assert.deepEqual(await input.service.listRunnableMissions(),{missionIds:[]});return {failures:[],submitted:0,verified:0};}});
 assert.equal(out.status,'NO_NEW_VERIFIED_WORK');
});


test('daily scheduler verifies submitted audit before consuming another package',async()=>{
 const id='VAOS-DAILY-WORKFORCE-2026-12-05';let reads=0,consumes=0,reviews=0;
 const service={listRunnableMissions:async()=>({missionIds:[id]}),dispatchMission:async()=>({count:0}),snapshot:async()=>{reads++;return {mission:{id,status:'ACTIVE'},handoffs:[{status:'SUBMITTED'}],workPackages:[]}}};
 const result=await runScheduledMissionSweep({service,maxHandoffs:2,createConsumer:()=>({consume:async()=>{consumes++;return {submitted:1}},review:async(_id,o)=>{assert.equal(o.maxHandoffs,1);reviews++;return {verified:1}}})});
 assert.equal(consumes,0);assert.equal(reviews,1);assert.equal(result.verified,1);assert.equal(result.failures.length,0);assert.ok(reads>=2);
});
function qaRecoveryFixture(date='2026-12-03',mutate=()=>{}){
 const missionId='VAOS-DAILY-WORKFORCE-'+date;
 const recovery=['PRODUCTION.OBSERVE_WIP','INVENTORY.OBSERVE_STOCK','PROCUREMENT.OBSERVE_SHORTAGE','PROJECT.TRACK_DEPENDENCY','KNOWLEDGE.DETECT_GAP'];
 const plan=buildMissionPlan({missionId,objective:'Daily governed departmental observations and evidence review for '+date,requestedJobs:[...recovery,...STARTUP_DEPARTMENT_JOBS.filter(j=>!recovery.includes(j))]});
 const workPackages=plan.workPackages.map(w=>({...w,status:w.actionType==='QA.AUDIT_EVIDENCE'?'BLOCKED':'PLANNED'}));
 const wp=workPackages.find(w=>w.actionType==='QA.AUDIT_EVIDENCE');
 const handoff={id:'h-qa',mission_id:missionId,work_package_id:wp.id,to_agent_id:'qa',from_agent_id:'orchestrator',requested_job:'QA.AUDIT_EVIDENCE',status:'RETURNED',version:4};
 const snapshot={mission:{...plan,status:'ACTIVE'},workPackages,handoffs:[handoff],handoffEvents:[{id:1,handoff_id:'h-qa',outcome:'REJECT_VERIFICATION',from_status:'SUBMITTED',to_status:'RETURNED',by_agent_id:'knowledge',reason:'Recorded evidence absent, invalid, or inconsistent with current authoritative mission state'}]};
 mutate(snapshot);const calls=[];
 const service={snapshot:async id=>{if(id!==missionId)throw Error('missing');return snapshot},transitionHandoff:async x=>{calls.push(x);return {handoff:{id:x.handoffId,status:'PENDING',version:x.expectedVersion+1}}}};
 return {service,calls};
}
test('hourly recovery resubmits only the exact existing QA audit once without marking evidence verified',async()=>{
 const {service,calls}=qaRecoveryFixture();
 const r=await runDailyQaRecovery({control:'daily-readonly-v1',service,scheduledTime:Date.parse('2026-12-05T13:00:00Z')});
 assert.equal(r.status,'RESUBMITTED');assert.equal(r.missionId,'VAOS-DAILY-WORKFORCE-2026-12-03');assert.equal(r.productionWriteAuthorized,false);assert.equal(calls.length,1);assert.equal(calls[0].outcome,'RESUBMIT');assert.equal(calls[0].byAgentId,'qa');assert.equal(calls[0].expectedVersion,4);assert.deepEqual(calls[0].evidenceRefs,[]);
});
test('QA recovery refuses prior retry, wrong reviewer, changed plan, extra blockers and held mission',async()=>{
 for(const mutate of [s=>s.handoffEvents.push({id:0,handoff_id:'h-qa',outcome:'RESUBMIT'}),s=>s.handoffEvents[0].by_agent_id='qa',s=>s.workPackages[0].humanApprovalRequired=true,s=>s.workPackages[0].status='BLOCKED',s=>s.mission.status='HOLD']){
  const {service,calls}=qaRecoveryFixture('2026-12-03',mutate);
  const r=await runDailyQaRecovery({control:'daily-readonly-v1',service,scheduledTime:Date.parse('2026-12-05T13:00:00Z')});
  assert.notEqual(r.status,'RESUBMITTED');assert.equal(calls.length,0);
 }
});

test('named QA incidents do not age out while ordinary recovery remains bounded',async()=>{
 const {dailyQaRecoveryDates}=await import('./mission-scheduler.mjs');
 const start=Date.parse('2026-12-10T00:00:00Z');
 const dates=Array.from({length:3},(_,i)=>dailyQaRecoveryDates(start+i*3600000));
 assert.deepEqual(new Set(dates.map(x=>x[0])),new Set(['2026-12-03','2026-12-04','2026-12-05']));
 for(const d of dates){assert.equal(d.length,4);assert.equal(new Set(d).size,4);assert.deepEqual(d.slice(1),['2026-12-08','2026-12-09','2026-12-10']);}
 assert.deepEqual(dailyQaRecoveryDates(Date.parse('2026-12-05T13:00:00Z')),['2026-12-03','2026-12-04','2026-12-05']);
 assert.deepEqual(dailyQaRecoveryDates(Infinity),[]);
 const fixture=qaRecoveryFixture(dates[0][0]);
 const result=await runDailyQaRecovery({control:'daily-readonly-v1',service:fixture.service,scheduledTime:start});
 assert.equal(result.status,'RESUBMITTED');assert.equal(fixture.calls.length,1);assert.equal(fixture.calls[0].expectedVersion,4);
});
