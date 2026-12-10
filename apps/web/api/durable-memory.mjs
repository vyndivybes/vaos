/** Founder-only 3-tier durable memory API (working, episodic, procedural). */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  MEMORY_SCHEMA_VERSION,
  MEMORY_TIERS,
  MEMORY_MODALITIES,
  createDurableMemoryStore,
} from '../../../platform/memory/durable-memory-store.mjs';
import { resolveLiveRuntimeFromEnv } from '../../../platform/memory/live-runtime-adapters.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export function createDurableMemoryHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  memoryStore = null,
} = {}) {
  const defaultStore = memoryStore || createDurableMemoryStore();
  return async function durableMemoryHandler(req, res) {
    const runtime = resolveLiveRuntimeFromEnv(req?.env || {});
    const activeStore = memoryStore || (runtime.workersAiBound || runtime.durablePersistenceActive
      ? createDurableMemoryStore({ embedder: runtime.embedder, persistence: runtime.persistence })
      : defaultStore);
    res.setHeader('Cache-Control', 'no-store');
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
    const tenantId = url.searchParams.get('tenantId') || 'vaos-founder';

    try {
      if (req.method === 'GET') {
        const query = url.searchParams.get('q') || '';
        const agentId = url.searchParams.get('agentId') || null;
        const zone = url.searchParams.get('zone') || null;
        const tier = url.searchParams.get('tier') || null;
        const rawTopK = Number(url.searchParams.get('topK') || 5);
        const topK = Number.isFinite(rawTopK) ? Math.min(50, Math.max(1, Math.trunc(rawTopK))) : 5;

        const hits = await activeStore.recall({
          tenantId,
          agentId,
          tiers: tier ? [tier] : null,
          zone,
          query,
          topK,
        });
        const stats = activeStore.stats({ tenantId });
        const corrections = activeStore.listFounderCorrections({ tenantId, agentId });

        return res.status(200).json({
          data: {
            schemaVersion: MEMORY_SCHEMA_VERSION,
            tiers: MEMORY_TIERS,
            modalities: MEMORY_MODALITIES,
            tenantId,
            hits,
            founderCorrectionsCount: corrections.length,
            stats,
            runtime: {
              workersAiBound: runtime.workersAiBound,
              supabasePersistenceEnabled: runtime.supabasePersistenceEnabled,
              r2PersistenceEnabled: runtime.r2PersistenceEnabled,
              durablePersistenceActive: runtime.durablePersistenceActive,
            },
            actionAuthorized: false,
          },
        });
      }

      if (URL.canParse(req.url) && req.headers?.origin && req.headers.origin !== new URL(req.url).origin) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
      }
      if (req.headers?.['content-type'] && !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'])) {
        return res.status(415).json(apiError('CONTENT_TYPE_DENIED', 'JSON required'));
      }
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const recorded = await activeStore.record({
        ...body,
        tenantId: body.tenantId || tenantId,
      });
      return res.status(201).json({
        data: {
          stored: true,
          memoryId: recorded.memoryId,
          tenantId: recorded.tenantId,
          agentId: recorded.agentId,
          tier: recorded.tier,
          modality: recorded.modality,
          founderCorrection: recorded.founderCorrection,
          actionAuthorized: false,
        },
      });
    } catch (err) {
      if (String(err?.code || '').startsWith('MEMORY_READ_')) {
        return res.status(503).json(apiError(err.code, 'Durable memory readback unavailable or incomplete'));
      }
      return res.status(422).json(apiError(err?.code || 'MEMORY_REQUEST_INVALID', err?.code ? err.message : 'Invalid memory request'));
    }
  };
}

export default createDurableMemoryHandler();
