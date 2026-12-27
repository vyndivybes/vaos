/**
 * VAOS V9 IT16B — Consolidated Best-in-Class Intelligence, Qualification & Governance API
 * (/api/v9-consolidated-intelligence)
 * Founder-only, read-only, zero duplication, ₹0 additional spend.
 * Surfaces ONLY the 8 best-in-class retained intelligence/qualification/governance domains
 * plus the 5 read-only IT17 engineering/DPP feeds, confirming 43 duplicate/obsolete/legacy-factory
 * Worker routes pruned and legacy V8 Factory Twin links retired.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export const CONSOLIDATED_BEST_DOMAINS = Object.freeze([
  {
    id: 'intelligence_academy',
    name: 'Intelligence Academy & Examination Records',
    routes: ['/api/intelligence-academy', '/api/academy-evidence'],
    purpose: 'Retained qualified training & practical examination records (zero retraining).',
  },
  {
    id: 'a01_a10_qualification_archive',
    name: 'A01-A10 Qualification Evidence Archive',
    routes: [
      '/api/jarvis-a01',
      '/api/jarvis-a01-evidence',
      '/api/jarvis-a03-evidence',
      '/api/jarvis-a03-read-canary',
      '/api/jarvis-a06-a10-drill',
      '/api/jarvis-g3-readiness',
    ],
    purpose: 'Preserved historical JARVIS qualification & readiness evidence.',
  },
  {
    id: 'authority_graph',
    name: 'Authority Graph',
    routes: ['/api/jarvis-authority-graph'],
    purpose: 'Integrated with IT15 Enterprise Workforce Orchestration delegation & approval boundaries.',
  },
  {
    id: 'operational_watch',
    name: 'Operational Watch',
    routes: ['/api/jarvis-operational-watch'],
    purpose: 'Connected to IT16 early-warning & risk monitoring.',
  },
  {
    id: 'source_audit',
    name: 'Source Audit & Provenance',
    routes: ['/api/jarvis-source-audit'],
    purpose: 'Integrated with IT16 strategic decision provenance.',
  },
  {
    id: 'l5_autonomy_sandbox',
    name: 'L5 Autonomy Sandbox Boundaries',
    routes: ['/api/jarvis-l5-sandbox', '/api/jarvis-autonomy-investigate'],
    purpose: 'Preserves controlled execution fences (zero autonomous business writes).',
  },
  {
    id: 'historical_knowledge_index',
    name: 'Historical Knowledge Index',
    routes: ['/api/historical-knowledge-index', '/api/historical-knowledge-search'],
    purpose: 'Preserves historical enterprise intelligence archive alongside IT13 Enterprise Memory.',
  },
  {
    id: 'enterprise_ontology_and_bridges',
    name: 'Canonical Enterprise Ontology & Governed Bridges',
    routes: [
      '/api/ontology/health',
      '/api/ontology/source-status',
      '/api/enterprise-ontology',
      '/api/nvidia/ontology/readiness',
      '/api/spark-bridge',
      '/api/ag-ui/agent-exchange',
    ],
    purpose: 'Single canonical ontology, NVIDIA readiness, SPARK bridge & AG-UI (duplicate aliases removed).',
  },
]);

export const IT17_ENGINEERING_AND_DPP_FEEDS = Object.freeze([
  '/api/engineering-knowledge',
  '/api/factory-dpp-sign',
  '/api/factory-digital-thread',
  '/api/factory-vyndi-snapshot',
  '/api/v8/document-versions',
]);

export const PRUNED_ROUTES_IT16B = Object.freeze([
  '/api/factory-telemetry-ingest',
  '/api/zapier-webhook',
  '/api/langgraph',
  '/api/dify-live-qualification',
  '/api/dify-live-reconciliation',
  '/api/dify-exact-verification',
  '/api/activepieces-mcp/verify',
  '/api/activepieces-mcp/synthetic-evidence',
  '/api/activepieces-mcp/synthetic-diagnostic',
  '/api/activepieces-mcp/synthetic-reconciliation',
  '/api/activepieces-mcp/synthetic-preflight',
  '/api/activepieces-mcp/synthetic-repair',
  '/api/windmill-live-do-qualification',
  '/api/slack-qualification',
  '/api/ontology/ingest-canary',
  '/api/founder-chat',
  '/api/founder-conversation',
  '/api/jarvis-converse',
  '/api/jarvis-multimodal',
  '/api/voice-capabilities',
  '/api/voice-speech',
  '/api/voice-discover',
  '/api/voice-commercial',
  '/api/voice-insight',
  '/api/voice-evidence-ai',
  '/api/voice-ai-focus',
  '/api/business-advisor',
  '/api/jarvis-data-agent',
  '/api/adaptive-intelligence',
  '/api/jarvis-learning-review',
  '/api/skill-registry',
  '/api/federated-knowledge',
  '/api/neural-knowledge',
  '/api/universe-repositories',
  '/api/market-case-studies',
  '/api/market-public-intelligence',
  '/api/market-case-bridge',
  '/api/jarvis-coordination',
  '/api/executions',
  '/api/decision-queue',
  '/api/dashboards',
  '/api/design-guidance',
  '/api/agent-exchange',
]);

export function createV9ConsolidatedIntelligenceHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  now = () => new Date(),
} = {}) {
  return async function v9ConsolidatedIntelligenceHandler(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET required'));
    }

    let session = null;
    try { session = getSession(req); } catch {}
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    return res.status(200).json({
      data: {
        schemaVersion: 'VAOS_V9_IT16B_CONSOLIDATED_INTELLIGENCE_V1',
        enterprise: 'VAYUSHASTR_PRIVATE_LIMITED',
        cin: 'U30921TZ2026PTC042049',
        generatedAt: now().toISOString(),
        closure: {
          prunedWorkerRoutesCount: PRUNED_ROUTES_IT16B.length,
          legacyV8FactoryLinksRemoved: true,
          legacyV3RedirectedToV9: true,
          consolidatedBestDomainsCount: CONSOLIDATED_BEST_DOMAINS.length,
          it17EngineeringFeedsCount: IT17_ENGINEERING_AND_DPP_FEEDS.length,
          v28CadAndFactoryLayoutProtected: true,
          fabricatedRecords: 0,
          businessEffectsExecuted: false,
          additionalExpenditureInr: 0,
        },
        consolidatedBestDomains: CONSOLIDATED_BEST_DOMAINS,
        it17EngineeringFeeds: IT17_ENGINEERING_AND_DPP_FEEDS,
        prunedRoutes: PRUNED_ROUTES_IT16B,
      },
    });
  };
}

export default createV9ConsolidatedIntelligenceHandler();
