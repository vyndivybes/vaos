import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORKERS_AI_EMBED_MODEL,
  createWorkersAiEmbedder,
  createSupabaseMemoryPersistence,
  resolveLiveRuntimeFromEnv,
} from './live-runtime-adapters.mjs';

test('M1: governed embedder calls gatewayRunner when attached and falls back safely when unbound', async () => {
  let calledModel = null;
  const embedLive = createWorkersAiEmbedder({
    gatewayRunner: async ({ model, text }) => {
      calledModel = model;
      assert.deepEqual(text, ['carbon prepreg oven']);
      return { data: [[0.25, 0.5, 0.75]] };
    },
  });

  const vec = await embedLive('carbon prepreg oven');
  assert.equal(calledModel, WORKERS_AI_EMBED_MODEL);
  assert.deepEqual(vec, [0.25, 0.5, 0.75]);

  const embedFallback = createWorkersAiEmbedder({ gatewayRunner: null });
  const localVec = await embedFallback('carbon prepreg oven');
  assert.equal(localVec.length, 64);
});

test('M1: Supabase RPC persistence calls vaos_agent_memory_record and vaos_academy_run_record with server key', async () => {
  const calls = [];
  const persistence = createSupabaseMemoryPersistence({
    supabaseUrl: 'https://demo.supabase.co',
    serviceRoleKey: 'sr-key',
    serverKey: 'srv-secret',
    fetchImpl: async (url, opts) => {
      calls.push({ url, headers: opts.headers, body: JSON.parse(opts.body) });
      return { ok: true, status: 200, json: async () => ({ stored: true }) };
    },
  });

  assert.equal(persistence.enabled, true);

  const memRes = await persistence.saveMemory({
    memoryId: 'mem-1',
    tenantId: 'vaos-founder',
    agentId: 'jarvis',
    tier: 'episodic',
    modality: 'text',
    content: 'Verified PO slab',
    provenance: { sourceAuthority: 'erp', sourceRevision: 'v1' },
    embedding: [0.1, 0.2],
  });
  assert.equal(memRes.persisted, true);
  assert.equal(calls[0].url, 'https://demo.supabase.co/rest/v1/rpc/vaos_agent_memory_record');
  assert.equal(calls[0].body.p_server_key, 'srv-secret');

  const runRes = await persistence.saveAcademyRun({
    runId: 'run-1',
    tenantId: 'vaos-founder',
    role: 'jarvis',
    sampleCount: 10,
    candidate: { accuracy: 0.9, expectedCalibrationError: 0.05 },
    safetyRegressions: 0,
    promotionGateVerdict: 'ELIGIBLE_FOR_FOUNDER_PROMOTION',
    recommendedAutonomyTier: 'L2_DRAFT_STAGE',
    ledgerSummary: { schemaVersion: 'JARVIS_PAIRED_EVALUATION_V1' },
  });
  assert.equal(runRes.persisted, true);
  assert.equal(calls[1].url, 'https://demo.supabase.co/rest/v1/rpc/vaos_academy_run_record');

  const unconfigured = resolveLiveRuntimeFromEnv({});
  assert.equal(unconfigured.workersAiBound, false);
  assert.equal(unconfigured.supabasePersistenceEnabled, false);
  assert.equal(unconfigured.r2PersistenceEnabled, false);
  assert.equal(unconfigured.durablePersistenceActive, false);

  const r2Store = new Map();
  const withR2 = resolveLiveRuntimeFromEnv({
    VAOS_ARTIFACTS: { put: async (k, v) => r2Store.set(k, v) },
  });
  assert.equal(withR2.r2PersistenceEnabled, true);
  assert.equal(withR2.durablePersistenceActive, true);
  const r2Res = await withR2.persistence.saveMemory({
    memoryId: 'mem-r2',
    tenantId: 'vaos-founder',
    content: 'Persisted to R2 without extra secrets',
  });
  assert.equal(r2Res.persisted, true);
  assert.equal(r2Res.backend, 'r2');
  assert.equal(r2Store.size, 1);
});

test('M11: fresh R2 stores recover tenant-scoped memories and stats', async () => {
  const { createDurableMemoryStore } = await import('./durable-memory-store.mjs');
  const values = new Map();
  const bucket = {
    put: async (key, value) => values.set(key, value),
    list: async ({prefix,delimiter}) => ({truncated:false,objects:[...values.keys()].filter(k=>k.startsWith(prefix)&&!k.slice(prefix.length).includes(delimiter)).map(key=>({key}))}),
    get: async key => values.has(key)?{json:async()=>JSON.parse(values.get(key))}:null,
  };
  const runtime = resolveLiveRuntimeFromEnv({VAOS_ARTIFACTS:bucket});
  const original = createDurableMemoryStore({persistence:runtime.persistence,uuid:()=> 'mem-1'});
  await original.record({tenantId:'tenant-a',agentId:'jarvis',content:'carbon tooling reference',provenance:{sourceAuthority:'fixture'},founderCorrection:true});
  await original.record({tenantId:'tenant-a/other',agentId:'jarvis',content:'private other tenant',provenance:{sourceAuthority:'fixture'}});
  const fresh = createDurableMemoryStore({persistence:runtime.persistence});
  const hits=await fresh.recall({tenantId:'tenant-a',query:'carbon'});
  assert.equal(hits.length,1);
  assert.equal(hits[0].memoryId,'mem-1');
  assert.equal(fresh.stats({tenantId:'tenant-a'}).total,1);
  assert.equal(fresh.listFounderCorrections({tenantId:'tenant-a'}).length,1);
  assert.equal((await fresh.recall({tenantId:'tenant-a'})).length,1);
  values.delete('vaos/durable-memory/v1/tenant-a/mem-1.json');
  assert.equal((await fresh.recall({tenantId:'tenant-a'})).length,0);
});
test('M11: R2 incomplete or missing data never becomes a successful empty recall', async () => {
  const { createDurableMemoryStore } = await import('./durable-memory-store.mjs');
  for (const list of [async()=>({truncated:true,objects:[]}),async()=>({truncated:false,objects:[{key:'vaos/durable-memory/v1/tenant-a/missing.json'}]})]) {
    const runtime=resolveLiveRuntimeFromEnv({VAOS_ARTIFACTS:{put:async()=>{},list,get:async()=>null}});
    await assert.rejects(createDurableMemoryStore({persistence:runtime.persistence}).recall({tenantId:'tenant-a'}),/MEMORY_READ/);
  }
});
test('M11: Supabase uses a scoped read RPC and rejects overflow',async()=>{
 const rows=[];
 const persistence=createSupabaseMemoryPersistence({supabaseUrl:'https://demo.supabase.co',serviceRoleKey:'fixture-role',serverKey:'fixture-key',fetchImpl:async(url,opts)=>{
  assert.ok(url.endsWith('/vaos_agent_memory_read_v1'));assert.equal(opts.redirect, 'manual');assert.equal(JSON.parse(opts.body).p_tenant_id,'tenant-a');
  return {ok:true,json:async()=>rows};
 }});
 assert.deepEqual(await persistence.loadMemories('tenant-a'),[]);
 rows.push(...Array.from({length:201},()=>({})));
 await assert.rejects(persistence.loadMemories('tenant-a'),/MEMORY_READ/);
});
test('M11: rejected persistence cannot leave phantom successful memory',async()=>{
 const {createDurableMemoryStore}=await import('./durable-memory-store.mjs');
 const store=createDurableMemoryStore({uuid:()=> 'mem-write-fail',persistence:{enabled:true,saveMemory:async()=>({persisted:false})}});
 await assert.rejects(store.record({tenantId:'tenant-a',agentId:'jarvis',content:'fixture',provenance:{sourceAuthority:'fixture'}}),/MEMORY_WRITE/);
 assert.equal(store.stats({tenantId:'tenant-a'}).total,0);
});
test('M11: cross-tenant or duplicate persisted records fail closed',async()=>{
 const {createDurableMemoryStore}=await import('./durable-memory-store.mjs');
 const row=await createDurableMemoryStore({uuid:()=> 'mem-1'}).record({tenantId:'tenant-b',agentId:'jarvis',content:'fixture',provenance:{sourceAuthority:'fixture'}});
 for(const records of [[row],[{...row,tenantId:'tenant-a'},{...row,tenantId:'tenant-a'}]]){
  const store=createDurableMemoryStore({persistence:{enabled:true,loadMemories:async()=>records}});
  await assert.rejects(store.recall({tenantId:'tenant-a'}),/MEMORY_READ/);
 }
});

test('M11: founder API chooses R2 on an R2-only Worker and reads after handler recreation', async () => {
  const { createDurableMemoryHandler } = await import('../../apps/web/api/durable-memory.mjs');
  const values = new Map();
  const env = {VAOS_ARTIFACTS:{
    put:async(key,value)=>values.set(key,value),
    list:async({prefix})=>({truncated:false,objects:[...values.keys()].filter(key=>key.startsWith(prefix)).map(key=>({key}))}),
    get:async key=>values.has(key)?{json:async()=>JSON.parse(values.get(key))}:null
  }};
  const session = () => ({email:'shyamsundhar1982@gmail.com'});
  async function request(handler, method, body, url='/api/durable-memory') {
    let status, payload;
    const response = {setHeader(){},status(n){status=n;return this;},json(data){payload=data;return this;}};
    await handler({method,body,url,env},response);
    return {status,payload};
  }
  const write = await request(createDurableMemoryHandler({getSession:session}),'POST',{agentId:'jarvis',content:'fixture carbon memory',provenance:{sourceAuthority:'fixture'}});
  assert.equal(write.status,201);
  assert.equal(values.size,1);
  const reader = createDurableMemoryHandler({getSession:session});
  const read = await request(reader,'GET',undefined,'/api/durable-memory?q=carbon');
  assert.equal(read.status,200);
  assert.equal(read.payload.data.hits[0].memoryId,write.payload.data.memoryId);
  assert.equal(read.payload.data.stats.total,1);
  assert.equal(read.payload.data.actionAuthorized,false);
  assert.equal((await request(createDurableMemoryHandler({getSession:()=>null}),'GET')).status,401);
  assert.equal((await request(createDurableMemoryHandler({getSession:()=>({email:'other@example.invalid'})}),'GET')).status,403);
  env.VAOS_ARTIFACTS.list=async()=>({truncated:true,objects:[]});
  assert.equal((await request(reader,'GET')).status,503);
});
