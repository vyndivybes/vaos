-- Order 12: opt-in the control-plane / trace / digital-thread READ RPCs to the
-- scoped dev credential gate, and harden that gate. Additive and narrow:
--   * only these read RPCs accept a dev credential;
--   * the primary path is tried first and remains unchanged;
--   * every mutation RPC keeps assert_server_key (primary-only);
--   * the fallback fires only for SQLSTATE 28000 (invalid primary key), never
--     for unrelated database errors;
--   * key_hash is unique, and revocation records revoked_at for audit.
-- Production application requires founder approval.

alter table vaos_private.dev_credentials add column if not exists revoked_at timestamptz;
create unique index if not exists dev_credentials_key_hash_key
  on vaos_private.dev_credentials (key_hash);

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
  exception when sqlstate '28000' then
    -- Only an invalid primary key may fall back; unrelated errors must surface.
    if not vaos_private.assert_dev_readonly_key(p_server_key, p_operation, p_tenant_id, p_environment) then
      raise;
    end if;
  end;
end;
$$;

revoke all on function vaos_private.assert_server_key_or_dev_readonly(text,text,text,text)
  from public, anon, authenticated, service_role;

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
  set enabled = false, revoked_at = coalesce(revoked_at, clock_timestamp())
  where credential_id = p_credential_id;
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

revoke all on function vaos_private.revoke_dev_credential(text)
  from public, anon, authenticated, service_role;

-- Adopted read RPC bodies (generated from the replayed production schema).
CREATE OR REPLACE FUNCTION public.vaos_control_snapshot_core(p_server_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'vaos_private', 'public', 'pg_temp'
AS $function$
begin
  perform vaos_private.assert_server_key_or_dev_readonly(p_server_key, 'snapshot');

  return jsonb_build_object(
    'mode','DURABLE_POSTGRES',
    'approvals',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',id,'status',status,'agentId',agent_id,'actionType',action_type,'risk',risk,
        'authority',authority,'reason',reason,'requestedAt',requested_at,
        'decidedAt',decided_at,'decidedBy',decided_by) order by requested_at desc)
      from vaos_private.approvals
    ),'[]'::jsonb),
    'executions',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',id,'intentId',intent_id,'actionType',action_type,'status',status,
        'attemptCount',attempt_count,'maxAttempts',max_attempts,'availableAt',available_at,
        'leasedBy',leased_by,'leasedUntil',leased_until,'lastError',last_error,
        'result',result,'createdAt',created_at,'updatedAt',updated_at) order by created_at desc)
      from (select * from vaos_private.execution_jobs order by created_at desc limit 50) x
    ),'[]'::jsonb),
    'events',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',id,'sequence',sequence,'type',type,'source',source,'payload',payload,
        'occurredAt',occurred_at) order by sequence desc)
      from (select * from vaos_private.events order by sequence desc limit 100) e
    ),'[]'::jsonb),
    'domains',jsonb_build_object(
      'qaCapa',coalesce((
        select jsonb_agg(jsonb_build_object(
          'id',q.id,'resourceId',q.capa_id,'status',q.status,'recordedAt',q.opened_at,
          'intentId',i.id,'intentStatus',i.status,'intentRisk',i.risk,
          'approvalId',a.id,'approvalStatus',a.status,'decidedBy',a.decided_by,'decidedAt',a.decided_at,
          'executionJobId',j.id,'executionStatus',j.status,'attemptCount',j.attempt_count,'maxAttempts',j.max_attempts,
          'adapterId',coalesce(ev.adapter_id,fx.adapter_id,j.result->>'adapterId'),
          'evidenceCount',case when ev.verification is null then 0 else 1 end,
          'evidenceVerifiedAt',ev.verified_at,
          'effect',fx.effect,
          'evidenceVerification',ev.verification,
          'threadEvents',te.events,
          'latestEventType',le.type,'latestEventAt',le.occurred_at
        ) order by q.opened_at desc)
        from (select * from vaos_private.capa_records order by opened_at desc limit 50) q
        join vaos_private.intents i on i.id=q.intent_id
        join vaos_private.execution_jobs j on j.id=q.execution_job_id
        left join vaos_private.approvals a on a.intent_id=i.id
        left join lateral (
          select x.adapter_id,x.effect from vaos_private.execution_effects x
          where x.job_id=j.id order by x.applied_at desc limit 1
        ) fx on true
        left join lateral (
          select x.adapter_id,x.verification,x.verified_at from vaos_private.execution_evidence x
          where x.job_id=j.id order by x.verified_at desc limit 1
        ) ev on true
        left join lateral (
          select e.type,e.occurred_at from vaos_private.events e
          where e.payload->>'intentId'=i.id::text
             or (a.id is not null and e.payload->>'approvalId'=a.id::text)
             or e.payload->>'executionJobId'=j.id::text
          order by e.sequence desc limit 1
        ) le on true
        left join lateral (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id',z.id,'sequence',z.sequence,'type',z.type,'source',z.source,
            'payload',z.payload,'occurredAt',z.occurred_at
          ) order by z.sequence),'[]'::jsonb) as events
          from (
            select e.id,e.sequence,e.type,e.source,e.payload,e.occurred_at
            from vaos_private.events e
            where e.payload->>'intentId'=i.id::text
               or (a.id is not null and e.payload->>'approvalId'=a.id::text)
               or e.payload->>'executionJobId'=j.id::text
            order by e.sequence desc
            limit 20
          ) z
        ) te on true
      ),'[]'::jsonb),
      'engineering',coalesce((
        select jsonb_agg(jsonb_build_object(
          'id',b.id,'resourceId',b.baseline,'status',b.status,'recordedAt',b.recorded_at,
          'intentId',i.id,'intentStatus',i.status,'intentRisk',i.risk,
          'approvalId',a.id,'approvalStatus',a.status,'decidedBy',a.decided_by,'decidedAt',a.decided_at,
          'executionJobId',j.id,'executionStatus',j.status,'attemptCount',j.attempt_count,'maxAttempts',j.max_attempts,
          'adapterId',coalesce(ev.adapter_id,fx.adapter_id,j.result->>'adapterId'),
          'evidenceCount',case when ev.verification is null then 0 else 1 end,
          'evidenceVerifiedAt',ev.verified_at,
          'effect',fx.effect,
          'evidenceVerification',ev.verification,
          'threadEvents',te.events,
          'latestEventType',le.type,'latestEventAt',le.occurred_at
        ) order by b.recorded_at desc)
        from (select * from vaos_private.engineering_baseline_changes order by recorded_at desc limit 50) b
        join vaos_private.intents i on i.id=b.intent_id
        join vaos_private.execution_jobs j on j.id=b.execution_job_id
        left join vaos_private.approvals a on a.intent_id=i.id
        left join lateral (
          select x.adapter_id,x.effect from vaos_private.execution_effects x
          where x.job_id=j.id order by x.applied_at desc limit 1
        ) fx on true
        left join lateral (
          select x.adapter_id,x.verification,x.verified_at from vaos_private.execution_evidence x
          where x.job_id=j.id order by x.verified_at desc limit 1
        ) ev on true
        left join lateral (
          select e.type,e.occurred_at from vaos_private.events e
          where e.payload->>'intentId'=i.id::text
             or (a.id is not null and e.payload->>'approvalId'=a.id::text)
             or e.payload->>'executionJobId'=j.id::text
          order by e.sequence desc limit 1
        ) le on true
        left join lateral (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id',z.id,'sequence',z.sequence,'type',z.type,'source',z.source,
            'payload',z.payload,'occurredAt',z.occurred_at
          ) order by z.sequence),'[]'::jsonb) as events
          from (
            select e.id,e.sequence,e.type,e.source,e.payload,e.occurred_at
            from vaos_private.events e
            where e.payload->>'intentId'=i.id::text
               or (a.id is not null and e.payload->>'approvalId'=a.id::text)
               or e.payload->>'executionJobId'=j.id::text
            order by e.sequence desc
            limit 20
          ) z
        ) te on true
      ),'[]'::jsonb),
      'projectRisk',coalesce((
        select jsonb_agg(jsonb_build_object(
          'id',r.id,'resourceId',r.risk_id,'status',r.status,'recordedAt',r.escalated_at,
          'intentId',i.id,'intentStatus',i.status,'intentRisk',i.risk,
          'approvalId',a.id,'approvalStatus',a.status,'decidedBy',a.decided_by,'decidedAt',a.decided_at,
          'executionJobId',j.id,'executionStatus',j.status,'attemptCount',j.attempt_count,'maxAttempts',j.max_attempts,
          'adapterId',coalesce(ev.adapter_id,fx.adapter_id,j.result->>'adapterId'),
          'evidenceCount',case when ev.verification is null then 0 else 1 end,
          'evidenceVerifiedAt',ev.verified_at,
          'effect',fx.effect,
          'evidenceVerification',ev.verification,
          'threadEvents',te.events,
          'latestEventType',le.type,'latestEventAt',le.occurred_at
        ) order by r.escalated_at desc)
        from (select * from vaos_private.project_risk_escalations order by escalated_at desc limit 50) r
        join vaos_private.intents i on i.id=r.intent_id
        join vaos_private.execution_jobs j on j.id=r.execution_job_id
        left join vaos_private.approvals a on a.intent_id=i.id
        left join lateral (
          select x.adapter_id,x.effect from vaos_private.execution_effects x
          where x.job_id=j.id order by x.applied_at desc limit 1
        ) fx on true
        left join lateral (
          select x.adapter_id,x.verification,x.verified_at from vaos_private.execution_evidence x
          where x.job_id=j.id order by x.verified_at desc limit 1
        ) ev on true
        left join lateral (
          select e.type,e.occurred_at from vaos_private.events e
          where e.payload->>'intentId'=i.id::text
             or (a.id is not null and e.payload->>'approvalId'=a.id::text)
             or e.payload->>'executionJobId'=j.id::text
          order by e.sequence desc limit 1
        ) le on true
        left join lateral (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id',z.id,'sequence',z.sequence,'type',z.type,'source',z.source,
            'payload',z.payload,'occurredAt',z.occurred_at
          ) order by z.sequence),'[]'::jsonb) as events
          from (
            select e.id,e.sequence,e.type,e.source,e.payload,e.occurred_at
            from vaos_private.events e
            where e.payload->>'intentId'=i.id::text
               or (a.id is not null and e.payload->>'approvalId'=a.id::text)
               or e.payload->>'executionJobId'=j.id::text
            order by e.sequence desc
            limit 20
          ) z
        ) te on true
      ),'[]'::jsonb)
    ),
    'metrics',jsonb_build_object(
      'pendingApprovals',(select count(*) from vaos_private.approvals where status='PENDING'),
      'eventCount',(select count(*) from vaos_private.events),
      'intentCount',(select count(*) from vaos_private.intents),
      'executionPending',(select count(*) from vaos_private.execution_jobs where status in ('PENDING','FAILED')),
      'executionLeased',(select count(*) from vaos_private.execution_jobs where status='LEASED'),
      'executionSucceeded',(select count(*) from vaos_private.execution_jobs where status='SUCCEEDED'),
      'executionDeadLetter',(select count(*) from vaos_private.execution_jobs where status='DEAD_LETTER'),
      'capaRecords',(select count(*) from vaos_private.capa_records),
      'engineeringChanges',(select count(*) from vaos_private.engineering_baseline_changes),
      'riskEscalations',(select count(*) from vaos_private.project_risk_escalations)
    )
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.vaos_trace_links_snapshot(p_server_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'vaos_private', 'public', 'pg_temp'
AS $function$
begin
  perform vaos_private.assert_server_key_or_dev_readonly(p_server_key, 'traceLinks');

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',l.id,
      'sourceDomain',l.source_domain,
      'sourceRecordId',l.source_record_id,
      'relationType',l.relation_type,
      'targetDomain',l.target_domain,
      'targetRecordId',l.target_record_id,
      'createdBy',l.created_by,
      'context',l.context,
      'intentId',l.intent_id,
      'executionJobId',l.execution_job_id,
      'governed',(l.execution_job_id is not null),
      'createdAt',l.created_at
    ) order by l.created_at asc, l.id asc)
    from (
      select *
      from vaos_private.digital_thread_links
      order by created_at asc, id asc
      limit 500
    ) l
  ), '[]'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public.vaos_factory_digital_thread_read(p_server_key text, p_mode text, p_kind text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
declare
  result jsonb;
  is_truncated boolean;
begin
  perform vaos_private.assert_server_key_or_dev_readonly(p_server_key, 'factoryDigitalThreadRead');
  if p_mode is null or p_mode not in ('SCENARIO', 'VERIFIED_LIVE')
    or p_kind is null or p_kind not in ('serial', 'lot', 'batch')
    or p_id is null or p_id !~ '^[A-Z0-9][A-Z0-9_-]{0,63}$' then
    raise exception 'INVALID_FACTORY_THREAD_SELECTOR';
  end if;

  with matched as (
    select f.*, l.location, l.days_to_expiry, l.out_hours, l.max_out_hours, l.review_hold,
      row_number() over (order by f.frame_serial) as position
    from public.factory_frames f
    join public.factory_prepreg_lots l using (source_mode, lot_id)
    where f.source_mode = p_mode
      and case p_kind when 'serial' then f.frame_serial = p_id
        when 'lot' then f.lot_id = p_id else f.cure_batch = p_id end
    order by f.frame_serial limit 101
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'serial', frame_serial, 'workOrder', work_order, 'model', model_name,
      'lotId', lot_id, 'plyKit', ply_kit, 'mouldId', mould_id, 'cureBatch', cure_batch,
      'stage', current_stage, 'frameQuality', frame_quality, 'finalQuality', final_quality,
      'sourceMode', source_mode, 'sourceReceipt', source_receipt,
      'physicalFactoryVerified', physical_factory_verified,
      'qaEvents', case when p_kind = 'serial' then coalesce((
        select jsonb_agg(to_jsonb(event) order by event."recordedAt" desc, event.id)
        from (
          select e.id, e.gate, e.disposition, e.ncr_code as "ncrCode",
            e.evidence_ref as "evidenceRef", e.recorded_at as "recordedAt"
          from public.factory_qa_ncr_events e
          where e.source_mode = matched.source_mode and e.frame_serial = matched.frame_serial
          order by e.recorded_at desc, e.id limit 25
        ) event
      ), '[]'::jsonb) else '[]'::jsonb end,
      'lot', jsonb_build_object('location', location, 'daysToExpiry', days_to_expiry,
        'outHours', out_hours, 'maxOutHours', max_out_hours, 'reviewHold', review_hold)
    ) order by frame_serial) filter (where position <= 100), '[]'::jsonb),
    count(*) > 100
  into result, is_truncated from matched;

  return jsonb_build_object('schemaVersion', 1, 'sourceMode', p_mode,
    'authority', case when p_mode = 'SCENARIO' then 'VAOS_SCENARIO' else 'VYNDI_OS' end,
    'productionWriteAuthorized', false, 'truncated', is_truncated, 'frames', result);
end;
$function$;
