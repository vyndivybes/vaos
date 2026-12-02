-- Track 3 Fix: Add server-key-verified tenant list RPC and idempotently seed canonical founder tenant.

create or replace function public.vaos_tenant_list(
  p_server_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows jsonb;
begin
  perform vaos_private.assert_server_key(p_server_key);
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'tenantId', t.tenant_id,
        'slug', t.slug,
        'companyName', t.company_name,
        'status', t.status,
        'config', t.config,
        'branding', t.branding,
        'quotas', t.quotas,
        'createdAt', t.created_at,
        'memberCount', (
          select count(*)::integer
          from vaos_private.tenant_memberships m
          where m.tenant_id = t.tenant_id
        )
      )
      order by t.created_at asc
    ),
    '[]'::jsonb
  )
  into v_rows
  from vaos_private.tenants t;

  return v_rows;
end;
$$;

revoke all on function public.vaos_tenant_list(text) from public, anon, authenticated;
grant execute on function public.vaos_tenant_list(text) to service_role;

insert into vaos_private.tenants (tenant_id, slug, company_name, config, branding)
values (
  'vaos-founder',
  'vayu-shastr',
  'Vayu Shastr Composites',
  '{"departments":["commercial","procurement","inventory","production","finance"]}'::jsonb,
  '{"primaryColor":"#80e7f5","surfaceColor":"#07111f","displayName":"Vayu Shastr"}'::jsonb
)
on conflict (tenant_id) do nothing;

insert into vaos_private.tenant_memberships (tenant_id, email, role)
values ('vaos-founder', 'shyamsundhar1982@gmail.com', 'owner')
on conflict (tenant_id, email) do nothing;
