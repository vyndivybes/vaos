-- Audit-safe disposition table and unreconciled view for historical pre-2026-11-29
-- FAILED / DEAD_LETTER execution_jobs rows (D09-D10). Preserves immutable ledger history.

create table if not exists vaos_private.execution_job_dispositions (
  job_id text primary key,
  original_status text not null,
  error_code text not null,
  disposition text not null,
  reconciled_by text not null default 'founder:shyamsundhar1982@gmail.com',
  reconciled_at timestamptz not null default now(),
  notes text not null
);

insert into vaos_private.execution_job_dispositions (job_id, original_status, error_code, disposition, notes)
select
  j.id::text,
  j.status,
  coalesce((to_jsonb(j)->'last_error')->>'code', 'UNKNOWN') as error_code,
  case
    when (to_jsonb(j)->'last_error')->>'code' = 'VYNDI_BRIDGE_READ_FAILED'
      and ((to_jsonb(j)->'last_error')->>'upstreamHttpStatus') = '409'
      then 'HISTORICAL_UPSTREAM_409_RESOLVED'
    when (to_jsonb(j)->'last_error')->>'code' = 'VYNDI_BRIDGE_READ_FAILED'
      and ((to_jsonb(j)->'last_error')->>'upstreamHttpStatus') = '500'
      then 'HISTORICAL_UPSTREAM_500_RESOLVED'
    when (to_jsonb(j)->'last_error')->>'code' = 'VYNDI_BRIDGE_READ_FAILED'
      then 'HISTORICAL_BRIDGE_TRANSIENT_RESOLVED'
    when (to_jsonb(j)->'last_error')->>'code' in ('QUALIFICATION_TERMINAL', 'WORKFORCE_QUALIFICATION_ASSESSMENT_REFERENCE_REQUIRED')
      then 'HISTORICAL_QUALIFICATION_DRILL'
    else 'HISTORICAL_ADAPTER_ERROR_RESOLVED'
  end as disposition,
  'Reconciled pre-2026-11-29 historical failure during 10 Dec 2026 P0 audit; ledger row preserved.'
from vaos_private.execution_jobs j
where j.status in ('FAILED', 'DEAD_LETTER')
  and j.updated_at < '2026-11-29T00:00:00Z'::timestamptz
on conflict (job_id) do nothing;

create or replace view vaos_private.execution_jobs_unreconciled_v as
select j.*
from vaos_private.execution_jobs j
left join vaos_private.execution_job_dispositions d on d.job_id = j.id::text
where j.status in ('FAILED', 'DEAD_LETTER')
  and d.job_id is null;
