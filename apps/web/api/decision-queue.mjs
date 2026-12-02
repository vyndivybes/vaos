/**
 * Track 2: Founder Morning Brief & Unified Decision Queue API.
 * Founder-only, strictly read-only, zero external writes, zero secret leakage.
 * Ingests live Windmill R2 health receipt when available on VAOS_ARTIFACTS.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  detectOperationalAnomalies,
  auditCredentialAndProviderHealth,
  buildExecutiveIntelligenceDigest,
} from '../../../intelligence/autonomous-operations.mjs';
import { ENTERPRISE_ENTITY_TYPES } from '../../../platform/ontology/enterprise-ontology.mjs';
import { DEFAULT_PRODUCTION_SKILLS } from '../../../packages/skill-registry/default-skills.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

async function readLiveWindmillHealth(artifacts) {
  if (!artifacts || typeof artifacts.get !== 'function') return null;
  try {
    const obj = await artifacts.get('runtime/windmill/last-health.json');
    if (!obj || typeof obj.text !== 'function') return null;
    const raw = await obj.text();
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function buildDecisionQueueSnapshot({
  metrics = [],
  holds = ['A01_EXTERNAL_WRITE_HOLD', 'PHYSICAL_OT_ACTUATION_HOLD'],
  providers = [{ id: 'vaos-native-runtime', healthy: true }, { id: 'vyndi-read-bridge', healthy: true }],
  credentials = [],
  contradictions = [],
  pendingDrafts = [],
  liveTelemetry = null,
  nowMs = Date.now(),
} = {}) {
  const generatedAt = new Date(nowMs).toISOString();
  const anomalies = detectOperationalAnomalies({ metrics, holds, observedAt: generatedAt });
  const credentialAudit = auditCredentialAndProviderHealth({ providers, credentials, now: nowMs });
  const digest = buildExecutiveIntelligenceDigest({
    tenantId: 'vaos-founder',
    watchReport: { status: 'READ_ONLY_ACTIVE', employeeCount: 16 },
    anomalies,
    credentialAudit,
    workforceSummary: { registeredEmployees: 16 },
    observedAt: generatedAt,
  });

  const queue = [];
  for (const a of anomalies.anomalies) {
    queue.push(Object.freeze({
      id: `DQ-ANOM-${queue.length + 1}`,
      severity: a.severity,
      category: a.kind === 'UNRESOLVED_HOLDS' ? 'GOVERNANCE_HOLD' : 'ANOMALY',
      title: a.kind === 'UNRESOLVED_HOLDS'
        ? `${a.value} governed operational hold(s) active`
        : `Anomaly in ${a.metric} (z=${a.zScore})`,
      detail: a.kind === 'UNRESOLVED_HOLDS'
        ? `Active holds: ${(a.holds || []).join(', ')}`
        : `Observed ${a.value} vs baseline mean ${a.baselineMean} in ${a.domain}.`,
      status: 'HOLD',
      actionAuthorized: false,
    }));
  }
  for (const f of credentialAudit.findings) {
    queue.push(Object.freeze({
      id: `DQ-CRED-${queue.length + 1}`,
      severity: f.severity,
      category: f.kind === 'PROVIDER' ? 'PROVIDER_HEALTH' : 'CREDENTIAL_EXPIRY',
      title: `${f.kind} ${f.target}: ${f.status}`,
      detail: `Review ${f.target} health/rotation status in governed credentials control plane.`,
      status: 'PENDING_FOUNDER_REVIEW',
      actionAuthorized: false,
    }));
  }
  for (const c of Array.isArray(contradictions) ? contradictions : []) {
    queue.push(Object.freeze({
      id: `DQ-ONT-${queue.length + 1}`,
      severity: 'HIGH',
      category: 'ONTOLOGY_CONTRADICTION',
      title: `Source contradiction on ${c.entityKey || 'entity'}`,
      detail: 'Cross-source conflict held until authoritative source revision is confirmed.',
      status: 'HOLD',
      actionAuthorized: false,
    }));
  }
  for (const d of Array.isArray(pendingDrafts) ? pendingDrafts : []) {
    queue.push(Object.freeze({
      id: `DQ-DRAFT-${queue.length + 1}`,
      severity: d.severity || 'MEDIUM',
      category: 'MAKER_CHECKER_DRAFT',
      title: String(d.title || 'Pending founder draft review').slice(0, 140),
      detail: String(d.summary || 'Draft prepared without external write authority.').slice(0, 240),
      status: 'PENDING_FOUNDER_REVIEW',
      actionAuthorized: false,
    }));
  }

  return Object.freeze({
    schemaVersion: 'vaos.decision-queue.v1',
    mode: 'READ_ONLY_DECISION_QUEUE',
    actionAuthorized: false,
    generatedAt,
    counts: Object.freeze({
      total: queue.length,
      holds: queue.filter((x) => x.status === 'HOLD').length,
      pendingReview: queue.filter((x) => x.status === 'PENDING_FOUNDER_REVIEW').length,
      skillsRegistered: DEFAULT_PRODUCTION_SKILLS.length,
      ontologyEntityTypes: ENTERPRISE_ENTITY_TYPES.length,
    }),
    liveTelemetry: liveTelemetry || Object.freeze({ windmill: Object.freeze({ status: 'UNAVAILABLE' }) }),
    digest,
    queue: Object.freeze(queue),
  });
}

export function isWindmillReceiptFresh(receipt, nowMs = Date.now(), maxAgeMs = 2 * 60 * 60 * 1000) {
  if (!receipt || typeof receipt !== 'object') return false;
  const ts = Date.parse(receipt.checkedAt || receipt.observedAt || receipt.timestamp || '');
  return Number.isFinite(ts) && ts <= nowMs + 60_000 && (nowMs - ts) <= maxAgeMs;
}

export function createDecisionQueueHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  getSnapshot = async (req) => {
    const nowMs = Date.now();
    const windmill = await readLiveWindmillHealth(req?.env?.VAOS_ARTIFACTS);
    const providers = [
      { id: 'vaos-native-runtime', healthy: true },
      { id: 'vyndi-read-bridge', healthy: typeof req?.env?.VYNDI?.fetch === 'function' },
    ];
    let windmillTelemetry = Object.freeze({ status: 'UNAVAILABLE' });
    if (windmill) {
      const fresh = isWindmillReceiptFresh(windmill, nowMs);
      providers.push({ id: 'windmill-health', healthy: fresh && windmill.status === 'HEALTHY_RECORDED' });
      windmillTelemetry = Object.freeze({ ...windmill, stale: !fresh });
    }
    return buildDecisionQueueSnapshot({
      providers,
      liveTelemetry: Object.freeze({ windmill: windmillTelemetry }),
      nowMs,
    });
  },
} = {}) {
  return async function decisionQueueHandler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET required'));
    }
    let session = null;
    try { session = getSession(req); } catch {}
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const data = await getSnapshot(req);
    return res.status(200).json({ data });
  };
}

export default createDecisionQueueHandler();
