-- B11: Multi-tenant enterprise registry, memberships, and usage ledger.
-- Fail-closed RLS: no direct access for public, anon, or authenticated roles.
-- All mutations pass through server-key-verified SECURITY DEFINER RPCs.

create schema if not exists vaos_private;

create table if not exists vaos_private.tenants (
  tenant_id text primary key check (tenant_id ~ '^[a-z0-9][a-z0-9-]{2,63}$'),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,48}$'),
  company_name text not null check (char_length(trim(company_name)) between 2 and 140),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED', 'ARCHIVED')),
  config jsonb not null default '{}'::jsonb,
  branding jsonb not null default '{}'::jsonb,
  quotas jsonb not null default '{"dailyApiRequests":1000,"dailyAiCalls":200}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vaos_private.tenant_memberships (
  tenant_id text not null references vaos_private.tenants(tenant_id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin', 'operator', 'reviewer', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, email)
);

create table if not exists vaos_private.tenant_usage_ledger (
  day date not null,
  tenant_id text not null references vaos_private.tenants(tenant_id) on delete cascade,
  category text not null check (category in ('apiRequests', 'aiCalls', 'entities')),
  units bigint not null default 0 check (units >= 0),
  updated_at timestamptz not null default now(),
  primary key (day, tenant_id, category)
);

alter table vaos_private.tenants enable row level security;
alter table vaos_private.tenant_memberships enable row level security;
alter table vaos_private.tenant_usage_ledger enable row level security;

revoke all on vaos_private.tenants from public, anon, authenticated;
revoke all on vaos_private.tenant_memberships from public, anon, authenticated;
revoke all on vaos_private.tenant_usage_ledger from public, anon, authenticated;

create or replace function public.vaos_tenant_upsert(
  p_server_key text,
  p_tenant_id text,
  p_slug text,
  p_company_name text,
  p_admin_email text,
  p_config jsonb default '{}'::jsonb,
  p_branding jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform vaos_private.assert_server_key(p_server_key);
  if p_tenant_id is null or p_tenant_id !~ '^[a-z0-9][a-z0-9-]{2,63}$' then
    raise exception 'TENANT_ID_INVALID';
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{2,48}$' then
    raise exception 'TENANT_SLUG_INVALID';
  end if;

  insert into vaos_private.tenants (tenant_id, slug, company_name, config, branding)
  values (p_tenant_id, p_slug, trim(p_company_name), coalesce(p_config, '{}'::jsonb), coalesce(p_branding, '{}'::jsonb))
  on conflict (tenant_id) do update
    set company_name = excluded.company_name,
        config = excluded.config,
        branding = excluded.branding,
        updated_at = now();

  insert into vaos_private.tenant_memberships (tenant_id, email, role)
  values (p_tenant_id, lower(trim(p_admin_email)), 'owner')
  on conflict (tenant_id, email) do nothing;

  return jsonb_build_object('tenantId', p_tenant_id, 'slug', p_slug, 'status', 'ACTIVE');
end;
$$;

create or replace function public.vaos_tenant_usage_record(
  p_server_key text,
  p_tenant_id text,
  p_category text,
  p_units integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_units bigint;
begin
  perform vaos_private.assert_server_key(p_server_key);
  if p_units is null or p_units < 1 or p_units > 10000 then
    raise exception 'TENANT_USAGE_UNITS_INVALID';
  end if;

  insert into vaos_private.tenant_usage_ledger (day, tenant_id, category, units)
  values (v_day, p_tenant_id, p_category, p_units)
  on conflict (day, tenant_id, category) do update
    set units = vaos_private.tenant_usage_ledger.units + excluded.units,
        updated_at = now()
  returning units into v_units;

  return jsonb_build_object('tenantId', p_tenant_id, 'category', p_category, 'units', v_units);
end;
$$;

revoke all on function public.vaos_tenant_upsert(text, text, text, text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.vaos_tenant_upsert(text, text, text, text, text, jsonb, jsonb) to service_role;

revoke all on function public.vaos_tenant_usage_record(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.vaos_tenant_usage_record(text, text, text, integer) to service_role;
