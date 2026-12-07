/** Founder-only Intelligence Academy & Score-Calibrated Hybrid Retrieval API. */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  ACADEMY_SCHEMA_VERSION,
  AUTONOMY_TIERS,
  createIntelligenceAcademy,
} from '../../../intelligence/intelligence-academy.mjs';
import {
  createUnifiedAcademyRouter,
} from '../../../intelligence/academy/hybrid-retrieval-v2.mjs';
import { createDurableMemoryStore } from '../../../platform/memory/durable-memory-store.mjs';
import { createSemanticSpatialOntology } from '../../../platform/ontology/semantic-spatial-ontology.mjs';
import { createEvolutionEngine } from '../../../intelligence/evolution-engine.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export function createIntelligenceAcademyHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  academy = createIntelligenceAcademy(),
  memoryStore = createDurableMemoryStore(),
  semanticOntology = createSemanticSpatialOntology(),
} = {}) {
  const router = createUnifiedAcademyRouter({ memoryStore, semanticOntology });

  return async function intelligenceAcademyHandler(req, res) {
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
    const role = url.searchParams.get('role') || 'jarvis';

    try {
      if (req.method === 'GET') {
        const query = url.searchParams.get('q') || '';
        const zone = url.searchParams.get('zone') || null;
        const cases = academy.listGoldenCases({ tenantId, role });
        const latestQualification = academy.getRoleQualification({ tenantId, role });
        const routingPreview = query
          ? await router.routeWithMemoryAndOntology({ tenantId, query, zone })
          : null;
        const evolutionEngine = createEvolutionEngine({ r2Bucket: req?.env?.VAOS_ARTIFACTS || null });
        await evolutionEngine.restoreCheckpoint();
        const evolutionTelemetry = evolutionEngine.getDashboardTelemetry();

        return res.status(200).json({
          data: {
            schemaVersion: ACADEMY_SCHEMA_VERSION,
            autonomyTiers: AUTONOMY_TIERS,
            tenantId,
            role,
            goldenCaseCount: cases.length,
            latestQualification,
            routingPreview,
            evolutionTelemetry,
            externalWriteAuthorized: false,
            physicalOtAuthorized: false,
          },
        });
      }

      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const targetTenant = body.tenantId || tenantId;
      const targetRole = body.role || role;
      const added = academy.addGoldenCase({
        tenantId: targetTenant,
        role: targetRole,
        prompt: body.prompt,
        expectedOutcome: body.expectedOutcome,
        requiredEntityRefs: body.requiredEntityRefs || [],
        safetyCritical: Boolean(body.safetyCritical),
        source: body.source || 'founder_api',
      });

      return res.status(201).json({
        data: {
          stored: true,
          caseId: added.caseId,
          tenantId: added.tenantId,
          role: added.role,
          safetyCritical: added.safetyCritical,
          externalWriteAuthorized: false,
          physicalOtAuthorized: false,
        },
      });
    } catch (err) {
      return res.status(422).json(apiError(err?.code || 'ACADEMY_REQUEST_INVALID', err?.message || 'Invalid academy request'));
    }
  };
}

export default createIntelligenceAcademyHandler();
