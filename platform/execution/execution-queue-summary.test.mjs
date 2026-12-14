import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  DEFAULT_EXECUTION_SAMPLE_LIMIT,
  HISTORICAL_FAILURE_CUTOFF_ISO,
  summarizeExecutionQueue,
} from './execution-queue-summary.mjs';

test('authoritative full-table counts separate pending, active failed, historical failed, and disposed without relying on the 50-row sample', () => {
  // Simulates production state from Issue #545: 1040 total jobs, 50-row sample contains only recent SUCCEEDED jobs,
  // while the full table has 0 pending, 0 active failures, 103 historical failures, 103 disposed.
  const sampleRows = Array.from({ length: 50 }, (_, idx) => ({
    id: `job-${idx + 1}`,
    status: 'SUCCEEDED',
    updatedAt: '2026-12-12T10:00:00Z',
  }));
  const summary = summarizeExecutionQueue(
    {
      executionPending: 50,
      executionDeadLetter: 53,
      executionLeased: 0,
      executionSucceeded: 937,
      pendingCount: 0,
      activeFailedCount: 0,
      historicalFailedCount: 103,
      disposedCount: 103,
      sampleLimit: 50,
      sampleTruncated: true,
    },
    sampleRows,
  );

  assert.equal(summary.authoritative, true);
  assert.equal(summary.cutoffIso, HISTORICAL_FAILURE_CUTOFF_ISO);
  assert.equal(summary.pendingCount, 0);
  assert.equal(summary.activeFailedCount, 0);
  assert.equal(summary.historicalFailedCount, 103);
  assert.equal(summary.disposedCount, 103);
  assert.equal(summary.sampleLimit, 50);
  assert.equal(summary.sampleCount, 50);
  assert.equal(summary.sampleTruncated, true);
  // Backward-compatible legacy aggregates preserved untouched
  assert.equal(summary.executionPending, 50);
  assert.equal(summary.executionDeadLetter, 53);
  assert.equal(summary.executionLeased, 0);
  assert.equal(summary.executionSucceeded, 937);
  // Historical failures remain visible as ATTENTION (never falsely promoted to HEALTHY)
  assert.equal(summary.status, 'ATTENTION');
});

test('authoritative counts distinguish active failures from historical failures and report HEALTHY only when all are zero', () => {
  const active = summarizeExecutionQueue(
    {
      executionPending: 3,
      executionDeadLetter: 1,
      executionLeased: 1,
      executionSucceeded: 20,
      pendingCount: 2,
      activeFailedCount: 2,
      historicalFailedCount: 0,
      disposedCount: 0,
      sampleLimit: 50,
      sampleTruncated: false,
    },
    [
      { id: 'j-1', status: 'FAILED', updatedAt: '2026-12-12T00:00:00Z' },
      { id: 'j-2', status: 'DEAD_LETTER', updatedAt: '2026-12-12T01:00:00Z' },
    ],
  );
  assert.equal(active.authoritative, true);
  assert.equal(active.pendingCount, 2);
  assert.equal(active.activeFailedCount, 2);
  assert.equal(active.historicalFailedCount, 0);
  assert.equal(active.disposedCount, 0);
  assert.equal(active.sampleTruncated, false);
  assert.equal(active.status, 'ATTENTION');

  const clean = summarizeExecutionQueue(
    {
      executionPending: 0,
      executionDeadLetter: 0,
      executionLeased: 0,
      executionSucceeded: 12,
      pendingCount: 0,
      activeFailedCount: 0,
      historicalFailedCount: 0,
      disposedCount: 0,
      sampleLimit: 50,
      sampleTruncated: false,
    },
    [],
  );
  assert.equal(clean.authoritative, true);
  assert.equal(clean.status, 'HEALTHY');
  assert.equal(clean.sampleTruncated, false);
});

test('legacy snapshots without authoritative fields preserve backward compatibility and infer truncation', () => {
  const legacy = summarizeExecutionQueue(
    { executionPending: 50, executionDeadLetter: 53 },
    [
      { status: 'FAILED', updatedAt: '2026-11-28T23:59:59Z', disposition: 'HISTORICAL_UPSTREAM_409_RESOLVED' },
      { status: 'DEAD_LETTER', updatedAt: '2026-11-29T00:00:00Z' },
      { status: 'FAILED', updatedAt: 'invalid' },
      { status: 'SUCCEEDED', updatedAt: '2026-11-20T00:00:00Z' },
    ],
  );

  assert.equal(legacy.authoritative, false);
  assert.equal(legacy.pendingCount, null);
  assert.equal(legacy.activeFailedCount, null);
  assert.equal(legacy.historicalFailedCount, null);
  assert.equal(legacy.disposedCount, null);
  assert.equal(legacy.sampleLimit, DEFAULT_EXECUTION_SAMPLE_LIMIT);
  assert.equal(legacy.sampleCount, 4);
  assert.equal(legacy.sampleTruncated, true);
  assert.equal(legacy.executionPending, 50);
  assert.equal(legacy.executionDeadLetter, 53);
  assert.deepEqual(legacy.sampleBreakdown, {
    historical: 1,
    sinceCutoff: 1,
    undated: 1,
    disposed: 1,
  });
  assert.equal(legacy.status, 'ATTENTION');

  const empty = summarizeExecutionQueue({}, []);
  assert.equal(empty.authoritative, false);
  assert.equal(empty.status, 'UNKNOWN');
  assert.equal(empty.sampleTruncated, false);
});


test('evidence-qualified disposition metrics remain distinct from legacy disposed totals', () => {
  const summary = summarizeExecutionQueue({
    pendingCount: 0,
    activeFailedCount: 0,
    historicalFailedCount: 103,
    disposedCount: 0,
    dispositionRecordCount: 103,
    reviewedDispositionCount: 0,
    unverifiedDispositionCount: 103,
    unreviewedHistoricalFailureCount: 103,
    sampleLimit: 50,
    sampleTruncated: true,
  }, []);

  assert.equal(summary.authoritative, true);
  assert.equal(summary.disposedCount, 0);
  assert.equal(summary.dispositionRecordCount, 103);
  assert.equal(summary.reviewedDispositionCount, 0);
  assert.equal(summary.unverifiedDispositionCount, 103);
  assert.equal(summary.unreviewedHistoricalFailureCount, 103);
  assert.equal(summary.reviewEvidenceAvailable, true);

  const legacy = summarizeExecutionQueue({
    pendingCount: 0, activeFailedCount: 0, historicalFailedCount: 103, disposedCount: 103,
  }, []);
  assert.equal(legacy.reviewEvidenceAvailable, false);
  assert.equal(legacy.dispositionRecordCount, null);
  assert.equal(legacy.reviewedDispositionCount, null);
  assert.equal(legacy.unverifiedDispositionCount, null);
  assert.equal(legacy.unreviewedHistoricalFailureCount, null);
});

test('authoritative execution queue SQL migration exposes separated counts without mutating historical records', async () => {
  const sql = await readFile(
    new URL('../../supabase/migrations/20261213220000_authoritative_execution_queue_counts_v1.sql', import.meta.url),
    'utf8',
  );
  const body = sql.replace(/^--.*$/gm, '');

  assert.match(body, /CREATE OR REPLACE FUNCTION public\.vaos_control_snapshot_core\(p_server_key text\)/i);
  assert.match(body, /assert_server_key_or_dev_readonly\(p_server_key,\s*'snapshot'\)/i);
  // Authoritative separated fields
  for (const field of [
    'pendingCount',
    'activeFailedCount',
    'historicalFailedCount',
    'disposedCount',
    'sampleLimit',
    'sampleTruncated',
  ]) {
    assert.match(body, new RegExp(`'${field}'`), `missing authoritative metric ${field}`);
  }
  // Backward-compatible legacy fields retained
  for (const legacyField of [
    'executionPending',
    'executionLeased',
    'executionSucceeded',
    'executionDeadLetter',
  ]) {
    assert.match(body, new RegExp(`'${legacyField}'`), `missing backward-compatible metric ${legacyField}`);
  }
  assert.match(body, /left join vaos_private\.execution_job_dispositions/i);
  assert.match(body, /revoke all on function public\.vaos_control_snapshot_core\(text\)/i);
  assert.match(body, /grant execute on function public\.vaos_control_snapshot_core\(text\) to service_role/i);
  // Read-only invariant: never deletes, truncates, or updates historical execution records
  assert.doesNotMatch(body, /\b(delete\s+from|truncate|update\s+vaos_private\.execution_jobs|update\s+vaos_private\.execution_job_dispositions)\b/i);
});
