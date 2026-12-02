/**
 * NCR-001 atomic AI quota admission.
 *
 * The admission service is deliberately a thin validator over a durable store
 * that performs the atomic reservation (Postgres RPC in production). It never
 * keeps its own counter, so a process restart or a second worker cannot reset
 * or bypass a tenant/user/provider limit.
 *
 * A missing or failing store is a fail-closed condition: callers receive
 * AI_QUOTA_UNAVAILABLE and no provider is invoked.
 */
export const AI_QUOTA_SCHEMA = 'vaos.ai.quota-admission.v1';
export const AI_QUOTA_DEFAULT_LIMITS = Object.freeze({
  tenantDaily: 200,
  userDaily: 60,
  providerDaily: 500,
  operationDaily: 200,
});

const ID = /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$/;
const OPERATION = /^[a-z][a-z0-9._-]{1,63}$/;

function fail(code, message = code) {
  const error = new Error(message);
  error.code = code;
  error.retryable = false;
  return error;
}
function requiredId(value, field) {
  if (typeof value !== 'string' || !value.trim() || !ID.test(value.trim())) {
    throw fail('AI_QUOTA_INPUT_INVALID', `AI_QUOTA_INPUT_INVALID:${field}`);
  }
  return value.trim();
}
function positiveInteger(value, field, fallback = null) {
  if (value === undefined && fallback !== null) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    throw fail('AI_QUOTA_INPUT_INVALID', `AI_QUOTA_INPUT_INVALID:${field}`);
  }
  return number;
}
function remainingMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const keys = ['tenant', 'user', 'provider', 'operation'];
  const output = {};
  for (const key of keys) {
    const number = value[key];
    if (!Number.isInteger(number) || number < 0) return null;
    output[key] = number;
  }
  return Object.freeze(output);
}

const CLOUDFLARE_AI_PROVIDERS = new Set([
  'cloudflare-workers-ai',
  'cloudflare-workers-ai-vision',
  'cloudflare-aura',
  'cloudflare-workers-document',
  'cloudflare-workers-ai-translation'
]);

export function providerQuotaScope(providerId) {
  return CLOUDFLARE_AI_PROVIDERS.has(providerId)
    ? 'cloudflare-ai-account'
    : providerId;
}

export function createAiQuotaAdmission({
  store,
  now = () => new Date(),
  limits = {},
} = {}) {
  if (!store || typeof store.claim !== 'function') throw fail('AI_QUOTA_STORE_REQUIRED');
  if (typeof now !== 'function') throw fail('AI_QUOTA_CLOCK_INVALID');
  const configured = Object.freeze({
    tenantDaily: positiveInteger(limits.tenantDaily, 'tenantDaily', AI_QUOTA_DEFAULT_LIMITS.tenantDaily),
    userDaily: positiveInteger(limits.userDaily, 'userDaily', AI_QUOTA_DEFAULT_LIMITS.userDaily),
    providerDaily: positiveInteger(limits.providerDaily, 'providerDaily', AI_QUOTA_DEFAULT_LIMITS.providerDaily),
    operationDaily: positiveInteger(limits.operationDaily, 'operationDaily', AI_QUOTA_DEFAULT_LIMITS.operationDaily),
  });

  async function claim(input = {}) {
    const tenantId = requiredId(input.tenantId, 'tenantId');
    const userId = requiredId(input.userId, 'userId');
    const providerId = requiredId(input.providerId, 'providerId');
    const operation = input.operation;
    if (typeof operation !== 'string' || !OPERATION.test(operation)) {
      throw fail('AI_QUOTA_INPUT_INVALID', 'AI_QUOTA_INPUT_INVALID:operation');
    }
    const units = positiveInteger(input.units, 'units', 1);
    const at = now();
    if (!(at instanceof Date) || Number.isNaN(at.getTime())) throw fail('AI_QUOTA_CLOCK_INVALID');
    const day = at.toISOString().slice(0, 10);

    let response;
    try {
      response = await store.claim({
        schemaVersion: AI_QUOTA_SCHEMA,
        day,
        tenantId,
        userId,
        providerId: providerQuotaScope(providerId),
        operation,
        units,
        limits: configured,
      });
    } catch (error) {
      if (String(error?.code || error?.message || '').startsWith('AI_QUOTA_')) throw error;
      throw fail('AI_QUOTA_UNAVAILABLE', 'AI_QUOTA_UNAVAILABLE');
    }
    if (!response || typeof response !== 'object' || typeof response.admitted !== 'boolean') {
      throw fail('AI_QUOTA_CLAIM_INVALID', 'AI_QUOTA_CLAIM_INVALID');
    }
    const remaining = remainingMap(response.remaining);
    if (!remaining) throw fail('AI_QUOTA_CLAIM_INVALID', 'AI_QUOTA_CLAIM_INVALID:remaining');
    if (response.admitted !== true) {
      return Object.freeze({
        allowed: false,
        remaining: Math.min(...Object.values(remaining)),
        remainingByScope: remaining,
        reason: typeof response.reason === 'string' ? response.reason : 'LIMIT_REACHED',
        schemaVersion: AI_QUOTA_SCHEMA,
      });
    }
    return Object.freeze({
      allowed: true,
      remaining: Math.min(...Object.values(remaining)),
      remainingByScope: remaining,
      reason: null,
      schemaVersion: AI_QUOTA_SCHEMA,
    });
  }

  return Object.freeze({ claim, limits: configured });
}
