/**
 * NCR-002 zero-cost authority.
 *
 * A provider declaring a free tier is NOT the same as independently verified
 * billing status. This module consumes trusted provider-qualification evidence
 * records (the existing provider qualification evidence shape) and admits a
 * provider only when a current, unexpired, zero-cost PASS record is present.
 *
 * Synthetic evidence is always labelled and can never be reported as live
 * billing verification. Live commissioning remains HOLD until live evidence is
 * supplied by the trusted qualification pipeline.
 */
export const ZERO_COST_EVIDENCE_SCHEMA = 'vaos.provider-qualification.zero-cost.v1';
export const ZERO_COST_CAPABILITY = 'ai.inference';
export const ZERO_COST_CHECK_ID = 'ai-zero-cost-billing';
export const ZERO_COST_EVIDENCE_CLASSES = Object.freeze(['live', 'synthetic']);

const PROVIDER_ID = /^[a-z0-9][a-z0-9._-]{1,79}$/;
const REF = /^[A-Za-z0-9][A-Za-z0-9._:/#-]{2,255}$/;

function fail(code, message = code) {
  const error = new Error(message);
  error.code = code;
  error.retryable = false;
  return error;
}
function text(value, field, code) {
  if (typeof value !== 'string' || !value.trim()) throw fail(code, `${code}:${field}`);
  return value.trim();
}
function iso(value, field, code) {
  const raw = text(value, field, code);
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw fail(code, `${code}:${field}`);
  return date.toISOString();
}

function normalizeRecord(raw, { now, allowSyntheticEvidence }) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw fail('ZERO_COST_EVIDENCE_INVALID');
  }
  if (raw.schemaVersion !== ZERO_COST_EVIDENCE_SCHEMA) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:schemaVersion');
  }
  const providerId = text(raw.providerId, 'providerId', 'ZERO_COST_EVIDENCE_INVALID');
  if (!PROVIDER_ID.test(providerId)) throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:providerId');
  if (raw.capability !== ZERO_COST_CAPABILITY) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:capability');
  }
  if (raw.checkId !== ZERO_COST_CHECK_ID) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:checkId');
  }
  if (raw.outcome !== 'pass') throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:outcome');
  if (!ZERO_COST_EVIDENCE_CLASSES.includes(raw.evidenceClass)) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:evidenceClass');
  }
  if (raw.evidenceClass === 'synthetic' && !allowSyntheticEvidence) {
    throw fail('ZERO_COST_EVIDENCE_NOT_LIVE', 'ZERO_COST_EVIDENCE_NOT_LIVE');
  }
  const authorityRef = text(raw.authorityRef, 'authorityRef', 'ZERO_COST_EVIDENCE_INVALID');
  if (!REF.test(authorityRef)) throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:authorityRef');
  if (!Array.isArray(raw.evidenceRefs) || raw.evidenceRefs.length === 0 || raw.evidenceRefs.length > 16) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:evidenceRefs');
  }
  const evidenceRefs = raw.evidenceRefs.map(ref => {
    const value = text(ref, 'evidenceRefs', 'ZERO_COST_EVIDENCE_INVALID');
    if (!REF.test(value)) throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:evidenceRefs');
    return value;
  });
  if (new Set(evidenceRefs).size !== evidenceRefs.length) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:evidenceRefs');
  }
  const recordedAt = iso(raw.recordedAt, 'recordedAt', 'ZERO_COST_EVIDENCE_INVALID');
  const validUntil = iso(raw.validUntil, 'validUntil', 'ZERO_COST_EVIDENCE_INVALID');
  const nowMs = now.getTime();
  if (new Date(recordedAt).getTime() > nowMs) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:recordedAt');
  }
  if (new Date(validUntil).getTime() <= new Date(recordedAt).getTime()) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:validUntil');
  }
  const billing = raw.billing;
  if (!billing || typeof billing !== 'object' || Array.isArray(billing)) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:billing');
  }
  if (billing.tier !== 'free') throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:billingTier');
  const input = billing.inputPerMillionUsd;
  const output = billing.outputPerMillionUsd;
  if (!Number.isFinite(input) || !Number.isFinite(output) || input !== 0 || output !== 0) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:billingPrice');
  }
  if (billing.paidFallback !== false || billing.billingEnabled === true) {
    throw fail('ZERO_COST_EVIDENCE_INVALID', 'ZERO_COST_EVIDENCE_INVALID:paidFallback');
  }
  return Object.freeze({
    schemaVersion: ZERO_COST_EVIDENCE_SCHEMA,
    providerId,
    capability: ZERO_COST_CAPABILITY,
    checkId: ZERO_COST_CHECK_ID,
    outcome: 'pass',
    evidenceClass: raw.evidenceClass,
    billing: Object.freeze({
      tier: 'free',
      inputPerMillionUsd: 0,
      outputPerMillionUsd: 0,
      paidFallback: false,
      billingEnabled: billing.billingEnabled === false
        ? false : null,
      accountRef:
        typeof billing.accountRef === 'string' &&
        REF.test(billing.accountRef)
          ? billing.accountRef : null,
      credentialSha256:
        typeof billing.credentialSha256 === 'string' &&
        /^[a-f0-9]{64}$/.test(billing.credentialSha256)
          ? billing.credentialSha256 : null,
      allowedModels: Object.freeze(
        Array.isArray(billing.allowedModels) &&
        billing.allowedModels.length <= 32 &&
        billing.allowedModels.every(model =>
          typeof model === 'string' &&
          /^[A-Za-z0-9@._:/-]{1,160}$/.test(model))
          ? [...new Set(billing.allowedModels)]
          : []
      ),
      hardStopEnforced:
        billing.hardStopEnforced === true,
      hardStopEvidenceRef:
        typeof billing.hardStopEvidenceRef === 'string' &&
        REF.test(billing.hardStopEvidenceRef)
          ? billing.hardStopEvidenceRef : null
    }),
    signature: typeof raw.signature === 'string'
      ? raw.signature : null,
    authorityRef,
    evidenceRefs: Object.freeze(evidenceRefs),
    recordedAt,
    validUntil,
  });
}

export function validateZeroCostEvidence(records, { now = new Date(), allowSyntheticEvidence = false } = {}) {
  if (!Array.isArray(records)) throw fail('ZERO_COST_EVIDENCE_INVALID');
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw fail('ZERO_COST_EVIDENCE_INVALID:now');
  const byProvider = new Map();
  for (const raw of records) {
    const record = normalizeRecord(raw, { now, allowSyntheticEvidence });
    if (byProvider.has(record.providerId)) throw fail('ZERO_COST_EVIDENCE_DUPLICATE');
    byProvider.set(record.providerId, record);
  }
  return byProvider;
}

export function zeroCostSigningBytes(normalizedRecord) {
  const { signature, ...payload } = normalizedRecord;

  return new TextEncoder().encode(
    JSON.stringify(payload)
  );
}

async function verifyLiveSignature(
  record, publicJwk, expectedAccountRef, binding
) {
  try {
    if (record.billing.billingEnabled !== false ||
        typeof expectedAccountRef !== 'string' ||
        !REF.test(expectedAccountRef) ||
        record.billing.accountRef !== expectedAccountRef ||
        !record.billing.credentialSha256 ||
        binding?.credentialSha256 !==
          record.billing.credentialSha256 ||
        !Array.isArray(binding?.models) ||
        binding.models.length === 0 ||
        !binding.models.every(model =>
          record.billing.allowedModels.includes(model)) ||
        record.billing.hardStopEnforced !== true ||
        !record.billing.hardStopEvidenceRef ||
        !record.evidenceRefs.includes(
          record.billing.hardStopEvidenceRef
        )) {
      return false;
    }

    if (!/^[a-f0-9]{128}$/i.test(record.signature || '')) {
      return false;
    }

    if (typeof publicJwk === 'string') {
      if (publicJwk.length > 4096) return false;
      publicJwk = JSON.parse(publicJwk);
    }

    if (!publicJwk ||
        publicJwk.kty !== 'EC' ||
        publicJwk.crv !== 'P-256' ||
        Object.hasOwn(publicJwk, 'd')) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      'jwk',
      publicJwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );

    const signature = Uint8Array.from(
      record.signature.match(/../g),
      value => parseInt(value, 16)
    );

    return await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      signature,
      zeroCostSigningBytes(record)
    );
  } catch {
    return false;
  }
}

export function createZeroCostAuthority({
  records = [],
  now = () => new Date(),
  allowSyntheticEvidence = false,
  trustedPublicJwk = null,
  trustedBillingAccounts = {},
  liveRecordSources = {},
} = {}) {
  if (typeof now !== 'function') throw fail('ZERO_COST_EVIDENCE_INVALID:now');
  const validated = validateZeroCostEvidence(records, { now: now(), allowSyntheticEvidence });
  const lastKnown = new Map(validated);
  if (!liveRecordSources || typeof liveRecordSources !== 'object' || Array.isArray(liveRecordSources) || Object.values(liveRecordSources).some(read => typeof read !== 'function')) throw fail('ZERO_COST_EVIDENCE_INVALID:liveRecordSources');
  const sources = new Map(Object.entries(liveRecordSources));

  async function verify(
    providerId, at = now(), binding = null
  ) {
    if (!(at instanceof Date) || Number.isNaN(at.getTime())) {
      return Object.freeze({ verified: false, reason: 'CLOCK_INVALID', evidenceClass: null });
    }
    let record = lastKnown.get(providerId);
    if (sources.has(providerId)) {
      // A designated external source is authoritative: never fall back to a
      // static, previously accepted or synthetic record on a read failure.
      try {
        if (!binding?.credentialSha256 || !trustedPublicJwk) throw fail('ZERO_COST_EVIDENCE_INVALID:binding');
        const raw = await sources.get(providerId)();
        if (raw?.providerId !== providerId || raw.evidenceClass !== 'live') throw fail('ZERO_COST_EVIDENCE_INVALID:source');
        const fresh = now();
        if (!(fresh instanceof Date) || Number.isNaN(fresh.getTime())) throw fail('ZERO_COST_EVIDENCE_INVALID:clock');
        at = new Date(Math.max(at.getTime(), fresh.getTime()));
        record = normalizeRecord(raw, {now: at, allowSyntheticEvidence: false});
        if (Date.parse(record.validUntil) - Date.parse(record.recordedAt) > 3600000) throw fail('ZERO_COST_EVIDENCE_INVALID:receiptLifetime');
      } catch {
        return Object.freeze({verified:false,liveVerified:false,reason:'LIVE_RECEIPT_UNAVAILABLE',evidenceClass:null});
      }
    }
    if (!record) return Object.freeze({ verified: false, reason: 'MISSING_EVIDENCE', evidenceClass: null });
    if (at.getTime() < new Date(record.recordedAt).getTime()) {
      return Object.freeze({
        verified: false, liveVerified: false, reason: 'EVIDENCE_NOT_YET_VALID',
        evidenceClass: record.evidenceClass,
      });
    }
    if (new Date(record.validUntil).getTime() <= at.getTime()) {
      return Object.freeze({
        verified: false, reason: 'EXPIRED_EVIDENCE', evidenceClass: record.evidenceClass,
        evidenceRef: record.evidenceRefs[0], authorityRef: record.authorityRef, validUntil: record.validUntil,
      });
    }
    if (record.evidenceClass === 'live' &&
        !await verifyLiveSignature(
          record,
          trustedPublicJwk,
          Object.hasOwn(
            trustedBillingAccounts || {}, providerId
          )
            ? trustedBillingAccounts[providerId]
            : null,
          binding
        )) {
      return Object.freeze({
        verified: false,
        liveVerified: false,
        reason: 'LIVE_AUTHORITY_UNVERIFIED',
        evidenceClass: 'live'
      });
    }

    return Object.freeze({
      verified: true,
      reason: 'VERIFIED',
      evidenceClass: record.evidenceClass,
      liveVerified: record.evidenceClass === 'live',
      evidenceRef: record.evidenceRefs[0],
      authorityRef: record.authorityRef,
      recordedAt: record.recordedAt,
      validUntil: record.validUntil,
    });
  }

  return Object.freeze({ verify, records: validated });
}

export function parseZeroCostEvidence(value) {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object' && Array.isArray(value.records)) return value.records;
  if (typeof value === 'string') {
    let parsed;
    try { parsed = JSON.parse(value); } catch { throw fail('ZERO_COST_EVIDENCE_INVALID:json'); }
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.records)) return parsed.records;
  }
  throw fail('ZERO_COST_EVIDENCE_INVALID:format');
}
