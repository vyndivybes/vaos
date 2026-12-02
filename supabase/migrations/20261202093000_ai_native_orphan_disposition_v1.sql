-- Owner-only abandonment of an unattributed native AI orphan. No completion
-- or cancellation is asserted. No retry, quota refund, or provider authorization.
create table vaos_private.ai_native_orphan_dispositions (
 token uuid primary key references vaos_private.ai_execution_fences(token),
 acquired_at timestamptz not null,
 incident_ref text not null check (char_length(incident_ref) between 12 and 256),
 provider_outcome text not null check (provider_outcome='UNKNOWN'),
 request_link_verified boolean not null check (request_link_verified=false),
 quota_refunded boolean not null check (quota_refunded=false),
 acknowledgement text not null check (acknowledgement='ABANDON_UNKNOWN_NATIVE_NO_REPLAY'),
 operator_role name not null,
 retired_at timestamptz not null
);
alter table vaos_private.ai_native_orphan_dispositions enable row level security;
revoke all on vaos_private.ai_native_orphan_dispositions from public,anon,authenticated,service_role;

create function vaos_private.abandon_unknown_native_inference(
 p_token uuid,p_acquired_at timestamptz,p_incident_ref text,p_ack text,p_apply boolean
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare f record; retired timestamptz;
begin
 if p_token is null or p_acquired_at is null or p_apply is null or
    coalesce(p_incident_ref,'') !~ '^incident:[A-Za-z0-9._:/-]{3,247}$'
 then return jsonb_build_object('status','HOLD_INPUT_INVALID'); end if;
 select * into f from vaos_private.ai_execution_fences where token=p_token for update;
 if not found then return jsonb_build_object('status','NOT_FOUND'); end if;
 if f.provider_scope is distinct from 'cloudflare-ai-account' or f.acquired_at is distinct from p_acquired_at
 then return jsonb_build_object('status','HOLD_RESERVATION_MISMATCH'); end if;
 if f.released_at is not null then return jsonb_build_object('status','ALREADY_RELEASED','resolution',f.resolution); end if;
 -- Existing telemetry requires the appropriate evidence-based disposition.
 if exists(select 1 from vaos_private.ai_telemetry_ledger where event_id=p_token)
 then return jsonb_build_object('status','HOLD_TELEMETRY_PRESENT'); end if;
 -- Precautionary quarantine, explicitly not evidence of remote cessation.
 if f.acquired_at > now()-interval '12 hours'
 then return jsonb_build_object('status','HOLD_COOLDOWN'); end if;
 if p_apply and p_ack is distinct from 'ABANDON_UNKNOWN_NATIVE_NO_REPLAY'
 then return jsonb_build_object('status','HOLD_ACKNOWLEDGEMENT_REQUIRED'); end if;
 if not p_apply then return jsonb_build_object('status','READY_UNKNOWN_ABANDONMENT',
   'providerOutcome','UNKNOWN','providerCompletionVerified',false,'requestLinkVerified',false,
   'automaticReplay',false,'quotaRefunded',false); end if;
 retired:=clock_timestamp();
 insert into vaos_private.ai_native_orphan_dispositions(token,acquired_at,incident_ref,
  provider_outcome,request_link_verified,quota_refunded,acknowledgement,operator_role,retired_at)
 values(p_token,f.acquired_at,p_incident_ref,'UNKNOWN',false,false,p_ack,current_user,retired);
 update vaos_private.ai_execution_fences set released_at=retired,resolution='UNKNOWN_OUTCOME_RETIRED'
 where token=p_token and provider_scope='cloudflare-ai-account' and released_at is null;
 if not found then raise exception 'AI_NATIVE_ORPHAN_DISPOSITION_CONFLICT'; end if;
 return jsonb_build_object('status','ABANDONED_UNKNOWN','token',p_token,
  'providerOutcome','UNKNOWN','providerCompletionVerified',false,'requestLinkVerified',false,
  'automaticReplay',false,'quotaRefunded',false);
end $$;
revoke all on function vaos_private.abandon_unknown_native_inference(uuid,timestamptz,text,text,boolean)
 from public,anon,authenticated,service_role;
comment on function vaos_private.abandon_unknown_native_inference(uuid,timestamptz,text,text,boolean) is
 'Owner-only explicit incident abandonment after review of an aged native AI orphan with missing telemetry. Historical outcome and request linkage unknown. No quota refund, retry or admission authority.';
