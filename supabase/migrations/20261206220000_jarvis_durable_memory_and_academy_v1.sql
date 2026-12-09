-- Phase 1 & 2: Durable 3-Tier Agent Memory, Semantic/Spatial Ontology,
-- and Intelligence Academy Qualification Ledger.
-- Fail-closed RLS: no direct access for public, anon, or authenticated roles.
-- All mutations pass through server-key-verified SECURITY DEFINER RPCs.

create schema if not exists vaos_private;

create table if not exists vaos_private.agent_memory_entries (
  memory_id text primary key,
  tenant_id text not null check (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,160}$'),
  agent_id text not null,
  tier text not null check (tier in ('working', 'episodic', 'procedural')),
  modality text not null check (modality in ('text', 'voice', 'image', 'document', 'spatial_twin')),
  content text not null check (char_length(trim(content)) > 0),
  summary text not null default '',
  tags jsonb not null default '[]'::jsonb,
  entity_refs jsonb not null default '[]'::jsonb,
  spatial jsonb,
  provenance jsonb not null,
  founder_correction boolean not null default false,
  embedding jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_agent_memory_tenant_agent
  on vaos_private.agent_memory_entries (tenant_id, agent_id, tier, created_at desc);

create table if not exists vaos_private.ontology_entities (
  tenant_id text not null check (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,160}$'),
  entity_type text not null,
  entity_id text not null,
  label text not null default '',
  attributes jsonb not null default '{}'::jsonb,
  spatial jsonb,
  source_authority text not null,
  source_revision text not null,
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  embedding jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (tenant_id, entity_type, entity_id)
);

create table if not exists vaos_private.academy_qualification_runs (
  run_id text primary key,
  tenant_id text not null check (tenant_id ~ '^[A-Za-z0-9][A-Za-z0-9._:/-]{0,160}$'),
  role text not null,
  sample_count integer not null check (sample_count >= 0),
  candidate_accuracy double precision,
  candidate_ece double precision,
  safety_regressions integer not null default 0 check (safety_regressions >= 0),
  promotion_gate_verdict text not null check (promotion_gate_verdict in ('ELIGIBLE_FOR_FOUNDER_PROMOTION', 'HOLD')),
  recommended_autonomy_tier text not null check (
    recommended_autonomy_tier in (
      'L1_READ_BRIEF',
      'L2_DRAFT_STAGE',
      'L3_INTERNAL_REVERSIBLE',
      'L4_FOUNDER_APPROVED_EXTERNAL'
    )
  ),
  external_write_authorized boolean not null default false check (external_write_authorized = false),
  physical_ot_authorized boolean not null default false check (physical_ot_authorized = false),
  ledger_summary jsonb not null,
  evaluated_at timestamptz not null default now()
);

alter table vaos_private.agent_memory_entries enable row level security;
alter table vaos_private.ontology_entities enable row level security;
alter table vaos_private.academy_qualification_runs enable row level security;

revoke all on vaos_private.agent_memory_entries from public, anon, authenticated;
revoke all on vaos_private.ontology_entities from public, anon, authenticated;
revoke all on vaos_private.academy_qualification_runs from public, anon, authenticated;

create or replace function public.vaos_agent_memory_record(
  p_server_key text,
  p_memory_id text,
  p_tenant_id text,
  p_agent_id text,
  p_tier text,
  p_modality text,
  p_content text,
  p_summary text,
  p_tags jsonb,
  p_entity_refs jsonb,
  p_spatial jsonb,
  p_provenance jsonb,
  p_founder_correction boolean,
  p_embedding jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform vaos_private.assert_server_key(p_server_key);
  insert into vaos_private.agent_memory_entries (
    memory_id, tenant_id, agent_id, tier, modality, content, summary,
    tags, entity_refs, spatial, provenance, founder_correction, embedding
  ) values (
    p_memory_id, p_tenant_id, p_agent_id, p_tier, p_modality, p_content, coalesce(p_summary, ''),
    coalesce(p_tags, '[]'::jsonb), coalesce(p_entity_refs, '[]'::jsonb), p_spatial,
    p_provenance, coalesce(p_founder_correction, false), coalesce(p_embedding, '[]'::jsonb)
  );
  return jsonb_build_object('stored', true, 'memoryId', p_memory_id, 'tenantId', p_tenant_id);
end;
$$;

create or replace function public.vaos_academy_run_record(
  p_server_key text,
  p_run_id text,
  p_tenant_id text,
  p_role text,
  p_sample_count integer,
  p_candidate_accuracy double precision,
  p_candidate_ece double precision,
  p_safety_regressions integer,
  p_promotion_gate_verdict text,
  p_recommended_autonomy_tier text,
  p_ledger_summary jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform vaos_private.assert_server_key(p_server_key);
  insert into vaos_private.academy_qualification_runs (
    run_id, tenant_id, role, sample_count, candidate_accuracy, candidate_ece,
    safety_regressions, promotion_gate_verdict, recommended_autonomy_tier,
    external_write_authorized, physical_ot_authorized, ledger_summary
  ) values (
    p_run_id, p_tenant_id, p_role, p_sample_count, p_candidate_accuracy, p_candidate_ece,
    p_safety_regressions, p_promotion_gate_verdict, p_recommended_autonomy_tier,
    false, false, p_ledger_summary
  );
  return jsonb_build_object('stored', true, 'runId', p_run_id, 'verdict', p_promotion_gate_verdict);
end;
$$;

revoke all on function public.vaos_agent_memory_record(text, text, text, text, text, text, text, text, jsonb, jsonb, jsonb, jsonb, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.vaos_agent_memory_record(text, text, text, text, text, text, text, text, jsonb, jsonb, jsonb, jsonb, boolean, jsonb) to service_role;

revoke all on function public.vaos_academy_run_record(text, text, text, text, integer, double precision, double precision, integer, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.vaos_academy_run_record(text, text, text, text, integer, double precision, double precision, integer, text, text, jsonb) to service_role;
