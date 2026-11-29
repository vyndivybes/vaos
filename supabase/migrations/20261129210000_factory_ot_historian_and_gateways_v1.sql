-- VAOS Factory OT Edge Gateway Registry & Immutable Telemetry Historian (v1)
-- Enforces server-key-only RPC access, enrolled ECDSA P-256 gateway public keys,
-- device allowlists, advisory-locked monotonic sequence anti-replay across Worker isolates,
-- and append-only historian event logging with zero actuation authority.

create table if not exists public.factory_ot_gateways (
  gateway_id text primary key check (gateway_id ~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$'),
  public_key_jwk jsonb not null check (jsonb_typeof(public_key_jwk) = 'object'),
  allowed_devices text[] not null default '{}',
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.factory_ot_telemetry_state (
  device_id text primary key check (device_id ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  gateway_id text not null references public.factory_ot_gateways(gateway_id),
  last_sequence bigint not null check (last_sequence > 0),
  observed_at timestamptz not null,
  readings jsonb not null check (jsonb_typeof(readings) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists public.factory_ot_telemetry_events (
  id uuid primary key default gen_random_uuid(),
  device_id text not null check (device_id ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  gateway_id text not null references public.factory_ot_gateways(gateway_id),
  sequence bigint not null check (sequence > 0),
  observed_at timestamptz not null,
  readings jsonb not null check (jsonb_typeof(readings) = 'object'),
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}$'),
  recorded_at timestamptz not null default now(),
  unique (device_id, sequence)
);

create index if not exists idx_factory_ot_events_device_time
  on public.factory_ot_telemetry_events(device_id, observed_at desc);

create or replace function public.vaos_forbid_ot_historian_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'OT_HISTORIAN_IMMUTABLE';
end;
$$;

drop trigger if exists trg_factory_ot_events_immutable on public.factory_ot_telemetry_events;
create trigger trg_factory_ot_events_immutable
  before update or delete on public.factory_ot_telemetry_events
  for each row execute function public.vaos_forbid_ot_historian_mutation();

alter table public.factory_ot_gateways enable row level security;
alter table public.factory_ot_telemetry_state enable row level security;
alter table public.factory_ot_telemetry_events enable row level security;

revoke all on public.factory_ot_gateways, public.factory_ot_telemetry_state, public.factory_ot_telemetry_events
  from public, anon, authenticated;

create or replace function public.vaos_factory_ot_gateway_get(
  p_server_key text,
  p_gateway_id text
) returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog
as $$
declare
  g public.factory_ot_gateways%rowtype;
  seqs jsonb;
begin
  perform vaos_private.assert_server_key(p_server_key);
  if p_gateway_id is null or p_gateway_id !~ '^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$' then
    raise exception 'INVALID_GATEWAY_ID';
  end if;

  select * into g from public.factory_ot_gateways where gateway_id = p_gateway_id;
  if not found or not g.enabled then
    return null;
  end if;

  select coalesce(jsonb_object_agg(s.device_id, s.last_sequence), '{}'::jsonb)
    into seqs
    from public.factory_ot_telemetry_state s
    where s.device_id = any(g.allowed_devices);

  return jsonb_build_object(
    'gatewayId', g.gateway_id,
    'publicKeyJwk', g.public_key_jwk,
    'allowedDevices', to_jsonb(g.allowed_devices),
    'enabled', g.enabled,
    'previousSequences', seqs
  );
end;
$$;

create or replace function public.vaos_factory_ot_telemetry_record(
  p_server_key text,
  p_gateway_id text,
  p_device_id text,
  p_sequence bigint,
  p_observed_at timestamptz,
  p_readings jsonb,
  p_payload_sha256 text
) returns jsonb
language plpgsql security definer
set search_path = pg_catalog
as $$
declare
  g public.factory_ot_gateways%rowtype;
  prev_seq bigint;
begin
  perform vaos_private.assert_server_key(p_server_key);
  if p_gateway_id is null or p_device_id is null or p_sequence is null or p_sequence <= 0
    or p_observed_at is null or p_readings is null or jsonb_typeof(p_readings) <> 'object'
    or p_payload_sha256 is null or p_payload_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'INVALID_OT_TELEMETRY_RECORD';
  end if;

  perform pg_advisory_xact_lock(hashtext('vaos_ot:' || p_device_id));

  select * into g from public.factory_ot_gateways where gateway_id = p_gateway_id;
  if not found or not g.enabled then
    raise exception 'GATEWAY_UNREGISTERED';
  end if;
  if not (p_device_id = any(g.allowed_devices)) then
    raise exception 'DEVICE_NOT_AUTHORIZED_FOR_GATEWAY';
  end if;

  select last_sequence into prev_seq
    from public.factory_ot_telemetry_state
    where device_id = p_device_id;

  if prev_seq is not null and p_sequence <= prev_seq then
    raise exception 'OT_SEQUENCE_REPLAY';
  end if;

  insert into public.factory_ot_telemetry_events (
    device_id, gateway_id, sequence, observed_at, readings, payload_sha256
  ) values (
    p_device_id, p_gateway_id, p_sequence, p_observed_at, p_readings, p_payload_sha256
  );

  insert into public.factory_ot_telemetry_state (
    device_id, gateway_id, last_sequence, observed_at, readings, updated_at
  ) values (
    p_device_id, p_gateway_id, p_sequence, p_observed_at, p_readings, now()
  )
  on conflict (device_id) do update set
    gateway_id = excluded.gateway_id,
    last_sequence = excluded.last_sequence,
    observed_at = excluded.observed_at,
    readings = excluded.readings,
    updated_at = now();

  return jsonb_build_object(
    'status', 'OBSERVED',
    'gatewayId', p_gateway_id,
    'deviceId', p_device_id,
    'sequence', p_sequence,
    'observedAt', to_char(p_observed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'durablePersisted', true,
    'actuationEnabled', false,
    'productionWriteAuthorized', false
  );
end;
$$;

create or replace function public.vaos_factory_ot_historian_snapshot(
  p_server_key text
) returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog
as $$
declare
  gw_count integer;
  states jsonb;
begin
  perform vaos_private.assert_server_key(p_server_key);
  select count(*)::integer into gw_count from public.factory_ot_gateways where enabled = true;
  select coalesce(jsonb_agg(jsonb_build_object(
    'deviceId', s.device_id,
    'gatewayId', s.gateway_id,
    'lastSequence', s.last_sequence,
    'observedAt', to_char(s.observed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'readings', s.readings
  ) order by s.device_id), '[]'::jsonb)
  into states
  from public.factory_ot_telemetry_state s;

  return jsonb_build_object(
    'registeredGateways', gw_count,
    'states', states
  );
end;
$$;

revoke all on function public.vaos_forbid_ot_historian_mutation() from public, anon, authenticated;
revoke all on function public.vaos_factory_ot_gateway_get(text, text) from public, anon, authenticated;
revoke all on function public.vaos_factory_ot_telemetry_record(text, text, text, bigint, timestamptz, jsonb, text) from public, anon, authenticated;
revoke all on function public.vaos_factory_ot_historian_snapshot(text) from public, anon, authenticated;

grant execute on function public.vaos_factory_ot_gateway_get(text, text) to service_role;
grant execute on function public.vaos_factory_ot_telemetry_record(text, text, text, bigint, timestamptz, jsonb, text) to service_role;
grant execute on function public.vaos_factory_ot_historian_snapshot(text) to service_role;
