import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, SESSION_COOKIE } from '../lib/auth.mjs';
import { createMissionsHandler, planFounderInstruction } from './missions.mjs';
import { routeJob, buildMissionPlan } from '../../../platform/runtime/vaos-eight-operating-model.mjs';
import { DEFAULT_API_HANDLERS } from '../cloudflare-worker.mjs';

function response() {
  const result = { code: 200, headers: {}, body: null };
  const res = {
    setHeader(name, value) { result.headers[name] = value; return res; },
    status(code) { result.code = code; return res; },
    json(body) { result.body = body; return res; },
  };
  return { res, result };
}

function req(method, { body, url = 'https://vaos.example/api/missions', authenticated = true, email = 'shyamsundhar1982@gmail.com', origin = 'https://vaos.example' } = {}) {
  return {
    method,
    url,
    body,
    headers: {
      cookie: authenticated ? `${SESSION_COOKIE}=${createSessionToken(email)}` : '',
      origin,
      'content-type': 'application/json',
    },
    env: { VAOS_FOUNDER_INBOX_CONTROL: 'record-only-v1' },
  };
}

function fixture() {
  const calls = [];
  const service = {
    async planMission(input) {
      calls.push(['plan', input]);
      return { outcome: 'CREATED', mission: { id: input.missionId } };
    },
    async dispatchMission(missionId, opts) {
      calls.push(['dispatch', missionId, opts]);
      return { outcome: 'DISPATCHED', count: 2 };
    },
    async snapshot(id) {
      calls.push(['snapshot', id]);
      return { mission: { id }, workPackages: [] };
    },
  };
  return { calls, handler: createMissionsHandler({ getService: () => service }) };
}

test('Cloudflare registers the authenticated missions route', () => {
  assert.equal(DEFAULT_API_HANDLERS['/api/missions'], undefined === 1 ? null : DEFAULT_API_HANDLERS['/api/missions']);
  assert.equal(typeof DEFAULT_API_HANDLERS['/api/missions'], 'function');
});

test('GET returns only a validated mission snapshot to an authorized session', async () => {
  const f = fixture();
  const { res, result } = response();
  await f.handler(req('GET', { url: 'https://vaos.example/api/missions?missionId=mission-001' }), res);
  assert.equal(result.code, 200);
  assert.equal(result.body.data.mission.id, 'mission-001');
  assert.deepEqual(f.calls, [['snapshot', 'mission-001']]);
  assert.equal(result.headers['Cache-Control'], 'no-store');
});

test('Academy scope reads one persisted role through the founder boundary', async () => {
  const url='https://vaos.example/api/missions?missionId=mission-001&view=academy-scope&workPackageId=package-001';
  const entry={id:'package-001',mission_id:'mission-001',owner_agent_id:'risk',evidence:'PRIVATE'};
  let packages=[entry], reads=0;
  const handler=createMissionsHandler({getService:()=>({snapshot:async id=>{
    reads++;
    return {mission:{id},workPackages:packages};
  }})});
  for(const [options,code] of [[{authenticated:false},401],[{email:'other@example.com'},401],
    [{url:url+'&role=release'},422],[{url:url+'&workPackageId=package-002'},422]]){
    const r=response();
    await handler(req('GET',{url,...options}),r.res);
    assert.equal(r.result.code,code);
  }
  assert.equal(reads,0);
  const verified=response();
  await handler(req('GET',{url}),verified.res);
  assert.deepEqual(verified.result.body,{data:{status:'VERIFIED',verifiedRoles:['risk'],actionAuthorized:false}});
  for(const invalid of [[],[entry,{...entry,owner_agent_id:'release'}],[{...entry,mission_id:'other'}],
    [{...entry,owner_agent_id:'unknown'}]]){
    packages=invalid;
    const r=response();
    await handler(req('GET',{url}),r.res);
    assert.deepEqual(r.result.body,{data:{status:'HOLD_SCOPE_UNVERIFIED',verifiedRoles:[],actionAuthorized:false}});
  }
});

test('mission creation validates its catalog jobs, rejects extra spoofed actor fields, and uses orchestrator', async () => {
  const f = fixture();
  const { res, result } = response();
  await f.handler(req('POST', {
    body: {
      operation: 'PLAN',
      missionId: 'mission-001',
      objective: 'Assess engineering change readiness',
      requestedJobs: ['ENGINEERING.ASSESS_CHANGE', 'RELEASE.ASSESS_GATE'],
      createdByAgentId: 'security',
    },
  }), res);
  assert.equal(result.code, 422);
  assert.deepEqual(f.calls, []);

  const r = response();
  await f.handler(req('POST', { body: {
    operation: 'PLAN',
    missionId: 'mission-001',
    objective: 'Assess engineering change readiness',
    requestedJobs: ['ENGINEERING.ASSESS_CHANGE', 'RELEASE.ASSESS_GATE'],
  } }), r.res);
  assert.equal(r.result.code, 201);
  assert.equal(f.calls[0][1].missionId, 'mission-001');
  assert.deepEqual(f.calls[0][1].requestedJobs, ['ENGINEERING.ASSESS_CHANGE', 'RELEASE.ASSESS_GATE']);
});

test('dispatch is operator-controlled and limited to bounded batches', async () => {
  const f = fixture();
  const r = response();
  await f.handler(req('POST', { body: { operation: 'DISPATCH', missionId: 'mission-001', maxAssignments: 4 } }), r.res);
  assert.equal(r.result.code, 200);
  assert.deepEqual(f.calls, [['dispatch', 'mission-001', { maxAssignments: 4 }]]);

  const full = response();
  await f.handler(req('POST', { body: { operation: 'DISPATCH', missionId: 'mission-001', maxAssignments: 16 } }), full.res);
  assert.equal(full.result.code, 200);
  assert.deepEqual(f.calls[1], ['dispatch', 'mission-001', { maxAssignments: 16 }]);

  const invalid = response();
  await f.handler(req('POST', { body: { operation: 'DISPATCH', missionId: 'mission-001', maxAssignments: 17 } }), invalid.res);
  assert.equal(invalid.result.code, 422);
  assert.equal(f.calls.length, 2);
});

test('agent impersonation and unknown mission operations are denied', async () => {
  const f = fixture();
  for (const body of [
    { operation: 'TRANSITION', missionId: 'mission-001', byAgentId: 'qa', outcome: 'VERIFY' },
    { operation: 'CLOSE', missionId: 'mission-001' },
    { operation: 'DISPATCH', missionId: 'mission-001', byAgentId: 'release' },
    { operation: 'PLAN', missionId: 'mission-001', objective: 'x', requestedJobs: ['ENGINEERING.BASELINE_CHANGE', 'INVALID.JOB'] },
  ]) {
    const r = response();
    await f.handler(req('POST', { body }), r.res);
    assert.equal(r.result.code, 422);
  }
  assert.equal(f.calls.length, 0);
});

test('unauthenticated mission access is refused before any durable side effect', async () => {
  const f = fixture();
  for (const method of ['GET', 'POST']) {
    const r = response();
    await f.handler(req(method, { authenticated: false, body: { operation: 'DISPATCH', missionId: 'mission-001' } }), r.res);
    assert.equal(r.result.code, 401);
  }
  assert.deepEqual(f.calls, []);
});


test('authenticated RUN_SAFE uses bounded consumer and independent review, without agent impersonation fields', async () => {
  const called = [];
  const handler = createMissionsHandler({
    getService: () => ({async snapshot(){return {mission:{id:'mission-001',status:'ACTIVE'},handoffs:[],workPackages:[]};}}),
    createConsumer: () => ({
      async consume(missionId, options) {
        called.push(['consume', missionId, options.maxHandoffs]);
        return { submitted: 1, unsupported: 0 };
      },
      async review(missionId, options) {
        called.push(['review', missionId, options.maxHandoffs]);
        return { verified: 1, returned: 0 };
      },
    }),
  });
  const yes = response();
  await handler(req('POST', { body: {
    operation: 'RUN_SAFE',
    missionId: 'mission-001',
    maxHandoffs: 2,
  } }), yes.res);
  assert.equal(yes.result.code, 200);
  assert.equal(yes.result.body.data.consumed.submitted, 1);
  assert.deepEqual(called, [
    ['consume', 'mission-001', 1],
    ['review', 'mission-001', 1],
  ]);

  const no = response();
  await handler(req('POST', { body: {
    operation: 'RUN_SAFE', missionId: 'mission-001',
    maxHandoffs: 2, byAgentId: 'security',
  } }), no.res);
  assert.equal(no.result.code, 422);
  assert.equal(called.length, 2);
});


const founder = 'shyamsundhar1982@gmail.com';
const sourceId = '52a8a9bd-3706-4d05-8941-045bfb64c661';
function planReceipt(input,outcome='CREATED'){
 const plan=buildMissionPlan(input);
 return {outcome,mission:{id:plan.id,objective:plan.objective,catalog_version:plan.catalogVersion,created_by_agent_id:plan.createdByAgentId},
  workPackages:structuredClone(plan.workPackages)};
}

test('founder startup instruction routes recorded evidence into all fifteen departmental job families, with Orchestrator coordinating', async () => {
  const instruction = 'Prepare Vāyú Shastr company startup and launch. Coordinate all sixteen employees.';
  const callLog = [];
  let assigned = 0;
  let planned;
  const handler = createMissionsHandler({
    getInboxStore: () => ({
      async list(input) {
        assert.deepEqual(input, { agentId: 'orchestrator', actorEmail: founder });
        return { messages: [{ messageId: sourceId, recipientAgentId: 'orchestrator',
          kind: 'INSTRUCTION', status: 'RECORDED_NOT_ROUTED', instruction }] };
      },
    }),
    getService: () => ({
      async planMission(input) {
        planned = input; callLog.push('PLAN');
        return planReceipt(input);
      },
      async dispatchMission(id, options) {
        assert.equal(id, planned.missionId);
        assert.deepEqual(options, { maxAssignments: 8 });
        callLog.push('DISPATCH');
        const count = Math.min(8, 15 - assigned);
        assigned += count;
        return { outcome: count ? 'DISPATCHED' : 'NO_READY_WORK', count };
      },
      async snapshot(id) {
        assert.equal(id, planned.missionId);
        return { mission: { id, status: 'ACTIVE' },
          workPackages: Array.from({ length: 15 }, (_, i) => ({ id: 'wp-' + i })),
          handoffs: Array.from({ length: assigned }, (_, i) => ({ id: 'h-' + i })) };
      },
    }),
  });
  const result = response();
  await handler(req('POST', { email: founder,
    body: { operation: 'ROUTE_FOUNDER_INSTRUCTION', messageId: sourceId } }), result.res);
  assert.equal(result.result.code, 200);
  assert.equal(result.result.body.data.missionId, 'founder-52a8a9bd37064d058941045bfb64c661');
  assert.equal(result.result.body.data.assignedWorkPackages, 15);
  assert.equal(result.result.body.data.businessEffectsExecuted, false);
  assert.deepEqual(callLog, ['PLAN', 'DISPATCH', 'DISPATCH']);
  const roles = new Set(planned.requestedJobs.map(job => routeJob(job).ownerAgentId));
  assert.equal(planned.requestedJobs.length, 15);
  assert.equal(roles.size, 15);
  assert.equal(roles.has('orchestrator'), false);
  assert.equal(planned.objective, instruction);
  for (const job of planned.requestedJobs) {
    const route = routeJob(job);
    assert.equal(route.humanApprovalRequired, false);
    assert.ok(['ANALYSE', 'PREPARE'].includes(route.executionMode));
  }
});

test('founder mission selection stays read-only and deterministic for targeted requests', () => {
  const mission = planFounderInstruction(sourceId, 'Review supplier procurement and stock availability');
  assert.equal(mission.missionId, 'founder-52a8a9bd37064d058941045bfb64c661');
  assert.ok(mission.requestedJobs.includes('PROCUREMENT.OBSERVE_SHORTAGE'));
  assert.ok(mission.requestedJobs.includes('INVENTORY.OBSERVE_STOCK'));
  assert.ok(mission.requestedJobs.includes('PROJECT.TRACK_DEPENDENCY'));
  assert.ok(!mission.requestedJobs.includes('PROCUREMENT.CREATE_PO'));
  assert.ok(!mission.requestedJobs.includes('INVENTORY.ISSUE_MATERIAL'));
  assert.deepEqual(planFounderInstruction(sourceId, mission.objective), mission);
});

test('founder routing rejects unrecorded instructions, spoofed input and non-founder users before mission creation', async () => {
  const calls = [];
  const handler = createMissionsHandler({
    getInboxStore: () => ({ async list() { calls.push('READ'); return { messages: [] }; } }),
    getService: () => ({ async planMission() { calls.push('PLAN'); } }),
  });
  for (const [options, expected] of [
    [{ email: 'kaaviyam1519@gmail.com', body: { operation: 'ROUTE_FOUNDER_INSTRUCTION', messageId: sourceId } }, 403],
    [{ email: founder, origin: 'https://evil.example', body: { operation: 'ROUTE_FOUNDER_INSTRUCTION', messageId: sourceId } }, 403],
    [{ email: founder, body: { operation: 'ROUTE_FOUNDER_INSTRUCTION', messageId: sourceId, requestedJobs: ['FINANCE.PREPARE_PAYMENT'] } }, 422],
    [{ email: founder, body: { operation: 'ROUTE_FOUNDER_INSTRUCTION', messageId: sourceId } }, 409],
  ]) {
    const r = response();
    await handler(req('POST', options), r.res);
    assert.equal(r.result.code, expected);
  }
  assert.deepEqual(calls, ['READ']);
});

test('replayed founder mission reports persisted assignments without duplicating handoffs', async () => {
  const calls = [];
  const handler = createMissionsHandler({
    getInboxStore: () => ({ async list() {
      return { messages: [{ messageId: sourceId, recipientAgentId: 'orchestrator',
        kind: 'INSTRUCTION', status: 'RECORDED_NOT_ROUTED',
        instruction: 'Review engineering configuration records' }] };
    } }),
    getService: () => ({
      async planMission(input) { calls.push('PLAN'); return planReceipt(input,'REPLAY'); },
      async dispatchMission() { calls.push('DISPATCH'); return { outcome: 'NO_READY_WORK', count: 0 }; },
      async snapshot(id) { return { mission: { id, status: 'ACTIVE' },
        workPackages: [{ id: 'wp-1' }, { id: 'wp-2' }, { id: 'wp-3' }],
        handoffs: [{ id: 'h-1' }, { id: 'h-2' }] }; },
    }),
  });
  const r = response();
  await handler(req('POST', { email: founder,
    body: { operation: 'ROUTE_FOUNDER_INSTRUCTION', messageId: sourceId } }), r.res);
  assert.equal(r.result.code, 200);
  assert.equal(r.result.body.data.assignedWorkPackages, 2);
  assert.equal(r.result.body.data.status, 'PARTIALLY_ASSIGNED');
  assert.deepEqual(calls, ['PLAN', 'DISPATCH']);
});


test('founder may read persisted mission results using the existing mission GET with no writes',async()=>{
 const calls=[];
 const handler=createMissionsHandler({
  getService:()=>({
   async snapshot(id){calls.push(['snapshot',id]);return {mission:{id,status:'ACTIVE'},workPackages:[{id:'wp-1'}],handoffs:[]};},
   async getWorkEvidence(id){calls.push(['evidence',id]);return null;}
  }),
  getFounderResults:async ({snapshot,getWorkEvidence})=>{
   assert.equal(snapshot.mission.id,'mission-001');
   assert.equal(await getWorkEvidence('handoff-version:hand-1:2'),null);
   return {schemaVersion:'VAOS_FOUNDER_MISSION_RESULTS_V1',missionId:'mission-001',
    readOnly:true,actionAuthorized:false,summary:{total:1},jobs:[]};
  },
 });
 const responsePair=response();
 await handler(req('GET',{email:founder,url:'https://vaos.example/api/missions?missionId=mission-001&view=results'}),responsePair.res);
 assert.equal(responsePair.result.code,200);
 assert.equal(responsePair.result.body.data.readOnly,true);
 assert.equal(responsePair.result.body.data.actionAuthorized,false);
 assert.equal(responsePair.result.body.data.snapshot.mission.id,'mission-001');
 assert.deepEqual(calls,[['snapshot','mission-001'],['evidence','handoff-version:hand-1:2']]);
 assert.equal(responsePair.result.headers['Cache-Control'],'no-store');
});
test('saved results are founder-only; unknown query keys and views fail closed',async()=>{
 const f=fixture();
 for(const options of [
  {url:'https://vaos.example/api/missions?missionId=mission-001&view=results',email:'kaaviyam1519@gmail.com',expected:403},
  {url:'https://vaos.example/api/missions?missionId=mission-001&view=results',authenticated:false,expected:401},
  {url:'https://vaos.example/api/missions?missionId=mission-001&view=execute',email:founder,expected:422},
  {url:'https://vaos.example/api/missions?missionId=mission-001&view=results&agentId=finance',email:founder,expected:422},
 ]){
  const x=response();
  await f.handler(req('GET',options),x.res);
  assert.equal(x.result.code,options.expected);
 }
 assert.deepEqual(f.calls,[]);
});
test('evidence read failures are redacted and cannot be presented as completed departments',async()=>{
 const h=createMissionsHandler({
  getService:()=>({async snapshot(id){return {mission:{id},workPackages:[],handoffs:[]};},async getWorkEvidence(){throw Error('private-secret');}}),
  getFounderResults:async ({getWorkEvidence})=>getWorkEvidence('vaos-evidence:missing'),
 });
 const v=response();
 await h(req('GET',{email:founder,url:'https://vaos.example/api/missions?missionId=mission-001&view=results'}),v.res);
 assert.equal(v.result.code,503);
 assert.doesNotMatch(JSON.stringify(v.result.body),/private-secret/);
});


test('Wave 1 Security: unrelated authenticated identities cannot observe or mutate enterprise mission records', async () => {
  const f = fixture();
  const unprivileged = 'kaaviyam1519@gmail.com'; // existing valid signed-in non-founder test identity
  const attempts = [
    ['GET', { url: 'https://vaos.example/api/missions?missionId=mission-001', email: unprivileged }],
    ['POST', { body: { operation: 'PLAN', missionId: 'mission-001',
      objective: 'Prepare read-only source verification',
      requestedJobs: ['SECURITY.ASSESS_ACCESS'] }, email: unprivileged }],
    ['POST', { body: { operation: 'DISPATCH', missionId: 'mission-001', maxAssignments: 1 }, email: unprivileged }],
    ['POST', { body: { operation: 'RUN_SAFE', missionId: 'mission-001', maxHandoffs: 1 }, email: unprivileged }],
  ];
  for (const [method, options] of attempts) {
    const r = response();
    await f.handler(req(method, options), r.res);
    assert.equal(r.result.code, 403, method + ' ' + (options.body?.operation || 'SNAPSHOT'));
  }
  assert.deepEqual(f.calls, [], 'no mission service read, scheduling or durable effects may occur');
});


test('Wave 1 Orchestrator: founder direct mission POST rejects cross-origin requests before any service activity', async () => {
  const f = fixture();
  for (const body of [
    {operation: 'PLAN',missionId: 'mission-001',objective: 'Source-backed safety evaluation',requestedJobs: ['SECURITY.ASSESS_ACCESS']},
    {operation: 'DISPATCH',missionId: 'mission-001',maxAssignments: 1},
    {operation: 'RUN_SAFE',missionId: 'mission-001',maxHandoffs: 1},
  ]) {
    const r = response();
    await f.handler(req('POST',{email: 'shyamsundhar1982@gmail.com',origin: 'https://unexpected.example',body}),r.res);
    assert.equal(r.result.code,403,body.operation);
  }
  assert.deepEqual(f.calls,[], 'cross-origin request must not reach mission service');
});


test('a saved Production report routes one governed WIP handoff and reuses its mission', async () => {
  let plan;
  let assignments = 0;
  const handler = createMissionsHandler({
    getInboxStore: () => ({
      async list({ agentId }) {
        return { messages: agentId === 'production' ? [{
          messageId: sourceId, recipientAgentId: 'production', kind: 'REPORT_REQUEST',
          status: 'RECORDED_NOT_ROUTED', instruction: 'Report on production work in progress.',
        }] : [] };
      },
    }),
    getService: () => ({
      async planMission(input) {
        if (plan) {
          assert.deepEqual(input, plan);
          return planReceipt(input,'REPLAY');
        }
        plan = input;
        assert.deepEqual(plan.requestedJobs, ['PRODUCTION.OBSERVE_WIP']);
        return planReceipt(input);
      },
      async dispatchMission() {
        if (assignments) return { outcome: 'NO_READY_WORK', count: 0 };
        assignments += 1;
        return { outcome: 'DISPATCHED', count: 1 };
      },
      async snapshot(id) {
        return { mission: { id }, workPackages: [{ id: 'wp' }],
          handoffs: [{ id: 'handoff', work_package_id: 'wp' }] };
      },
    }),
  });
  const body = { operation: 'ROUTE_FOUNDER_REPORT', messageId: sourceId, agentId: 'production' };
  for (const [payload, expected] of [
    [{ ...body, agentId: 'finance' }, 409],
    [{ ...body, requestedJobs: ['FINANCE.PREPARE_PAYMENT'] }, 422],
    [body, 200],
    [body, 200],
  ]) {
    const r = response();
    await handler(req('POST', { email: founder, body: payload }), r.res);
    assert.equal(r.result.code, expected);
    if (expected === 200) {
      assert.equal(r.result.body.data.status, 'ASSIGNED');
      assert.equal(r.result.body.data.businessEffectsExecuted, false);
    }
  }
  assert.equal(assignments, 1);
});

test('P1B2 founder routing rejects substituted persisted plan before dispatch',async()=>{
 for(const mutate of [
  receipt=>{receipt.mission.id='other-mission';},
  receipt=>{receipt.mission.objective='changed objective';},
  receipt=>{receipt.workPackages[0].ownerAgentId='finance';},
  receipt=>{receipt.workPackages[0].dependsOn=['unknown-dependency'];},
  receipt=>{receipt.workPackages.push(structuredClone(receipt.workPackages[0]));},
  receipt=>{receipt.workPackages[0].humanApprovalRequired=true;},
 ]){
  let dispatches=0;
  const handler=createMissionsHandler({
   getInboxStore:()=>({async list(){return {messages:[{messageId:sourceId,recipientAgentId:'orchestrator',kind:'INSTRUCTION',status:'RECORDED_NOT_ROUTED',instruction:'Review supplier procurement and stock availability'}]};}}),
   getService:()=>({
    async planMission(input){const receipt=planReceipt(input,'REPLAY');mutate(receipt);return receipt;},
    async dispatchMission(){dispatches++;return {outcome:'NO_READY_WORK',count:0};},
   }),
  });
  const x=response();await handler(req('POST',{body:{operation:'ROUTE_FOUNDER_INSTRUCTION',messageId:sourceId}}),x.res);
  assert.equal(x.result.code,503);assert.equal(dispatches,0);
 }
});
test('P1B2 founder objective is never silently truncated before persisted planning',()=>{
 assert.throws(()=>planFounderInstruction(sourceId,'Review stock '.repeat(45)),/FOUNDER_MISSION_SOURCE_INVALID/);
});
