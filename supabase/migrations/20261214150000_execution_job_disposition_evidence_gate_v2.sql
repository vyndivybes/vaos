-- Corrects the historical disposition register without changing source execution jobs.
-- Existing classifications are retained as recorded claims, not independent review.
-- No retry, replay, success promotion, or execution-job status mutation is performed.

alter table vaos_private.execution_job_dispositions
  add column if not exists recorded_reviewer_claim text;

alter table vaos_private.execution_job_dispositions
  add column if not exists recorded_at timestamptz;

alter table vaos_private.execution_job_dispositions
  add column if not exists review_state text not null default 'UNVERIFIED';

alter table vaos_private.execution_job_dispositions
  add column if not exists reviewed_by text;

alter table vaos_private.execution_job_dispositions
  add column if not exists reviewed_at timestamptz;

alter table vaos_private.execution_job_dispositions
  add column if not exists independent_evidence_ref text;

alter table vaos_private.execution_job_dispositions
  add column if not exists source_snapshot_sha256 text;

alter table vaos_private.execution_job_dispositions
  add column if not exists no_replay_confirmed boolean not null default false;

-- Preserve the old default actor as an explicitly unverified historical claim.
update vaos_private.execution_job_dispositions
set recorded_reviewer_claim = coalesce(recorded_reviewer_claim, reconciled_by),
    recorded_at = coalesce(recorded_at, reconciled_at),
    reconciled_by = null
where recorded_reviewer_claim is null
   or reconciled_by is not null
   or recorded_at is null;

-- The legacy reconciled_by field is retained for compatibility, but it no longer
-- has a default or NOT NULL constraint that could imply an unverified reviewer.
alter table vaos_private.execution_job_dispositions
  alter column reconciled_by drop default;

alter table vaos_private.execution_job_dispositions
  alter column reconciled_by drop not null;

alter table vaos_private.execution_job_dispositions
  alter column review_state set default 'UNVERIFIED';

alter table vaos_private.execution_job_dispositions
  drop constraint if exists execution_job_dispositions_review_state_check;

alter table vaos_private.execution_job_dispositions
  add constraint execution_job_dispositions_review_state_check
  check (review_state in (
    'UNVERIFIED',
    'EVIDENCE_GAP_HOLD',
    'REVIEWED_NO_REPLAY',
    'ARCHIVED_NONPRODUCTION'
  ));

alter table vaos_private.execution_job_dispositions
  drop constraint if exists execution_job_dispositions_review_evidence_check;

alter table vaos_private.execution_job_dispositions
  add constraint execution_job_dispositions_review_evidence_check
  check (
    (
      review_state = 'UNVERIFIED'
      and reviewed_by is null
      and reviewed_at is null
      and independent_evidence_ref is null
      and source_snapshot_sha256 is null
      and no_replay_confirmed is false
    )
    or
    (
      review_state <> 'UNVERIFIED'
      and nullif(btrim(reviewed_by), '') is not null
      and reviewed_at is not null
      and independent_evidence_ref is not null
      and char_length(btrim(independent_evidence_ref)) between 12 and 512
      and source_snapshot_sha256 is not null
      and char_length(source_snapshot_sha256) = 64
      and source_snapshot_sha256 !~ '[^0-9a-f]'
      and no_replay_confirmed is true
    )
  );

comment on column vaos_private.execution_job_dispositions.recorded_reviewer_claim is
  'Unverified actor value copied from the legacy register; not proof of reviewer identity or approval.';

comment on column vaos_private.execution_job_dispositions.review_state is
  'UNVERIFIED by default. A non-default state requires a named reviewer, timestamp, independent evidence reference, source snapshot SHA-256, and explicit no-replay confirmation.';

comment on column vaos_private.execution_job_dispositions.reconciled_by is
  'Compatibility field for a verified reviewer only; NULL until evidence-gated review is recorded.';

comment on column vaos_private.execution_job_dispositions.recorded_at is
  'Timestamp when the legacy disposition row was recorded; not a review or approval timestamp.';

comment on table vaos_private.execution_job_dispositions is
  'Historical disposition register. Rows do not alter execution_jobs. Legacy classifications and actor claims are unverified until a separately evidenced review is recorded.';

      and no_replay_confirmed is true
    )
  );

comment on column vaos_private.execution_job_dispositions.recorded_reviewer_claim is
  'Unverified actor value copied from the legacy register; not proof of reviewer identity or approval.';

comment on column vaos_private.execution_job_dispositions.review_state is
  'UNVERIFIED by default. A non-default state requires a named reviewer, timestamp, independent evidence reference, source snapshot SHA-256, and explicit no-replay confirmation.';

comment on column vaos_private.execution_job_dispositions.reconciled_by is
  'Compatibility field for a verified reviewer only; NULL until evidence-gated review is recorded.';

comment on column vaos_private.execution_job_dispositions.recorded_at is
  'Timestamp when the legacy disposition row was recorded; not a review or approval timestamp.';

comment on table vaos_private.execution_job_dispositions is
  'Historical disposition register. Rows do not alter execution_jobs. Legacy classifications and actor claims are unverified until a separately evidenced review is recorded.';
