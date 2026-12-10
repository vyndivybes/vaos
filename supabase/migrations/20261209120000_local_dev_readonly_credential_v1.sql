-- Local development read-only credential (Order 11 P0, founder-review feature branch).
-- Additive only. Does NOT alter cloudflare-primary, assert_server_key, or any
-- existing RPC. Production application requires explicit founder approval.
--
-- A dev credential is accepted ONLY for explicitly listed read operations and
-- ONLY when tenant + environment match, the credential is enabled, and it has
-- not expired. It can never authorize mutations or escalate to the primary key.

create table if not exists vaos_private.dev_credentials (
  credential_id text primary key check (credential_id ~ '^[a-z0-9][a-z0-9-]{2,63}$'),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  tenant_id text not null default 'vayu-shastr',
  environment text not null default 'local-dev' check (environment in ('local-dev','staging')),
  allowed_operations text[] not null default '{}',
  enabled boolean not null default true,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  last_authenticated_at timestamptz,
  check (expires_at > created_at)
);

alter table vaos_private.dev_credentials enable row level security;

revoke all on table vaos_private.dev_credentials from public, anon, authenticated, service_role;

comment on table vaos_private.dev_credentials is
  'Order11 dev-only read credentials. Hash-only storage. No row grants to API roles; service_role reaches it only via SECURITY DEFINER assert functions.';

create or replace function vaos_private.assert_dev_readonly_key(
  p_server_key text,
  p_operation text,
  p_tenant_id text default 'vayu-shastr',
  p_environment text default 'local-dev'
)
returns boolean
language plpgsql
security definer
set search_path = vaos_private, extensions, pg_temp
as $$
declare
  v_hash text := encode(extensions.digest(convert_to(coalesce(p_server_key,''),'UTF8'),'sha256'),'hex');
  v_row vaos_private.dev_credentials%rowtype;
begin
  if coalesce(p_server_key,'') = '' or coalesce(p_operation,'') = '' then
    return false;
  end if;

  select * into v_row
  from vaos_private.dev_credentials
  where key_hash = v_hash
    and enabled
    and expires_at > clock_timestamp()
    and tenant_id = p_tenant_id
    and environment = p_environment
    and p_operation = any (allowed_operations);

  if not found then
    return false;
  end if;

  update vaos_private.dev_credentials
  set last_authenticated_at = clock_timestamp()
  where credential_id = v_row.credential_id;

  return true;
end;
$$;

revoke all on function vaos_private.assert_dev_readonly_key(text,text,text,text)
  from public, anon, authenticated;

-- Combined gate used by read RPCs that opt in. Primary path is unchanged and
-- tried first; dev path is strictly narrower (operation + tenant + env + expiry).
create or replace function vaos_private.assert_server_key_or_dev_readonly(
  p_server_key text,
  p_operation text,
  p_tenant_id text default 'vayu-shastr',
  p_environment text default 'local-dev'
)
returns void
language plpgsql
security definer
set search_path = vaos_private, extensions, pg_temp
as $$
begin
  begin
    perform vaos_private.assert_server_key(p_server_key);
    return;
  exception when others then
    if not vaos_private.assert_dev_readonly_key(p_server_key, p_operation, p_tenant_id, p_environment) then
      raise;
    end if;
  end;
end;
$$;

revoke all on function vaos_private.assert_server_key_or_dev_readonly(text,text,text,text)
  from public, anon, authenticated;

-- Revocation + lifecycle helpers (service_role / postgres only via revoke above;
-- SECURITY DEFINER so operators invoke through these, never direct table writes
-- from API roles).
create or replace function vaos_private.revoke_dev_credential(p_credential_id text)
returns boolean
language plpgsql
security definer
set search_path = vaos_private, pg_temp
as $$
declare
  v_count integer;
begin
  update vaos_private.dev_credentials
  set enabled = false
  where credential_id = p_credential_id;
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

revoke all on function vaos_private.revoke_dev_credential(text)
  from public, anon, authenticated;
