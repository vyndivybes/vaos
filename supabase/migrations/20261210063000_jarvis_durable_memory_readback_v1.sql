-- Bounded founder memory readback. Server key and service role required.
-- Return one extra row as an overflow sentinel; callers must reject overflow.
create or replace function public.vaos_agent_memory_read_v1(
  p_server_key text,
  p_tenant_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform vaos_private.assert_server_key(p_server_key);
  if p_tenant_id is null or p_tenant_id !~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,160}$' then
    raise exception 'MEMORY_READ_INVALID_TENANT';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'schemaVersion', 'vaos.durable-memory.v1',
    'memoryId', m.memory_id, 'tenantId', m.tenant_id,
    'agentId', m.agent_id, 'tier', m.tier, 'modality', m.modality,
    'content', m.content, 'summary', m.summary, 'tags', m.tags,
    'entityRefs', m.entity_refs, 'spatial', m.spatial, 'provenance', m.provenance,
    'founderCorrection', m.founder_correction, 'embedding', m.embedding,
    'createdAt', to_char(m.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ) order by m.created_at desc, m.memory_id), '[]'::jsonb)
  into result
  from (
    select * from vaos_private.agent_memory_entries
    where tenant_id = p_tenant_id
    order by created_at desc, memory_id
    limit 201
  ) m;
  return result;
end;
$$;
revoke all on function public.vaos_agent_memory_read_v1(text,text) from public, anon, authenticated;
grant execute on function public.vaos_agent_memory_read_v1(text,text) to service_role;
