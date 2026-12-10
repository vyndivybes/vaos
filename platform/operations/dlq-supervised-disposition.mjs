import { createHash } from 'node:crypto';

export const DISPOSITION_BUCKETS = Object.freeze({
  RETRY_SAFE: 'RETRY_SAFE',
  SCHEMA_DRIFT: 'SCHEMA_DRIFT',
  OBSOLETE_SUPERSEDED: 'OBSOLETE_SUPERSEDED',
  MANUAL_HOLD: 'MANUAL_HOLD',
});

const TRANSIENT_CODES = new Set([
  'TIMEOUT', 'ETIMEDOUT', 'ECONNRESET', 'RATE_LIMITED',
  'HTTP_429', 'HTTP_502', 'HTTP_503', 'HTTP_504', 'TRANSIENT_NETWORK',
]);

const SCHEMA_CODES = new Set([
  'SCHEMA_MISMATCH', 'VALIDATION_ERROR', 'MISSING_REQUIRED_FIELD',
  'INVALID_PAYLOAD', 'CONTRACT_DRIFT',
]);

export function classifyFailureRecord(record) {
  if (!record || typeof record !== 'object' || !record.id) {
    return {
      id: record?.id || 'UNKNOWN',
      kind: record?.kind || 'UNKNOWN',
      bucket: DISPOSITION_BUCKETS.MANUAL_HOLD,
      rootCause: 'MALFORMED_RECORD',
      recommendedAction: 'HOLD_FOR_MANUAL_REVIEW',
    };
  }

  const code = String(record.errorCode || '').toUpperCase();
  const kind = record.kind === 'dead_letter' ? 'dead_letter' : 'wip_observation';

  if (record.supersededBy || record.obsolete === true) {
    return {
      id: record.id,
      kind,
      bucket: DISPOSITION_BUCKETS.OBSOLETE_SUPERSEDED,
      rootCause: record.supersededBy ? `SUPERSEDED_BY:${record.supersededBy}` : 'MARKED_OBSOLETE',
      recommendedAction: 'ARCHIVE_WITH_AUDIT_TRAIL',
    };
  }

  if (SCHEMA_CODES.has(code)) {
    return {
      id: record.id,
      kind,
      bucket: DISPOSITION_BUCKETS.SCHEMA_DRIFT,
      rootCause: code,
      recommendedAction: 'REPAIR_PRODUCER_SCHEMA_BEFORE_REPLAY',
    };
  }

  if (TRANSIENT_CODES.has(code) && record.idempotent === true && (record.attempts ?? 0) < (record.maxAttempts ?? 5)) {
    return {
      id: record.id,
      kind,
      bucket: DISPOSITION_BUCKETS.RETRY_SAFE,
      rootCause: code,
      recommendedAction: 'REQUEUE_IDEMPOTENT_RETRY',
    };
  }

  return {
    id: record.id,
    kind,
    bucket: DISPOSITION_BUCKETS.MANUAL_HOLD,
    rootCause: code || 'UNCLASSIFIED_FAILURE',
    recommendedAction: 'HOLD_FOR_MANUAL_REVIEW',
  };
}

export function buildDispositionManifest({
  records = [],
  generatedAt = new Date().toISOString(),
  issueRef = 'vyndivybes/vaos#545',
} = {}) {
  const classified = records.map(classifyFailureRecord).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const bucketCounts = {
    [DISPOSITION_BUCKETS.RETRY_SAFE]: 0,
    [DISPOSITION_BUCKETS.SCHEMA_DRIFT]: 0,
    [DISPOSITION_BUCKETS.OBSOLETE_SUPERSEDED]: 0,
    [DISPOSITION_BUCKETS.MANUAL_HOLD]: 0,
  };

  let wipObservationFailures = 0;
  let historicalDeadLetters = 0;

  for (const item of classified) {
    bucketCounts[item.bucket] = (bucketCounts[item.bucket] || 0) + 1;
    if (item.kind === 'dead_letter') historicalDeadLetters += 1;
    else wipObservationFailures += 1;
  }

  const canonicalPayload = JSON.stringify({
    issueRef,
    totalRecords: classified.length,
    wipObservationFailures,
    historicalDeadLetters,
    bucketCounts,
    items: classified,
  });

  const manifestHash = createHash('sha256').update(canonicalPayload).digest('hex');

  return {
    issueRef,
    generatedAt,
    dryRunOnly: true,
    productionWriteAuthorized: false,
    totalRecords: classified.length,
    wipObservationFailures,
    historicalDeadLetters,
    bucketCounts,
    items: classified,
    manifestHash,
  };
}

export function executeSupervisedDisposition({
  manifest,
  approveManifestHash = null,
  operatorId = null,
  dryRun = true,
} = {}) {
  if (!manifest || !manifest.manifestHash || !Array.isArray(manifest.items)) {
    return { status: 'HOLD', reason: 'INVALID_MANIFEST', executed: false, transitions: [] };
  }

  if (dryRun !== false) {
    return {
      status: 'DRY_RUN',
      reason: 'DRY_RUN_DEFAULT_ENFORCED',
      executed: false,
      manifestHash: manifest.manifestHash,
      plannedTransitions: manifest.items.map((item) => ({
        id: item.id,
        bucket: item.bucket,
        plannedAction: item.recommendedAction,
      })),
    };
  }

  if (typeof operatorId !== 'string' || operatorId.trim().length === 0) {
    return { status: 'HOLD', reason: 'MISSING_OPERATOR_SIGN_OFF', executed: false, transitions: [] };
  }

  if (approveManifestHash !== manifest.manifestHash) {
    return { status: 'HOLD', reason: 'MANIFEST_HASH_MISMATCH', executed: false, transitions: [] };
  }

  const transitions = manifest.items.map((item) => {
    if (item.bucket === DISPOSITION_BUCKETS.RETRY_SAFE) {
      return { id: item.id, bucket: item.bucket, outcome: 'APPROVED_FOR_RETRY', operatorId };
    }
    if (item.bucket === DISPOSITION_BUCKETS.OBSOLETE_SUPERSEDED) {
      return { id: item.id, bucket: item.bucket, outcome: 'APPROVED_FOR_ARCHIVE', operatorId };
    }
    return { id: item.id, bucket: item.bucket, outcome: 'HELD_NO_AUTO_MUTATION', operatorId };
  });

  return {
    status: 'APPROVED_SUPERVISED_EXECUTION',
    executed: true,
    operatorId,
    manifestHash: manifest.manifestHash,
    approvedRetryCount: transitions.filter((t) => t.outcome === 'APPROVED_FOR_RETRY').length,
    approvedArchiveCount: transitions.filter((t) => t.outcome === 'APPROVED_FOR_ARCHIVE').length,
    heldCount: transitions.filter((t) => t.outcome === 'HELD_NO_AUTO_MUTATION').length,
    transitions,
  };
}
