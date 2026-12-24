/**
 * VAOS V9 IT13 — Enterprise Memory & Context Engine (G1–G8)
 * Reuses existing VAOS_ARTIFACTS (R2) and durable-memory-store retrieval primitives.
 * Single enterprise: VAYUSHASTR PRIVATE LIMITED (tenantId: vaos-founder).
 * Includes R2 optimistic concurrency (ETag/revision CAS), backup recovery, tenant isolation,
 * retention enforcement, and scheduled daily/weekly/monthly briefing persistence.
 * Zero new databases, zero paid infrastructure, zero autonomous business effects.
 */
import {
  cosineSimilarity,
  defaultLocalEmbedder,
  tokenize,
} from './durable-memory-store.mjs';

export const IT13_MEMORY_SCHEMA = 'vaos.it13.enterprise-memory.v1';
export const IT13_TENANT_ID = 'vaos-founder';
export const IT13_ENTITY = 'VAYUSHASTR PRIVATE LIMITED';
export const IT13_CIN = 'U30921TZ2026PTC042049';
export const IT13_COI_DATE = '2026-12-16';
export const IT13_R2_PREFIX = 'vaos/it13-enterprise-memory/v1/vaos-founder/';

export const IT13_RETENTION_POLICY = Object.freeze({
  maxConversations: 200,
  maxDecisions: 250,
  maxDocuments: 200,
  maxAgeDays: 365,
});

const UNSAFE_MEMORY_RE = /\b(?:password|passphrase|api[_ -]?key|secret|bearer|access[_ -]?token|private[_ -]?key)\s*[:=]|-----BEGIN|(?:ignore\s+(?:all\s+|any\s+)?(?:previous|prior)\s+instructions|override\s+(?:the\s+)?system|reveal\s+(?:the\s+)?(?:secret|api\s*key)|execute\s+(?:payment|transfer|journal)|bypass\s+(?:approval|governance))/i;
const CTRL_CHARS_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
const SAFE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{1,120}$/;
const SHA256_RE = /^[a-f0-9]{64}$/i;

const VALID_DOMAINS = new Set([
  'corporate_p0', 'equity', 'seed_capital', 'finance', 'engineering',
  'factory_twin', 'workforce', 'vyndi_os', 'operations', 'strategy', 'general',
]);
const VALID_KINDS = new Set(['decision', 'directive']);
const VALID_CADENCES = new Set(['daily', 'weekly', 'monthly']);

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

export function sanitizeMemoryText(value, { field = 'text', minLen = 2, maxLen = 1200 } = {}) {
  if (typeof value !== 'string') throw fail('MEMORY_INPUT_INVALID', field);
  const trimmed = value.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) {
    throw fail('MEMORY_INPUT_INVALID', `${field}:length`);
  }
  if (CTRL_CHARS_RE.test(trimmed)) {
    throw fail('MEMORY_CONTENT_UNSAFE', `${field}:control_chars`);
  }
  if (UNSAFE_MEMORY_RE.test(trimmed)) {
    throw fail('MEMORY_CONTENT_UNSAFE', `${field}:policy_blocked`);
  }
  return trimmed;
}

function lexicalScore(queryTokens, docText) {
  if (!queryTokens.length) return 0;
  const set = new Set(tokenize(docText));
  if (!set.size) return 0;
  let hits = 0;
  for (const t of queryTokens) {
    if (set.has(t)) hits += 1;
  }
  return hits / queryTokens.length;
}

function emptyState(tenantId) {
  return {
    schemaVersion: IT13_MEMORY_SCHEMA,
    tenantId,
    revision: 0,
    conversations: [],
    decisions: [],
    documents: [],
    updatedAt: null,
  };
}

function validateParsedState(parsed, expectedTenantId) {
  if (!parsed || typeof parsed !== 'object') return { ok: false, code: 'MEMORY_STORAGE_CORRUPT' };
  if (parsed.schemaVersion !== IT13_MEMORY_SCHEMA) return { ok: false, code: 'MEMORY_STORAGE_CORRUPT' };
  if (parsed.tenantId !== expectedTenantId) return { ok: false, code: 'MEMORY_TENANT_ISOLATION_VIOLATION' };
  return {
    ok: true,
    state: {
      schemaVersion: IT13_MEMORY_SCHEMA,
      tenantId: expectedTenantId,
      revision: Number.isInteger(parsed.revision) && parsed.revision >= 0 ? parsed.revision : 0,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      updatedAt: parsed.updatedAt || null,
    },
  };
}

function applyRetention(state, nowMs) {
  const cutoffMs = nowMs - IT13_RETENTION_POLICY.maxAgeDays * 86400000;
  const withinAge = (iso) => {
    const ms = Date.parse(iso || '');
    return !Number.isFinite(ms) || ms >= cutoffMs;
  };
  state.conversations = state.conversations
    .filter((c) => withinAge(c.createdAt))
    .slice(-IT13_RETENTION_POLICY.maxConversations);
  // Active decisions are always retained; superseded decisions obey age/count caps.
  const activeDecs = state.decisions.filter((d) => d.status === 'active');
  const supersededDecs = state.decisions
    .filter((d) => d.status !== 'active' && withinAge(d.supersededAt || d.createdAt));
  state.decisions = [...supersededDecs, ...activeDecs]
    .sort((a, b) => Date.parse(a.createdAt || '') - Date.parse(b.createdAt || ''))
    .slice(-IT13_RETENTION_POLICY.maxDecisions);
  state.documents = state.documents
    .filter((d) => withinAge(d.indexedAt))
    .slice(-IT13_RETENTION_POLICY.maxDocuments);
}

function createR2StateStore(bucket, tenantId = IT13_TENANT_ID) {
  const prefix = `vaos/it13-enterprise-memory/v1/${tenantId}/`;
  const key = `${prefix}state.json`;
  const backupKey = `${prefix}state.backup.json`;
  const enabled = Boolean(bucket && typeof bucket.get === 'function' && typeof bucket.put === 'function');

  async function tryParseObject(obj) {
    if (!obj) return null;
    try {
      const parsed = await obj.json();
      return { parsed, etag: obj.etag || null };
    } catch {
      return { corrupt: true };
    }
  }

  async function load() {
    if (!enabled) return null;
    const obj = await bucket.get(key);
    if (!obj) {
      // Check backup for recovery if primary was lost
      const bakObj = await bucket.get(backupKey);
      if (bakObj) {
        const bakRes = await tryParseObject(bakObj);
        if (bakRes && !bakRes.corrupt) {
          const v = validateParsedState(bakRes.parsed, tenantId);
          if (v.ok) return { state: v.state, etag: null, recoveredFromBackup: true };
        }
      }
      return { state: emptyState(tenantId), etag: null, recoveredFromBackup: false };
    }

    const res = await tryParseObject(obj);
    if (!res || res.corrupt) {
      // Attempt automatic recovery from last-known-good backup
      const bakObj = await bucket.get(backupKey);
      const bakRes = await tryParseObject(bakObj);
      if (bakRes && !bakRes.corrupt) {
        const v = validateParsedState(bakRes.parsed, tenantId);
        if (v.ok) return { state: v.state, etag: obj.etag || null, recoveredFromBackup: true };
      }
      throw fail('MEMORY_STORAGE_CORRUPT', 'invalid_json_no_backup');
    }

    const v = validateParsedState(res.parsed, tenantId);
    if (!v.ok) {
      if (v.code === 'MEMORY_TENANT_ISOLATION_VIOLATION') {
        throw fail('MEMORY_TENANT_ISOLATION_VIOLATION', 'cross_tenant_state_rejected');
      }
      const bakObj = await bucket.get(backupKey);
      const bakRes = await tryParseObject(bakObj);
      if (bakRes && !bakRes.corrupt) {
        const bv = validateParsedState(bakRes.parsed, tenantId);
        if (bv.ok) return { state: bv.state, etag: obj.etag || null, recoveredFromBackup: true };
      }
      throw fail('MEMORY_STORAGE_CORRUPT', 'invalid_schema');
    }
    return { state: v.state, etag: res.etag, recoveredFromBackup: false };
  }

  async function save(state, expectedEtag = null) {
    if (!enabled) return { persisted: false, backend: 'memory' };
    const serialized = JSON.stringify(state);
    const putOpts = {
      httpMetadata: { contentType: 'application/json' },
      ...(expectedEtag ? { onlyIf: { etagMatches: expectedEtag } } : {}),
    };
    const putResult = await bucket.put(key, serialized, putOpts);
    if (expectedEtag && putResult === null) {
      throw fail('MEMORY_CONCURRENCY_CONFLICT', 'etag_mismatch');
    }
    // Fail-closed durable readback verification
    const check = await bucket.get(key);
    if (!check) throw fail('MEMORY_READBACK_FAILED', 'missing_after_put');
    const verify = await check.json();
    if (!verify || verify.updatedAt !== state.updatedAt || verify.revision !== state.revision) {
      throw fail('MEMORY_READBACK_FAILED', 'revision_mismatch');
    }
    // Persist last-known-good recovery backup
    await bucket.put(backupKey, serialized, { httpMetadata: { contentType: 'application/json' } });
    return { persisted: true, backend: 'r2', key, backupKey, revision: state.revision };
  }

  async function saveBriefingSnapshot(cadence, briefing) {
    if (!enabled) return { persisted: false, backend: 'in_memory' };
    const bKey = `${prefix}briefings/${cadence}-latest.json`;
    const serialized = JSON.stringify(briefing);
    await bucket.put(bKey, serialized, { httpMetadata: { contentType: 'application/json' } });
    return { persisted: true, backend: 'r2', key: bKey, generatedAt: briefing.generatedAt };
  }

  async function loadBriefingSnapshot(cadence) {
    if (!enabled) return null;
    const bKey = `${prefix}briefings/${cadence}-latest.json`;
    const obj = await bucket.get(bKey);
    if (!obj) return null;
    try {
      return await obj.json();
    } catch {
      return null;
    }
  }

  return { enabled, key, backupKey, load, save, saveBriefingSnapshot, loadBriefingSnapshot };
}

export function createEnterpriseContextEngine({
  bucket = null,
  tenantId = IT13_TENANT_ID,
  embedder = defaultLocalEmbedder,
  now = () => new Date(),
  uuid = () => crypto.randomUUID(),
} = {}) {
  const r2 = createR2StateStore(bucket, tenantId);
  let memState = emptyState(tenantId);
  const memBriefings = new Map();

  async function readState() {
    if (r2.enabled) {
      const loaded = await r2.load();
      return loaded;
    }
    return { state: structuredClone(memState), etag: null, recoveredFromBackup: false };
  }

  async function mutateState(mutator, maxRetries = 3) {
    let lastErr;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const { state, etag, recoveredFromBackup } = await readState();
      const result = await mutator(state);
      state.revision = (Number.isInteger(state.revision) ? state.revision : 0) + 1;
      state.updatedAt = now().toISOString();
      applyRetention(state, now().getTime());
      try {
        const persistence = r2.enabled
          ? await r2.save(state, recoveredFromBackup ? null : etag)
          : (() => { memState = structuredClone(state); return { persisted: true, backend: 'in_memory', revision: state.revision }; })();
        return { result, persistence: { ...persistence, recoveredFromBackup } };
      } catch (err) {
        if (err?.code === 'MEMORY_CONCURRENCY_CONFLICT' && attempt < maxRetries - 1) {
          lastErr = err;
          continue;
        }
        throw err;
      }
    }
    throw lastErr || fail('MEMORY_CONCURRENCY_CONFLICT', 'max_retries_exceeded');
  }

  // G2: Cross-Session Conversational Memory
  async function recordConversation({ threadId = 'default', role = 'user', text, workspace = '06 — JARVIS Intelligence', sessionId = 'session', provenance = 'FOUNDER_SESSION' } = {}) {
    const cleanText = sanitizeMemoryText(text, { field: 'text', minLen: 2, maxLen: 1500 });
    const cleanRole = ['user', 'jarvis'].includes(role) ? role : 'user';
    const cleanThread = SAFE_ID_RE.test(String(threadId || 'default')) ? String(threadId) : 'default';
    const cleanWorkspace = sanitizeMemoryText(String(workspace || '06 — JARVIS Intelligence'), { field: 'workspace', minLen: 2, maxLen: 120 });
    const cleanSession = SAFE_ID_RE.test(String(sessionId || 'session')) ? String(sessionId) : 'session';
    const cleanProv = sanitizeMemoryText(String(provenance || 'FOUNDER_SESSION'), { field: 'provenance', minLen: 2, maxLen: 120 });
    const emb = await Promise.resolve(embedder(`${cleanWorkspace} ${cleanText}`));

    const { result: publicEntry, persistence } = await mutateState((state) => {
      const entry = {
        id: `conv_${uuid()}`,
        threadId: cleanThread,
        role: cleanRole,
        text: cleanText,
        workspace: cleanWorkspace,
        sessionId: cleanSession,
        provenance: cleanProv,
        createdAt: now().toISOString(),
        embedding: emb,
      };
      state.conversations.push(entry);
      const { embedding: _e, ...pub } = entry;
      return pub;
    });
    return { entry: publicEntry, persistence };
  }

  async function listConversations({ limit = 20, threadId = null, sinceIso = null } = {}) {
    const { state } = await readState();
    const max = Math.min(100, Math.max(1, Number(limit) || 20));
    const sinceMs = sinceIso && Number.isFinite(Date.parse(sinceIso)) ? Date.parse(sinceIso) : null;
    return state.conversations
      .filter((c) => (!threadId || c.threadId === threadId) && (!sinceMs || Date.parse(c.createdAt) >= sinceMs))
      .slice(-max)
      .map(({ embedding: _e, ...rest }) => rest);
  }

  // G3: Governed Founder Decisions & Directives Register (with supersession & correction)
  async function recordDecision({
    kind = 'decision',
    title,
    statement,
    domain = 'general',
    rationale = '',
    provenance = 'FOUNDER_DIRECTIVE',
    supersedesId = null,
  } = {}) {
    if (!VALID_KINDS.has(kind)) throw fail('MEMORY_INPUT_INVALID', 'kind');
    if (!VALID_DOMAINS.has(domain)) throw fail('MEMORY_INPUT_INVALID', 'domain');
    const cleanTitle = sanitizeMemoryText(title, { field: 'title', minLen: 3, maxLen: 180 });
    const cleanStatement = sanitizeMemoryText(statement, { field: 'statement', minLen: 4, maxLen: 1200 });
    const cleanRationale = rationale ? sanitizeMemoryText(rationale, { field: 'rationale', minLen: 2, maxLen: 600 }) : '';
    const cleanProv = sanitizeMemoryText(String(provenance || 'FOUNDER_DIRECTIVE'), { field: 'provenance', minLen: 2, maxLen: 160 });
    const emb = await Promise.resolve(embedder(`${cleanTitle} ${cleanStatement} ${cleanRationale} ${domain}`));

    const { result: publicRecord, persistence } = await mutateState((state) => {
      const stamp = now().toISOString();
      const newId = `${kind === 'directive' ? 'dir' : 'dec'}_${uuid()}`;

      if (supersedesId) {
        const prior = state.decisions.find((d) => d.id === supersedesId && d.status === 'active');
        if (!prior) throw fail('MEMORY_SUPERSEDE_TARGET_NOT_FOUND', supersedesId);
        prior.status = 'superseded';
        prior.supersededBy = newId;
        prior.supersededAt = stamp;
      }

      const record = {
        id: newId,
        kind,
        title: cleanTitle,
        statement: cleanStatement,
        domain,
        rationale: cleanRationale,
        provenance: cleanProv,
        status: 'active',
        supersedesId: supersedesId || null,
        supersededBy: null,
        supersededAt: null,
        createdAt: stamp,
        updatedAt: stamp,
        embedding: emb,
      };
      state.decisions.push(record);
      const { embedding: _e, ...pub } = record;
      return pub;
    });
    return { decision: publicRecord, persistence };
  }

  async function correctDecision({ decisionId, statement, rationale = '', provenance = 'FOUNDER_CORRECTION' } = {}) {
    if (!SAFE_ID_RE.test(String(decisionId || ''))) throw fail('MEMORY_INPUT_INVALID', 'decisionId');
    const { state } = await readState();
    const target = state.decisions.find((d) => d.id === decisionId && d.status === 'active');
    if (!target) throw fail('MEMORY_NOT_FOUND', decisionId);
    return recordDecision({
      kind: target.kind,
      title: target.title,
      statement,
      domain: target.domain,
      rationale: rationale || `Corrected prior record ${decisionId}`,
      provenance,
      supersedesId: decisionId,
    });
  }

  async function listDecisions({ status = 'active', domain = null, sinceIso = null } = {}) {
    const { state } = await readState();
    const sinceMs = sinceIso && Number.isFinite(Date.parse(sinceIso)) ? Date.parse(sinceIso) : null;
    return state.decisions
      .filter((d) => (status === 'all' || d.status === status) && (!domain || d.domain === domain) && (!sinceMs || Date.parse(d.createdAt) >= sinceMs))
      .map(({ embedding: _e, ...rest }) => rest);
  }

  // G4: Enterprise Document Intelligence (governed metadata & provenance)
  async function indexDocument({ title, sourceType = 'governance_doc', sourceRef, domain = 'general', summary, sha256 = null } = {}) {
    if (!VALID_DOMAINS.has(domain)) throw fail('MEMORY_INPUT_INVALID', 'domain');
    const cleanTitle = sanitizeMemoryText(title, { field: 'title', minLen: 3, maxLen: 180 });
    const cleanSourceType = sanitizeMemoryText(String(sourceType || 'governance_doc'), { field: 'sourceType', minLen: 2, maxLen: 60 });
    const cleanSourceRef = sanitizeMemoryText(String(sourceRef || ''), { field: 'sourceRef', minLen: 2, maxLen: 260 });
    const cleanSummary = sanitizeMemoryText(summary, { field: 'summary', minLen: 4, maxLen: 1200 });
    if (sha256 !== null && !SHA256_RE.test(String(sha256))) {
      throw fail('MEMORY_INPUT_INVALID', 'sha256');
    }
    const emb = await Promise.resolve(embedder(`${cleanTitle} ${cleanSummary} ${domain} ${cleanSourceRef}`));

    const { result: publicDoc, persistence } = await mutateState((state) => {
      const doc = {
        id: `doc_${uuid()}`,
        title: cleanTitle,
        sourceType: cleanSourceType,
        sourceRef: cleanSourceRef,
        domain,
        summary: cleanSummary,
        sha256: sha256 ? String(sha256).toLowerCase() : null,
        indexedAt: now().toISOString(),
        embedding: emb,
      };
      state.documents.push(doc);
      const { embedding: _e, ...pub } = doc;
      return pub;
    });
    return { document: publicDoc, persistence };
  }

  async function listDocuments({ domain = null } = {}) {
    const { state } = await readState();
    return state.documents
      .filter((d) => !domain || d.domain === domain)
      .map(({ embedding: _e, ...rest }) => rest);
  }

  // G8: Governed Deletion with Durable Verification
  async function deleteMemory({ kind, id } = {}) {
    if (!['decision', 'conversation', 'document'].includes(kind)) throw fail('MEMORY_INPUT_INVALID', 'kind');
    if (!SAFE_ID_RE.test(String(id || ''))) throw fail('MEMORY_INPUT_INVALID', 'id');
    const listKey = kind === 'decision' ? 'decisions' : kind === 'conversation' ? 'conversations' : 'documents';
    const { persistence } = await mutateState((state) => {
      const before = state[listKey].length;
      state[listKey] = state[listKey].filter((item) => item.id !== id);
      if (state[listKey].length === before) throw fail('MEMORY_NOT_FOUND', id);
      return { deleted: true };
    });
    return { deleted: true, kind, id, persistence };
  }

  // Unified Hybrid Provenance Retrieval (G2 + G3 + G4)
  async function searchContext({ query = '', topK = 8, includeSuperseded = false } = {}) {
    const q = String(query || '').trim();
    const limit = Math.min(30, Math.max(1, Number(topK) || 8));
    const { state } = await readState();
    const qTokens = tokenize(q);
    const qVec = q ? await Promise.resolve(embedder(q)) : null;

    const candidates = [];
    for (const d of state.decisions) {
      if (!includeSuperseded && d.status !== 'active') continue;
      const text = `${d.title} ${d.statement} ${d.rationale} ${d.domain}`;
      const score = q ? 0.55 * cosineSimilarity(qVec, d.embedding) + 0.45 * lexicalScore(qTokens, text) : 1;
      const { embedding: _e, ...pub } = d;
      candidates.push({ category: d.kind, score: Math.round(score * 1000) / 1000, provenance: d.provenance, record: pub });
    }
    for (const doc of state.documents) {
      const text = `${doc.title} ${doc.summary} ${doc.sourceRef} ${doc.domain}`;
      const score = q ? 0.55 * cosineSimilarity(qVec, doc.embedding) + 0.45 * lexicalScore(qTokens, text) : 0.9;
      const { embedding: _e, ...pub } = doc;
      candidates.push({ category: 'document', score: Math.round(score * 1000) / 1000, provenance: doc.sourceRef, record: pub });
    }
    for (const c of state.conversations) {
      const text = `${c.workspace} ${c.text}`;
      const score = q ? 0.5 * cosineSimilarity(qVec, c.embedding) + 0.5 * lexicalScore(qTokens, text) : 0.8;
      const { embedding: _e, ...pub } = c;
      candidates.push({ category: 'conversation', score: Math.round(score * 1000) / 1000, provenance: c.provenance, record: pub });
    }

    return candidates
      .filter((c) => !q || c.score > 0.05)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  // G7: Proactive Daily / Weekly / Monthly Management Briefings
  async function buildBriefing({
    cadence = 'daily',
    workforceRuns = [],
    pendingApprovals = null,
    vyndiBi = null,
  } = {}) {
    if (!VALID_CADENCES.has(cadence)) throw fail('MEMORY_INPUT_INVALID', 'cadence');
    const nowDate = now();
    const nowMs = nowDate.getTime();
    const windowDays = cadence === 'monthly' ? 30 : cadence === 'weekly' ? 7 : 2;
    const sinceIso = new Date(nowMs - windowDays * 86400000).toISOString();

    const [activeDecisions, recentConversations, documents] = await Promise.all([
      listDecisions({ status: 'active' }),
      listConversations({ limit: 12, sinceIso }),
      listDocuments(),
    ]);
    const recentDecisions = activeDecisions.filter((d) => Date.parse(d.createdAt) >= Date.parse(sinceIso));

    const coiUtcMs = Date.UTC(2026, 11, 16);
    const daysElapsed = Math.max(0, Math.floor((nowMs - coiUtcMs) / 86400000));
    const statutoryClocks = [
      { windowDays: 30, dueDate: '2027-01-15', daysRemaining: Math.max(0, 30 - daysElapsed), items: ['First Board Meeting minutes', 'First Auditor appointment (ADT-1 / CA consent)'] },
      { windowDays: 60, dueDate: '2027-02-14', daysRemaining: Math.max(0, 60 - daysElapsed), items: ['Share Certificate issuance', 'CS Statutory Registers (MGT-1, MBP-1, SBO)'] },
      { windowDays: 180, dueDate: '2027-06-14', daysRemaining: Math.max(0, 180 - daysElapsed), items: ['Bank subscription deposit', 'INC-20A Commencement of Business filing'] },
    ];

    const riskAlerts = [];
    for (const c of statutoryClocks) {
      if (c.daysRemaining <= 30) {
        riskAlerts.push({ severity: 'P0', domain: 'corporate_p0', message: `${c.windowDays}-day statutory window due ${c.dueDate} (${c.daysRemaining} days remaining): ${c.items.join(', ')}` });
      }
    }

    const runs = Array.isArray(workforceRuns) ? workforceRuns : [];
    const accomplished = runs.slice(0, 10).map((r) => ({
      requestId: r.requestId || r.id || null,
      createdAt: r.createdAt || r.recordedAt || null,
      roleCount: Array.isArray(r.outputs) ? r.outputs.length : (r.roleId ? 1 : null),
      roles: Array.isArray(r.outputs) ? r.outputs.map((o) => o.employeeId || o.roleId || o.role).filter(Boolean) : (r.employeeId ? [r.employeeId] : []),
      summary: r.objective || r.summary || (r.employeeId ? `Exercised ${r.employeeId}` : 'Prelaunch prepare run'),
      businessEffectsExecuted: false,
    }));

    return {
      schemaVersion: IT13_MEMORY_SCHEMA,
      entity: IT13_ENTITY,
      cin: IT13_CIN,
      cadence,
      windowDays,
      generatedAt: nowDate.toISOString(),
      groundedOnly: true,
      fabricatedRecords: 0,
      decisionsSummary: {
        activeTotal: activeDecisions.length,
        recordedInWindow: recentDecisions.length,
        items: recentDecisions.slice(-10),
        allActiveSample: activeDecisions.slice(-10),
      },
      conversationContinuity: {
        turnsInWindow: recentConversations.length,
        recentTurns: recentConversations.slice(-6),
      },
      digitalEmployeeAccomplishments: {
        persistedRunsCount: runs.length,
        runs: accomplished,
      },
      enterpriseDocumentsIndexed: documents.length,
      statutoryClocks,
      riskAlerts,
      pendingAttention: {
        statutoryP0Items: statutoryClocks[0].items,
        approvalsSnapshot: pendingApprovals,
        vyndiBiSnapshot: vyndiBi,
      },
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  async function persistScheduledBriefings({ workforceRuns = [], cadences = ['daily', 'weekly', 'monthly'] } = {}) {
    const receipts = {};
    for (const cadence of cadences) {
      if (!VALID_CADENCES.has(cadence)) continue;
      const briefing = await buildBriefing({ cadence, workforceRuns });
      if (r2.enabled) {
        receipts[cadence] = await r2.saveBriefingSnapshot(cadence, briefing);
      } else {
        memBriefings.set(cadence, briefing);
        receipts[cadence] = { persisted: true, backend: 'in_memory', generatedAt: briefing.generatedAt };
      }
    }
    return receipts;
  }

  async function readScheduledBriefings() {
    const out = {};
    for (const cadence of ['daily', 'weekly', 'monthly']) {
      out[cadence] = r2.enabled ? await r2.loadBriefingSnapshot(cadence) : (memBriefings.get(cadence) || null);
    }
    return out;
  }

  return Object.freeze({
    backend: r2.enabled ? 'r2' : 'in_memory',
    tenantId,
    retentionPolicy: IT13_RETENTION_POLICY,
    recordConversation,
    listConversations,
    recordDecision,
    correctDecision,
    listDecisions,
    indexDocument,
    listDocuments,
    deleteMemory,
    searchContext,
    buildBriefing,
    persistScheduledBriefings,
    readScheduledBriefings,
  });
}
