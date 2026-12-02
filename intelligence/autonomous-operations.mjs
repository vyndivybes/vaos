/**
 * B10: Governed Autonomous Operations Intelligence.
 * Provides operational anomaly detection, non-secret-leaking credential/provider
 * expiry auditing, workflow retry/compensation/escalation planning, and
 * scheduled executive intelligence digests without authorizing external writes.
 */

const DAY_MS = 86_400_000;

export function detectOperationalAnomalies({
  metrics = [],
  holds = [],
  observedAt = new Date().toISOString(),
} = {}) {
  const anomalies = [];
  for (const m of Array.isArray(metrics) ? metrics : []) {
    if (!m || typeof m.name !== 'string') continue;
    const val = Number(m.value);
    const mean = Number(m.baselineMean);
    const std = Number(m.baselineStd);
    if (!Number.isFinite(val) || !Number.isFinite(mean)) continue;
    const z = Number.isFinite(std) && std > 0 ? (val - mean) / std : (mean !== 0 ? (val - mean) / Math.abs(mean) : 0);
    if (Math.abs(z) >= 2.5 || (Number.isFinite(m.maxThreshold) && val > m.maxThreshold)) {
      anomalies.push(Object.freeze({
        kind: 'METRIC_ANOMALY',
        metric: m.name,
        domain: m.domain || 'operations',
        value: val,
        baselineMean: mean,
        zScore: Math.round(z * 100) / 100,
        severity: Math.abs(z) >= 4 ? 'CRITICAL' : 'HIGH',
      }));
    }
  }
  if (Array.isArray(holds) && holds.length > 0) {
    anomalies.push(Object.freeze({
      kind: 'UNRESOLVED_HOLDS',
      metric: 'active_holds',
      domain: 'governance',
      value: holds.length,
      severity: holds.length >= 4 ? 'HIGH' : 'MEDIUM',
      holds: Object.freeze([...holds]),
    }));
  }
  return Object.freeze({
    schemaVersion: 'vaos.autonomous-anomalies.v1',
    observedAt,
    anomalyCount: anomalies.length,
    anomalies: Object.freeze(anomalies),
    actionAuthorized: false,
  });
}

export function auditCredentialAndProviderHealth({
  providers = [],
  credentials = [],
  now = Date.now(),
} = {}) {
  const findings = [];
  for (const p of Array.isArray(providers) ? providers : []) {
    if (!p || typeof p.id !== 'string') continue;
    if (p.healthy !== true) {
      findings.push(Object.freeze({ target: p.id, kind: 'PROVIDER', severity: 'HIGH', status: 'PROVIDER_UNHEALTHY' }));
    }
  }
  for (const c of Array.isArray(credentials) ? credentials : []) {
    if (!c || typeof c.id !== 'string') continue;
    // Never retain or expose any secret/token field.
    const expMs = typeof c.expiresAt === 'string' ? Date.parse(c.expiresAt) : NaN;
    if (!Number.isFinite(expMs)) {
      findings.push(Object.freeze({ target: c.id, kind: 'CREDENTIAL', severity: 'MEDIUM', status: 'EXPIRY_UNKNOWN' }));
      continue;
    }
    const remainingMs = expMs - now;
    if (remainingMs <= 0) {
      findings.push(Object.freeze({ target: c.id, kind: 'CREDENTIAL', severity: 'CRITICAL', status: 'EXPIRED_HOLD' }));
    } else if (remainingMs <= DAY_MS) {
      findings.push(Object.freeze({ target: c.id, kind: 'CREDENTIAL', severity: 'CRITICAL', status: 'CRITICAL_EXPIRY_24H' }));
    } else if (remainingMs <= 7 * DAY_MS) {
      findings.push(Object.freeze({ target: c.id, kind: 'CREDENTIAL', severity: 'MEDIUM', status: 'WARNING_EXPIRY_7D' }));
    }
  }
  return Object.freeze({
    schemaVersion: 'vaos.credential-health-audit.v1',
    checkedAt: new Date(now).toISOString(),
    findingCount: findings.length,
    healthy: findings.length === 0,
    findings: Object.freeze(findings),
    secretsExposed: false,
  });
}

const RESTRICTED_ACTIONS = new Set([
  'PROCUREMENT.CREATE_PO',
  'FINANCE.PREPARE_PAYMENT',
  'COMMERCIAL.COMMIT_ORDER',
  'PEOPLE.PREPARE_PAYROLL',
  'ENGINEERING.RELEASE_CONFIGURATION',
  'EXTERNAL.COMMUNICATION',
]);

export function planWorkflowRecovery({ failedExecution = {}, retryPolicy = { maxAttempts: 3 } } = {}) {
  const actionType = String(failedExecution.actionType || '');
  const attempts = Number(failedExecution.attempts || 1);
  const maxAttempts = Number(retryPolicy.maxAttempts || 3);
  const isRestricted = RESTRICTED_ACTIONS.has(actionType) || failedExecution.hasExternalEffect === true;

  if (isRestricted) {
    return Object.freeze({
      decision: 'ESCALATE_FOUNDER',
      reason: 'RESTRICTED_MUTATION_REQUIRES_FOUNDER_APPROVAL',
      approvalRequired: true,
      autoExecuted: false,
    });
  }
  if (failedExecution.idempotent === true && failedExecution.transient === true && attempts < maxAttempts) {
    return Object.freeze({
      decision: 'RETRY_IDEMPOTENT',
      reason: 'TRANSIENT_IDEMPOTENT_READ_FAILURE',
      nextAttempt: attempts + 1,
      approvalRequired: false,
      autoExecuted: false,
    });
  }
  if (failedExecution.reversible === true) {
    return Object.freeze({
      decision: 'COMPENSATE_SAGA',
      reason: 'COMPENSATION_STEP_PREPARED',
      approvalRequired: true,
      autoExecuted: false,
    });
  }
  return Object.freeze({
    decision: 'ESCALATE_FOUNDER',
    reason: 'NON_RETRYABLE_FAILURE',
    approvalRequired: true,
    autoExecuted: false,
  });
}

export function buildExecutiveIntelligenceDigest({
  tenantId = 'vaos-founder',
  watchReport = {},
  anomalies = {},
  credentialAudit = {},
  workforceSummary = {},
  observedAt = new Date().toISOString(),
} = {}) {
  return Object.freeze({
    schemaVersion: 'vaos.executive-intelligence-digest.v1',
    tenantId,
    observedAt,
    status: (anomalies.anomalyCount || 0) > 0 || (credentialAudit.findingCount || 0) > 0 ? 'ATTENTION_REQUIRED' : 'NOMINAL_READONLY',
    summary: Object.freeze({
      registeredEmployees: workforceSummary.registeredEmployees ?? watchReport.employeeCount ?? 16,
      activeAnomalies: anomalies.anomalyCount ?? 0,
      credentialFindings: credentialAudit.findingCount ?? 0,
      watchStatus: watchReport.status || 'UNKNOWN',
    }),
    anomalies: anomalies.anomalies || Object.freeze([]),
    credentialFindings: credentialAudit.findings || Object.freeze([]),
    externalDispatchExecuted: false,
    productionWriteAuthorized: false,
  });
}
