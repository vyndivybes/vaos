import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectOperationalAnomalies,
  auditCredentialAndProviderHealth,
  planWorkflowRecovery,
  buildExecutiveIntelligenceDigest,
} from './autonomous-operations.mjs';

test('detectOperationalAnomalies flags Z-score spikes and unresolved governance HOLDs', () => {
  const res = detectOperationalAnomalies({
    metrics: [
      { name: 'api_latency_ms', domain: 'platform', value: 1850, baselineMean: 180, baselineStd: 60 },
      { name: 'error_rate', domain: 'platform', value: 0.01, baselineMean: 0.01, baselineStd: 0.005 },
    ],
    holds: ['SOURCE_AUTHORITY_NOT_INDEPENDENTLY_VERIFIED'],
    observedAt: '2026-12-02T14:00:00Z',
  });
  assert.equal(res.anomalyCount, 2);
  assert.equal(res.anomalies[0].severity, 'CRITICAL');
  assert.equal(res.actionAuthorized, false);
});

test('auditCredentialAndProviderHealth detects expiring credentials and unhealthy providers without leaking secrets', () => {
  const now = Date.parse('2026-12-02T12:00:00Z');
  const audit = auditCredentialAndProviderHealth({
    providers: [{ id: 'infisical', healthy: true }, { id: 'windmill', healthy: false }],
    credentials: [
      { id: 'oidc-token', expiresAt: '2026-12-02T20:00:00Z', secret: 'MUST_NOT_APPEAR' },
      { id: 'dpp-cert', expiresAt: '2026-12-05T12:00:00Z' },
    ],
    now,
  });
  assert.equal(audit.healthy, false);
  assert.equal(audit.secretsExposed, false);
  assert.equal(JSON.stringify(audit).includes('MUST_NOT_APPEAR'), false);
  assert.ok(audit.findings.some((f) => f.status === 'CRITICAL_EXPIRY_24H'));
  assert.ok(audit.findings.some((f) => f.status === 'WARNING_EXPIRY_7D'));
  assert.ok(audit.findings.some((f) => f.status === 'PROVIDER_UNHEALTHY'));
});

test('planWorkflowRecovery preserves human approval for restricted mutations and permits safe idempotent read retries', () => {
  const safeRetry = planWorkflowRecovery({
    failedExecution: { actionType: 'INVENTORY.OBSERVE_STOCK', idempotent: true, transient: true, attempts: 1 },
  });
  assert.equal(safeRetry.decision, 'RETRY_IDEMPOTENT');

  const poEscalation = planWorkflowRecovery({
    failedExecution: { actionType: 'PROCUREMENT.CREATE_PO', idempotent: true, transient: true, attempts: 1 },
  });
  assert.equal(poEscalation.decision, 'ESCALATE_FOUNDER');
  assert.equal(poEscalation.approvalRequired, true);

  const digest = buildExecutiveIntelligenceDigest({
    anomalies: { anomalyCount: 1, anomalies: [] },
    credentialAudit: { findingCount: 0, findings: [] },
  });
  assert.equal(digest.status, 'ATTENTION_REQUIRED');
  assert.equal(digest.externalDispatchExecuted, false);
  assert.equal(digest.productionWriteAuthorized, false);
});
