/**
 * VAOS JARVIS 3.0 P0-A — unified AI model gateway.
 *
 * One governed path for model inference. The gateway deliberately does not know
 * provider SDKs: callers register providers whose adapters are already bounded.
 * Routing, provider authorization, zero-cost admission, retries, timeouts,
 * quota admission, telemetry sanitization, paid-fallback prevention, bounded
 * concurrency and cancellation classification are implemented here so every
 * provider shares the same controls.
 *
 * NCR-002: `freeTierEligible` is a declaration. Admission additionally requires
 * independently validated provider-qualification zero-cost evidence.
 *
 * NCR-003/005: once an invocation has been dispatched its outcome is unknown
 * unless the provider confirms otherwise. Ambiguous outcomes and timeouts are
 * never retried or failed over.
 */
import { createZeroCostAuthority, parseZeroCostEvidence } from '../qualification/zero-cost-authority.mjs';
import { fingerprintNativeWorkersAiBinding } from '../qualification/cloudflare-native-binding.mjs';

export const AI_GATEWAY_SCHEMA = 'vaos.ai.model-gateway.v1';
export const AI_GATEWAY_TELEMETRY_SCHEMA = 'vaos.ai.gateway.telemetry.v1';
export const AI_GATEWAY_PROVIDERS = Object.freeze({
  WORKERS_AI: 'cloudflare-workers-ai',
  WORKERS_VISION: 'cloudflare-workers-ai-vision',
  WORKERS_SPEECH: 'cloudflare-aura',
  WORKERS_DOCUMENT: 'cloudflare-workers-document',
  WORKERS_TRANSLATION: 'cloudflare-workers-ai-translation',
  GEMINI: 'google-gemini',
});
export const AI_GATEWAY_OPERATIONS = Object.freeze(['generation', 'vision', 'speech', 'document-conversion', 'translation']);
export const AI_GATEWAY_CODES = Object.freeze({
  INPUT_INVALID: 'AI_GATEWAY_INPUT_INVALID',
  PROVIDER_INVALID: 'AI_GATEWAY_PROVIDER_INVALID',
  CONFIG_INVALID: 'AI_GATEWAY_CONFIG_INVALID',
  NO_AUTHORIZED_PROVIDER: 'NO_AUTHORIZED_PROVIDER',
  PROVIDER_UNAUTHORIZED: 'PROVIDER_UNAUTHORIZED',
  ZERO_COST_UNVERIFIED: 'ZERO_COST_UNVERIFIED',
  ZERO_COST_EVIDENCE_INVALID: 'ZERO_COST_EVIDENCE_INVALID',
  PAID_FALLBACK_BLOCKED: 'PAID_FALLBACK_BLOCKED',
  PAID_USAGE_REJECTED: 'PAID_USAGE_REJECTED',
  QUOTA_EXHAUSTED: 'QUOTA_EXHAUSTED',
  QUOTA_UNAVAILABLE: 'QUOTA_UNAVAILABLE',
  QUOTA_CLAIM_INVALID: 'QUOTA_CLAIM_INVALID',
  GATEWAY_TIMEOUT: 'GATEWAY_TIMEOUT',
  GATEWAY_ABORTED: 'GATEWAY_ABORTED',
  GATEWAY_CANCELLED_CONFIRMED: 'GATEWAY_CANCELLED_CONFIRMED',
  GATEWAY_CONCURRENCY_LIMIT: 'GATEWAY_CONCURRENCY_LIMIT',
  PROVIDER_CANCELLATION_UNSUPPORTED: 'PROVIDER_CANCELLATION_UNSUPPORTED',
  PROVIDER_OUTCOME_UNKNOWN: 'PROVIDER_OUTCOME_UNKNOWN',
  PROVIDER_RESULT_INVALID: 'PROVIDER_RESULT_INVALID',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  PROVIDER_REJECTED: 'PROVIDER_REJECTED',
  PROVIDER_FAILURE: 'PROVIDER_FAILURE',
});
export const PROVIDER_OUTCOMES = Object.freeze({
  NOT_DISPATCHED: 'NOT_DISPATCHED',
  CONFIRMED_NO_EFFECT: 'CONFIRMED_NO_EFFECT',
  UNKNOWN: 'UNKNOWN',
});
export const CANCELLATION_STATES = Object.freeze({
  NONE: 'NONE',
  UNSUPPORTED: 'UNSUPPORTED',
  REQUESTED_NOT_CONFIRMED: 'REQUESTED_NOT_CONFIRMED',
  CONFIRMED: 'CONFIRMED',
});

const PROVIDER_ID = /^[a-z0-9][a-z0-9._-]{1,79}$/;
const OPERATION = /^[a-z][a-z0-9._-]{1,63}$/;
const MODEL = /^[@a-zA-Z0-9][@a-zA-Z0-9._:/-]{0,127}$/;
const PRINCIPAL = /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$/;
const ERROR_CODE = /^[A-Z][A-Z0-9_]{1,63}$/;
const DEFAULT_MAX_ATTEMPTS = 1;
const MAX_ATTEMPTS = 3;
const DEFAULT_TIMEOUT_MS = 12_000;
const MIN_TIMEOUT_MS = 50;
const MAX_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_CONCURRENT = 4;
const DEFAULT_MAX_QUEUED = 16;
const MAX_PAYLOAD_BYTES = 1_600_000;

function fail(code, message = code) {
  const error = new Error(message);
  error.code = code;
  error.retryable = false;
  return error;
}
function inputError(field) {
  return fail(`${AI_GATEWAY_CODES.INPUT_INVALID}:${field}`, `${AI_GATEWAY_CODES.INPUT_INVALID}:${field}`);
}
function configError(field) {
  return fail(`${AI_GATEWAY_CODES.CONFIG_INVALID}:${field}`, `${AI_GATEWAY_CODES.CONFIG_INVALID}:${field}`);
}
function providerError(field, providerId = 'unknown') {
  return fail(`${AI_GATEWAY_CODES.PROVIDER_INVALID}:${field}`, `${AI_GATEWAY_CODES.PROVIDER_INVALID}:${providerId}:${field}`);
}
function text(value, field, code = AI_GATEWAY_CODES.INPUT_INVALID) {
  if (typeof value !== 'string' || !value.trim()) throw fail(`${code}:${field}`, `${code}:${field}`);
  return value.trim();
}
function stringList(value, field, pattern) {
  if (!Array.isArray(value) || value.length === 0) throw providerError(field);
  const items = value.map(item => {
    if (typeof item !== 'string' || !item.trim() || !pattern.test(item.trim())) throw providerError(field);
    return item.trim();
  });
  if (new Set(items).size !== items.length) throw providerError(field);
  return items;
}
function boundedInteger(value, field, min, max, fallback) {
  if (value === undefined || value === null) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) throw inputError(field);
  return number;
}
function clock(now) {
  const value = now();
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) throw configError('now');
  return value;
}
function sleepDefault(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function safeText(value, pattern, fallback) {
  return typeof value === 'string' && pattern.test(value) ? value : fallback;
}
function freeze(value) {
  return Object.isFrozen(value) ? value : Object.freeze(value);
}

function validateProvider(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw providerError('provider');
  const providerId = safeText(raw.providerId, PROVIDER_ID, null);
  if (!providerId) throw providerError('providerId');
  const models = stringList(raw.models, 'models', MODEL);
  const operations = raw.operations === undefined
    ? ['generation']
    : stringList(raw.operations, 'operations', OPERATION);
  if (operations.some(operation => !AI_GATEWAY_OPERATIONS.includes(operation))) {
    throw providerError('operations', providerId);
  }
  if (typeof raw.generate !== 'function') throw providerError('generate', providerId);
  if (typeof raw.authorized !== 'boolean') throw providerError('authorized', providerId);
  if (raw.allowedPrincipals !== undefined
      && (!Array.isArray(raw.allowedPrincipals)
        || raw.allowedPrincipals.some(item => typeof item !== 'string' || !item.trim()))) {
    throw providerError('allowedPrincipals', providerId);
  }
  if (raw.authorize !== undefined && typeof raw.authorize !== 'function') {
    throw providerError('authorize', providerId);
  }
  const cancellation = raw.cancellation === undefined ? 'unsupported' : raw.cancellation;
  if (!['unsupported', 'signal-forwarded'].includes(cancellation)) {
    throw providerError('cancellation', providerId);
  }
  return Object.freeze({ ...raw, providerId, models, operations, cancellation });
}

function declaredZeroCost(provider) {
  const cost = provider.cost;
  if (!cost || typeof cost !== 'object' || Array.isArray(cost)) {
    return { declared: false, paid: provider.zeroCost === false };
  }
  const input = Number(cost.inputPerMillionUsd);
  const output = Number(cost.outputPerMillionUsd);
  const paid = provider.zeroCost === false
    || cost.tier === 'paid'
    || cost.billingEnabled === true
    || provider.billing === 'paid'
    || (Number.isFinite(input) && input > 0)
    || (Number.isFinite(output) && output > 0);
  const declared = provider.freeTierEligible === true
    || provider.zeroCost === true
    || (cost.tier === 'free' && Number.isFinite(input) && input === 0
      && Number.isFinite(output) && output === 0);
  return { declared, paid };
}

async function zeroCostStatus(provider, authority, at) {
  const declaration = declaredZeroCost(provider);
  if (declaration.paid) {
    return {
      declared: declaration.declared, paid: true, verified: false, eligible: false,
      evidenceClass: null, reason: 'PAID_PROVIDER',
    };
  }
  if (!declaration.declared) {
    return {
      declared: false, paid: false, verified: false, eligible: false,
      evidenceClass: null, reason: 'NOT_DECLARED_FREE',
    };
  }
  let binding = null;

  try {
    if (typeof provider.credentialFingerprint === 'function') {
      binding = {
        credentialSha256:
          await provider.credentialFingerprint(),
        models: [...provider.models]
      };
    }
  } catch {
    binding = null;
  }

  const evidence = await authority.verify(
    provider.providerId, at, binding
  );
  if (!evidence.verified) {
    return {
      declared: true, paid: false, verified: false, eligible: false,
      evidenceClass: evidence.evidenceClass || null,
      reason: evidence.reason,
      evidenceRef: evidence.evidenceRef,
    };
  }
  return {
    declared: true, paid: false, verified: true, eligible: true,
    evidenceClass: evidence.evidenceClass,
    liveVerified: evidence.liveVerified === true,
    evidenceRef: evidence.evidenceRef,
    authorityRef: evidence.authorityRef,
    reason: 'VERIFIED',
  };
}

function paidFromResult(result) {
  const cost = Number(result?.usage?.costUsd ?? result?.costUsd);
  return (Number.isFinite(cost) && cost > 0) || result?.billable === true || result?.paid === true;
}

function safeErrorCode(value) {
  return typeof value === 'string' && ERROR_CODE.test(value) ? value : null;
}

function normalizeProviderError(error, provider) {
  const message = typeof error?.message === 'string' ? error.message : '';
  const code = safeErrorCode(error?.code) || safeErrorCode(message);
  const httpMatch = message.match(/HTTP[_-]?([1-5]\d{2})/i);
  const explicitStatus = Number(error?.status);
  const status = Number.isFinite(explicitStatus)
    ? explicitStatus
    : (httpMatch ? Number(httpMatch[1]) : NaN);
  const explicitOutcome = error?.outcome;
  const outcome = Object.values(PROVIDER_OUTCOMES).includes(explicitOutcome)
    ? explicitOutcome
    : code === AI_GATEWAY_CODES.GATEWAY_TIMEOUT || code === AI_GATEWAY_CODES.GATEWAY_ABORTED
      ? PROVIDER_OUTCOMES.UNKNOWN
      : (status === 429 || status === 402 || status === 400 || status === 401 || status === 403
        || status === 404 || status === 422 || /(?:quota|rate.?limit|invalid.?api.?key)/i.test(message))
        ? PROVIDER_OUTCOMES.NOT_DISPATCHED
        : PROVIDER_OUTCOMES.UNKNOWN;
  const cancellation = error?.cancellationConfirmed === true
    ? CANCELLATION_STATES.CONFIRMED
    : code === AI_GATEWAY_CODES.GATEWAY_CANCELLED_CONFIRMED
      ? CANCELLATION_STATES.CONFIRMED
      : code === AI_GATEWAY_CODES.GATEWAY_ABORTED
        ? (provider.cancellation === 'signal-forwarded'
          ? CANCELLATION_STATES.REQUESTED_NOT_CONFIRMED
          : CANCELLATION_STATES.UNSUPPORTED)
        : CANCELLATION_STATES.NONE;

  if (code === AI_GATEWAY_CODES.GATEWAY_CANCELLED_CONFIRMED) {
    return { code, retryable: false, outcome: PROVIDER_OUTCOMES.CONFIRMED_NO_EFFECT, cancellation: CANCELLATION_STATES.CONFIRMED };
  }
  if (code === AI_GATEWAY_CODES.GATEWAY_ABORTED) {
    return { code, retryable: false, outcome: PROVIDER_OUTCOMES.UNKNOWN, cancellation };
  }
  if (code === AI_GATEWAY_CODES.GATEWAY_TIMEOUT) {
    return {
      code, retryable: false, outcome: PROVIDER_OUTCOMES.UNKNOWN,
      cancellation: provider.cancellation === 'signal-forwarded'
        ? CANCELLATION_STATES.REQUESTED_NOT_CONFIRMED
        : CANCELLATION_STATES.UNSUPPORTED,
    };
  }
  if (code === AI_GATEWAY_CODES.QUOTA_EXHAUSTED || status === 429 || status === 402
      || /(?:quota|rate.?limit|neurons|3036)/i.test(message)) {
    return { code: AI_GATEWAY_CODES.QUOTA_EXHAUSTED, retryable: false, outcome: PROVIDER_OUTCOMES.NOT_DISPATCHED, cancellation };
  }
  if (code === AI_GATEWAY_CODES.PROVIDER_UNAUTHORIZED || status === 401 || status === 403
      || /\b(?:unauthori[sz]ed|forbidden|invalid.?api.?key|invalid.?key)\b/i.test(message)) {
    return { code: AI_GATEWAY_CODES.PROVIDER_UNAUTHORIZED, retryable: false, outcome: PROVIDER_OUTCOMES.NOT_DISPATCHED, cancellation };
  }
  if (error?.name === 'AbortError' || code === 'ABORT_ERR' || /\b(?:timeout|timed.?out)\b/i.test(message)) {
    return {
      code: AI_GATEWAY_CODES.GATEWAY_TIMEOUT, retryable: false, outcome: PROVIDER_OUTCOMES.UNKNOWN,
      cancellation: provider.cancellation === 'signal-forwarded'
        ? CANCELLATION_STATES.REQUESTED_NOT_CONFIRMED
        : CANCELLATION_STATES.UNSUPPORTED,
    };
  }
  // A retry is only safe when the provider explicitly says the invocation was
  // never dispatched and produced no effect. Everything else is ambiguous.
  const retryable = error?.retryable === true
    && outcome === PROVIDER_OUTCOMES.NOT_DISPATCHED
    && provider.retrySafe === true;
  if (code) return { code, retryable, outcome, cancellation };
  if (Number.isFinite(status) && status >= 500) {
    return { code: AI_GATEWAY_CODES.PROVIDER_UNAVAILABLE, retryable, outcome, cancellation };
  }
  if (Number.isFinite(status) && status >= 400) {
    return { code: AI_GATEWAY_CODES.PROVIDER_REJECTED, retryable: false, outcome: PROVIDER_OUTCOMES.NOT_DISPATCHED, cancellation };
  }
  if (retryable) return { code: AI_GATEWAY_CODES.PROVIDER_UNAVAILABLE, retryable, outcome, cancellation };
  return { code: AI_GATEWAY_CODES.PROVIDER_FAILURE, retryable: false, outcome, cancellation };
}

function timeoutError(provider) {
  const error = fail(AI_GATEWAY_CODES.GATEWAY_TIMEOUT, AI_GATEWAY_CODES.GATEWAY_TIMEOUT);
  error.outcome = PROVIDER_OUTCOMES.UNKNOWN;
  error.cancellation = provider?.cancellation === 'signal-forwarded'
    ? CANCELLATION_STATES.REQUESTED_NOT_CONFIRMED
    : CANCELLATION_STATES.UNSUPPORTED;
  return error;
}
function abortedError(provider) {
  const error = fail(AI_GATEWAY_CODES.GATEWAY_ABORTED, AI_GATEWAY_CODES.GATEWAY_ABORTED);
  error.outcome = PROVIDER_OUTCOMES.UNKNOWN;
  error.cancellation = provider?.cancellation === 'signal-forwarded'
    ? CANCELLATION_STATES.REQUESTED_NOT_CONFIRMED
    : CANCELLATION_STATES.UNSUPPORTED;
  return error;
}

function withBoundedTimeout(run, timeoutMs, externalSignal, provider, onLateResponse) {
  if (externalSignal?.aborted) return Promise.reject(abortedError(provider));
  const controller = new AbortController();
  let rejectBound;
  let settled = false;
  const bound = new Promise((_, reject) => { rejectBound = reject; });
  const timer = setTimeout(() => {
    settled = true;
    controller.abort();
    rejectBound(timeoutError(provider));
  }, timeoutMs);
  const onAbort = () => {
    settled = true;
    controller.abort();
    rejectBound(abortedError(provider));
  };
  externalSignal?.addEventListener?.('abort', onAbort, { once: true });
  const task = Promise.resolve().then(() => run(controller.signal));
  // A provider that ignores its signal may settle after the gateway bounded it.
  // The late result is reported for diagnostics but never becomes the response
  // and never causes a retry.
  task.then(() => {
    if (settled) onLateResponse?.(Object.freeze({
      providerId: provider.providerId,
      outcome: 'late-success'
    }));
  }, () => {
    if (settled) onLateResponse?.(Object.freeze({
      providerId: provider.providerId,
      outcome: 'late-failure'
    }));
  }).catch(() => {});
  return Promise.race([task, bound]).finally(() => {
    clearTimeout(timer);
    externalSignal?.removeEventListener?.('abort', onAbort);
  });
}

function createLimiter(maxConcurrent, maxQueued) {
  let active = 0;
  const waiters = [];
  function acquire(signal) {
    if (signal?.aborted) return Promise.reject(abortedError());
    if (active < maxConcurrent) {
      active += 1;
      return Promise.resolve(() => {
        active -= 1;
        const next = waiters.shift();
        if (next) next();
      });
    }
    if (waiters.length >= maxQueued) {
      return Promise.reject(fail(AI_GATEWAY_CODES.GATEWAY_CONCURRENCY_LIMIT, AI_GATEWAY_CODES.GATEWAY_CONCURRENCY_LIMIT));
    }
    return new Promise((resolve, reject) => {
      const waiter = () => {
        signal?.removeEventListener?.('abort', onAbort);
        active += 1;
        resolve(() => {
          active -= 1;
          const next = waiters.shift();
          if (next) next();
        });
      };
      const onAbort = () => {
        const index = waiters.indexOf(waiter);
        if (index !== -1) waiters.splice(index, 1);
        reject(abortedError());
      };
      signal?.addEventListener?.('abort', onAbort, { once: true });
      waiters.push(waiter);
    });
  }
  return Object.freeze({ acquire });
}

function telemetryCostAttributes(status) {
  return {
    'vaos.ai.cost.declared_free_tier': status?.declared === true,
    'vaos.ai.cost.verified': status?.verified === true,
    'vaos.ai.cost.live_billing_verified': status?.liveVerified === true,
    'vaos.ai.cost.evidence_class': status?.evidenceClass || 'NONE',
    // Never true for synthetic/test evidence; live commissioning stays HOLD.
    'vaos.ai.zero_cost_verified': status?.liveVerified === true,
  };
}

function providerUsageAttributes(result) {
  const usage =
    result?.usage ??
    result?.output?.usage ??
    result?.usageMetadata;

  const attributes = {
    'vaos.ai.usage.status': 'UNVERIFIED'
  };

  if (!usage ||
      typeof usage !== 'object' ||
      Array.isArray(usage)) {
    return attributes;
  }

  const mappings = [
    [
      'gen_ai.usage.input_tokens',
      usage.prompt_tokens ?? usage.promptTokenCount
    ],
    [
      'gen_ai.usage.output_tokens',
      usage.completion_tokens ?? usage.candidatesTokenCount
    ],
    [
      'vaos.ai.usage.total_tokens',
      usage.total_tokens ?? usage.totalTokenCount
    ]
  ];

  let measured = 0;

  for (const [name, value] of mappings) {
    if (Number.isSafeInteger(value) && value >= 0) {
      attributes[name] = value;
      measured++;
    }
  }

  if (measured > 0) {
    attributes['vaos.ai.usage.status'] =
      measured === mappings.length
        ? 'PROVIDER_REPORTED'
        : 'PARTIAL';

    attributes['vaos.ai.usage.scope'] =
      'FINAL_SUCCESSFUL_ATTEMPT';
  }

  return attributes;
}

function createTelemetry({
  occurredAt, operation, requestModel, responseModel, providerId, status, attempts,
  durationMs, errorCode, quotaRemaining, paidFallbackBlocked, costStatus,
  outcome, cancellation, lateResponseObserved,
  fenceState = 'NONE', fenceCause,
  providerResult,
  eventId = crypto.randomUUID(),
}) {
  const attributes = {
    'gen_ai.operation.name': operation,
    'gen_ai.request.model': safeText(requestModel, MODEL, 'unspecified'),
    'vaos.ai.provider': safeText(providerId, PROVIDER_ID, 'none'),
    'vaos.ai.status': status,
    'vaos.ai.attempts': attempts,
    'vaos.ai.duration_ms': durationMs,
    'vaos.ai.paid_fallback_blocked': paidFallbackBlocked === true,
    ...telemetryCostAttributes(costStatus),
    ...providerUsageAttributes(providerResult),
  };
  if (responseModel && MODEL.test(responseModel)) attributes['gen_ai.response.model'] = responseModel;
  if (errorCode && ERROR_CODE.test(errorCode)) attributes['error.type'] = errorCode;
  if (Number.isInteger(quotaRemaining)) attributes['vaos.ai.quota.remaining'] = quotaRemaining;
  if (Object.values(PROVIDER_OUTCOMES).includes(outcome)) attributes['vaos.ai.provider.outcome'] = outcome;
  if (Object.values(CANCELLATION_STATES).includes(cancellation)) {
    attributes['vaos.ai.cancellation'] = cancellation;
  }
  if (status === 'failed') {
    if (['NONE','ACQUIRE_UNKNOWN','DENIED','ACQUIRED','RELEASED'].includes(fenceState)) attributes['vaos.ai.fence.state'] = fenceState;
    if (Object.values(AI_GATEWAY_CODES).includes(fenceCause)) attributes['vaos.ai.fence.cause'] = fenceCause;
  }
  if (lateResponseObserved === true) attributes['vaos.ai.late_response_observed'] = true;
  return freeze({
    schemaVersion: AI_GATEWAY_TELEMETRY_SCHEMA,
    eventId,
    name: 'vaos.ai.gateway.telemetry',
    occurredAt: occurredAt.toISOString(),
    attributes: freeze(attributes),
  });
}

function createResult({
  ok, code, providerId, model, output, attempts, durationMs, quotaRemaining,
  telemetry, retryable = false, outcome, cancellation = CANCELLATION_STATES.NONE,
  lateResponseObserved = false,
  auditStatus = 'UNVERIFIED',
}) {
  return freeze({
    ok,
    ...(ok ? { providerId, model, output } : {
      status: 'HOLD',
      code,
      retryable: retryable === true,
      ...(providerId ? { providerId } : {}),
      ...(model ? { model } : {}),
    }),
    attempts,
    durationMs,
    auditStatus,
    auditEventId: telemetry?.eventId,
    outcome: ok ? 'SUCCEEDED' : outcome,
    cancellation,
    ...(lateResponseObserved ? { lateResponseObserved: true } : {}),
    ...(Number.isInteger(quotaRemaining) ? { quotaRemaining } : {}),
    telemetry,
  });
}

export function createAiModelGateway({
  providers = [],
  authorizeProvider = null,
  quota = null,
  zeroCostEvidence = [],
  allowSyntheticZeroCostEvidence = false,
  trustedCostAuthorityPublicJwk = null,
  trustedBillingAccounts = {},
  liveCostRecordSources = {},
  executionFence = null,
  recordTelemetry = null,
  requireDurableAudit = false,
  onLateResponse = null,
  now = () => new Date(),
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  baseRetryDelayMs = 0,
  maxConcurrentCalls = DEFAULT_MAX_CONCURRENT,
  maxQueuedCalls = DEFAULT_MAX_QUEUED,
  sleep = sleepDefault,
} = {}) {
  if (!Array.isArray(providers)) throw configError('providers');
  if (authorizeProvider !== null && typeof authorizeProvider !== 'function') throw configError('authorizeProvider');
  if (quota !== null && (typeof quota !== 'object' || typeof quota?.claim !== 'function')) throw configError('quota');
  if (executionFence !== null &&
      (typeof executionFence.acquire !== 'function' ||
       typeof executionFence.release !== 'function')) {
    throw configError('executionFence');
  }

  if (recordTelemetry !== null &&
      typeof recordTelemetry !== 'function') {
    throw configError('recordTelemetry');
  }
  if (onLateResponse !== null && typeof onLateResponse !== 'function') throw configError('onLateResponse');
  if (typeof now !== 'function') throw configError('now');
  if (typeof sleep !== 'function') throw configError('sleep');
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > MAX_ATTEMPTS) throw configError('maxAttempts');
  if (!Number.isInteger(timeoutMs) || timeoutMs < MIN_TIMEOUT_MS || timeoutMs > MAX_TIMEOUT_MS) throw configError('timeoutMs');
  if (!Number.isInteger(baseRetryDelayMs) || baseRetryDelayMs < 0 || baseRetryDelayMs > 5_000) throw configError('baseRetryDelayMs');
  if (!Number.isInteger(maxConcurrentCalls) || maxConcurrentCalls < 1 || maxConcurrentCalls > 64) throw configError('maxConcurrentCalls');
  if (!Number.isInteger(maxQueuedCalls) || maxQueuedCalls < 0 || maxQueuedCalls > 256) throw configError('maxQueuedCalls');

  let authority;
  try {
    authority = createZeroCostAuthority({
      records: parseZeroCostEvidence(zeroCostEvidence),
      now,
      allowSyntheticEvidence: allowSyntheticZeroCostEvidence === true,
      trustedPublicJwk: trustedCostAuthorityPublicJwk,
      trustedBillingAccounts,
      liveRecordSources: liveCostRecordSources,
    });
  } catch (error) {
    throw fail(AI_GATEWAY_CODES.ZERO_COST_EVIDENCE_INVALID,
      `${AI_GATEWAY_CODES.ZERO_COST_EVIDENCE_INVALID}:${String(error?.message || 'EVIDENCE_REJECTED')}`);
  }

  const registry = new Map();
  for (const raw of providers) {
    const provider = validateProvider(raw);
    if (registry.has(provider.providerId)) throw providerError('duplicate', provider.providerId);
    registry.set(provider.providerId, provider);
  }
  const limiter = createLimiter(maxConcurrentCalls, maxQueuedCalls);

  function validateRequest(request) {
    if (!request || typeof request !== 'object' || Array.isArray(request)) throw inputError('request');
    if (request.allowPaid === true) throw fail('ZERO_COST_REQUIRED', 'ZERO_COST_REQUIRED');
    const operation = text(request.operation, 'operation');
    if (!OPERATION.test(operation) || !AI_GATEWAY_OPERATIONS.includes(operation)) throw inputError('operation');
    let prompt = null;
    let payload = null;
    if (operation === 'generation') {
      prompt = text(request.prompt, 'prompt');
      if (prompt.length > 20_000) throw inputError('prompt');
    } else {
      if (!request.payload || typeof request.payload !== 'object') throw inputError('payload');
      try {
        if (JSON.stringify(request.payload).length > MAX_PAYLOAD_BYTES) throw inputError('payload');
      } catch {
        throw inputError('payload');
      }
      payload = request.payload;
    }
    const model = request.model === undefined || request.model === null
      ? undefined
      : text(request.model, 'model');
    if (model && !MODEL.test(model)) throw inputError('model');
    const maxOutput = boundedInteger(request.maxOutputTokens, 'maxOutputTokens', 1, 32_768, undefined);
    let responseFormat;
    if (request.responseFormat !== undefined) {
      if (!request.responseFormat || typeof request.responseFormat !== 'object'
          || Array.isArray(request.responseFormat)
          || Object.keys(request.responseFormat).join(',') !== 'type'
          || request.responseFormat.type !== 'json_object') {
        throw inputError('responseFormat');
      }
      responseFormat = Object.freeze({ type: 'json_object' });
    }
    const temperature = request.temperature === undefined
      ? 0
      : Number(request.temperature);
    if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) throw inputError('temperature');
    const requires = list => list === undefined
      ? undefined
      : (Array.isArray(list)
        ? list.map(item => text(item, 'providerId'))
        : (() => { throw inputError('providerId'); })());
    const tenantId = request.tenantId === undefined ? 'vaos' : text(request.tenantId, 'tenantId');
    const userId = request.userId === undefined
      ? (request.principal === undefined ? 'system' : text(request.principal, 'principal'))
      : text(request.userId, 'userId');
    if (!PRINCIPAL.test(tenantId) || !PRINCIPAL.test(userId)) throw inputError('principal');
    return {
      operation,
      prompt,
      payload,
      model,
      maxOutputTokens: maxOutput,
      temperature,
      responseFormat,
      preferredProviderIds: requires(request.preferredProviderIds) || [],
      allowedProviderIds: requires(request.allowedProviderIds),
      deniedProviderIds: requires(request.deniedProviderIds) || [],
      principal: request.principal,
      tenantId,
      userId,
      allowFallback: request.allowFallback === true,
      maxAttempts: boundedInteger(request.maxAttempts, 'maxAttempts', 1, MAX_ATTEMPTS, maxAttempts),
      timeoutMs: boundedInteger(request.timeoutMs, 'timeoutMs', MIN_TIMEOUT_MS, MAX_TIMEOUT_MS, timeoutMs),
      signal: request.signal,
    };
  }

  async function providerAuthorized(provider, request) {
    if (provider.authorized !== true) return false;
    if (provider.allowedPrincipals
        && (typeof request.principal !== 'string' || !provider.allowedPrincipals.includes(request.principal))) {
      return false;
    }
    if (provider.authorize) {
      try {
        if (await provider.authorize(provider, request) !== true) return false;
      } catch {
        return false;
      }
    }
    if (authorizeProvider) {
      try {
        if (await authorizeProvider(provider, request) !== true) return false;
      } catch {
        return false;
      }
    }
    return true;
  }

  function sortCandidates(candidates, preferred) {
    return candidates.slice().sort((a, b) => {
      const ai = preferred.indexOf(a.providerId);
      const bi = preferred.indexOf(b.providerId);
      if (ai !== -1 || bi !== -1) {
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        if (ai !== bi) return ai - bi;
      }
      return a.providerId.localeCompare(b.providerId);
    });
  }

  async function claimQuota(provider, request, attempt) {
    if (quota === null) return { allowed: true, remaining: null };
    let claim;
    try {
      claim = await quota.claim({
        providerId: provider.providerId,
        model: request.model || provider.models[0],
        operation: request.operation,
        attempt,
        tenantId: request.tenantId,
        userId: request.userId,
        principal: request.principal,
        units: 1,
      });
    } catch {
      return { allowed: false, code: AI_GATEWAY_CODES.QUOTA_UNAVAILABLE };
    }
    if (claim?.allowed === false) {
      return {
        allowed: false,
        code: AI_GATEWAY_CODES.QUOTA_EXHAUSTED,
        remaining: Number.isInteger(claim.remaining) ? claim.remaining : undefined,
      };
    }
    if (claim?.allowed !== true) return { allowed: false, code: AI_GATEWAY_CODES.QUOTA_CLAIM_INVALID };
    return {
      allowed: true,
      remaining: Number.isInteger(claim.remaining) ? claim.remaining : null,
    };
  }

  async function bufferFencedSpeech(result, signal) {
    const response = result?.output;

    if (!(response instanceof Response) ||
        response.status !== 200 ||
        !response.body) {
      throw fail('AI_SPEECH_RESPONSE_UNVERIFIED');
    }

    const MAX_BYTES = 1048576;
    const reader = response.body.getReader();
    const chunks = [];

    let size = 0;

    const cancel = () => {
      void reader.cancel().catch(() => {});
    };

    signal.addEventListener('abort', cancel, {
      once: true
    });

    try {
      while (true) {
        signal.throwIfAborted();

        const { done, value } = await reader.read();

        signal.throwIfAborted();

        if (done) break;

        if (!(value instanceof Uint8Array)) {
          throw fail('AI_SPEECH_CHUNK_INVALID');
        }

        size += value.byteLength;

        if (size > MAX_BYTES) {
          throw fail('AI_SPEECH_SIZE_LIMIT');
        }

        chunks.push(value);
      }

      if (size < 3) {
        throw fail('AI_SPEECH_EMPTY');
      }

      const bytes = new Uint8Array(size);
      let offset = 0;

      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }

      const id3 =
        bytes[0] === 73 &&
        bytes[1] === 68 &&
        bytes[2] === 51;

      const mp3 =
        bytes[0] === 255 &&
        (bytes[1] & 224) === 224;

      if (!id3 && !mp3) {
        throw fail('AI_SPEECH_FORMAT_INVALID');
      }

      return {
        ...result,
        output: new Response(bytes, {
          status: 200,
          headers: {
            'content-type': 'audio/mpeg'
          }
        })
      };
    } catch (error) {
      cancel();
      throw error;
    } finally {
      signal.removeEventListener('abort', cancel);
      reader.releaseLock();
    }
  }

  async function invokeLocally(provider, request) {
    const release = await limiter.acquire(request.signal);
    let dispatched = false;
    try {
      return await withBoundedTimeout(
        signal => {
          dispatched = true;
          return Promise.resolve().then(() => provider.generate({
          operation: request.operation,
          model: request.model || provider.models[0],
          prompt: request.prompt,
          payload: request.payload,
          maxOutputTokens: request.maxOutputTokens,
          temperature: request.temperature,
          responseFormat: request.responseFormat,
          signal,
          })).then(async result => {
            if (executionFence &&
                request.operation === 'speech') {
              return bufferFencedSpeech(result, signal);
            }

            return result;
          }).finally(release);
        },
        request.timeoutMs,
        request.signal,
        provider,
        onLateResponse,
      );
    } finally {
      if (!dispatched) release();
    }
  }

  async function invoke(
    provider, request, costStatus, onReservation
  ) {
    if ((requireDurableAudit ||
         costStatus?.liveVerified === true) &&
        !recordTelemetry) {
      throw fail('AI_TELEMETRY_UNAVAILABLE');
    }
    if (!executionFence) {
      if (costStatus?.liveVerified === true) {
        throw fail('AI_FENCE_REQUIRED');
      }

      return {
        result: await invokeLocally(provider, request)
      };
    }

    const reservation = {
      providerId: provider.providerId,
      token: crypto.randomUUID()
    };

    onReservation(reservation.token, 'ACQUIRE_UNKNOWN');

    let admission;

    try {
      admission = await executionFence.acquire(reservation);
    } catch {
      throw fail('AI_FENCE_UNAVAILABLE');
    }

    if (admission?.admitted !== true) {
      if (admission?.admitted === false) onReservation(reservation.token, 'DENIED');
      throw fail('AI_FENCE_BUSY');
    }
    onReservation(reservation.token, 'ACQUIRED');

    async function releaseConfirmed(resolution) {
      let result;

      try {
        result = await executionFence.release({
          ...reservation,
          resolution
        });
      } catch {
        throw fail('AI_FENCE_RELEASE_UNVERIFIED');
      }

      if (result?.released !== true) {
        throw fail('AI_FENCE_RELEASE_UNVERIFIED');
      }
      onReservation(reservation.token, 'RELEASED');
    }

    if (request.signal?.aborted) {
      await releaseConfirmed('NOT_DISPATCHED');
      throw abortedError(provider);
    }

    let result;

    try {
      result = await invokeLocally(provider, request);
    } catch (error) {
      // The underlying classification is diagnostic only, never proof of no dispatch.
      // Retain the reservation and UNKNOWN outcome; never retry or fail over.
      const cause = normalizeProviderError(error, provider);
      const unresolved = fail('AI_FENCE_OUTCOME_UNRESOLVED');
      unresolved.outcome = PROVIDER_OUTCOMES.UNKNOWN;
      unresolved.fenceCause = Object.values(AI_GATEWAY_CODES).includes(cause.code) ? cause.code : AI_GATEWAY_CODES.PROVIDER_FAILURE;
      throw unresolved;
    }

    if (!result ||
        typeof result !== 'object' ||
        !Object.hasOwn(result, 'output') ||
        (request.operation !== 'speech' &&
          result.output instanceof Response) ||
        typeof result.output?.getReader === 'function') {
      throw fail('AI_FENCE_OUTCOME_UNRESOLVED');
    }

    return {
      result,
      finalize: () =>
        releaseConfirmed('PROVIDER_COMPLETED')
    };
  }

  async function generate(rawRequest) {
    const request = validateRequest(rawRequest);
    const started = Date.now();
    const occurredAt = clock(now);
    const at = new Date(occurredAt.getTime());
    const all = [...registry.values()];
    const denied = new Set(request.deniedProviderIds);
    const allowed = request.allowedProviderIds ? new Set(request.allowedProviderIds) : null;
    const matching = all.filter(provider => provider.operations.includes(request.operation)
      && (!request.model || provider.models.includes(request.model))
      && !denied.has(provider.providerId)
      && (!allowed || allowed.has(provider.providerId)));
    const statuses = new Map(await Promise.all(
      matching.map(async provider => [
        provider.providerId,
        await zeroCostStatus(provider, authority, at)
      ])
    ));
    const zeroCost = matching.filter(provider => statuses.get(provider.providerId).eligible);
    const paidCandidates = matching.filter(provider => statuses.get(provider.providerId).paid);
    const unverified = matching.filter(provider => {
      const status = statuses.get(provider.providerId);
      return !status.eligible && !status.paid;
    });
    const permitted = zeroCost;
    const authorized = [];
    for (const provider of sortCandidates(permitted, request.preferredProviderIds)) {
      if (await providerAuthorized(provider, request)) authorized.push(provider);
    }

    const paidFallbackBlocked = paidCandidates.length > 0;
    const baseTelemetry = {
      occurredAt,
      operation: request.operation,
      requestModel: request.model || matching[0]?.models?.[0],
      providerId: authorized[0]?.providerId || (matching.length === 1 ? matching[0].providerId : undefined),
      paidFallbackBlocked,
      costStatus: authorized[0] ? statuses.get(authorized[0].providerId) : null,
    };

    if (request.signal?.aborted) {
      const durationMs = Date.now() - started;
      const telemetry = createTelemetry({
        ...baseTelemetry, status: 'failed', attempts: 0, durationMs,
        errorCode: AI_GATEWAY_CODES.GATEWAY_ABORTED,
        outcome: PROVIDER_OUTCOMES.UNKNOWN,
        cancellation: CANCELLATION_STATES.REQUESTED_NOT_CONFIRMED,
      });
      const auditStatus = await emit(telemetry);
      return createResult({
        auditStatus,
        ok: false, code: AI_GATEWAY_CODES.GATEWAY_ABORTED, attempts: 0,
        durationMs, telemetry, outcome: PROVIDER_OUTCOMES.UNKNOWN,
        cancellation: CANCELLATION_STATES.REQUESTED_NOT_CONFIRMED,
      });
    }

    if (authorized.length === 0) {
      const unverifiedReason = unverified[0] ? statuses.get(unverified[0].providerId).reason : null;
      const code = paidCandidates.length > 0
        ? AI_GATEWAY_CODES.PAID_FALLBACK_BLOCKED
        : unverified.length > 0
          ? AI_GATEWAY_CODES.ZERO_COST_UNVERIFIED
          : permitted.length > 0
            ? AI_GATEWAY_CODES.PROVIDER_UNAUTHORIZED
            : AI_GATEWAY_CODES.NO_AUTHORIZED_PROVIDER;
      const durationMs = Date.now() - started;
      const telemetry = createTelemetry({
        ...baseTelemetry, status: 'failed', attempts: 0, durationMs,
        errorCode: code,
        outcome: PROVIDER_OUTCOMES.NOT_DISPATCHED,
        cancellation: CANCELLATION_STATES.NONE,
        ...(unverifiedReason ? { costStatus: statuses.get(unverified[0].providerId) } : {}),
      });
      const auditStatus = await emit(telemetry);
      return createResult({
        auditStatus,
        ok: false, code, attempts: 0, durationMs, telemetry,
        outcome: PROVIDER_OUTCOMES.NOT_DISPATCHED,
        cancellation: CANCELLATION_STATES.NONE,
      });
    }

    let attempts = 0;
    let lastCode = AI_GATEWAY_CODES.NO_AUTHORIZED_PROVIDER;
    let lastRetryable = false;
    let lastRemaining;
    let lastProviderId;
    let lastFenceToken;
    let lastFenceState = 'NONE';
    let lastFenceCause;
    let lastOutcome = PROVIDER_OUTCOMES.NOT_DISPATCHED;
    let lastCancellation = CANCELLATION_STATES.NONE;
    let lastCostStatus = baseTelemetry.costStatus;
    let lateResponseObserved = false;

    for (const [providerIndex, provider] of authorized.entries()) {
      lastProviderId = provider.providerId;
      lastCostStatus = statuses.get(provider.providerId);
      let providerFailed = false;
      for (let attempt = 1; attempt <= request.maxAttempts; attempt += 1) {
        attempts += 1;
        lastFenceToken = undefined;
        lastFenceState = 'NONE';
        lastFenceCause = undefined;
        const claim = await claimQuota(provider, request, attempt);
        if (!claim.allowed) {
          lastCode = claim.code;
          lastRetryable = false;
          lastOutcome = PROVIDER_OUTCOMES.NOT_DISPATCHED;
          lastCancellation = CANCELLATION_STATES.NONE;
          lastRemaining = claim.remaining;
          providerFailed = true;
          break;
        }
        lastRemaining = claim.remaining ?? lastRemaining;
        try {
          const invocation = await invoke(
            provider,
            request,
            lastCostStatus,
            (token, state) => { lastFenceToken = token; lastFenceState = state; }
          );

          const result = invocation.result;
          if (!result || typeof result !== 'object' || !Object.hasOwn(result, 'output')) {
            throw fail(AI_GATEWAY_CODES.PROVIDER_RESULT_INVALID);
          }
          if (paidFromResult(result)) throw fail(AI_GATEWAY_CODES.PAID_USAGE_REJECTED);
          const durationMs = Date.now() - started;
          const telemetry = createTelemetry({
            ...baseTelemetry,
            providerId: provider.providerId,
            costStatus: lastCostStatus,
            responseModel: result.model,
            providerResult: result,
            eventId: lastFenceToken,
            status: 'succeeded',
            attempts,
            durationMs,
            quotaRemaining: claim.remaining ?? undefined,
            outcome: 'SUCCEEDED',
            cancellation: CANCELLATION_STATES.NONE,
          });
          const auditStatus = await emit(telemetry);

          const auditRequired =
            requireDurableAudit ||
            lastCostStatus?.liveVerified === true;

          if (auditRequired &&
              auditStatus !== 'RECORDED') {
            return createResult({
              ok: false,
              code: 'AI_TELEMETRY_UNVERIFIED',
              attempts,
              durationMs,
              telemetry,
              auditStatus,
              outcome: 'SUCCEEDED'
            });
          }

          if (invocation.finalize) {
            try {
              await invocation.finalize();
            } catch {
              return createResult({
                ok: false,
                code: 'AI_FENCE_RELEASE_UNVERIFIED',
                attempts,
                durationMs,
                telemetry,
                auditStatus,
                outcome: 'SUCCEEDED'
              });
            }
          }

          return createResult({
            auditStatus,
            ok: true,
            providerId: provider.providerId,
            model: result.model || request.model || provider.models[0],
            output: result.output,
            attempts,
            durationMs,
            quotaRemaining: claim.remaining ?? undefined,
            telemetry,
          });
        } catch (error) {
          const normalized = normalizeProviderError(error, provider);
          lastFenceCause = Object.values(AI_GATEWAY_CODES).includes(error?.fenceCause) ? error.fenceCause : undefined;
          lastCode = normalized.code;
          lastRetryable = normalized.retryable && normalized.outcome === PROVIDER_OUTCOMES.NOT_DISPATCHED;
          lastOutcome = normalized.outcome;
          lastCancellation = normalized.cancellation;
          if (normalized.outcome === PROVIDER_OUTCOMES.UNKNOWN) {
            // A late settlement may arrive after the gateway already returned.
            const lateProbe = error?.lateResponseObserved === true;
            lateResponseObserved = lateResponseObserved || lateProbe;
          }
          const canRetry = normalized.retryable
            && normalized.outcome === PROVIDER_OUTCOMES.NOT_DISPATCHED
            && attempt < request.maxAttempts;
          if (!canRetry) {
            providerFailed = true;
            break;
          }
          const delay = baseRetryDelayMs * attempt;
          if (delay > 0) await sleep(delay);
        }
      }
      // Failover is itself a retry. It is only permitted when the provider
      // confirmed it never dispatched the request and produced no effect.
      if (providerFailed && request.allowFallback && providerIndex < authorized.length - 1
          && lastOutcome === PROVIDER_OUTCOMES.NOT_DISPATCHED
          && ![
            AI_GATEWAY_CODES.QUOTA_EXHAUSTED,
            AI_GATEWAY_CODES.QUOTA_UNAVAILABLE,
            AI_GATEWAY_CODES.QUOTA_CLAIM_INVALID,
            AI_GATEWAY_CODES.GATEWAY_ABORTED,
            AI_GATEWAY_CODES.GATEWAY_CANCELLED_CONFIRMED,
          ].includes(lastCode)) {
        continue;
      }
      break;
    }

    const quotaFailure = [
      AI_GATEWAY_CODES.QUOTA_EXHAUSTED,
      AI_GATEWAY_CODES.QUOTA_UNAVAILABLE,
      AI_GATEWAY_CODES.QUOTA_CLAIM_INVALID,
    ].includes(lastCode);
    const exhaustedFreePath = request.allowFallback && paidCandidates.length > 0 && !quotaFailure
      && (lastOutcome === PROVIDER_OUTCOMES.NOT_DISPATCHED
        || lastOutcome === PROVIDER_OUTCOMES.CONFIRMED_NO_EFFECT);
    const finalCode = exhaustedFreePath ? AI_GATEWAY_CODES.PAID_FALLBACK_BLOCKED : lastCode;
    const finalOutcome = exhaustedFreePath ? PROVIDER_OUTCOMES.NOT_DISPATCHED : lastOutcome;
    const durationMs = Date.now() - started;
    const telemetry = createTelemetry({
      ...baseTelemetry,
      providerId: lastProviderId || authorized.at(-1)?.providerId,
      costStatus: lastCostStatus,
      status: 'failed',
      attempts,
      durationMs,
      errorCode: finalCode,
      eventId: lastFenceToken,
      fenceState: lastFenceState,
      fenceCause: lastFenceCause,
      quotaRemaining: lastRemaining,
      outcome: finalOutcome,
      cancellation: lastCancellation,
      lateResponseObserved,
    });
    const auditStatus = await emit(telemetry);
    return createResult({
      auditStatus,
      ok: false,
      code: finalCode,
      attempts,
      durationMs,
      retryable: exhaustedFreePath ? false : lastRetryable,
      quotaRemaining: lastRemaining,
      telemetry,
      outcome: finalOutcome,
      cancellation: lastCancellation,
      lateResponseObserved,
    });

    async function emit(event) {
      if (!recordTelemetry) return 'UNVERIFIED';

      try {
        const receipt = await recordTelemetry(event);

        return receipt?.recorded === true &&
          receipt?.eventId === event.eventId
            ? 'RECORDED'
            : 'UNVERIFIED';
      } catch {
        return 'FAILED';
      }
    }
  }

  /** Read-only eligibility check. It does not reserve quota, acquire a fence,
   * dispatch inference or promise that a subsequent generation will succeed.
   * generate() always independently repeats the same admission checks. */
  async function inspectGenerationAdmission({providerId,model,tenantId,userId,principal}={}) {
    const provider=registry.get(providerId);
    const request=validateRequest({operation:'generation',prompt:'Admission check only',model,
      allowedProviderIds:[providerId],tenantId,userId,principal});
    const result=(eligible,reason,cost)=>Object.freeze({providerId,eligible,reason,
      evidenceClass:cost?.evidenceClass??null,liveVerified:cost?.liveVerified===true,inferenceDispatched:false});
    if(!provider||!provider.operations.includes('generation')||(model&&!provider.models.includes(model)))
      return result(false,AI_GATEWAY_CODES.NO_AUTHORIZED_PROVIDER);
    const cost=await zeroCostStatus(provider,authority,clock(now));
    if(!cost.eligible)return result(false,cost.paid?AI_GATEWAY_CODES.PAID_FALLBACK_BLOCKED:AI_GATEWAY_CODES.ZERO_COST_UNVERIFIED,cost);
    if(!await providerAuthorized(provider,request))return result(false,AI_GATEWAY_CODES.PROVIDER_UNAUTHORIZED,cost);
    return result(true,'ELIGIBLE',cost);
  }

  return Object.freeze({ generate, inspectGenerationAdmission });
}

export function createWorkersAiProvider({
  ai,
  nativeBinding,
  model = '@cf/google/gemma-4-26b-a4b-it',
  authorize,
  providerId = AI_GATEWAY_PROVIDERS.WORKERS_AI,
} = {}) {
  if (!ai || typeof ai.run !== 'function') throw providerError('ai', providerId);
  return {
    providerId,
    async credentialFingerprint() {
      return fingerprintNativeWorkersAiBinding({ ...nativeBinding, ai });
    },
    models: [model],
    operations: ['generation'],
    authorized: true,
    freeTierEligible: true,
    cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
    cancellation: 'unsupported',
    // Billable inference is not retried by default: a blind retry can double-charge.
    retrySafe: false,
    ...(authorize ? { authorize } : {}),
    async generate(request) {
      const options = {
        prompt: request.prompt,
        max_tokens: request.maxOutputTokens ?? 256,
        temperature: request.temperature ?? 0,
        stream: false,
        ...(request.responseFormat ? { response_format: request.responseFormat } : {}),
      };
      const output = await ai.run(model, options);
      return { output, model };
    },
  };
}

export function createWorkersAiVisionProvider({
  ai,
  nativeBinding,
  model = '@cf/google/gemma-4-26b-a4b-it',
  authorize,
  providerId = AI_GATEWAY_PROVIDERS.WORKERS_VISION,
} = {}) {
  if (!ai || typeof ai.run !== 'function') throw providerError('ai', providerId);
  return {
    providerId,
    async credentialFingerprint() {
      return fingerprintNativeWorkersAiBinding({ ...nativeBinding, ai });
    },
    models: [model],
    operations: ['vision'],
    authorized: true,
    freeTierEligible: true,
    cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
    cancellation: 'unsupported',
    retrySafe: false,
    ...(authorize ? { authorize } : {}),
    async generate(request) {
      const output = await ai.run(model, request.payload);
      return { output, model };
    },
  };
}

export function createWorkersAuraProvider({
  ai,
  nativeBinding,
  model = '@cf/deepgram/aura-1',
  authorize,
  providerId = AI_GATEWAY_PROVIDERS.WORKERS_SPEECH,
} = {}) {
  if (!ai || typeof ai.run !== 'function') throw providerError('ai', providerId);
  return {
    providerId,
    async credentialFingerprint() {
      return fingerprintNativeWorkersAiBinding({ ...nativeBinding, ai });
    },
    models: [model],
    operations: ['speech'],
    authorized: true,
    freeTierEligible: true,
    cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
    cancellation: 'unsupported',
    retrySafe: false,
    ...(authorize ? { authorize } : {}),
    async generate(request) {
      const output = await ai.run(model, request.payload.input, request.payload.options);
      return { output, model };
    },
  };
}

export function createWorkersDocumentProvider({
  ai,
  nativeBinding,
  model = 'workers-ai-to-markdown',
  authorize,
  providerId = AI_GATEWAY_PROVIDERS.WORKERS_DOCUMENT,
} = {}) {
  if (!ai || typeof ai.toMarkdown !== 'function') throw providerError('ai', providerId);
  return {
    providerId,
    async credentialFingerprint() {
      return fingerprintNativeWorkersAiBinding({ ...nativeBinding, ai });
    },
    models: [model],
    operations: ['document-conversion'],
    authorized: true,
    freeTierEligible: true,
    cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
    cancellation: 'unsupported',
    retrySafe: false,
    ...(authorize ? { authorize } : {}),
    async generate(request) {
      const output = await ai.toMarkdown(request.payload.input, request.payload.options);
      return { output, model };
    },
  };
}

export function createWorkersTranslationProvider({
  ai,
  nativeBinding,
  model = '@cf/ai4bharat/indictrans2-en-indic-1B',
  authorize,
  providerId = AI_GATEWAY_PROVIDERS.WORKERS_TRANSLATION,
} = {}) {
  if (!ai || typeof ai.run !== 'function') throw providerError('ai', providerId);
  return {
    providerId,
    async credentialFingerprint() {
      return fingerprintNativeWorkersAiBinding({ ...nativeBinding, ai });
    },
    models: [model],
    operations: ['translation'],
    authorized: true,
    freeTierEligible: true,
    cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
    cancellation: 'unsupported',
    retrySafe: false,
    ...(authorize ? { authorize } : {}),
    async generate(request) {
      const output = await ai.run(model, request.payload);
      return { output, model };
    },
  };
}

export function createGeminiProvider({
  apiKey,
  runGemini,
  model = 'gemini-3.6-flash',
  authorize,
  providerId = AI_GATEWAY_PROVIDERS.GEMINI,
} = {}) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) throw providerError('apiKey', providerId);
  if (typeof runGemini !== 'function') throw providerError('runGemini', providerId);
  return {
    providerId,
    models: [model],
    operations: ['generation'],
    authorized: true,
    freeTierEligible: true,
    cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
    cancellation: 'signal-forwarded',

    async credentialFingerprint() {
      const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(apiKey)
      );

      return Array.from(
        new Uint8Array(digest),
        value => value.toString(16).padStart(2, '0')
      ).join('');
    },

    // No blind retry of a billable generation.
    retrySafe: false,
    ...(authorize ? { authorize } : {}),
    async generate(request) {
      const result = await runGemini({
        apiKey,
        prompt: request.prompt,
        maxOutputTokens: request.maxOutputTokens,
        signal: request.signal,
      });
      const response = result?.response;
      const responseModel = result?.model;
      if (typeof response !== 'string' || typeof responseModel !== 'string') {
        throw fail(AI_GATEWAY_CODES.PROVIDER_RESULT_INVALID);
      }
      return {
        output: { response, model: responseModel, provider: providerId },
        model: responseModel,
        usageMetadata: Object.fromEntries(
          [
            'promptTokenCount',
            'candidatesTokenCount',
            'totalTokenCount'
          ].map(key => [
            key,
            result?.usageMetadata?.[key]
          ]).filter(([, value]) =>
            Number.isSafeInteger(value) && value >= 0
          )
        ),
      };
    },
  };
}
