/**
 * VAOS V9 IT13 — Enterprise Memory & Context Engine (G1–G8)
 * Reuses existing VAOS_ARTIFACTS (R2) and durable-memory-store retrieval primitives.
 * Single enterprise: VAYUSHASTR PRIVATE LIMITED (tenantId: vaos-founder).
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

function createR2StateStore(bucket) {
  const key = `${IT13_R2_PREFIX}state.json`;
  const enabled = Boolean(bucket && typeof bucket.get === 'function' && typeof bucket.put === 'function');

  async function load() {
    if (!enabled) return null;
    const obj = await bucket.get(key);
    if (!obj) {
      return { schemaVersion: IT13_MEMORY_SCHEMA, tenantId: IT13_TENANT_ID, conversations: [], decisions: [], documents: [], updatedAt: null };
    }
    const parsed = await obj.json();
    if (!parsed || parsed.schemaVersion !== IT13_MEMORY_SCHEMA || parsed.tenantId !== IT13_TENANT_ID) {
      throw fail('MEMORY_STORAGE_CORRUPT', 'invalid_schema');
    }
    return {
      schemaVersion: IT13_MEMORY_SCHEMA,
      tenantId: IT13_TENANT_ID,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      updatedAt: parsed.updatedAt || null,
    };
  }

  async function save(state) {
    if (!enabled) return { persisted: false, backend: 'memory' };
    const serialized = JSON.stringify(state);
    await bucket.put(key, serialized, { httpMetadata: { contentType: 'application/json' } });
    // Fail-closed durable readback verification
    const check = await bucket.get(key);
    if (!check) throw fail('MEMORY_READBACK_FAILED', 'missing_after_put');
    const verify = await check.json();
    if (!verify || verify.updatedAt !== state.updatedAt) {
      throw fail('MEMORY_READBACK_FAILED', 'timestamp_mismatch');
    }
    return { persisted: true, backend: 'r2', key };
  }

  return { enabled, key, load, save };
}

export function createEnterpriseContextEngine({
  bucket = null,
  embedder = defaultLocalEmbedder,
  now = () => new Date(),
  uuid = () => crypto.randomUUID(),
} = {}) {
  const r2 = createR2StateStore(bucket);
  let memState = {
    schemaVersion: IT13_MEMORY_SCHEMA,
    tenantId: IT13_TENANT_ID,
    conversations: [],
    decisions: [],
    documents: [],
    updatedAt: null,
  };

  async function readState() {
    if (r2.enabled) return await r2.load();
    return structuredClone(memState);
  }

  async function writeState(state) {
    state.updatedAt = now().toISOString();
    if (r2.enabled) {
      return await r2.save(state);
    }
    memState = structuredClone(state);
    return { persisted: true, backend: 'in_memory' };
  }

  // G2: Cross-Session Conversational Memory
  async function recordConversation({ threadId = 'default', role = 'user', text, workspace = '06 — JARVIS Intelligence', sessionId = 'session', provenance = 'FOUNDER_SESSION' } = {}) {
    const cleanText = sanitizeMemoryText(text, { field: 'text', minLen: 2, maxLen: 1500 });
    const cleanRole = ['user', 'jarvis'].includes(role) ? role : 'user';
    const cleanThread = SAFE_ID_RE.test(String(threadId || 'default')) ? String(threadId) : 'default';
    const cleanWorkspace = sanitizeMemoryText(String(workspace || '06 — JARVIS Intelligence'), { field: 'workspace', minLen: 2, maxLen: 120 });
    const cleanSession = SAFE_ID_RE.test(String(sessionId || 'session')) ? String(sessionId) : 'session';
    const cleanProv = sanitizeMemoryText(String(provenance || 'FOUNDER_SESSION'), { field: 'provenance', minLen: 2, maxLen: 120 });

    const state = await readState();
    const entry = {
      id: `conv_${uuid()}`,
      threadId: cleanThread,
      role: cleanRole,
      text: cleanText,
      workspace: cleanWorkspace,
      sessionId: cleanSession,
      provenance: cleanProv,
      createdAt: now().toISOString(),
      embedding: await Promise.resolve(embedder(`${cleanWorkspace} ${cleanText}`)),
    };
    state.conversations.push(entry);
    if (state.conversations.length > 200) {
      state.conversations = state.conversations.slice(-200);
    }
    const persistence = await writeState(state);
    const { embedding: _e, ...publicEntry } = entry;
    return { entry: publicEntry, persistence };
  }

  async function listConversations({ limit = 20, threadId = null, sinceIso = null } = {}) {
    const state = await readState();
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

    const state = await readState();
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
      embedding: await Promise.resolve(embedder(`${cleanTitle} ${cleanStatement} ${cleanRationale} ${domain}`)),
    };
    state.decisions.push(record);
    if (state.decisions.length > 250) {
      state.decisions = state.decisions.slice(-250);
    }
    const persistence = await writeState(state);
    const { embedding: _e, ...publicRecord } = record;
    return { decision: publicRecord, persistence };
  }

  async function correctDecision({ decisionId, statement, rationale = '', provenance = 'FOUNDER_CORRECTION' } = {}) {
    if (!SAFE_ID_RE.test(String(decisionId || ''))) throw fail('MEMORY_INPUT_INVALID', 'decisionId');
    const state = await readState();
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
    const state = await readState();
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

    const state = await readState();
    const stamp = now().toISOString();
    const doc = {
      id: `doc_${uuid()}`,
      title: cleanTitle,
      sourceType: cleanSourceType,
      sourceRef: cleanSourceRef,
      domain,
      summary: cleanSummary,
      sha256: sha256 ? String(sha256).toLowerCase() : null,
      indexedAt: stamp,
      embedding: await Promise.resolve(embedder(`${cleanTitle} ${cleanSummary} ${domain} ${cleanSourceRef}`)),
    };
    state.documents.push(doc);
    if (state.documents.length > 200) {
      state.documents = state.documents.slice(-200);
    }
    const persistence = await writeState(state);
    const { embedding: _e, ...publicDoc } = doc;
    return { document: publicDoc, persistence };
  }

  async function listDocuments({ domain = null } = {}) {
    const state = await readState();
    return state.documents
      .filter((d) => !domain || d.domain === domain)
      .map(({ embedding: _e, ...rest }) => rest);
  }

  // G8: Governed Deletion with Durable Verification
  async function deleteMemory({ kind, id } = {}) {
    if (!['decision', 'conversation', 'document'].includes(kind)) throw fail('MEMORY_INPUT_INVALID', 'kind');
    if (!SAFE_ID_RE.test(String(id || ''))) throw fail('MEMORY_INPUT_INVALID', 'id');
    const state = await readState();
    const listKey = kind === 'decision' ? 'decisions' : kind === 'conversation' ? 'conversations' : 'documents';
    const before = state[listKey].length;
    state[listKey] = state[listKey].filter((item) => item.id !== id);
    if (state[listKey].length === before) throw fail('MEMORY_NOT_FOUND', id);
    const persistence = await writeState(state);
    return { deleted: true, kind, id, persistence };
  }

  // Unified Hybrid Provenance Retrieval (G2 + G3 + G4)
  async function searchContext({ query = '', topK = 8, includeSuperseded = false } = {}) {
    const q = String(query || '').trim();
    const limit = Math.min(30, Math.max(1, Number(topK) || 8));
    const state = await readState();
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

  return Object.freeze({
    backend: r2.enabled ? 'r2' : 'in_memory',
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
  });
}
