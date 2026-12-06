import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORKERS_AI_EMBED_MODEL,
  createWorkersAiEmbedder,
  createSupabaseMemoryPersistence,
  resolveLiveRuntimeFromEnv,
} from './live-runtime-adapters.mjs';

test('M1: Workers AI embedder calls @cf/baai/bge-small-en-v1.5 when bound and falls back safely when unbound', async () => {
  let calledModel = null;
  const embedLive = createWorkersAiEmbedder({
    aiBinding: {
      run: async (model, input) => {
        calledModel = model;
        assert.deepEqual(input, { text: ['carbon prepreg oven'] });
        return { data: [[0.25, 0.5, 0.75]] };
      },
    },
  });

  const vec = await embedLive('carbon prepreg oven');
  assert.equal(calledModel, WORKERS_AI_EMBED_MODEL);
  assert.deepEqual(vec, [0.25, 0.5, 0.75]);

  const embedFallback = createWorkersAiEmbedder({ aiBinding: null });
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
});
