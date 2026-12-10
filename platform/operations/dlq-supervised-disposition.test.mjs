import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISPOSITION_BUCKETS,
  classifyFailureRecord,
  buildDispositionManifest,
  executeSupervisedDisposition,
} from './dlq-supervised-disposition.mjs';

test('classifies all four disposition buckets accurately and fails closed on non-idempotent retries', () => {
  assert.equal(classifyFailureRecord({ id: 'w1', kind: 'wip_observation', errorCode: 'HTTP_503', idempotent: true, attempts: 1 }).bucket, DISPOSITION_BUCKETS.RETRY_SAFE);
  assert.equal(classifyFailureRecord({ id: 'w2', kind: 'wip_observation', errorCode: 'HTTP_503', idempotent: false, attempts: 1 }).bucket, DISPOSITION_BUCKETS.MANUAL_HOLD);
  assert.equal(classifyFailureRecord({ id: 'w3', kind: 'wip_observation', errorCode: 'SCHEMA_MISMATCH' }).bucket, DISPOSITION_BUCKETS.SCHEMA_DRIFT);
  assert.equal(classifyFailureRecord({ id: 'd1', kind: 'dead_letter', supersededBy: 'evt-900' }).bucket, DISPOSITION_BUCKETS.OBSOLETE_SUPERSEDED);
  assert.equal(classifyFailureRecord({ id: 'd2', kind: 'dead_letter', errorCode: 'UNKNOWN_FATAL' }).bucket, DISPOSITION_BUCKETS.MANUAL_HOLD);
});

test('builds deterministic SHA-256 manifest for 29 WIP observation failures and 4 historical dead letters', () => {
  const wip = Array.from({ length: 29 }, (_, i) => ({
    id: `wip-${String(i + 1).padStart(2, '0')}`,
    kind: 'wip_observation',
    errorCode: i < 20 ? 'TIMEOUT' : i < 25 ? 'SCHEMA_MISMATCH' : 'UNKNOWN',
    idempotent: i < 20,
    attempts: 1,
  }));
  const dlq = Array.from({ length: 4 }, (_, i) => ({
    id: `dlq-${i + 1}`,
    kind: 'dead_letter',
    supersededBy: i < 2 ? `sup-${i + 1}` : null,
    errorCode: 'LEGACY_DEAD_LETTER',
  }));
  const m1 = buildDispositionManifest({ records: [...wip, ...dlq], generatedAt: '2026-12-10T00:00:00.000Z' });
  const m2 = buildDispositionManifest({ records: [...dlq, ...wip], generatedAt: '2026-12-10T00:00:00.000Z' });
  assert.equal(m1.totalRecords, 33);
  assert.equal(m1.wipObservationFailures, 29);
  assert.equal(m1.historicalDeadLetters, 4);
  assert.equal(m1.manifestHash, m2.manifestHash);
  assert.equal(m1.productionWriteAuthorized, false);
});

test('enforces dry-run default, operator sign-off, and exact SHA-256 manifestHash before transitions', () => {
  const manifest = buildDispositionManifest({
    records: [
      { id: 'r1', kind: 'wip_observation', errorCode: 'HTTP_429', idempotent: true, attempts: 1 },
      { id: 'r2', kind: 'dead_letter', supersededBy: 'r99' },
      { id: 'r3', kind: 'wip_observation', errorCode: 'SCHEMA_MISMATCH' },
      { id: 'r4', kind: 'dead_letter', errorCode: 'CORRUPT_STATE' },
    ],
  });
  assert.equal(executeSupervisedDisposition({ manifest }).status, 'DRY_RUN');
  assert.equal(executeSupervisedDisposition({ manifest, approveManifestHash: manifest.manifestHash, dryRun: false }).reason, 'MISSING_OPERATOR_SIGN_OFF');
  assert.equal(executeSupervisedDisposition({ manifest, approveManifestHash: '0'.repeat(64), operatorId: 'founder:shyam', dryRun: false }).reason, 'MANIFEST_HASH_MISMATCH');
  const approved = executeSupervisedDisposition({ manifest, approveManifestHash: manifest.manifestHash, operatorId: 'founder:shyam', dryRun: false });
  assert.equal(approved.status, 'APPROVED_SUPERVISED_EXECUTION');
  assert.equal(approved.approvedRetryCount, 1);
  assert.equal(approved.approvedArchiveCount, 1);
  assert.equal(approved.heldCount, 2);
});
