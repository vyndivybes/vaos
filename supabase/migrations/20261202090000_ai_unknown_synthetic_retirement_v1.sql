-- Administrative disposition for a manually identified non-business Gemini
-- synthetic generation. This does not certify remote completion/cancellation.
-- Never call automatically or from application roles. Preserve quota and telemetry.
alter table vaos_private.ai_execution_fences
  drop constraint ai_execution_fences_resolution_check;
alter table vaos_private.ai_execution_fences
  add constraint ai_execution_fences_resolution_check
  check (resolution in ('PROVIDER_COMPLETED','NOT_DISPATCHED','UNKNOWN_OUTCOME_RETIRED'));

create table vaos_private.ai_unknown_synthetic_retirements (
  token uuid primary key references vaos_private.ai_execution_fences(token),
  diagnostic jsonb not null,
  evidence_ref text not null,
  telemetry_event jsonb not null,
  provider_outcome text not null check (provider_outcome='UNKNOWN'),
  quota_refunded boolean not null check (quota_refunded=false),
  operator_acknowledgement text not null
    check (operator_acknowledgement='RETIRE_UNKNOWN_SYNTHETIC_NO_REPLAY'),
  operator_role name not null,
  retired_at timestamptz not null
);
alter table vaos_private.ai_unknown_synthetic_retirements enable row level security;
revoke all on vaos_private.ai_unknown_synthetic_retirements from public,anon,authenticated,service_role;

-- The database owner independently retrieves the immutable R2 diagnostic and
-- verifies that the invocation was the fixed no-business-effect synthetic probe.
-- This routine matches local evidence, not a provider-signed outcome. The
-- minimum observation interval is a precaution, NOT proof of remote cessation.
create function vaos_private.retire_unknown_gemini_synthetic(
  p_token uuid, p_diagnostic jsonb, p_acknowledgement text, p_apply boolean
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  f record;
  l record;
  observed timestamptz;
  disposition_at timestamptz;
begin
  if p_token is null or p_apply is null then
    return jsonb_build_object('status','HOLD_INPUT_INVALID');
  end if;
  select * into f from vaos_private.ai_execution_fences
    where token=p_token for update;
  if not found then return jsonb_build_object('status','NOT_FOUND'); end if;
  if f.provider_scope is distinct from 'google-gemini' then
    return jsonb_build_object('status','HOLD_SCOPE_DENIED');
  end if;
  if f.released_at is not null then
    return jsonb_build_object('status','ALREADY_RELEASED','resolution',f.resolution);
  end if;
  if p_diagnostic is null or jsonb_typeof(p_diagnostic) is distinct from 'object'
    or pg_column_size(p_diagnostic)>4096
    or p_diagnostic - array['schemaVersion','eventId','versionId','sourceSha','occurredAt',
      'provider','operation','status','evidenceClass','errorCode','causeCode','fenceState','providerOutcome'] <> '{}'::jsonb
    or p_diagnostic->>'schemaVersion' is distinct from 'vaos.ai.failure-diagnostic.v1'
    or p_diagnostic->>'eventId' is distinct from p_token::text
    or coalesce(p_diagnostic->>'versionId','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
    or coalesce(p_diagnostic->>'sourceSha','') !~ '^[a-f0-9]{40}$'
    or p_diagnostic->>'provider' is distinct from 'google-gemini'
    or p_diagnostic->>'operation' is distinct from 'generation'
    or p_diagnostic->>'status' is distinct from 'failed'
    or p_diagnostic->>'evidenceClass' is distinct from 'live'
    or p_diagnostic->>'errorCode' is distinct from 'AI_FENCE_OUTCOME_UNRESOLVED'
    or p_diagnostic->>'causeCode' is distinct from 'GATEWAY_TIMEOUT'
    or p_diagnostic->>'fenceState' is distinct from 'ACQUIRED'
    or p_diagnostic->>'providerOutcome' is distinct from 'UNKNOWN'
    or coalesce(p_diagnostic->>'occurredAt','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$'
  then return jsonb_build_object('status','HOLD_DIAGNOSTIC_MISMATCH'); end if;
  begin
    observed := (p_diagnostic->>'occurredAt')::timestamptz;
  exception when others then
    return jsonb_build_object('status','HOLD_DIAGNOSTIC_MISMATCH');
  end;
  select * into l from vaos_private.ai_telemetry_ledger where event_id=p_token;
  if not found or l.recorded_at<f.acquired_at
    or l.event->>'provider' is distinct from 'google-gemini'
    or l.event->>'operation' is distinct from 'generation'
    or l.event->>'status' is distinct from 'failed'
    or l.event->>'evidenceClass' is distinct from 'live'
    or l.event->>'attempts' is distinct from '1'
    or l.event->>'usageStatus' is distinct from 'UNVERIFIED'
    or l.event ?| array['inputTokens','outputTokens','totalTokens']
  then return jsonb_build_object('status','HOLD_NO_MATCHING_FAILURE'); end if;
  if observed < f.acquired_at-interval '2 minutes' or observed > l.recorded_at
    or observed > now()
  then return jsonb_build_object('status','HOLD_DIAGNOSTIC_MISMATCH'); end if;
  if l.recorded_at > now()-interval '10 minutes'
  then return jsonb_build_object('status','HOLD_COOLDOWN'); end if;
  if p_apply and p_acknowledgement is distinct from 'RETIRE_UNKNOWN_SYNTHETIC_NO_REPLAY'
  then return jsonb_build_object('status','HOLD_ACKNOWLEDGEMENT_REQUIRED'); end if;
  if not p_apply then return jsonb_build_object(
    'status','READY_UNKNOWN_RETIREMENT','providerOutcome','UNKNOWN','quotaRefunded',false,
    'providerCompletionVerified',false,'automaticReplay',false); end if;
  disposition_at := clock_timestamp();
  insert into vaos_private.ai_unknown_synthetic_retirements(
    token,diagnostic,evidence_ref,telemetry_event,provider_outcome,quota_refunded,
    operator_acknowledgement,operator_role,retired_at
  ) values (
    p_token,p_diagnostic,'qualification/ai-execution/v1/'||(p_diagnostic->>'versionId')||'/'||p_token::text||'.json',
    l.event,'UNKNOWN',false,p_acknowledgement,current_user,disposition_at
  );
  update vaos_private.ai_execution_fences
    set released_at=disposition_at,resolution='UNKNOWN_OUTCOME_RETIRED'
    where token=p_token and provider_scope='google-gemini' and released_at is null;
  if not found then raise exception 'AI_UNKNOWN_RETIREMENT_CONFLICT'; end if;
  return jsonb_build_object('status','RETIRED_UNKNOWN','token',p_token,
    'providerOutcome','UNKNOWN','providerCompletionVerified',false,
    'quotaRefunded',false,'automaticReplay',false);
end;
$$;
revoke all on function vaos_private.retire_unknown_gemini_synthetic(uuid,jsonb,text,boolean)
  from public,anon,authenticated,service_role;
comment on function vaos_private.retire_unknown_gemini_synthetic(uuid,jsonb,text,boolean) is
  'Owner-only manual disposition of a reviewed non-business synthetic timeout. Does not establish provider completion or cancellation; retains original token, telemetry and quota. No automatic replay.';
