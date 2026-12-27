/**
 * VAOS V9 IT13 — Enterprise Memory & Context API (/api/enterprise-memory)
 * Founder-only, same-origin, R2-backed (VAOS_ARTIFACTS) + STAGING_QUOTA_DO workforce readback
 * (reusing exact canonical DO instance via createStagingDoPrelaunchStore).
 * Covers G2 (Conversations), G3 (Decisions & Directives w/ supersession), G4 (Documents w/ provenance),
 * G5 (Digital Employee Operational Memory), G7 (Daily/Weekly/Monthly Briefings + Scheduled Snapshots),
 * G8 (Deletion, Concurrency, Recovery & Security).
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { createStagingDoPrelaunchStore } from '../lib/staging-quota-object.mjs';
import {
  IT13_MEMORY_SCHEMA,
  IT13_ENTITY,
  IT13_CIN,
  IT13_RETENTION_POLICY,
  createEnterpriseContextEngine,
} from '../../../platform/memory/enterprise-context-engine.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

async function readStagingWorkforceRuns(env) {
  const ns = env?.STAGING_QUOTA_DO;
  if (!ns || typeof ns.idFromName !== 'function' || typeof ns.get !== 'function') return [];
  try {
    const store = createStagingDoPrelaunchStore(ns);
    const parsed = await store.prelaunchOutput({ actorEmail: FOUNDER });
    return Array.isArray(parsed?.runs) ? parsed.runs : [];
  } catch {
    return [];
  }
}

export async function runScheduledEnterpriseBriefings({ env, now = () => new Date(), cadences } = {}) {
  const engine = createEnterpriseContextEngine({ bucket: env?.VAOS_ARTIFACTS || null, now });
  const workforceRuns = await readStagingWorkforceRuns(env || {});
  const targetCadences = Array.isArray(cadences) && cadences.length
    ? cadences
    : ['daily', 'weekly', 'monthly'];
  const receipts = await engine.persistScheduledBriefings({ workforceRuns, cadences: targetCadences });
  return {
    schemaVersion: IT13_MEMORY_SCHEMA,
    entity: IT13_ENTITY,
    backend: engine.backend,
    workforceRunsCount: workforceRuns.length,
    receipts,
    actionAuthorized: false,
    businessEffectsExecuted: false,
  };
}

export function createEnterpriseMemoryHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  engineFactory = ({ env, now }) => createEnterpriseContextEngine({ bucket: env?.VAOS_ARTIFACTS || null, now }),
  readWorkforceRuns = readStagingWorkforceRuns,
  now = () => new Date(),
} = {}) {
  return async function enterpriseMemoryHandler(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET or POST required'));
    }

    let session = null;
    try { session = getSession(req); } catch {}
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const url = new URL(req.url, 'https://vaos.local');
    const engine = engineFactory({ env: req.env || {}, now });

    try {
      if (req.method === 'GET') {
        const view = (url.searchParams.get('view') || 'summary').toLowerCase();

        if (view === 'search') {
          const q = url.searchParams.get('q') || '';
          const topK = Number(url.searchParams.get('topK') || 8);
          const includeSuperseded = url.searchParams.get('includeSuperseded') === 'true';
          const hits = await engine.searchContext({ query: q, topK, includeSuperseded });
          return res.status(200).json({
            data: {
              schemaVersion: IT13_MEMORY_SCHEMA,
              entity: IT13_ENTITY,
              cin: IT13_CIN,
              backend: engine.backend,
              query: q,
              hits,
              actionAuthorized: false,
              businessEffectsExecuted: false,
            },
          });
        }

        if (view === 'decisions') {
          const status = url.searchParams.get('status') || 'active';
          const domain = url.searchParams.get('domain') || null;
          const decisions = await engine.listDecisions({ status, domain });
          return res.status(200).json({
            data: {
              schemaVersion: IT13_MEMORY_SCHEMA,
              backend: engine.backend,
              decisions,
              actionAuthorized: false,
            },
          });
        }

        if (view === 'conversations') {
          const limit = Number(url.searchParams.get('limit') || 20);
          const threadId = url.searchParams.get('threadId') || null;
          const conversations = await engine.listConversations({ limit, threadId });
          return res.status(200).json({
            data: {
              schemaVersion: IT13_MEMORY_SCHEMA,
              backend: engine.backend,
              conversations,
              actionAuthorized: false,
            },
          });
        }

        if (view === 'documents') {
          const domain = url.searchParams.get('domain') || null;
          const documents = await engine.listDocuments({ domain });
          return res.status(200).json({
            data: {
              schemaVersion: IT13_MEMORY_SCHEMA,
              backend: engine.backend,
              documents,
              actionAuthorized: false,
            },
          });
        }

        if (view === 'scheduled_briefings') {
          const snapshots = await engine.readScheduledBriefings();
          return res.status(200).json({
            data: {
              schemaVersion: IT13_MEMORY_SCHEMA,
              backend: engine.backend,
              snapshots,
              actionAuthorized: false,
              businessEffectsExecuted: false,
            },
          });
        }

        if (view === 'briefing') {
          const cadence = (url.searchParams.get('cadence') || 'daily').toLowerCase();
          const [workforceRuns, scheduledSnapshots] = await Promise.all([
            readWorkforceRuns(req.env || {}),
            engine.readScheduledBriefings(),
          ]);
          const briefing = await engine.buildBriefing({ cadence, workforceRuns });
          return res.status(200).json({
            data: {
              backend: engine.backend,
              briefing,
              scheduledSnapshot: scheduledSnapshots?.[cadence] || null,
              actionAuthorized: false,
              businessEffectsExecuted: false,
            },
          });
        }

        // Default: summary view (used to hydrate JARVIS Live & Chat context on session start)
        const [decisions, conversations, documents, workforceRuns] = await Promise.all([
          engine.listDecisions({ status: 'active' }),
          engine.listConversations({ limit: 10 }),
          engine.listDocuments(),
          readWorkforceRuns(req.env || {}),
        ]);
        const briefing = await engine.buildBriefing({ cadence: 'daily', workforceRuns });
        return res.status(200).json({
          data: {
            schemaVersion: IT13_MEMORY_SCHEMA,
            entity: IT13_ENTITY,
            cin: IT13_CIN,
            backend: engine.backend,
            retentionPolicy: IT13_RETENTION_POLICY,
            counts: {
              activeDecisions: decisions.length,
              recentConversations: conversations.length,
              indexedDocuments: documents.length,
              workforceRuns: workforceRuns.length,
            },
            activeDecisions: decisions.slice(-10),
            recentConversations: conversations.slice(-8),
            documents: documents.slice(-10),
            workforceAccomplishments: briefing.digitalEmployeeAccomplishments,
            statutoryClocks: briefing.statutoryClocks,
            riskAlerts: briefing.riskAlerts,
            actionAuthorized: false,
            businessEffectsExecuted: false,
          },
        });
      }

      // POST: governed state-changing memory operations (Founder-only, same-origin, JSON)
      if (URL.canParse(req.url) && req.headers?.origin && req.headers.origin !== new URL(req.url).origin) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
      }
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] || '')) {
        return res.status(415).json(apiError('CONTENT_TYPE_DENIED', 'JSON required'));
      }
      const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const op = b?.operation;

      if (op === 'RECORD_CONVERSATION') {
        const out = await engine.recordConversation(b);
        return res.status(201).json({ data: { ...out, actionAuthorized: false, businessEffectsExecuted: false } });
      }
      if (op === 'RECORD_DECISION') {
        const out = await engine.recordDecision(b);
        return res.status(201).json({ data: { ...out, actionAuthorized: false, businessEffectsExecuted: false } });
      }
      if (op === 'CORRECT_DECISION') {
        const out = await engine.correctDecision(b);
        return res.status(200).json({ data: { ...out, actionAuthorized: false, businessEffectsExecuted: false } });
      }
      if (op === 'INDEX_DOCUMENT') {
        const out = await engine.indexDocument(b);
        return res.status(201).json({ data: { ...out, actionAuthorized: false, businessEffectsExecuted: false } });
      }
      if (op === 'DELETE_MEMORY') {
        const out = await engine.deleteMemory(b);
        return res.status(200).json({ data: { ...out, actionAuthorized: false, businessEffectsExecuted: false } });
      }
      if (op === 'REFRESH_SCHEDULED_BRIEFINGS') {
        const workforceRuns = await readWorkforceRuns(req.env || {});
        const receipts = await engine.persistScheduledBriefings({
          workforceRuns,
          cadences: Array.isArray(b.cadences) ? b.cadences : ['daily', 'weekly', 'monthly'],
        });
        return res.status(200).json({
          data: {
            backend: engine.backend,
            workforceRunsCount: workforceRuns.length,
            receipts,
            actionAuthorized: false,
            businessEffectsExecuted: false,
          },
        });
      }

      return res.status(422).json(apiError('MEMORY_OPERATION_INVALID', 'Unsupported memory operation'));
    } catch (err) {
      const code = String(err?.code || 'MEMORY_REQUEST_INVALID');
      if (code === 'MEMORY_READBACK_FAILED' || code === 'MEMORY_STORAGE_CORRUPT' || code === 'MEMORY_CONCURRENCY_CONFLICT') {
        return res.status(503).json(apiError(code, 'Durable enterprise memory storage verification failed'));
      }
      if (code === 'MEMORY_TENANT_ISOLATION_VIOLATION') {
        return res.status(403).json(apiError(code, 'Enterprise tenant isolation violation'));
      }
      if (code === 'MEMORY_NOT_FOUND' || code === 'MEMORY_SUPERSEDE_TARGET_NOT_FOUND') {
        return res.status(404).json(apiError(code, err.message));
      }
      return res.status(422).json(apiError(code, err?.message || 'Invalid enterprise memory request'));
    }
  };
}

export default createEnterpriseMemoryHandler();
