/**
 * Phase 1: Durable 3-Tier Agent Memory Store (Working, Episodic, Procedural)
 * with Hybrid Semantic + Lexical Retrieval, Multimodal/Spatial Provenance,
 * Tenant Isolation, and Pluggable Persistence (in-memory or Supabase RPC).
 */

import { VAOS_WORKFORCE_AGENT_IDS } from '../runtime/vaos-eight-operating-model.mjs';

export const MEMORY_SCHEMA_VERSION = 'vaos.durable-memory.v1';

export const MEMORY_TIERS = Object.freeze(['working', 'episodic', 'procedural']);
export const MEMORY_MODALITIES = Object.freeze(['text', 'voice', 'image', 'document', 'spatial_twin']);

const TIER_SET = new Set(MEMORY_TIERS);
const MODALITY_SET = new Set(MEMORY_MODALITIES);
const VALID_AGENT_IDS = new Set(['jarvis', ...VAOS_WORKFORCE_AGENT_IDS]);
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,160}$/;

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

function requireTenant(tenantId) {
  if (typeof tenantId !== 'string' || !ID_RE.test(tenantId)) {
    throw fail('TENANT_ISOLATION_VIOLATION', 'tenantId');
  }
  return tenantId;
}

function requireAgent(agentId) {
  if (typeof agentId !== 'string' || !VALID_AGENT_IDS.has(agentId)) {
    throw fail('MEMORY_AGENT_UNKNOWN', String(agentId));
  }
  return agentId;
}

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

/**
 * Deterministic zero-cost local hashed trigram/token embedding (64 dims)
 * used as a fail-safe fallback when Cloudflare Workers AI embeddings are not bound.
 */
export function defaultLocalEmbedder(text, dims = 64) {
  const vec = new Array(dims).fill(0);
  const tokens = tokenize(text);
  for (const tok of tokens) {
    let h = 2166136261;
    for (let i = 0; i < tok.length; i += 1) {
      h ^= tok.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const idx = Math.abs(h) % dims;
    vec[idx] += 1;
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  return norm > 0 ? vec.map((v) => Math.round((v / norm) * 1e6) / 1e6) : vec;
}

export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = Number(a[i]) || 0;
    const y = Number(b[i]) || 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function lexicalScore(queryTokens, docText) {
  if (queryTokens.length === 0) return 0;
  const docSet = new Set(tokenize(docText));
  if (docSet.size === 0) return 0;
  let hits = 0;
  for (const t of queryTokens) {
    if (docSet.has(t)) hits += 1;
  }
  return hits / queryTokens.length;
}

function validateSpatial(spatial) {
  if (spatial === undefined || spatial === null) return null;
  if (typeof spatial !== 'object' || Array.isArray(spatial)) {
    throw fail('MEMORY_SPATIAL_INVALID');
  }
  const out = {};
  if (spatial.zone !== undefined) out.zone = String(spatial.zone);
  for (const axis of ['x', 'y', 'z']) {
    if (spatial[axis] !== undefined) {
      const n = Number(spatial[axis]);
      if (!Number.isFinite(n)) throw fail('MEMORY_SPATIAL_INVALID', axis);
      out[axis] = n;
    }
  }
  return Object.freeze(out);
}

export function createDurableMemoryStore({
  embedder = defaultLocalEmbedder,
  persistence = null,
  now = () => new Date().toISOString(),
  uuid = () => crypto.randomUUID(),
} = {}) {
  const entries = new Map(); // `${tenantId}::${memoryId}` -> record

  async function record({
    tenantId,
    agentId,
    tier = 'episodic',
    modality = 'text',
    content,
    summary = '',
    tags = [],
    entityRefs = [],
    spatial = null,
    provenance = {},
    founderCorrection = false,
  } = {}) {
    requireTenant(tenantId);
    requireAgent(agentId);
    if (!TIER_SET.has(tier)) throw fail('MEMORY_TIER_INVALID', String(tier));
    if (!MODALITY_SET.has(modality)) throw fail('MEMORY_MODALITY_INVALID', String(modality));
    if (typeof content !== 'string' || content.trim().length === 0) {
      throw fail('MEMORY_CONTENT_REQUIRED');
    }
    if (!provenance || typeof provenance.sourceAuthority !== 'string' || !provenance.sourceAuthority.trim()) {
      throw fail('MEMORY_PROVENANCE_REQUIRED', 'sourceAuthority');
    }

    const memoryId = uuid();
    const searchableText = [content, summary, ...(Array.isArray(tags) ? tags : [])].join(' ');
    const embedding = await Promise.resolve(embedder(searchableText));
    const cleanSpatial = validateSpatial(spatial);

    const recordObj = Object.freeze({
      schemaVersion: MEMORY_SCHEMA_VERSION,
      memoryId,
      tenantId,
      agentId,
      tier,
      modality,
      content: content.trim(),
      summary: String(summary || '').trim(),
      tags: Object.freeze([...new Set((Array.isArray(tags) ? tags : []).map((t) => String(t).trim()).filter(Boolean))]),
      entityRefs: Object.freeze([...new Set((Array.isArray(entityRefs) ? entityRefs : []).map((r) => String(r).trim()).filter(Boolean))]),
      spatial: cleanSpatial,
      provenance: Object.freeze({
        sourceAuthority: provenance.sourceAuthority.trim(),
        sourceRevision: String(provenance.sourceRevision || 'v1'),
        receiptId: provenance.receiptId ? String(provenance.receiptId) : null,
      }),
      founderCorrection: Boolean(founderCorrection),
      embedding: Object.freeze(Array.isArray(embedding) ? [...embedding] : []),
      createdAt: now(),
    });

    if (persistence && typeof persistence.saveMemory === 'function' && persistence.enabled !== false) {
      const receipt = await persistence.saveMemory(recordObj);
      if (persistence.enabled === true && receipt?.persisted !== true) throw fail('MEMORY_WRITE_UNCONFIRMED');
    }

    entries.set(`${tenantId}::${memoryId}`, recordObj);
    return recordObj;
  }

  // Hydrate an entire bounded tenant snapshot before ranking. Do not mix a
  // failed or incomplete durable read with an older process-local cache.
  async function hydrate(tenantId) {
    if (!persistence || persistence.enabled === false) return;
    if (typeof persistence.loadMemories !== 'function') {
      if (persistence.enabled === true) throw fail('MEMORY_READ_UNAVAILABLE');
      return; // legacy test/observer adapters are explicitly process-local
    }
    let rows;
    try { rows = await persistence.loadMemories(tenantId); }
    catch (err) {
      const code = typeof err?.code === 'string' && /^MEMORY_READ_[A-Z_]+$/.test(err.code) ? err.code : 'MEMORY_READ_FAILED';
      throw fail(code);
    }
    if (!Array.isArray(rows) || rows.length > 200) throw fail('MEMORY_READ_INCOMPLETE');
    const snapshot = new Map();
    for (const item of rows) {
      if (!item || item.tenantId !== tenantId ||
          typeof item.memoryId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,160}$/.test(item.memoryId) ||
          !VALID_AGENT_IDS.has(item.agentId) || !TIER_SET.has(item.tier) || !MODALITY_SET.has(item.modality) ||
          typeof item.content !== 'string' || !item.content.trim() || typeof item.summary !== 'string' ||
          !Array.isArray(item.tags) || !item.tags.every(t => typeof t === 'string') ||
          !Array.isArray(item.entityRefs) || !item.entityRefs.every(t => typeof t === 'string') ||
          !Array.isArray(item.embedding) || !item.embedding.every(Number.isFinite) ||
          typeof item.createdAt !== 'string' || !Number.isFinite(Date.parse(item.createdAt)) ||
          typeof item.provenance?.sourceAuthority !== 'string' || !item.provenance.sourceAuthority.trim() ||
          snapshot.has(item.memoryId)) throw fail('MEMORY_READ_INVALID');
      snapshot.set(item.memoryId, Object.freeze({...item}));
    }
    for (const [key, item] of entries) if (item.tenantId === tenantId) entries.delete(key);
    for (const [id, item] of snapshot) entries.set(`${tenantId}::${id}`, item);
  }

  async function recall({
    tenantId,
    agentId = null,
    tiers = null,
    modality = null,
    zone = null,
    query = '',
    topK = 5,
    minScore = 0.05,
  } = {}) {
    requireTenant(tenantId);
    if (agentId !== null) requireAgent(agentId);
    await hydrate(tenantId);
    const tierFilter = Array.isArray(tiers) && tiers.length > 0 ? new Set(tiers) : null;
    const queryTokens = tokenize(query);
    const queryEmbedding = queryTokens.length > 0 ? await Promise.resolve(embedder(query)) : null;

    const candidates = [];
    for (const item of entries.values()) {
      if (item.tenantId !== tenantId) continue;
      if (agentId !== null && item.agentId !== agentId) continue;
      if (tierFilter && !tierFilter.has(item.tier)) continue;
      if (modality && item.modality !== modality) continue;
      if (zone && item.spatial?.zone !== zone) continue;

      let score = 1;
      if (queryTokens.length > 0) {
        const searchable = [item.content, item.summary, ...item.tags].join(' ');
        const lex = lexicalScore(queryTokens, searchable);
        const sem = queryEmbedding ? cosineSimilarity(queryEmbedding, item.embedding) : 0;
        score = Math.round((0.55 * sem + 0.45 * lex) * 10000) / 10000;
      }
      if (queryTokens.length === 0 || score >= minScore) {
        candidates.push({ item, score });
      }
    }

    candidates.sort((a, b) => b.score - a.score || b.item.createdAt.localeCompare(a.item.createdAt));
    return Object.freeze(
      candidates.slice(0, Math.max(1, Number(topK) || 5)).map(({ item, score }) =>
        Object.freeze({
          memoryId: item.memoryId,
          agentId: item.agentId,
          tier: item.tier,
          modality: item.modality,
          content: item.content,
          summary: item.summary,
          tags: item.tags,
          entityRefs: item.entityRefs,
          spatial: item.spatial,
          provenance: item.provenance,
          founderCorrection: item.founderCorrection,
          createdAt: item.createdAt,
          score,
        })
      )
    );
  }

  function listFounderCorrections({ tenantId, agentId = null } = {}) {
    requireTenant(tenantId);
    if (agentId !== null) requireAgent(agentId);
    const out = [];
    for (const item of entries.values()) {
      if (item.tenantId !== tenantId) continue;
      if (!item.founderCorrection) continue;
      if (agentId !== null && item.agentId !== agentId) continue;
      out.push(item);
    }
    return Object.freeze(out);
  }

  function stats({ tenantId } = {}) {
    requireTenant(tenantId);
    const byTier = { working: 0, episodic: 0, procedural: 0 };
    const byModality = { text: 0, voice: 0, image: 0, document: 0, spatial_twin: 0 };
    let total = 0;
    let corrections = 0;
    for (const item of entries.values()) {
      if (item.tenantId !== tenantId) continue;
      total += 1;
      byTier[item.tier] += 1;
      byModality[item.modality] += 1;
      if (item.founderCorrection) corrections += 1;
    }
    return Object.freeze({ tenantId, total, corrections, byTier: Object.freeze(byTier), byModality: Object.freeze(byModality) });
  }

  return Object.freeze({
    record,
    recall,
    listFounderCorrections,
    stats,
  });
}
