/**
 * Synthetic P0-A AI governance fixture for tests.
 *
 * This fixture is deliberately explicit: it enables synthetic zero-cost
 * evidence and an in-memory admission store. Nothing here qualifies a live
 * provider or claims live billing verification.
 */
export const SYNTHETIC_PROVIDER_IDS = Object.freeze([
  'cloudflare-workers-ai',
  'cloudflare-workers-ai-vision',
  'cloudflare-aura',
  'cloudflare-workers-document',
  'cloudflare-workers-ai-translation',
  'google-gemini',
]);

const RECORDED_AT = '2026-11-01T00:00:00.000Z';
const VALID_UNTIL = '2027-11-01T00:00:00.000Z';

export function syntheticZeroCostEvidence(providerIds = SYNTHETIC_PROVIDER_IDS) {
  return providerIds.map(providerId => ({
    schemaVersion: 'vaos.provider-qualification.zero-cost.v1',
    providerId,
    capability: 'ai.inference',
    checkId: 'ai-zero-cost-billing',
    outcome: 'pass',
    evidenceClass: 'synthetic',
    billing: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0, paidFallback: false },
    authorityRef: 'qualification:synthetic-fixture',
    evidenceRefs: ['qualification:synthetic-fixture:' + providerId],
    recordedAt: RECORDED_AT,
    validUntil: VALID_UNTIL,
  }));
}

export function syntheticQuotaStore({ limit = 100 } = {}) {
  let used = 0;
  return {
    reset() { used = 0; },
    async claim() {
      if (used >= limit) {
        return { admitted: false, reason: 'PROVIDER_LIMIT', remaining: { tenant: 0, user: 0, provider: 0, operation: 0 } };
      }
      used += 1;
      const remaining = Math.max(limit - used, 0);
      return { admitted: true, remaining: { tenant: remaining, user: remaining, provider: remaining, operation: remaining } };
    },
  };
}

/** Environment values that let a test exercise real inference wiring without a
 * live provider qualification or durable control plane. */
export function syntheticAiGovernance({ providerIds = SYNTHETIC_PROVIDER_IDS, limit = 100 } = {}) {
  return {
    [Symbol.for('vaos.synthetic-ai-test-only')]: true,
    VAOS_AI_COST_EVIDENCE_MODE: 'synthetic',
    VAOS_AI_ZERO_COST_EVIDENCE: JSON.stringify(syntheticZeroCostEvidence(providerIds)),
    VAOS_AI_QUOTA_STORE: syntheticQuotaStore({ limit }),
  };
}
