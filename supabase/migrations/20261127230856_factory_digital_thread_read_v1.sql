-- VAOS Factory Digital Thread schema (v1)
-- Persists prepreg lots, frame genealogy, and pre-paint/final QA NCR events
-- with strict provenance tags separating SCENARIO records from VERIFIED_LIVE records.

create table if not exists public.factory_prepreg_lots (
  lot_id text not null,
  location text not null,
  days_to_expiry integer not null,
  out_hours numeric(6,2) not null check (out_hours >= 0),
  max_out_hours numeric(6,2) not null default 24 check (max_out_hours > 0),
  review_hold boolean not null default false,
  source_mode text not null default 'SCENARIO' check (source_mode in ('SCENARIO', 'VERIFIED_LIVE')),
  physical_factory_verified boolean not null default false,
  source_receipt text,
  check (
    (source_mode = 'SCENARIO' and not physical_factory_verified and source_receipt is null)
    or (source_mode = 'VERIFIED_LIVE' and physical_factory_verified
        and source_receipt is not null and length(btrim(source_receipt)) > 0)
  ),
  updated_at timestamptz not null default now(),
  primary key (source_mode, lot_id)
);

create table if not exists public.factory_frames (
  frame_serial text not null,
  work_order text not null,
  model_name text not null,
  lot_id text not null,
  ply_kit text not null,
  mould_id text not null,
  cure_batch text,
  current_stage text not null check (current_stage in (
    'receiving','prepreg-storage','prepreg-laser','preparation','jigs-moulds','curing',
    'frame-dressing','frame-qa','paint-booth','production','quality','finished','dispatch'
  )),
  frame_quality text not null default 'PENDING' check (frame_quality in ('PENDING','HOLD','REWORK','SCENARIO_RELEASE','VERIFIED_RELEASE','SCRAPPED')),
  final_quality text not null default 'PENDING' check (final_quality in ('PENDING','HOLD','REWORK','SCENARIO_RELEASE','VERIFIED_RELEASE','SCRAPPED')),
  rework_count integer not null default 0 check (rework_count >= 0),
  source_mode text not null default 'SCENARIO' check (source_mode in ('SCENARIO', 'VERIFIED_LIVE')),
  physical_factory_verified boolean not null default false,
  source_receipt text,
  check (
    (source_mode = 'SCENARIO' and not physical_factory_verified and source_receipt is null)
    or (source_mode = 'VERIFIED_LIVE' and physical_factory_verified
        and source_receipt is not null and length(btrim(source_receipt)) > 0)
  ),
  updated_at timestamptz not null default now(),
  check ((source_mode = 'SCENARIO' and 'VERIFIED_RELEASE' not in (frame_quality, final_quality))
    or (source_mode = 'VERIFIED_LIVE' and 'SCENARIO_RELEASE' not in (frame_quality, final_quality))),
  primary key (source_mode, frame_serial),
  foreign key (source_mode, lot_id) references public.factory_prepreg_lots(source_mode, lot_id)
);

create table if not exists public.factory_qa_ncr_events (
  id uuid primary key default gen_random_uuid(),
  frame_serial text not null,
  gate text not null check (gate in ('frame-qa', 'quality')),
  disposition text not null check (disposition in ('HOLD', 'REWORK', 'RELEASE', 'REJECT')),
  ncr_code text,
  evidence_ref text not null,
  recorded_by text not null,
  source_mode text not null default 'SCENARIO' check (source_mode in ('SCENARIO', 'VERIFIED_LIVE')),
  physical_factory_verified boolean not null default false,
  source_receipt text,
  check (
    (source_mode = 'SCENARIO' and not physical_factory_verified and source_receipt is null)
    or (source_mode = 'VERIFIED_LIVE' and physical_factory_verified
        and source_receipt is not null and length(btrim(source_receipt)) > 0)
  ),
  recorded_at timestamptz not null default now(),
  foreign key (source_mode, frame_serial) references public.factory_frames(source_mode, frame_serial)
);

create index if not exists idx_factory_frames_lot_id on public.factory_frames(lot_id);
create index if not exists idx_factory_frames_cure_batch on public.factory_frames(cure_batch);
create index if not exists idx_factory_qa_ncr_frame_serial on public.factory_qa_ncr_events(frame_serial, recorded_at desc);

alter table public.factory_prepreg_lots enable row level security;
alter table public.factory_frames enable row level security;
alter table public.factory_qa_ncr_events enable row level security;

-- No direct access for browser roles. The Worker uses the existing server-key Edge Function.
revoke all on public.factory_prepreg_lots, public.factory_frames, public.factory_qa_ncr_events from public, anon, authenticated;

insert into public.factory_prepreg_lots (lot_id, location, days_to_expiry, out_hours, max_out_hours, review_hold)
values ('PP-101', 'Freezer A / Rack 2', 21, 3, 24, false),
       ('PP-102', 'Quarantine / Shelf 1', -1, 12, 24, true),
       ('PP-103', 'Freezer A / Rack 4', 38, 2, 24, false)
on conflict (source_mode, lot_id) do nothing;

insert into public.factory_frames (frame_serial, work_order, model_name, lot_id, ply_kit, mould_id,
  cure_batch, current_stage, frame_quality, final_quality)
values ('DEMO-F001','WO-101','Road','PP-101','KIT-201','M-ROAD-R3','CURE-DEMO-01','curing','PENDING','PENDING'),
       ('DEMO-F002','WO-102','Road','PP-101','KIT-202','M-ROAD-R3','CURE-DEMO-01','quality','SCENARIO_RELEASE','HOLD'),
       ('DEMO-F003','WO-103','Gravel','PP-102','KIT-203','M-GRAVEL-R2',null,'prepreg-laser','PENDING','PENDING'),
       ('DEMO-F004','WO-104','Road','PP-103','KIT-204','M-ROAD-R3','CURE-DEMO-02','dispatch','SCENARIO_RELEASE','SCENARIO_RELEASE')
on conflict (source_mode, frame_serial) do nothing;

-- VYNDI OS is the live authority. This RPC reads existing projections only.
create or replace function public.vaos_factory_digital_thread_read(
  p_server_key text, p_mode text, p_kind text, p_id text
) returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog
as $$
declare
  result jsonb;
  is_truncated boolean;
begin
  perform vaos_private.assert_server_key(p_server_key);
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
$$;

revoke all on function public.vaos_factory_digital_thread_read(text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.vaos_factory_digital_thread_read(text, text, text, text)
  to service_role;
