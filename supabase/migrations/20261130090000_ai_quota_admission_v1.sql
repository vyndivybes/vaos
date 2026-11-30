-- NCR-001: durable, atomic AI quota admission.
-- One row per day/scope/identifier. The RPC reserves all four scopes together
-- inside a single transaction; if any scope would exceed its limit, nothing is
-- incremented. Counters are durable and shared by every worker.
create table if not exists vaos_private.ai_quota_counters (
 day date not null,
 scope text not null check (scope in ('tenant','user','provider','operation')),
 scope_id text not null check (
   char_length(scope_id) between 1 and
   case when scope='user' then 261 else 128 end
 ),
 units bigint not null default 0 check (units >= 0),
 updated_at timestamptz not null default now(),
 primary key (day, scope, scope_id)
);
alter table vaos_private.ai_quota_counters enable row level security;
revoke all on vaos_private.ai_quota_counters from public, anon, authenticated;

create or replace function public.vaos_ai_quota_claim(
 p_server_key text,
 p_tenant_id text,
 p_user_id text,
 p_provider_id text,
 p_operation text,
 p_units integer,
 p_tenant_limit integer,
 p_user_limit integer,
 p_provider_limit integer,
 p_operation_limit integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_day date := (now() at time zone 'utc')::date;
 v_tenant_used bigint;
 v_user_used bigint;
 v_provider_used bigint;
 v_operation_used bigint;
 v_reason text := null;
 v_user_scope text;
begin
 perform vaos_private.assert_server_key(p_server_key);
 if p_tenant_id is null or p_tenant_id !~ '^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$'
    or p_user_id is null or p_user_id !~ '^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$'
    or p_provider_id is null or p_provider_id !~ '^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$'
    or p_operation is null or p_operation !~ '^[a-z][a-z0-9._-]{1,63}$'
 then raise exception 'AI_QUOTA_INPUT_INVALID'; end if;
 if p_units is null or p_units < 1 or p_units > 1000
    or p_tenant_limit is null or p_tenant_limit < 1
    or p_user_limit is null or p_user_limit < 1
    or p_provider_limit is null or p_provider_limit < 1
    or p_operation_limit is null or p_operation_limit < 1
 then raise exception 'AI_QUOTA_INPUT_INVALID'; end if;

 -- Length-prefixed tenant/user tuple is injective even if either ID contains ':'.
 v_user_scope := char_length(p_tenant_id)::text || ':' || p_tenant_id || ':' || p_user_id;

 -- Consistent lock order prevents deadlocks across concurrent admissions.
 perform pg_advisory_xact_lock(hashtext('AI_QUOTA:TENANT:' || p_tenant_id));
 perform pg_advisory_xact_lock(hashtext('AI_QUOTA:USER:' || v_user_scope));
 perform pg_advisory_xact_lock(hashtext('AI_QUOTA:PROVIDER:' || p_provider_id));
 perform pg_advisory_xact_lock(hashtext('AI_QUOTA:OPERATION:' || p_operation));

 insert into vaos_private.ai_quota_counters(day,scope,scope_id,units)
  values (v_day,'tenant',p_tenant_id,0) on conflict do nothing;
 insert into vaos_private.ai_quota_counters(day,scope,scope_id,units)
  values (v_day,'user',v_user_scope,0) on conflict do nothing;
 insert into vaos_private.ai_quota_counters(day,scope,scope_id,units)
  values (v_day,'provider',p_provider_id,0) on conflict do nothing;
 insert into vaos_private.ai_quota_counters(day,scope,scope_id,units)
  values (v_day,'operation',p_operation,0) on conflict do nothing;

 select units into v_tenant_used from vaos_private.ai_quota_counters
  where day=v_day and scope='tenant' and scope_id=p_tenant_id for update;
 select units into v_user_used from vaos_private.ai_quota_counters
  where day=v_day and scope='user' and scope_id=v_user_scope for update;
 select units into v_provider_used from vaos_private.ai_quota_counters
  where day=v_day and scope='provider' and scope_id=p_provider_id for update;
 select units into v_operation_used from vaos_private.ai_quota_counters
  where day=v_day and scope='operation' and scope_id=p_operation for update;

 if v_tenant_used + p_units > p_tenant_limit then v_reason := 'TENANT_LIMIT';
 elsif v_user_used + p_units > p_user_limit then v_reason := 'USER_LIMIT';
 elsif v_provider_used + p_units > p_provider_limit then v_reason := 'PROVIDER_LIMIT';
 elsif v_operation_used + p_units > p_operation_limit then v_reason := 'OPERATION_LIMIT';
 end if;

 if v_reason is not null then
  return jsonb_build_object(
   'admitted', false,
   'reason', v_reason,
   'remaining', jsonb_build_object(
    'tenant', greatest(p_tenant_limit - v_tenant_used, 0),
    'user', greatest(p_user_limit - v_user_used, 0),
    'provider', greatest(p_provider_limit - v_provider_used, 0),
    'operation', greatest(p_operation_limit - v_operation_used, 0)));
 end if;

 update vaos_private.ai_quota_counters set units=units+p_units, updated_at=now()
  where day=v_day and scope='tenant' and scope_id=p_tenant_id;
 update vaos_private.ai_quota_counters set units=units+p_units, updated_at=now()
  where day=v_day and scope='user' and scope_id=v_user_scope;
 update vaos_private.ai_quota_counters set units=units+p_units, updated_at=now()
  where day=v_day and scope='provider' and scope_id=p_provider_id;
 update vaos_private.ai_quota_counters set units=units+p_units, updated_at=now()
  where day=v_day and scope='operation' and scope_id=p_operation;

 return jsonb_build_object(
  'admitted', true,
  'remaining', jsonb_build_object(
   'tenant', p_tenant_limit - v_tenant_used - p_units,
   'user', p_user_limit - v_user_used - p_units,
   'provider', p_provider_limit - v_provider_used - p_units,
   'operation', p_operation_limit - v_operation_used - p_units));
end $$;

revoke all on function public.vaos_ai_quota_claim(text,text,text,text,text,integer,integer,integer,integer,integer)
 from public, anon, authenticated;
grant execute on function public.vaos_ai_quota_claim(text,text,text,text,text,integer,integer,integer,integer,integer)
 to service_role;


-- H4B DURABLE EXECUTION FENCE
-- Outstanding invocations survive worker restarts.
-- No automatic expiry or timeout-based release.

create table if not exists vaos_private.ai_execution_fences (
  token uuid primary key,
  provider_scope text not null check (
    provider_scope in (
      'cloudflare-ai-account',
      'google-gemini'
    )
  ),
  acquired_at timestamptz not null default now(),
  released_at timestamptz,
  resolution text check (
    resolution in (
      'PROVIDER_COMPLETED',
      'NOT_DISPATCHED'
    )
  ),
  check (
    (released_at is null and resolution is null)
    or
    (released_at is not null and resolution is not null)
  )
);

create unique index if not exists ai_execution_one_active
  on vaos_private.ai_execution_fences(provider_scope)
  where released_at is null;

alter table vaos_private.ai_execution_fences
  enable row level security;

revoke all on vaos_private.ai_execution_fences
  from public, anon, authenticated, service_role;

create or replace function public.vaos_ai_fence_acquire(
  p_server_key text,
  p_scope text,
  p_token uuid
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  affected integer;
begin
  perform vaos_private.assert_server_key(p_server_key);

  if p_scope is null or p_scope not in (
    'cloudflare-ai-account', 'google-gemini'
  ) or p_token is null then
    raise exception 'AI_FENCE_INPUT_INVALID';
  end if;

  insert into vaos_private.ai_execution_fences(
    token, provider_scope
  )
  values (p_token, p_scope)
  on conflict do nothing;

  get diagnostics affected = row_count;

  return jsonb_build_object(
    'admitted', affected = 1
  );
end;
$$;

create or replace function public.vaos_ai_fence_release(
  p_server_key text,
  p_scope text,
  p_token uuid,
  p_resolution text
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  affected integer;
begin
  perform vaos_private.assert_server_key(p_server_key);

  if p_scope is null or p_scope not in (
    'cloudflare-ai-account', 'google-gemini'
  ) or p_token is null
    or p_resolution is null
    or p_resolution not in (
      'PROVIDER_COMPLETED', 'NOT_DISPATCHED'
    )
  then
    raise exception 'AI_FENCE_RELEASE_DENIED';
  end if;

  update vaos_private.ai_execution_fences
  set released_at = now(),
      resolution = p_resolution
  where provider_scope = p_scope
    and token = p_token
    and released_at is null
    and (
      p_resolution = 'NOT_DISPATCHED'
      or exists (
        select 1
        from vaos_private.ai_telemetry_ledger ledger
        where ledger.event_id = p_token
          and ledger.event->>'status' = 'succeeded'
          and ledger.event->>'evidenceClass' = 'live'
          and ledger.recorded_at >=
            ai_execution_fences.acquired_at
          and (
            (
              p_scope = 'google-gemini'
              and ledger.event->>'provider' =
                'google-gemini'
            )
            or
            (
              p_scope = 'cloudflare-ai-account'
              and ledger.event->>'provider' in (
                'cloudflare-workers-ai',
                'cloudflare-workers-ai-vision',
                'cloudflare-aura',
                'cloudflare-workers-document',
                'cloudflare-workers-ai-translation'
              )
            )
          )
      )
    );

  get diagnostics affected = row_count;

  return jsonb_build_object(
    'released', affected = 1
  );
end;
$$;

revoke all on function
  public.vaos_ai_fence_acquire(text,text,uuid)
  from public, anon, authenticated;

revoke all on function
  public.vaos_ai_fence_release(text,text,uuid,text)
  from public, anon, authenticated;

grant execute on function
  public.vaos_ai_fence_acquire(text,text,uuid)
  to service_role;

grant execute on function
  public.vaos_ai_fence_release(text,text,uuid,text)
  to service_role;


-- H6 DURABLE TELEMETRY LEDGER

create table if not exists vaos_private.ai_telemetry_ledger (
  event_id uuid primary key,
  event jsonb not null,
  recorded_at timestamptz not null default now()
);

alter table vaos_private.ai_telemetry_ledger
  enable row level security;

revoke all on vaos_private.ai_telemetry_ledger
  from public, anon, authenticated, service_role;

create or replace function public.vaos_ai_telemetry_record(
  p_server_key text,
  p_event_id uuid,
  p_event jsonb
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  field_name text;
  persisted jsonb;
begin
  perform vaos_private.assert_server_key(p_server_key);

  if p_event_id is null
    or p_event is null
    or jsonb_typeof(p_event) <> 'object'
    or pg_column_size(p_event) > 4096
  then
    raise exception 'AI_TELEMETRY_INVALID';
  end if;

  if p_event - array[
    'provider', 'operation', 'status',
    'attempts', 'durationMs',
    'evidenceClass', 'usageStatus',
    'inputTokens', 'outputTokens', 'totalTokens'
  ] <> '{}'::jsonb
  then
    raise exception 'AI_TELEMETRY_UNKNOWN_FIELD';
  end if;

  if coalesce(p_event->>'provider','') not in (
    'cloudflare-workers-ai',
    'cloudflare-workers-ai-vision',
    'cloudflare-aura',
    'cloudflare-workers-document',
    'cloudflare-workers-ai-translation',
    'google-gemini',
    'none'
  )
  or coalesce(p_event->>'operation','') not in (
    'generation', 'vision', 'speech',
    'translation', 'document-conversion'
  )
  or coalesce(p_event->>'status','') not in (
    'succeeded', 'failed'
  )
  or coalesce(p_event->>'evidenceClass','') not in (
    'live', 'synthetic', 'NONE'
  )
  or coalesce(p_event->>'usageStatus','') not in (
    'PROVIDER_REPORTED', 'PARTIAL', 'UNVERIFIED'
  )
  then
    raise exception 'AI_TELEMETRY_INVALID_ENUM';
  end if;

  foreach field_name in array array[
    'attempts', 'durationMs',
    'inputTokens', 'outputTokens', 'totalTokens'
  ]
  loop
    if p_event ? field_name then
      if jsonb_typeof(p_event->field_name) <> 'number'
        or (p_event->>field_name) !~ '^[0-9]{1,15}$'
      then
        raise exception 'AI_TELEMETRY_INVALID_NUMBER';
      end if;
    elsif field_name in ('attempts','durationMs') then
      raise exception 'AI_TELEMETRY_REQUIRED_FIELD';
    end if;
  end loop;

  if p_event->>'usageStatus' = 'UNVERIFIED'
     and p_event ?| array[
       'inputTokens','outputTokens','totalTokens'
     ]
  then
    raise exception 'AI_TELEMETRY_UNVERIFIED_USAGE';
  end if;

  if p_event->>'usageStatus' = 'PROVIDER_REPORTED'
     and not (p_event ?& array[
       'inputTokens','outputTokens','totalTokens'
     ])
  then
    raise exception 'AI_TELEMETRY_INCOMPLETE_USAGE';
  end if;

  insert into vaos_private.ai_telemetry_ledger(
    event_id, event
  )
  values (p_event_id, p_event)
  on conflict do nothing;

  select event into persisted
  from vaos_private.ai_telemetry_ledger
  where event_id = p_event_id;

  if persisted is distinct from p_event then
    raise exception 'AI_TELEMETRY_CONFLICT';
  end if;

  return jsonb_build_object(
    'recorded', true,
    'eventId', p_event_id
  );
end;
$$;

revoke all on function
  public.vaos_ai_telemetry_record(text,uuid,jsonb)
  from public, anon, authenticated;

grant execute on function
  public.vaos_ai_telemetry_record(text,uuid,jsonb)
  to service_role;


-- H8B GOVERNED RECOVERY
-- Never retry inference or expire unresolved fences.
-- Reuse the existing H8A release authority.

create or replace function public.vaos_ai_fence_reconcile(
  p_server_key text,
  p_scope text,
  p_token uuid,
  p_apply boolean
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  reservation record;
  eligible boolean;
  receipt jsonb;
begin
  perform vaos_private.assert_server_key(p_server_key);

  if p_scope is null
    or p_scope not in (
      'google-gemini',
      'cloudflare-ai-account'
    )
    or p_token is null
    or p_apply is null
  then
    raise exception 'AI_RECOVERY_INPUT_INVALID';
  end if;

  select acquired_at, released_at, resolution
    into reservation
  from vaos_private.ai_execution_fences
  where token = p_token
    and provider_scope = p_scope
  for update;

  if not found then
    return jsonb_build_object(
      'status', 'NOT_FOUND'
    );
  end if;

  if reservation.released_at is not null then
    return jsonb_build_object(
      'status', 'ALREADY_RELEASED',
      'resolution', reservation.resolution
    );
  end if;

  select exists (
    select 1
    from vaos_private.ai_telemetry_ledger ledger
    where ledger.event_id = p_token
      and ledger.event->>'status' = 'succeeded'
      and ledger.event->>'evidenceClass' = 'live'
      and ledger.recorded_at >= reservation.acquired_at
      and (
        (
          p_scope = 'google-gemini'
          and ledger.event->>'provider' =
            'google-gemini'
        )
        or
        (
          p_scope = 'cloudflare-ai-account'
          and ledger.event->>'provider' in (
            'cloudflare-workers-ai',
            'cloudflare-workers-ai-vision',
            'cloudflare-aura',
            'cloudflare-workers-document',
            'cloudflare-workers-ai-translation'
          )
        )
      )
  ) into eligible;

  if not eligible then
    return jsonb_build_object(
      'status', 'HOLD_NO_COMPLETION'
    );
  end if;

  if not p_apply then
    return jsonb_build_object(
      'status', 'READY'
    );
  end if;

  receipt := public.vaos_ai_fence_release(
    p_server_key,
    p_scope,
    p_token,
    'PROVIDER_COMPLETED'
  );

  if receipt->>'released' is distinct from 'true'
  then
    return jsonb_build_object(
      'status', 'HOLD_RELEASE_UNVERIFIED'
    );
  end if;

  return jsonb_build_object(
    'status', 'RECOVERED',
    'token', p_token,
    'scope', p_scope,
    'resolution', 'PROVIDER_COMPLETED'
  );
end;
$$;

revoke all on function
  public.vaos_ai_fence_reconcile(
    text,text,uuid,boolean
  )
  from public, anon, authenticated;

grant execute on function
  public.vaos_ai_fence_reconcile(
    text,text,uuid,boolean
  )
  to service_role;
