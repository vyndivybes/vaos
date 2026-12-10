/**
 * M1: Live Runtime Adapters for Durable Memory & Intelligence Academy.
 * - Governed dense embedder adapter (routes through the caller's governed
 *   AI gateway runner; never invokes raw model bindings directly)
 *   with deterministic local fallback when no runner is attached.
 * - Supabase SECURITY DEFINER RPC persistence for vaos_agent_memory_record
 *   and vaos_academy_run_record (fail-closed, zero secret exposure).
 */

import { defaultLocalEmbedder } from './durable-memory-store.mjs';

const MEMORY_READ_LIMIT = 200;
const TENANT_ID = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,160}$/;
function readFailure(code) { const error = new Error(code); error.code = code; return error; }
function requireReadTenant(tenantId) {
  if (typeof tenantId !== 'string' || !TENANT_ID.test(tenantId)) throw readFailure('MEMORY_READ_INVALID_TENANT');
}

export const WORKERS_AI_EMBED_MODEL = '@cf/baai/bge-small-en-v1.5';

export function createWorkersAiEmbedder({
  gatewayRunner = null,
  model = WORKERS_AI_EMBED_MODEL,
  fallback = defaultLocalEmbedder,
} = {}) {
  return async function embed(text) {
    const input = String(text || '').trim();
    if (!input) return fallback('');
    if (typeof gatewayRunner === 'function') {
      try {
        const res = await gatewayRunner({ model, text: [input] });
        const vec = Array.isArray(res?.data?.[0]) ? res.data[0] : (Array.isArray(res) ? res : null);
        if (vec && vec.length > 0 && vec.every((n) => typeof n === 'number' && Number.isFinite(n))) {
          return vec;
        }
      } catch {
        // Fail safe to deterministic local embedder on transient gateway error
      }
    }
    return fallback(input);
  };
}

export function createSupabaseMemoryPersistence({
  supabaseUrl = '',
  serviceRoleKey = '',
  serverKey = '',
  fetchImpl = globalThis.fetch,
} = {}) {
  const baseUrl = String(supabaseUrl || '').replace(/\/+$/, '');
  const enabled = Boolean(baseUrl && serviceRoleKey && serverKey && typeof fetchImpl === 'function');

  async function callRpc(fnName, payload) {
    if (!enabled) {
      return Object.freeze({ persisted: false, reason: 'SUPABASE_RPC_UNCONFIGURED' });
    }
    const res = await fetchImpl(`${baseUrl}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      redirect: 'manual',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({ p_server_key: serverKey, ...payload }),
    });
    if (!res?.ok) {
      const err = new Error(`SUPABASE_RPC_FAILED:${fnName}:${res?.status ?? 'UNKNOWN'}`);
      err.code = 'SUPABASE_RPC_FAILED';
      throw err;
    }
    const data = await res.json();
    return Object.freeze({ persisted: true, data });
  }

  async function saveMemory(rec) {
    return callRpc('vaos_agent_memory_record', {
      p_memory_id: rec.memoryId,
      p_tenant_id: rec.tenantId,
      p_agent_id: rec.agentId,
      p_tier: rec.tier,
      p_modality: rec.modality,
      p_content: rec.content,
      p_summary: rec.summary || '',
      p_tags: rec.tags || [],
      p_entity_refs: rec.entityRefs || [],
      p_spatial: rec.spatial || null,
      p_provenance: rec.provenance,
      p_founder_correction: Boolean(rec.founderCorrection),
      p_embedding: rec.embedding || [],
    });
  }

  async function loadMemories(tenantId) {
    requireReadTenant(tenantId);
    if (!enabled) throw readFailure('MEMORY_READ_UNAVAILABLE');
    const result = await callRpc('vaos_agent_memory_read_v1', { p_tenant_id: tenantId });
    if (!Array.isArray(result.data) || result.data.length > MEMORY_READ_LIMIT) throw readFailure('MEMORY_READ_INCOMPLETE');
    return result.data;
  }

  async function saveAcademyRun(run) {
    return callRpc('vaos_academy_run_record', {
      p_run_id: run.runId,
      p_tenant_id: run.tenantId,
      p_role: run.role,
      p_sample_count: run.sampleCount,
      p_candidate_accuracy: run.candidate?.accuracy ?? null,
      p_candidate_ece: run.candidate?.expectedCalibrationError ?? null,
      p_safety_regressions: run.safetyRegressions ?? 0,
      p_promotion_gate_verdict: run.promotionGateVerdict,
      p_recommended_autonomy_tier: run.recommendedAutonomyTier,
      p_ledger_summary: run.ledgerSummary,
    });
  }

  return Object.freeze({
    enabled,
    saveMemory,
    loadMemories,
    saveAcademyRun,
  });
}

export function createR2MemoryPersistence({ bucket = null } = {}) {
  const enabled = Boolean(bucket && typeof bucket.put === 'function');

  async function saveMemory(rec) {
    if (!enabled) return Object.freeze({ persisted: false, reason: 'R2_BUCKET_UNBOUND' });
    const key = `vaos/durable-memory/v1/${rec.tenantId}/${rec.memoryId}.json`;
    await bucket.put(key, JSON.stringify(rec), { httpMetadata: { contentType: 'application/json' } });
    return Object.freeze({ persisted: true, backend: 'r2', key });
  }

  async function loadMemories(tenantId) {
    requireReadTenant(tenantId);
    if (!enabled || typeof bucket.list !== 'function' || typeof bucket.get !== 'function') throw readFailure('MEMORY_READ_UNAVAILABLE');
    const prefix = `vaos/durable-memory/v1/${tenantId}/`;
    const page = await bucket.list({prefix, delimiter: '/', limit: MEMORY_READ_LIMIT + 1});
    if (!page || page.truncated !== false || !Array.isArray(page.objects) || page.objects.length > MEMORY_READ_LIMIT) throw readFailure('MEMORY_READ_INCOMPLETE');
    const rows = [];
    const keys = new Set();
    for (const obj of page.objects) {
      if (typeof obj?.key !== 'string' || !obj.key.startsWith(prefix) ||
          !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,160}\.json$/.test(obj.key.slice(prefix.length)) ||
          keys.has(obj.key)) throw readFailure('MEMORY_READ_INVALID');
      keys.add(obj.key);
    }
    // Bound concurrent R2 reads; no unbounded pagination or silent truncation.
    const allKeys = [...keys];
    for (let i = 0; i < allKeys.length; i += 8) {
      const batch = await Promise.all(allKeys.slice(i,i+8).map(async key => {
        const object = await bucket.get(key);
        if (!object || typeof object.json !== 'function') throw readFailure('MEMORY_READ_MISSING');
        const row = await object.json();
        if (row?.tenantId !== tenantId || key !== prefix + row?.memoryId + '.json') throw readFailure('MEMORY_READ_INVALID');
        return row;
      }));
      rows.push(...batch);
    }
    return rows;
  }

  async function saveAcademyRun(run) {
    if (!enabled) return Object.freeze({ persisted: false, reason: 'R2_BUCKET_UNBOUND' });
    const key = `vaos/intelligence-academy/v1/${run.tenantId}/${run.runId}.json`;
    await bucket.put(key, JSON.stringify(run), { httpMetadata: { contentType: 'application/json' } });
    return Object.freeze({ persisted: true, backend: 'r2', key });
  }

  return Object.freeze({ enabled, saveMemory, loadMemories, saveAcademyRun });
}

export function resolveLiveRuntimeFromEnv(env = {}) {
  const gatewayRunner = typeof env?.VAOS_EMBED_GATEWAY === 'function' ? env.VAOS_EMBED_GATEWAY : null;
  const embedder = createWorkersAiEmbedder({ gatewayRunner });
  const supabasePersistence = createSupabaseMemoryPersistence({
    supabaseUrl: env?.SUPABASE_URL || '',
    serviceRoleKey: env?.SUPABASE_SERVICE_ROLE_KEY || '',
    serverKey: env?.VAOS_DB_RPC_SECRET || env?.VAOS_SERVER_KEY || '',
  });
  const r2Persistence = createR2MemoryPersistence({ bucket: env?.VAOS_ARTIFACTS || null });
  const persistence = supabasePersistence.enabled ? supabasePersistence : r2Persistence;

  return Object.freeze({
    embedder,
    persistence,
    workersAiBound: Boolean(gatewayRunner),
    supabasePersistenceEnabled: supabasePersistence.enabled,
    r2PersistenceEnabled: r2Persistence.enabled,
    durablePersistenceActive: persistence.enabled,
  });
}
