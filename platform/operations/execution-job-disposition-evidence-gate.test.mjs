import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

test('historical execution dispositions remain explicitly unverified until independently evidenced', async () => {
  const dir = new URL('../../supabase/migrations/', import.meta.url);
  const names = (await readdir(dir)).filter((name) => name.endsWith('_execution_job_disposition_evidence_gate_v2.sql'));
  assert.equal(names.length, 1);
  const sql = await readFile(new URL(names[0], dir), 'utf8');

  assert.match(sql, /recorded_reviewer_claim/i);
  assert.match(sql, /review_state text not null default 'UNVERIFIED'/i);
  assert.match(sql, /reviewed_by/i);
  assert.match(sql, /reviewed_at/i);
  assert.match(sql, /independent_evidence_ref/i);
  assert.match(sql, /source_snapshot_sha256/i);
  assert.match(sql, /no_replay_confirmed/i);
  assert.match(sql, /reconciled_by drop not null/i);
  assert.match(sql, /reconciled_by drop default/i);
  assert.ok(sql.includes('check (review_state in (') && sql.includes("'ARCHIVED_NONPRODUCTION'"));
  assert.match(sql, /review_state <> 'UNVERIFIED'[\s\S]*reviewed_by[\s\S]*reviewed_at[\s\S]*independent_evidence_ref[\s\S]*source_snapshot_sha256/i);
  assert.ok(sql.includes('source_snapshot_sha256 is not null') && sql.includes('char_length(source_snapshot_sha256) = 64') && sql.includes("source_snapshot_sha256 !~ '[^0-9a-f]'"));
  assert.match(sql, /review_state <> 'UNVERIFIED'[\s\S]*no_replay_confirmed is true/i);
  assert.match(sql, /update vaos_private\.execution_job_dispositions[\s\S]*set[\s\S]*recorded_reviewer_claim[\s\S]*reconciled_by\s*=\s*null/i);
  assert.doesNotMatch(sql, /update\s+vaos_private\.execution_jobs\s+set\s+status/i);
  assert.doesNotMatch(sql, /delete\s+from\s+vaos_private\.execution_jobs/i);
});

test('new disposition records cannot claim independent review by default', async () => {
  const dir = new URL('../../supabase/migrations/', import.meta.url);
  const names = (await readdir(dir)).filter((name) => name.endsWith('_execution_job_disposition_evidence_gate_v2.sql'));
  assert.equal(names.length, 1);
  const sql = await readFile(new URL(names[0], dir), 'utf8');
  assert.match(sql, /review_state text not null default 'UNVERIFIED'/i);
  assert.match(sql, /reviewed_by text/i);
  assert.match(sql, /reviewed_at timestamptz/i);
  assert.match(sql, /independent_evidence_ref text/i);
  assert.match(sql, /source_snapshot_sha256 text/i);
  assert.match(sql, /no_replay_confirmed boolean not null default false/i);
});
