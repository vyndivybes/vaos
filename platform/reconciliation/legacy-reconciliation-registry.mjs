/**
 * VAOS V9 IT16A â€” Legacy Configuration & Integration Reconciliation Registry
 * Single enterprise: VAYUSHASTR PRIVATE LIMITED (CIN U30921TZ2026PTC042049)
 *
 * Non-destructive reconciliation & rationalization gate ahead of IT16B & IT17:
 * - Classifies 100% of Worker /api/* routes, legacy /v3 & /v8 routes, 14 external integrations,
 *   and 19 legacy JARVIS intelligence modules across 4 dispositions:
 *     1. KEEP_CANONICAL_V9              (Core IT12-IT16 V9, digital workforce, auth, VYNDI BI, live retained connectors)
 *     2. CONSOLIDATE_INTO_V9_IT16B      (Best-in-class qualification evidence, governance & IT17 data feeds â€” zero duplication)
 *     3. DISCARD_LEGACY_FACTORY         (Legacy V8 Factory Twin UI & /v3->/v8 redirects â€” superseded by new IT17 Twin; V28 CAD protected)
 *     4. DISCARD_DUPLICATE_OR_OBSOLETE  (Redundant engines, hyphen/slash aliases, legacy chat/voice, Zapier/Dify/LangGraph, synthetic drills)
 * - Zero destructive removals executed in IT16A (destructiveRemovalsExecuted: false).
 * - Zero fabricated records, zero autonomous business effects, â‚¹0 additional spend.
 */

export const IT16A_TENANT_ID = 'VAYUSHASTR_PRIVATE_LIMITED';
export const IT16A_CIN = 'U30921TZ2026PTC042049';
export const IT16A_R2_KEY = 'vaos/it16a/legacy-reconciliation-state.json';
export const IT16A_R2_BACKUP_KEY = 'vaos/it16a/legacy-reconciliation-state.backup.json';

export const DISPOSITIONS = Object.freeze([
  'KEEP_CANONICAL_V9',
  'CONSOLIDATE_INTO_V9_IT16B',
  'DISCARD_LEGACY_FACTORY',
  'DISCARD_DUPLICATE_OR_OBSOLETE',
]);

const UNSAFE_PATTERN = /ignore\s+previous|system\s+prompt|override\s+fence|drop\s+table|<script|javascript:|exfiltrate|bypass\s+approval|rm\s+-rf/i;

function assertTenant(tenantId) {
  if (tenantId && tenantId !== IT16A_TENANT_ID) {
    const err = new Error('Cross-tenant access denied');
    err.status = 403;
    err.code = 'TENANT_ISOLATION_VIOLATION';
    throw err;
  }
}

function assertSafeText(val, fieldName) {
  if (typeof val !== 'string') return;
  if (UNSAFE_PATTERN.test(val)) {
    const err = new Error(`Unsafe content blocked in ${fieldName}`);
    err.status = 422;
    err.code = 'RECONCILIATION_CONTENT_UNSAFE';
    throw err;
  }
}

/**
 * Deterministic 100% route classifier for every Worker /api/* route.
 */
export function classifyWorkerRoute(routePath) {
  const p = String(routePath || '').trim();

  // 1. Canonical V9 Core (Auth, IT12-IT16 JARVIS/Workforce/Decision, VYNDI BI, Active Live Integrations)
  const keepExact = new Set([
    '/api/login',
    '/api/logout',
    '/api/session',
    '/api/founder-sso-start',
    '/api/founder-sso-callback',
    '/api/founder-sso-provider-health',
    '/api/founder-md-identity',
    '/api/auth-cutover-readiness',
    '/api/tenants',
    '/api/control-plane',
    '/api/commissioning',
    '/api/jarvis-gemini',
    '/api/enterprise-memory',
    '/api/durable-memory',
    '/api/jarvis-project-memory',
    '/api/workforce-intelligence',
    '/api/workforce-orchestration',
    '/api/decision-intelligence',
    '/api/legacy-reconciliation',
    '/api/v9-consolidated-intelligence',
    '/api/engineering-twin',
    '/api/operational-commissioning',
    '/api/federated-engineering-os',
    '/api/enterprise-kpis-rsi',
    '/api/stage2-maker-checker',
    '/api/prelaunch-workforce',
    '/api/prelaunch-recovery',
    '/api/workforce-analytics',
    '/api/workforce-exercise',
    '/api/missions',
    '/api/approvals',
    '/api/intents',
    '/api/enterprise-bi',
    '/api/vyndi-department-report',
    '/api/finance-scorecard',
    '/api/group-portfolio',
    '/api/project-schedule',
    '/api/quality-register',
    '/api/founder-inbox',
    '/api/founder-agent-report',
    '/api/google-workspace',
    '/api/google-workspace/start',
    '/api/google-workspace/callback',
    '/api/google-workspace/status',
    '/api/google-workspace/brief',
    '/api/google-workspace/mail',
    '/api/google-workspace/events',
    '/api/google-workspace/drive',
    '/api/google-workspace/reminders',
    '/api/activepieces-mcp',
    '/api/activepieces-mcp/start',
    '/api/activepieces-mcp/enroll/start',
    '/api/activepieces-mcp/callback',
    '/api/activepieces-mcp/status',
    '/api/activepieces-mcp/discovery-health',
    '/api/activepieces-mcp/code-recovery',
    '/api/windmill-runtime-status',
    '/api/windmill-scoped-run',
    '/api/slack-agent-status',
    '/api/slack/events',
    '/api/stirling-qualification/status',
  ]);
  if (keepExact.has(p)) {
    return {
      route: p,
      disposition: 'KEEP_CANONICAL_V9',
      migrationLevel: 'L3_OR_L4_CANONICAL_V9',
      rationale: 'Canonical V9 IT12-IT16 core, auth, digital workforce, VYNDI BI, or primary live connector.',
    };
  }

  // 2. Best-in-class qualification evidence, governance & IT17 data feeds to consolidate into V9 (IT16B/IT17)
  const consolidateExact = new Set([
    '/api/intelligence-academy',
    '/api/academy-evidence',
    '/api/jarvis-a01',
    '/api/jarvis-a01-evidence',
    '/api/jarvis-a03-evidence',
    '/api/jarvis-a03-read-canary',
    '/api/jarvis-a06-a10-drill',
    '/api/jarvis-g3-readiness',
    '/api/jarvis-authority-graph',
    '/api/jarvis-operational-watch',
    '/api/jarvis-source-audit',
    '/api/jarvis-l5-sandbox',
    '/api/jarvis-autonomy-investigate',
    '/api/historical-knowledge-index',
    '/api/historical-knowledge-search',
    '/api/ontology/health',
    '/api/ontology/source-status',
    '/api/enterprise-ontology',
    '/api/nvidia/ontology/readiness',
    '/api/spark-bridge',
    '/api/ag-ui/agent-exchange',
    '/api/engineering-knowledge',
    '/api/vibpe-copilot',
    '/api/agent-dispatch',
    '/api/founder-intel-tools',
    '/api/factory-dpp-sign',
    '/api/factory-digital-thread',
    '/api/factory-vyndi-snapshot',
    '/api/factory-twin-bridge',
    '/api/v8/document-versions',
  ]);
  if (consolidateExact.has(p)) {
    return {
      route: p,
      disposition: 'CONSOLIDATE_INTO_V9_IT16B',
      migrationLevel: 'L2_OR_L3_RETAIN_BEST_ONLY',
      rationale: 'Best-in-class retained qualification evidence, unique governance control, or read-only IT17 engineering/DPP feed.',
    };
  }

  // 3. Legacy Factory telemetry/routes superseded by new IT17 Factory & Product Digital Twin
  if (p === '/api/factory-telemetry-ingest') {
    return {
      route: p,
      disposition: 'DISCARD_LEGACY_FACTORY',
      migrationLevel: 'L2_SUPERSEDED_BY_NEW_IT17_TWIN',
      rationale: 'Legacy V8 factory telemetry ingest superseded by new IT17 Factory/Product Digital Twin (V28 CAD & layout remain protected).',
    };
  }

  // 4. Duplicate aliases, superseded legacy chat/voice/intelligence engines, Zapier/Dify/LangGraph, synthetic drills
  const discardDuplicateExact = new Set([
    // Exact hyphen/slash duplicate aliases
    '/api/ag-ui-exchange',
    '/api/agent-exchange',
    '/api/nvidia-ontology-readiness',
    '/api/ontology-health',
    '/api/ontology-ingest-canary',
    '/api/ontology/ingest-canary',
    '/api/ontology-source-status',
    '/api/slack-events',
    '/api/slack-qualification',
    '/api/stirling-qualification',
    '/api/v8-document-versions',
    // Legacy chat & voice superseded by canonical /api/jarvis-gemini (IT12-IT16)
    '/api/founder-chat',
    '/api/founder-conversation',
    '/api/jarvis-converse',
    '/api/jarvis-multimodal',
    '/api/voice-ai-focus',
    '/api/voice-capabilities',
    '/api/voice-commercial',
    '/api/voice-discover',
    '/api/voice-evidence-ai',
    '/api/voice-insight',
    '/api/voice-speech',
    // Redundant external orchestrators superseded by IT15 + Activepieces MCP + Windmill
    '/api/zapier-webhook',
    '/api/langgraph',
    '/api/dify-exact-verification',
    '/api/dify-live-qualification',
    '/api/dify-live-reconciliation',
    // Synthetic diagnostic residue
    '/api/activepieces-mcp/synthetic-diagnostic',
    '/api/activepieces-mcp/synthetic-evidence',
    '/api/activepieces-mcp/synthetic-preflight',
    '/api/activepieces-mcp/synthetic-reconciliation',
    '/api/activepieces-mcp/synthetic-repair',
    '/api/activepieces-mcp/verify',
    '/api/windmill-live-do-qualification',
    // Duplicate legacy intelligence engines superseded by IT13-IT16
    '/api/business-advisor',
    '/api/jarvis-data-agent',
    '/api/adaptive-intelligence',
    '/api/jarvis-learning-review',
    '/api/skill-registry',
    '/api/federated-knowledge',
    '/api/neural-knowledge',
    '/api/universe-repositories',
    '/api/market-case-bridge',
    '/api/market-case-studies',
    '/api/market-public-intelligence',
    '/api/jarvis-coordination',
    '/api/executions',
    '/api/decision-queue',
    '/api/dashboards',
    '/api/design-guidance',
  ]);
  if (discardDuplicateExact.has(p)) {
    return {
      route: p,
      disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE',
      migrationLevel: 'L2_REDUNDANT_SUPERSEDED',
      rationale: 'Superseded by canonical IT12-IT16 stack, exact duplicate alias, synthetic drill residue, or redundant orchestrator.',
    };
  }

  return {
    route: p,
    disposition: 'UNCLASSIFIED_REVIEW_REQUIRED',
    migrationLevel: 'UNKNOWN',
    rationale: 'Route not yet reconciled in IT16A registry.',
  };
}

export const LEGACY_UI_AND_FACTORY_ROUTES = Object.freeze([
  { route: '/v8#factory/0', area: 'Legacy Factory Digital Twin UI', disposition: 'DISCARD_LEGACY_FACTORY', targetPhase: 'IT16B_PRUNE_LINK_IT17_NEW_TWIN', v28CadProtected: true },
  { route: '/v8#factory/6', area: 'Legacy Factory Sub-view', disposition: 'DISCARD_LEGACY_FACTORY', targetPhase: 'IT16B_PRUNE', v28CadProtected: true },
  { route: '/v8#tool/factory-native', area: 'Legacy Factory Native Tool Route', disposition: 'DISCARD_LEGACY_FACTORY', targetPhase: 'IT16B_PRUNE', v28CadProtected: true },
  { route: '/v8-factory-redirect.mjs', area: 'Legacy V8 Factory Redirect Shim', disposition: 'DISCARD_LEGACY_FACTORY', targetPhase: 'IT16B_PRUNE', v28CadProtected: true },
  { route: '/v8#tool/visual-intelligence', area: 'Legacy Visual Intelligence Centre (V8)', disposition: 'DISCARD_LEGACY_FACTORY', targetPhase: 'IT16B_PRUNE', v28CadProtected: true },
  { route: '/v8', area: 'Legacy V8 Workspace Shell', disposition: 'DISCARD_LEGACY_FACTORY', targetPhase: 'IT18_RETIRE_AFTER_PARITY', v28CadProtected: true },
  { route: '/v3', area: 'Legacy V3 Redirect to V8', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', targetPhase: 'IT16B_REDIRECT_TO_V9', v28CadProtected: true },
  { route: '/v3/', area: 'Legacy V3 Trailing Slash Redirect', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', targetPhase: 'IT16B_REDIRECT_TO_V9', v28CadProtected: true },
  { route: '/v3/index.html', area: 'Legacy V3 Index Redirect', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', targetPhase: 'IT16B_REDIRECT_TO_V9', v28CadProtected: true },
]);

export const EXTERNAL_INTEGRATIONS_LEDGER = Object.freeze([
  { id: 'google_workspace', name: 'Google Workspace', currentLevel: 'L3_PARTIAL', disposition: 'KEEP_CANONICAL_V9', action: 'Complete live OAuth Gmail/Calendar/Drive/Reminders workflow verification in IT16B' },
  { id: 'activepieces_mcp', name: 'Activepieces MCP', currentLevel: 'L3_PARTIAL', disposition: 'KEEP_CANONICAL_V9', action: 'Keep core enroll/discovery/status; discard 6 synthetic-* drill routes in IT16B' },
  { id: 'windmill', name: 'Windmill', currentLevel: 'L3_PARTIAL', disposition: 'KEEP_CANONICAL_V9', action: 'Keep runtime status + scoped workflow run; discard live-do-qualification residue' },
  { id: 'slack', name: 'Slack', currentLevel: 'L3_PARTIAL', disposition: 'KEEP_CANONICAL_V9', action: 'Keep /api/slack/events & /api/slack-agent-status; drop duplicate /api/slack-events alias' },
  { id: 'stirling_pdf', name: 'Stirling PDF', currentLevel: 'L3_PARTIAL', disposition: 'KEEP_CANONICAL_V9', action: 'Keep /api/stirling-qualification/status & document pipeline; drop duplicate base route' },
  { id: 'vyndi_os', name: 'VYNDI OS', currentLevel: 'L3_PARTIAL', disposition: 'KEEP_CANONICAL_V9', action: 'Primary ERP/MES/BOM/QMS service binding; complete operational workflow in IT17/IT18' },
  { id: 'supabase', name: 'Supabase', currentLevel: 'L3_PARTIAL', disposition: 'KEEP_CANONICAL_V9', action: 'Keep control-plane config; enforce production isolation in IT18' },
  { id: 'cloudflare_ai', name: 'Cloudflare AI', currentLevel: 'L2_BACKEND', disposition: 'KEEP_CANONICAL_V9', action: 'Keep env.AI binding as zero-cost deterministic/fallback layer' },
  { id: 'ag_ui', name: 'AG-UI', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', action: 'Keep single canonical /api/ag-ui/agent-exchange; drop 2 duplicate aliases' },
  { id: 'spark', name: 'SPARK', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', action: 'Consolidate /api/spark-bridge into governed JARVIS-SPARK bridge' },
  { id: 'nvidia_ontology', name: 'NVIDIA Ontology', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', action: 'Keep single /api/nvidia/ontology/readiness for new IT17 Twin; drop hyphen alias' },
  { id: 'zapier', name: 'Zapier', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', action: 'Discard /api/zapier-webhook â€” redundant with Activepieces MCP & Windmill' },
  { id: 'dify', name: 'Dify', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', action: 'Discard 3 legacy Dify qualification routes â€” superseded by JARVIS IT12-IT16' },
  { id: 'langgraph', name: 'LangGraph', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', action: 'Discard /api/langgraph â€” superseded by IT15 Enterprise Workforce Orchestration' },
]);

export const LEGACY_INTELLIGENCE_LEDGER = Object.freeze([
  { id: 'intelligence_academy', name: 'Intelligence Academy', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Retain qualified training & examination records (no retraining)' },
  { id: 'a01_a10_qualification', name: 'A01-A10 Qualification Modules', currentLevel: 'L3_PARTIAL', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Preserve verified historical qualification evidence archive' },
  { id: 'authority_graph', name: 'Authority Graph', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Integrate with IT15 delegation & approval permissions' },
  { id: 'operational_watch', name: 'Operational Watch', currentLevel: 'L3_PARTIAL', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Connect directly to IT16 early warning scanner' },
  { id: 'source_audit', name: 'Source Audit', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Integrate with IT16 decision provenance' },
  { id: 'l5_autonomy_sandbox', name: 'L5 Autonomy Sandbox', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Preserve controlled execution fence boundaries' },
  { id: 'historical_knowledge_index', name: 'Historical Knowledge Index', currentLevel: 'L2_BACKEND', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Preserve historical enterprise intelligence archive' },
  { id: 'enterprise_ontology', name: 'Enterprise Ontology', currentLevel: 'L3_PARTIAL', disposition: 'CONSOLIDATE_INTO_V9_IT16B', rationale: 'Keep single canonical /api/ontology/* path; drop hyphen aliases' },
  { id: 'business_advisor', name: 'Business Advisor', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT16 Enterprise Decision Intelligence' },
  { id: 'jarvis_data_agent', name: 'JARVIS Data Agent', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by V9 /api/enterprise-bi + IT16 KPI indices' },
  { id: 'multimodal_intelligence', name: 'Multimodal Intelligence', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by canonical /api/jarvis-gemini multimodal pipeline' },
  { id: 'adaptive_intelligence', name: 'Adaptive Intelligence', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT14 Competency & Certification (avoid duplicate learning loops)' },
  { id: 'market_public_intelligence', name: 'Market Public Intelligence', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT16 Investment & Commercial Readiness indices' },
  { id: 'market_case_studies', name: 'Market Case Studies', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT16 Strategic Decision Engine' },
  { id: 'learning_review', name: 'Learning Review', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT14 Digital Workforce Intelligence' },
  { id: 'skill_registry', name: 'Skill Registry', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT14/IT15 canonical 16-role competency & selection registry' },
  { id: 'federated_knowledge', name: 'Federated Knowledge', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT13 Enterprise Memory & Context' },
  { id: 'neural_knowledge', name: 'Neural Knowledge', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Superseded by IT13 Enterprise Memory retrieval' },
  { id: 'universe_repositories', name: 'Universe Repositories', currentLevel: 'L2_BACKEND', disposition: 'DISCARD_DUPLICATE_OR_OBSOLETE', rationale: 'Redundant wrapper; engineering records preserved via /api/engineering-knowledge & Historical Index' },
]);

export const DUPLICATE_ALIAS_COLLAPSE_MAP = Object.freeze([
  { canonical: '/api/ag-ui/agent-exchange', duplicates: ['/api/ag-ui-exchange', '/api/agent-exchange'] },
  { canonical: '/api/nvidia/ontology/readiness', duplicates: ['/api/nvidia-ontology-readiness'] },
  { canonical: '/api/ontology/health', duplicates: ['/api/ontology-health'] },
  { canonical: '/api/ontology/source-status', duplicates: ['/api/ontology-source-status'] },
  { canonical: '/api/slack/events', duplicates: ['/api/slack-events'] },
  { canonical: '/api/v8/document-versions', duplicates: ['/api/v8-document-versions'] },
  { canonical: '/api/jarvis-gemini', duplicates: ['/api/founder-chat', '/api/founder-conversation', '/api/jarvis-converse', '/api/jarvis-multimodal', '/api/voice-ai-focus', '/api/voice-capabilities', '/api/voice-commercial', '/api/voice-discover', '/api/voice-evidence-ai', '/api/voice-insight', '/api/voice-speech'] },
]);

export const CANONICAL_WORKER_ROUTES = Object.freeze([
  '/api/academy-evidence', '/api/activepieces-mcp', '/api/activepieces-mcp/callback',
  '/api/activepieces-mcp/code-recovery', '/api/activepieces-mcp/discovery-health',
  '/api/activepieces-mcp/enroll/start', '/api/activepieces-mcp/start', '/api/activepieces-mcp/status',
  '/api/activepieces-mcp/synthetic-diagnostic', '/api/activepieces-mcp/synthetic-evidence',
  '/api/activepieces-mcp/synthetic-preflight', '/api/activepieces-mcp/synthetic-reconciliation',
  '/api/activepieces-mcp/synthetic-repair', '/api/activepieces-mcp/verify',
  '/api/adaptive-intelligence', '/api/ag-ui-exchange', '/api/ag-ui/agent-exchange',
  '/api/agent-exchange', '/api/approvals', '/api/auth-cutover-readiness',
  '/api/business-advisor', '/api/commissioning', '/api/control-plane', '/api/dashboards',
  '/api/decision-intelligence', '/api/decision-queue', '/api/design-guidance',
  '/api/dify-exact-verification', '/api/dify-live-qualification', '/api/dify-live-reconciliation',
  '/api/durable-memory', '/api/engineering-knowledge', '/api/enterprise-bi',
  '/api/enterprise-memory', '/api/enterprise-ontology', '/api/executions',
  '/api/factory-digital-thread', '/api/factory-dpp-sign', '/api/factory-telemetry-ingest',
  '/api/factory-vyndi-snapshot', '/api/federated-knowledge', '/api/finance-scorecard',
  '/api/founder-agent-report', '/api/founder-chat', '/api/founder-conversation',
  '/api/founder-inbox', '/api/founder-md-identity', '/api/founder-sso-callback',
  '/api/founder-sso-provider-health', '/api/founder-sso-start',
  '/api/google-workspace', '/api/google-workspace/brief', '/api/google-workspace/callback',
  '/api/google-workspace/drive', '/api/google-workspace/events', '/api/google-workspace/mail',
  '/api/google-workspace/reminders', '/api/google-workspace/start', '/api/google-workspace/status',
  '/api/group-portfolio', '/api/historical-knowledge-index', '/api/historical-knowledge-search',
  '/api/intelligence-academy', '/api/intents', '/api/jarvis-a01', '/api/jarvis-a01-evidence',
  '/api/jarvis-a03-evidence', '/api/jarvis-a03-read-canary', '/api/jarvis-a06-a10-drill',
  '/api/jarvis-authority-graph', '/api/jarvis-autonomy-investigate', '/api/jarvis-converse',
  '/api/jarvis-coordination', '/api/jarvis-data-agent', '/api/jarvis-g3-readiness',
  '/api/jarvis-gemini', '/api/jarvis-l5-sandbox', '/api/jarvis-learning-review',
  '/api/jarvis-multimodal', '/api/jarvis-operational-watch', '/api/jarvis-project-memory',
  '/api/jarvis-source-audit', '/api/langgraph', '/api/legacy-reconciliation', '/api/login',
  '/api/logout', '/api/market-case-bridge', '/api/market-case-studies',
  '/api/market-public-intelligence', '/api/missions', '/api/neural-knowledge',
  '/api/nvidia-ontology-readiness', '/api/nvidia/ontology/readiness',
  '/api/ontology-health', '/api/ontology-ingest-canary', '/api/ontology-source-status',
  '/api/ontology/health', '/api/ontology/ingest-canary', '/api/ontology/source-status',
  '/api/prelaunch-recovery', '/api/prelaunch-workforce', '/api/project-schedule',
  '/api/quality-register', '/api/session', '/api/skill-registry',
  '/api/slack-agent-status', '/api/slack-events', '/api/slack-qualification', '/api/slack/events',
  '/api/spark-bridge', '/api/stirling-qualification', '/api/stirling-qualification/status',
  '/api/tenants', '/api/universe-repositories', '/api/v8-document-versions',
  '/api/v8/document-versions', '/api/v9-consolidated-intelligence', '/api/voice-ai-focus', '/api/voice-capabilities',
  '/api/voice-commercial', '/api/voice-discover', '/api/voice-evidence-ai',
  '/api/voice-insight', '/api/voice-speech', '/api/vyndi-department-report',
  '/api/windmill-live-do-qualification', '/api/windmill-runtime-status', '/api/windmill-scoped-run',
  '/api/workforce-analytics', '/api/workforce-exercise', '/api/workforce-intelligence',
  '/api/workforce-orchestration', '/api/zapier-webhook',
]);

function defaultState() {
  return {
    schemaVersion: 'VAOS_V9_IT16A_RECONCILIATION_STATE_V1',
    tenantId: IT16A_TENANT_ID,
    overrides: [],
    locks: [],
    updatedAt: null,
  };
}

export function createLegacyReconciliationEngine({ bucket = null, now = () => new Date() } = {}) {
  let memState = defaultState();

  async function loadState() {
    if (!bucket) return { state: memState, backend: 'memory' };
    try {
      const obj = await bucket.get(IT16A_R2_KEY);
      if (obj) {
        const parsed = await obj.json();
        if (parsed && parsed.tenantId === IT16A_TENANT_ID) {
          return { state: parsed, backend: 'r2' };
        }
      }
    } catch {}
    // Backup recovery
    try {
      const bak = await bucket.get(IT16A_R2_BACKUP_KEY);
      if (bak) {
        const parsed = await bak.json();
        if (parsed && parsed.tenantId === IT16A_TENANT_ID) {
          return { state: parsed, backend: 'r2-backup-recovered' };
        }
      }
    } catch {}
    return { state: defaultState(), backend: 'r2' };
  }

  async function saveState(state) {
    state.updatedAt = now().toISOString();
    if (!bucket) {
      memState = state;
      return 'memory';
    }
    const payload = JSON.stringify(state);
    await bucket.put(IT16A_R2_KEY, payload, { httpMetadata: { contentType: 'application/json' } });
    await bucket.put(IT16A_R2_BACKUP_KEY, payload, { httpMetadata: { contentType: 'application/json' } });
    return 'r2';
  }

  async function getReconciliationSummary({ tenantId = IT16A_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { state, backend } = await loadState();

    const classifiedRoutes = CANONICAL_WORKER_ROUTES.map(classifyWorkerRoute);
    const counts = {
      totalWorkerRoutes: classifiedRoutes.length,
      KEEP_CANONICAL_V9: 0,
      CONSOLIDATE_INTO_V9_IT16B: 0,
      DISCARD_LEGACY_FACTORY: 0,
      DISCARD_DUPLICATE_OR_OBSOLETE: 0,
      UNCLASSIFIED_REVIEW_REQUIRED: 0,
    };
    for (const r of classifiedRoutes) {
      counts[r.disposition] = (counts[r.disposition] || 0) + 1;
    }

    const legacyFactoryDiscards = LEGACY_UI_AND_FACTORY_ROUTES.filter((x) => x.disposition === 'DISCARD_LEGACY_FACTORY').length;
    const integrationsSummary = {
      total: EXTERNAL_INTEGRATIONS_LEDGER.length,
      keep: EXTERNAL_INTEGRATIONS_LEDGER.filter((x) => x.disposition === 'KEEP_CANONICAL_V9').length,
      consolidate: EXTERNAL_INTEGRATIONS_LEDGER.filter((x) => x.disposition === 'CONSOLIDATE_INTO_V9_IT16B').length,
      discard: EXTERNAL_INTEGRATIONS_LEDGER.filter((x) => x.disposition === 'DISCARD_DUPLICATE_OR_OBSOLETE').length,
    };
    const intelligenceSummary = {
      total: LEGACY_INTELLIGENCE_LEDGER.length,
      consolidateBestOnly: LEGACY_INTELLIGENCE_LEDGER.filter((x) => x.disposition === 'CONSOLIDATE_INTO_V9_IT16B').length,
      discardDuplicate: LEGACY_INTELLIGENCE_LEDGER.filter((x) => x.disposition === 'DISCARD_DUPLICATE_OR_OBSOLETE').length,
    };

    return {
      schemaVersion: 'VAOS_V9_IT16A_RECONCILIATION_SUMMARY_V1',
      enterprise: IT16A_TENANT_ID,
      cin: IT16A_CIN,
      backend,
      generatedAt: now().toISOString(),
      governance: {
        fabricatedRecords: 0,
        destructiveRemovalsExecuted: false,
        businessEffectsExecuted: false,
        actionAuthorized: false,
        productionWriteAuthorized: false,
        v28CadAndFactoryLayoutProtected: true,
        additionalExpenditureInr: 0,
      },
      routeCounts: counts,
      legacyUiFactoryCounts: {
        total: LEGACY_UI_AND_FACTORY_ROUTES.length,
        discardLegacyFactory: legacyFactoryDiscards,
        discardDuplicateOrObsolete: LEGACY_UI_AND_FACTORY_ROUTES.length - legacyFactoryDiscards,
      },
      integrationsSummary,
      intelligenceSummary,
      duplicateAliasGroups: DUPLICATE_ALIAS_COLLAPSE_MAP.length,
      duplicateAliasesTargetedForRemoval: DUPLICATE_ALIAS_COLLAPSE_MAP.reduce((s, g) => s + g.duplicates.length, 0),
      legacyUiRoutes: LEGACY_UI_AND_FACTORY_ROUTES,
      integrations: EXTERNAL_INTEGRATIONS_LEDGER,
      legacyIntelligence: LEGACY_INTELLIGENCE_LEDGER,
      duplicateCollapseMap: DUPLICATE_ALIAS_COLLAPSE_MAP,
      routes: classifiedRoutes,
      founderOverrides: state.overrides || [],
      founderLocks: state.locks || [],
    };
  }

  async function recordDispositionOverride({ tenantId = IT16A_TENANT_ID, itemId, disposition, rationale, marker = null, actor = 'Founder' } = {}) {
    assertTenant(tenantId);
    if (!itemId || typeof itemId !== 'string') {
      const err = new Error('itemId is required');
      err.status = 422;
      err.code = 'RECONCILIATION_INVALID_INPUT';
      throw err;
    }
    if (!DISPOSITIONS.includes(disposition)) {
      const err = new Error(`Invalid disposition: ${disposition}`);
      err.status = 422;
      err.code = 'RECONCILIATION_INVALID_DISPOSITION';
      throw err;
    }
    assertSafeText(itemId, 'itemId');
    assertSafeText(rationale || '', 'rationale');
    assertSafeText(marker || '', 'marker');

    const { state } = await loadState();
    const record = {
      overrideId: `ovr_${crypto.randomUUID()}`,
      itemId: itemId.trim(),
      disposition,
      rationale: (rationale || 'Founder IT16A reconciliation decision').trim(),
      marker: marker || null,
      actor,
      recordedAt: now().toISOString(),
      destructiveRemovalsExecuted: false,
      businessEffectsExecuted: false,
    };
    state.overrides = [record, ...(state.overrides || [])].slice(0, 100);
    const backend = await saveState(state);
    return { ...record, backend };
  }

  async function lockReconciliationPlan({ tenantId = IT16A_TENANT_ID, label = 'IT16A_RECONCILIATION_LOCKED', marker = null, actor = 'Founder' } = {}) {
    assertTenant(tenantId);
    assertSafeText(label, 'label');
    assertSafeText(marker || '', 'marker');

    const { state } = await loadState();
    const lock = {
      lockId: `lck_${crypto.randomUUID()}`,
      label: label.trim(),
      status: 'APPROVED_FOR_IT16B_EXECUTION',
      marker: marker || null,
      actor,
      lockedAt: now().toISOString(),
      totalRoutesReconciled: CANONICAL_WORKER_ROUTES.length,
      v28CadAndFactoryLayoutProtected: true,
      destructiveRemovalsExecuted: false,
      businessEffectsExecuted: false,
    };
    state.locks = [lock, ...(state.locks || [])].slice(0, 50);
    const backend = await saveState(state);
    return { ...lock, backend };
  }

  async function deleteTestMarker({ tenantId = IT16A_TENANT_ID, marker } = {}) {
    assertTenant(tenantId);
    if (!marker || typeof marker !== 'string') {
      const err = new Error('marker is required');
      err.status = 422;
      err.code = 'RECONCILIATION_INVALID_MARKER';
      throw err;
    }
    const { state } = await loadState();
    const beforeO = (state.overrides || []).length;
    const beforeL = (state.locks || []).length;
    state.overrides = (state.overrides || []).filter((x) => x.marker !== marker);
    state.locks = (state.locks || []).filter((x) => x.marker !== marker);
    const backend = await saveState(state);
    return {
      marker,
      backend,
      removedOverrides: beforeO - state.overrides.length,
      removedLocks: beforeL - state.locks.length,
      remainingMarkerOverrides: state.overrides.filter((x) => x.marker === marker).length,
      remainingMarkerLocks: state.locks.filter((x) => x.marker === marker).length,
    };
  }

  return {
    getReconciliationSummary,
    recordDispositionOverride,
    lockReconciliationPlan,
    deleteTestMarker,
  };
}
