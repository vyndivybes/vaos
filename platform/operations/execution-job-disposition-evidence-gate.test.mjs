import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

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

test('historical disposition migration preserves actor claims but requires evidence for reviewed states', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create schema vaos_private;
      create table vaos_private.execution_job_dispositions (
        job_id text primary key,
        original_status text not null,
        error_code text not null,
        disposition text not null,
        reconciled_by text not null default 'founder:shyamsundhar1982@gmail.com',
        reconciled_at timestamptz not null default now(),
        notes text not null
      );
      insert into vaos_private.execution_job_dispositions
        (job_id, original_status, error_code, disposition, notes)
      values ('job-1', 'FAILED', 'VYNDI_BRIDGE_READ_FAILED',
        'HISTORICAL_BRIDGE_TRANSIENT_RESOLVED', 'legacy migration-generated record');
    `);
    const migration = await readFile(new URL(
      '../../supabase/migrations/20261214150000_execution_job_disposition_evidence_gate_v2.sql',
      import.meta.url,
    ), 'utf8');
    await db.exec(migration);

    const { rows } = await db.query(`
      select review_state, recorded_reviewer_claim, reconciled_by,
        reviewed_by, reviewed_at, independent_evidence_ref,
        source_snapshot_sha256, no_replay_confirmed
      from vaos_private.execution_job_dispositions where job_id='job-1'
    `);
    assert.deepEqual(rows[0], {
      review_state: 'UNVERIFIED',
      recorded_reviewer_claim: 'founder:shyamsundhar1982@gmail.com',
      reconciled_by: null,
      reviewed_by: null,
      reviewed_at: null,
      independent_evidence_ref: null,
      source_snapshot_sha256: null,
      no_replay_confirmed: false,
    });

    await assert.rejects(() => db.query(`
      insert into vaos_private.execution_job_dispositions
        (job_id, original_status, error_code, disposition, review_state,
         reviewed_by, reviewed_at, independent_evidence_ref,
         no_replay_confirmed, notes)
      values ('job-2', 'FAILED', 'UNKNOWN', 'HOLD',
        'REVIEWED_NO_REPLAY', 'reviewer:independent', now(),
        'evidence:independent-review-001', true, 'missing snapshot hash')
    `));

    await db.query(`
      insert into vaos_private.execution_job_dispositions
        (job_id, original_status, error_code, disposition, review_state,
         reconciled_by, reviewed_by, reviewed_at, independent_evidence_ref,
         source_snapshot_sha256, no_replay_confirmed, notes)
      values ('job-3', 'FAILED', 'UNKNOWN', 'HOLD',
        'REVIEWED_NO_REPLAY', 'reviewer:independent', 'reviewer:independent',
        now(), 'evidence:independent-review-003', repeat('a', 64), true, 'reviewed')
    `);
    const reviewed = await db.query(`
      select review_state, reviewed_by, no_replay_confirmed
      from vaos_private.execution_job_dispositions where job_id='job-3'
    `);
    assert.equal(reviewed.rows[0].review_state, 'REVIEWED_NO_REPLAY');
    assert.equal(reviewed.rows[0].reviewed_by, 'reviewer:independent');
    assert.equal(reviewed.rows[0].no_replay_confirmed, true);
  } finally {
    await db.close();
  }
});

test('founder snapshot distinguishes reviewed dispositions from unverified historical records', async () => {
  const sql = await readFile(new URL(
    '../../supabase/migrations/20261214160000_execution_disposition_review_snapshot_v1.sql',
    import.meta.url,
  ), 'utf8');
  assert.ok(sql.includes('perform vaos_private.assert_server_key(p_server_key);'));
  assert.ok(sql.includes("'disposedCount'") && sql.includes("d.review_state <> 'UNVERIFIED'"));
  assert.ok(sql.includes("'dispositionRecordCount'"));
  assert.ok(sql.includes("'reviewedDispositionCount'"));
  assert.ok(sql.includes("'unverifiedDispositionCount'"));
  assert.ok(sql.includes("'unreviewedHistoricalFailureCount'"));
  assert.ok(sql.includes("'dispositionReviewState',d.review_state"));
  assert.ok(sql.includes('revoke all on function public.vaos_control_snapshot_core(text) from public, anon, authenticated'));
  assert.ok(sql.includes('grant execute on function public.vaos_control_snapshot_core(text) to service_role'));
  assert.ok(sql.includes('end;\\n$function$;'));
});

test('repository includes the production-applied server-key preservation migration', async () => {
  const sql = await readFile(new URL(
    '../../supabase/migrations/20261213234522_authoritative_execution_queue_counts_preserve_server_key.sql',
    import.meta.url,
  ), 'utf8');
  assert.ok(sql.includes('CREATE OR REPLACE FUNCTION public.vaos_control_snapshot_core(p_server_key text)'));
  assert.ok(sql.includes('perform vaos_private.assert_server_key(p_server_key);'));
  assert.ok(!sql.includes('assert_server_key_or_dev_readonly'));
  assert.ok(sql.includes('revoke all on function public.vaos_control_snapshot_core(text) from public, anon, authenticated'));
  assert.ok(sql.includes('grant execute on function public.vaos_control_snapshot_core(text) to service_role'));
});
