-- Preserve exact checked source revision metadata with the immutable source receipt.
-- Historical observations are deliberately NULL, never retroactively certified.
alter table vaos_private.ontology_source_receipts
 add column database_revision_witness jsonb,
 add column source_scope_fingerprint text,
 add column source_mvcc_snapshot text;
comment on column vaos_private.ontology_source_receipts.database_revision_witness is 'Content-bound transactional revision observation; not independently signed or business authority.';
-- Backward-compatible receipt consumer. Internal venture is not legal tenancy.
-- Preserve all historical observations and existing authority restrictions.
create or replace function public.vaos_ontology_ingest_read_receipt_v1(
  p_server_key text, p_receipt jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kind text;
  v_scope text;
  v_expected_scope text;
  v_digest text;
  v_count integer;
  v_as_of timestamptz;
  v_old_as_of timestamptz;
  v_old_digest text;
  v_receipt_id uuid;
  v_record jsonb;
  v_record_id text;
  v_object_type text;
  v_ids text[] := '{}'::text[];
  v_witness jsonb;
  v_binding text;
  v_fingerprint text;
  v_mvcc text;
begin
  perform vaos_private.assert_server_key(p_server_key);
  if p_receipt is null or jsonb_typeof(p_receipt) <> 'object' then
    return jsonb_build_object('status','HOLD','reason','RECEIPT_INVALID');
  end if;
  v_kind := p_receipt->>'sourceKind';
  v_expected_scope := case v_kind
    when 'inventory' then case when p_receipt->>'sourceScope' = 'vyndi_inventory_by_venture:observation_v2' then 'vyndi_inventory_by_venture:observation_v2' else 'vyndi_inventory_balance:all' end
    when 'shortages' then 'vyndi_live_job_card_requirements:released_in_progress_positive_shortage'
    when 'purchaseOrders' then 'vyndi_purchase_orders:open_status_v1'
    else null end;
  v_scope := p_receipt->>'sourceScope';
  v_digest := p_receipt->>'sourceRevision';
  if v_expected_scope is null or v_scope is distinct from v_expected_scope
     or coalesce(v_digest,'') !~ '^[a-f0-9]{64}$'
     or p_receipt->>'schemaVersion' is distinct from 'VYNDI_ONTOLOGY_READ_RECEIPT_V1'
     or p_receipt->>'sourceRevisionAuthority' is distinct from 'CONTENT_DIGEST_ONLY'
     or p_receipt->>'asOfAuthority' is distinct from 'EXTRACT_TIME_NOT_SOURCE_CHANGE_TIME'
     or p_receipt->'sourceCompletenessVerified' is distinct from 'false'::jsonb
     or p_receipt->'readOnly' is distinct from 'true'::jsonb
     or p_receipt->'actionAuthorized' is distinct from 'false'::jsonb
     or p_receipt->'productionWriteAuthorized' is distinct from 'false'::jsonb
     or p_receipt->'complete' is distinct from 'true'::jsonb
     or p_receipt->'hasMore' is distinct from 'false'::jsonb
     or jsonb_typeof(p_receipt->'records') is distinct from 'array'
     or coalesce(p_receipt->>'asOf','') !~
       '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$'
     or coalesce(p_receipt->>'sourceCount','') !~ '^[0-9]{1,3}$'
  then
    return jsonb_build_object('status','HOLD','reason','SOURCE_RECEIPT_NOT_ADMISSIBLE');
  end if;
  v_count := (p_receipt->>'sourceCount')::integer;
  if v_count > 100 or v_count <> jsonb_array_length(p_receipt->'records') then
    return jsonb_build_object('status','HOLD','reason','PAGE_NOT_COMPLETE');
  end if;
  v_as_of := (p_receipt->>'asOf')::timestamptz;
  if v_as_of > now() + interval '5 minutes' then
    return jsonb_build_object('status','HOLD','reason','EXTRACTION_TIME_INVALID');
  end if;

  -- Optional forward-only witness. Legacy receipts remain observations.
  if p_receipt ? 'databaseRevisionWitness' then
    v_witness:=p_receipt->'databaseRevisionWitness';
    v_fingerprint:=p_receipt->>'sourceScopeFingerprint';
    v_mvcc:=p_receipt->>'sourceMvccSnapshot';
    if jsonb_typeof(v_witness) is distinct from 'object'
       or not (v_witness ?& array['generationId','revision','authority','bindingSha256'])
       or (v_witness-array['generationId','revision','authority','bindingSha256']) <> '{}'::jsonb
       or jsonb_typeof(v_witness->'generationId') is distinct from 'string'
       or jsonb_typeof(v_witness->'revision') is distinct from 'string'
       or coalesce(v_witness->>'generationId','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12} A bad row cannot partially hydrate.
  v_object_type := case v_kind
    when 'inventory' then 'InventoryItem'
    when 'shortages' then 'Shortage'
    else 'PurchaseOrder' end;
  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    if jsonb_typeof(v_record) <> 'object' then
      return jsonb_build_object('status','HOLD','reason','SOURCE_ROW_INVALID');
    end if;
    v_record_id := case v_kind
      when 'inventory' then
        case when jsonb_typeof(v_record->'sku')='string' and nullif(btrim(v_record->>'sku'),'') is not null
                  and btrim(v_record->>'sku')=v_record->>'sku'
                  and jsonb_typeof(v_record->'unit')='string' and nullif(btrim(v_record->>'unit'),'') is not null
                  and btrim(v_record->>'unit')=v_record->>'unit'
             then case when v_scope='vyndi_inventory_by_venture:observation_v2' then
               case when jsonb_typeof(v_record->'venture')='string' and nullif(btrim(v_record->>'venture'),'') is not null
                 and btrim(v_record->>'venture')=v_record->>'venture'
                 then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else null end
               when not (v_record ? 'venture') then jsonb_build_array(v_record->>'sku',v_record->>'unit')::text else null end
             else null end
      when 'shortages' then nullif(v_record->>'job_card_line_id','')
      else nullif(v_record->>'id','') end;
    if v_record_id is null or length(v_record_id) > 300
       or v_record_id = any(v_ids) then
      return jsonb_build_object('status','HOLD','reason','SOURCE_OBJECT_ID_INVALID');
    end if;
    v_ids := array_append(v_ids,v_record_id);
  end loop;

  -- Concurrent cycles for a source serialize, including duplicate and out-of-order reads.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vaos-ontology:' || v_kind));
  select last_extracted_at,last_source_digest
    into v_old_as_of,v_old_digest
    from vaos_private.ontology_source_watermarks
    where source_kind=v_kind for update;
  if v_old_as_of > v_as_of or
     (v_old_as_of = v_as_of and v_old_digest is distinct from v_digest) then
    return jsonb_build_object('status','HOLD','reason','OUT_OF_ORDER_OR_CONFLICTING_RECEIPT');
  end if;
  if v_old_as_of = v_as_of and v_old_digest = v_digest then
    if not exists(select 1 from vaos_private.ontology_source_receipts r join vaos_private.ontology_source_watermarks w on w.receipt_id=r.receipt_id
      where w.source_kind=v_kind and r.database_revision_witness is not distinct from v_witness
      and r.source_scope_fingerprint is not distinct from v_fingerprint and r.source_mvcc_snapshot is not distinct from v_mvcc)
    then return jsonb_build_object('status','HOLD','reason','CONFLICTING_REVISION_WITNESS');end if;
    return jsonb_build_object('status','SOURCE_UNVERIFIED','replay',true,
      'receiptId',(select receipt_id from vaos_private.ontology_source_watermarks where source_kind=v_kind),
      'sourceKind',v_kind,'durableReceiptStored',true,
      'sourceCompletenessVerified',false,'agentUsable',false,
      'actionAuthorized',false,'productionWriteAuthorized',false);
  end if;

  insert into vaos_private.ontology_source_receipts
    (source_kind,source_scope,source_digest,extracted_at,source_count,records,database_revision_witness,source_scope_fingerprint,source_mvcc_snapshot)
  values (v_kind,v_scope,v_digest,v_as_of,v_count,p_receipt->'records',v_witness,v_fingerprint,v_mvcc)
  returning receipt_id into v_receipt_id;

  -- Preserve old evidence, but never expose an omitted object as current.
  update vaos_private.ontology_projection_objects
     set present_in_latest_receipt=false,authority_state='HOLD',updated_at=now()
    where source_kind=v_kind;

  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    v_record_id := case v_kind
      when 'inventory' then case when v_scope='vyndi_inventory_by_venture:observation_v2' then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else jsonb_build_array(v_record->>'sku',v_record->>'unit')::text end
      when 'shortages' then v_record->>'job_card_line_id'
      else v_record->>'id' end;
    insert into vaos_private.ontology_projection_objects
      (source_kind,object_type,object_id,properties,receipt_id,present_in_latest_receipt,authority_state)
    values (v_kind,v_object_type,v_record_id,v_record,v_receipt_id,true,'SOURCE_UNVERIFIED')
    on conflict (source_kind,object_id) do update
      set object_type=excluded.object_type,properties=excluded.properties,
          receipt_id=excluded.receipt_id,present_in_latest_receipt=true,
          authority_state='SOURCE_UNVERIFIED',updated_at=now();
  end loop;

  insert into vaos_private.ontology_source_watermarks
    (source_kind,receipt_id,last_extracted_at,last_source_digest,observed_count,status)
  values (v_kind,v_receipt_id,v_as_of,v_digest,v_count,'SOURCE_UNVERIFIED')
  on conflict (source_kind) do update
    set receipt_id=excluded.receipt_id,last_extracted_at=excluded.last_extracted_at,
        last_source_digest=excluded.last_source_digest,observed_count=excluded.observed_count,
        status='SOURCE_UNVERIFIED',updated_at=now();

  return jsonb_build_object('status','SOURCE_UNVERIFIED','receiptId',v_receipt_id,
    'sourceKind',v_kind,'storedObjectCount',v_count,'durableReceiptStored',true,
    'sourceCompletenessVerified',false,'agentUsable',false,
    'actionAuthorized',false,'productionWriteAuthorized',false);
end;
$$;

revoke all on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  from public, anon, authenticated;
grant execute on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  to service_role;

       or coalesce(v_witness->>'revision','') !~ '^(0|[1-9][0-9]{0,18}) A bad row cannot partially hydrate.
  v_object_type := case v_kind
    when 'inventory' then 'InventoryItem'
    when 'shortages' then 'Shortage'
    else 'PurchaseOrder' end;
  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    if jsonb_typeof(v_record) <> 'object' then
      return jsonb_build_object('status','HOLD','reason','SOURCE_ROW_INVALID');
    end if;
    v_record_id := case v_kind
      when 'inventory' then
        case when jsonb_typeof(v_record->'sku')='string' and nullif(btrim(v_record->>'sku'),'') is not null
                  and btrim(v_record->>'sku')=v_record->>'sku'
                  and jsonb_typeof(v_record->'unit')='string' and nullif(btrim(v_record->>'unit'),'') is not null
                  and btrim(v_record->>'unit')=v_record->>'unit'
             then case when v_scope='vyndi_inventory_by_venture:observation_v2' then
               case when jsonb_typeof(v_record->'venture')='string' and nullif(btrim(v_record->>'venture'),'') is not null
                 and btrim(v_record->>'venture')=v_record->>'venture'
                 then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else null end
               when not (v_record ? 'venture') then jsonb_build_array(v_record->>'sku',v_record->>'unit')::text else null end
             else null end
      when 'shortages' then nullif(v_record->>'job_card_line_id','')
      else nullif(v_record->>'id','') end;
    if v_record_id is null or length(v_record_id) > 300
       or v_record_id = any(v_ids) then
      return jsonb_build_object('status','HOLD','reason','SOURCE_OBJECT_ID_INVALID');
    end if;
    v_ids := array_append(v_ids,v_record_id);
  end loop;

  -- Concurrent cycles for a source serialize, including duplicate and out-of-order reads.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vaos-ontology:' || v_kind));
  select last_extracted_at,last_source_digest
    into v_old_as_of,v_old_digest
    from vaos_private.ontology_source_watermarks
    where source_kind=v_kind for update;
  if v_old_as_of > v_as_of or
     (v_old_as_of = v_as_of and v_old_digest is distinct from v_digest) then
    return jsonb_build_object('status','HOLD','reason','OUT_OF_ORDER_OR_CONFLICTING_RECEIPT');
  end if;
  if v_old_as_of = v_as_of and v_old_digest = v_digest then
    return jsonb_build_object('status','SOURCE_UNVERIFIED','replay',true,
      'receiptId',(select receipt_id from vaos_private.ontology_source_watermarks where source_kind=v_kind),
      'sourceKind',v_kind,'durableReceiptStored',true,
      'sourceCompletenessVerified',false,'agentUsable',false,
      'actionAuthorized',false,'productionWriteAuthorized',false);
  end if;

  insert into vaos_private.ontology_source_receipts
    (source_kind,source_scope,source_digest,extracted_at,source_count,records)
  values (v_kind,v_scope,v_digest,v_as_of,v_count,p_receipt->'records')
  returning receipt_id into v_receipt_id;

  -- Preserve old evidence, but never expose an omitted object as current.
  update vaos_private.ontology_projection_objects
     set present_in_latest_receipt=false,authority_state='HOLD',updated_at=now()
    where source_kind=v_kind;

  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    v_record_id := case v_kind
      when 'inventory' then case when v_scope='vyndi_inventory_by_venture:observation_v2' then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else jsonb_build_array(v_record->>'sku',v_record->>'unit')::text end
      when 'shortages' then v_record->>'job_card_line_id'
      else v_record->>'id' end;
    insert into vaos_private.ontology_projection_objects
      (source_kind,object_type,object_id,properties,receipt_id,present_in_latest_receipt,authority_state)
    values (v_kind,v_object_type,v_record_id,v_record,v_receipt_id,true,'SOURCE_UNVERIFIED')
    on conflict (source_kind,object_id) do update
      set object_type=excluded.object_type,properties=excluded.properties,
          receipt_id=excluded.receipt_id,present_in_latest_receipt=true,
          authority_state='SOURCE_UNVERIFIED',updated_at=now();
  end loop;

  insert into vaos_private.ontology_source_watermarks
    (source_kind,receipt_id,last_extracted_at,last_source_digest,observed_count,status)
  values (v_kind,v_receipt_id,v_as_of,v_digest,v_count,'SOURCE_UNVERIFIED')
  on conflict (source_kind) do update
    set receipt_id=excluded.receipt_id,last_extracted_at=excluded.last_extracted_at,
        last_source_digest=excluded.last_source_digest,observed_count=excluded.observed_count,
        status='SOURCE_UNVERIFIED',updated_at=now();

  return jsonb_build_object('status','SOURCE_UNVERIFIED','receiptId',v_receipt_id,
    'sourceKind',v_kind,'storedObjectCount',v_count,'durableReceiptStored',true,
    'sourceCompletenessVerified',false,'agentUsable',false,
    'actionAuthorized',false,'productionWriteAuthorized',false);
end;
$$;

revoke all on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  from public, anon, authenticated;
grant execute on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  to service_role;

       or v_witness->>'authority' is distinct from 'TRANSACTIONAL_SOURCE_COUNTER_OBSERVED'
       or coalesce(v_witness->>'bindingSha256','') !~ '^[a-f0-9]{64} A bad row cannot partially hydrate.
  v_object_type := case v_kind
    when 'inventory' then 'InventoryItem'
    when 'shortages' then 'Shortage'
    else 'PurchaseOrder' end;
  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    if jsonb_typeof(v_record) <> 'object' then
      return jsonb_build_object('status','HOLD','reason','SOURCE_ROW_INVALID');
    end if;
    v_record_id := case v_kind
      when 'inventory' then
        case when jsonb_typeof(v_record->'sku')='string' and nullif(btrim(v_record->>'sku'),'') is not null
                  and btrim(v_record->>'sku')=v_record->>'sku'
                  and jsonb_typeof(v_record->'unit')='string' and nullif(btrim(v_record->>'unit'),'') is not null
                  and btrim(v_record->>'unit')=v_record->>'unit'
             then case when v_scope='vyndi_inventory_by_venture:observation_v2' then
               case when jsonb_typeof(v_record->'venture')='string' and nullif(btrim(v_record->>'venture'),'') is not null
                 and btrim(v_record->>'venture')=v_record->>'venture'
                 then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else null end
               when not (v_record ? 'venture') then jsonb_build_array(v_record->>'sku',v_record->>'unit')::text else null end
             else null end
      when 'shortages' then nullif(v_record->>'job_card_line_id','')
      else nullif(v_record->>'id','') end;
    if v_record_id is null or length(v_record_id) > 300
       or v_record_id = any(v_ids) then
      return jsonb_build_object('status','HOLD','reason','SOURCE_OBJECT_ID_INVALID');
    end if;
    v_ids := array_append(v_ids,v_record_id);
  end loop;

  -- Concurrent cycles for a source serialize, including duplicate and out-of-order reads.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vaos-ontology:' || v_kind));
  select last_extracted_at,last_source_digest
    into v_old_as_of,v_old_digest
    from vaos_private.ontology_source_watermarks
    where source_kind=v_kind for update;
  if v_old_as_of > v_as_of or
     (v_old_as_of = v_as_of and v_old_digest is distinct from v_digest) then
    return jsonb_build_object('status','HOLD','reason','OUT_OF_ORDER_OR_CONFLICTING_RECEIPT');
  end if;
  if v_old_as_of = v_as_of and v_old_digest = v_digest then
    return jsonb_build_object('status','SOURCE_UNVERIFIED','replay',true,
      'receiptId',(select receipt_id from vaos_private.ontology_source_watermarks where source_kind=v_kind),
      'sourceKind',v_kind,'durableReceiptStored',true,
      'sourceCompletenessVerified',false,'agentUsable',false,
      'actionAuthorized',false,'productionWriteAuthorized',false);
  end if;

  insert into vaos_private.ontology_source_receipts
    (source_kind,source_scope,source_digest,extracted_at,source_count,records)
  values (v_kind,v_scope,v_digest,v_as_of,v_count,p_receipt->'records')
  returning receipt_id into v_receipt_id;

  -- Preserve old evidence, but never expose an omitted object as current.
  update vaos_private.ontology_projection_objects
     set present_in_latest_receipt=false,authority_state='HOLD',updated_at=now()
    where source_kind=v_kind;

  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    v_record_id := case v_kind
      when 'inventory' then case when v_scope='vyndi_inventory_by_venture:observation_v2' then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else jsonb_build_array(v_record->>'sku',v_record->>'unit')::text end
      when 'shortages' then v_record->>'job_card_line_id'
      else v_record->>'id' end;
    insert into vaos_private.ontology_projection_objects
      (source_kind,object_type,object_id,properties,receipt_id,present_in_latest_receipt,authority_state)
    values (v_kind,v_object_type,v_record_id,v_record,v_receipt_id,true,'SOURCE_UNVERIFIED')
    on conflict (source_kind,object_id) do update
      set object_type=excluded.object_type,properties=excluded.properties,
          receipt_id=excluded.receipt_id,present_in_latest_receipt=true,
          authority_state='SOURCE_UNVERIFIED',updated_at=now();
  end loop;

  insert into vaos_private.ontology_source_watermarks
    (source_kind,receipt_id,last_extracted_at,last_source_digest,observed_count,status)
  values (v_kind,v_receipt_id,v_as_of,v_digest,v_count,'SOURCE_UNVERIFIED')
  on conflict (source_kind) do update
    set receipt_id=excluded.receipt_id,last_extracted_at=excluded.last_extracted_at,
        last_source_digest=excluded.last_source_digest,observed_count=excluded.observed_count,
        status='SOURCE_UNVERIFIED',updated_at=now();

  return jsonb_build_object('status','SOURCE_UNVERIFIED','receiptId',v_receipt_id,
    'sourceKind',v_kind,'storedObjectCount',v_count,'durableReceiptStored',true,
    'sourceCompletenessVerified',false,'agentUsable',false,
    'actionAuthorized',false,'productionWriteAuthorized',false);
end;
$$;

revoke all on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  from public, anon, authenticated;
grant execute on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  to service_role;

       or coalesce(v_fingerprint,'') !~ '^[a-f0-9]{64} A bad row cannot partially hydrate.
  v_object_type := case v_kind
    when 'inventory' then 'InventoryItem'
    when 'shortages' then 'Shortage'
    else 'PurchaseOrder' end;
  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    if jsonb_typeof(v_record) <> 'object' then
      return jsonb_build_object('status','HOLD','reason','SOURCE_ROW_INVALID');
    end if;
    v_record_id := case v_kind
      when 'inventory' then
        case when jsonb_typeof(v_record->'sku')='string' and nullif(btrim(v_record->>'sku'),'') is not null
                  and btrim(v_record->>'sku')=v_record->>'sku'
                  and jsonb_typeof(v_record->'unit')='string' and nullif(btrim(v_record->>'unit'),'') is not null
                  and btrim(v_record->>'unit')=v_record->>'unit'
             then case when v_scope='vyndi_inventory_by_venture:observation_v2' then
               case when jsonb_typeof(v_record->'venture')='string' and nullif(btrim(v_record->>'venture'),'') is not null
                 and btrim(v_record->>'venture')=v_record->>'venture'
                 then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else null end
               when not (v_record ? 'venture') then jsonb_build_array(v_record->>'sku',v_record->>'unit')::text else null end
             else null end
      when 'shortages' then nullif(v_record->>'job_card_line_id','')
      else nullif(v_record->>'id','') end;
    if v_record_id is null or length(v_record_id) > 300
       or v_record_id = any(v_ids) then
      return jsonb_build_object('status','HOLD','reason','SOURCE_OBJECT_ID_INVALID');
    end if;
    v_ids := array_append(v_ids,v_record_id);
  end loop;

  -- Concurrent cycles for a source serialize, including duplicate and out-of-order reads.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vaos-ontology:' || v_kind));
  select last_extracted_at,last_source_digest
    into v_old_as_of,v_old_digest
    from vaos_private.ontology_source_watermarks
    where source_kind=v_kind for update;
  if v_old_as_of > v_as_of or
     (v_old_as_of = v_as_of and v_old_digest is distinct from v_digest) then
    return jsonb_build_object('status','HOLD','reason','OUT_OF_ORDER_OR_CONFLICTING_RECEIPT');
  end if;
  if v_old_as_of = v_as_of and v_old_digest = v_digest then
    return jsonb_build_object('status','SOURCE_UNVERIFIED','replay',true,
      'receiptId',(select receipt_id from vaos_private.ontology_source_watermarks where source_kind=v_kind),
      'sourceKind',v_kind,'durableReceiptStored',true,
      'sourceCompletenessVerified',false,'agentUsable',false,
      'actionAuthorized',false,'productionWriteAuthorized',false);
  end if;

  insert into vaos_private.ontology_source_receipts
    (source_kind,source_scope,source_digest,extracted_at,source_count,records)
  values (v_kind,v_scope,v_digest,v_as_of,v_count,p_receipt->'records')
  returning receipt_id into v_receipt_id;

  -- Preserve old evidence, but never expose an omitted object as current.
  update vaos_private.ontology_projection_objects
     set present_in_latest_receipt=false,authority_state='HOLD',updated_at=now()
    where source_kind=v_kind;

  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    v_record_id := case v_kind
      when 'inventory' then case when v_scope='vyndi_inventory_by_venture:observation_v2' then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else jsonb_build_array(v_record->>'sku',v_record->>'unit')::text end
      when 'shortages' then v_record->>'job_card_line_id'
      else v_record->>'id' end;
    insert into vaos_private.ontology_projection_objects
      (source_kind,object_type,object_id,properties,receipt_id,present_in_latest_receipt,authority_state)
    values (v_kind,v_object_type,v_record_id,v_record,v_receipt_id,true,'SOURCE_UNVERIFIED')
    on conflict (source_kind,object_id) do update
      set object_type=excluded.object_type,properties=excluded.properties,
          receipt_id=excluded.receipt_id,present_in_latest_receipt=true,
          authority_state='SOURCE_UNVERIFIED',updated_at=now();
  end loop;

  insert into vaos_private.ontology_source_watermarks
    (source_kind,receipt_id,last_extracted_at,last_source_digest,observed_count,status)
  values (v_kind,v_receipt_id,v_as_of,v_digest,v_count,'SOURCE_UNVERIFIED')
  on conflict (source_kind) do update
    set receipt_id=excluded.receipt_id,last_extracted_at=excluded.last_extracted_at,
        last_source_digest=excluded.last_source_digest,observed_count=excluded.observed_count,
        status='SOURCE_UNVERIFIED',updated_at=now();

  return jsonb_build_object('status','SOURCE_UNVERIFIED','receiptId',v_receipt_id,
    'sourceKind',v_kind,'storedObjectCount',v_count,'durableReceiptStored',true,
    'sourceCompletenessVerified',false,'agentUsable',false,
    'actionAuthorized',false,'productionWriteAuthorized',false);
end;
$$;

revoke all on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  from public, anon, authenticated;
grant execute on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  to service_role;

       or coalesce(v_mvcc,'') !~ '^[0-9]+:[0-9]+:([0-9]+(,[0-9]+)*)? A bad row cannot partially hydrate.
  v_object_type := case v_kind
    when 'inventory' then 'InventoryItem'
    when 'shortages' then 'Shortage'
    else 'PurchaseOrder' end;
  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    if jsonb_typeof(v_record) <> 'object' then
      return jsonb_build_object('status','HOLD','reason','SOURCE_ROW_INVALID');
    end if;
    v_record_id := case v_kind
      when 'inventory' then
        case when jsonb_typeof(v_record->'sku')='string' and nullif(btrim(v_record->>'sku'),'') is not null
                  and btrim(v_record->>'sku')=v_record->>'sku'
                  and jsonb_typeof(v_record->'unit')='string' and nullif(btrim(v_record->>'unit'),'') is not null
                  and btrim(v_record->>'unit')=v_record->>'unit'
             then case when v_scope='vyndi_inventory_by_venture:observation_v2' then
               case when jsonb_typeof(v_record->'venture')='string' and nullif(btrim(v_record->>'venture'),'') is not null
                 and btrim(v_record->>'venture')=v_record->>'venture'
                 then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else null end
               when not (v_record ? 'venture') then jsonb_build_array(v_record->>'sku',v_record->>'unit')::text else null end
             else null end
      when 'shortages' then nullif(v_record->>'job_card_line_id','')
      else nullif(v_record->>'id','') end;
    if v_record_id is null or length(v_record_id) > 300
       or v_record_id = any(v_ids) then
      return jsonb_build_object('status','HOLD','reason','SOURCE_OBJECT_ID_INVALID');
    end if;
    v_ids := array_append(v_ids,v_record_id);
  end loop;

  -- Concurrent cycles for a source serialize, including duplicate and out-of-order reads.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vaos-ontology:' || v_kind));
  select last_extracted_at,last_source_digest
    into v_old_as_of,v_old_digest
    from vaos_private.ontology_source_watermarks
    where source_kind=v_kind for update;
  if v_old_as_of > v_as_of or
     (v_old_as_of = v_as_of and v_old_digest is distinct from v_digest) then
    return jsonb_build_object('status','HOLD','reason','OUT_OF_ORDER_OR_CONFLICTING_RECEIPT');
  end if;
  if v_old_as_of = v_as_of and v_old_digest = v_digest then
    return jsonb_build_object('status','SOURCE_UNVERIFIED','replay',true,
      'receiptId',(select receipt_id from vaos_private.ontology_source_watermarks where source_kind=v_kind),
      'sourceKind',v_kind,'durableReceiptStored',true,
      'sourceCompletenessVerified',false,'agentUsable',false,
      'actionAuthorized',false,'productionWriteAuthorized',false);
  end if;

  insert into vaos_private.ontology_source_receipts
    (source_kind,source_scope,source_digest,extracted_at,source_count,records)
  values (v_kind,v_scope,v_digest,v_as_of,v_count,p_receipt->'records')
  returning receipt_id into v_receipt_id;

  -- Preserve old evidence, but never expose an omitted object as current.
  update vaos_private.ontology_projection_objects
     set present_in_latest_receipt=false,authority_state='HOLD',updated_at=now()
    where source_kind=v_kind;

  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    v_record_id := case v_kind
      when 'inventory' then case when v_scope='vyndi_inventory_by_venture:observation_v2' then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else jsonb_build_array(v_record->>'sku',v_record->>'unit')::text end
      when 'shortages' then v_record->>'job_card_line_id'
      else v_record->>'id' end;
    insert into vaos_private.ontology_projection_objects
      (source_kind,object_type,object_id,properties,receipt_id,present_in_latest_receipt,authority_state)
    values (v_kind,v_object_type,v_record_id,v_record,v_receipt_id,true,'SOURCE_UNVERIFIED')
    on conflict (source_kind,object_id) do update
      set object_type=excluded.object_type,properties=excluded.properties,
          receipt_id=excluded.receipt_id,present_in_latest_receipt=true,
          authority_state='SOURCE_UNVERIFIED',updated_at=now();
  end loop;

  insert into vaos_private.ontology_source_watermarks
    (source_kind,receipt_id,last_extracted_at,last_source_digest,observed_count,status)
  values (v_kind,v_receipt_id,v_as_of,v_digest,v_count,'SOURCE_UNVERIFIED')
  on conflict (source_kind) do update
    set receipt_id=excluded.receipt_id,last_extracted_at=excluded.last_extracted_at,
        last_source_digest=excluded.last_source_digest,observed_count=excluded.observed_count,
        status='SOURCE_UNVERIFIED',updated_at=now();

  return jsonb_build_object('status','SOURCE_UNVERIFIED','receiptId',v_receipt_id,
    'sourceKind',v_kind,'storedObjectCount',v_count,'durableReceiptStored',true,
    'sourceCompletenessVerified',false,'agentUsable',false,
    'actionAuthorized',false,'productionWriteAuthorized',false);
end;
$$;

revoke all on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  from public, anon, authenticated;
grant execute on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  to service_role;

       or length(v_mvcc)>4096
       or p_receipt->>'sourceFingerprintAuthority' is distinct from 'SAME_STATEMENT_SQL_CONTENT_DIGEST'
       or p_receipt->>'sourceSnapshotAuthority' is distinct from 'PG_MVCC_SNAPSHOT_NOT_SOURCE_REVISION'
    then return jsonb_build_object('status','HOLD','reason','DATABASE_REVISION_BINDING_INVALID');end if;
    if (v_witness->>'revision')::numeric>9223372036854775807
    then return jsonb_build_object('status','HOLD','reason','DATABASE_REVISION_BINDING_INVALID');end if;
    v_binding:=encode(sha256(convert_to('['||array_to_string(array(select to_json(v)::text from unnest(array['VYNDI_A01_REVISION_BINDING_V1',v_witness->>'generationId',v_witness->>'revision',v_kind,v_scope,v_digest,v_fingerprint,v_mvcc,p_receipt->>'asOf']) v),',')||']','UTF8')),'hex');
    if v_binding is distinct from v_witness->>'bindingSha256'
    then return jsonb_build_object('status','HOLD','reason','DATABASE_REVISION_BINDING_INVALID');end if;
  end if;

  -- Check the entire page before the first write. A bad row cannot partially hydrate.
  v_object_type := case v_kind
    when 'inventory' then 'InventoryItem'
    when 'shortages' then 'Shortage'
    else 'PurchaseOrder' end;
  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    if jsonb_typeof(v_record) <> 'object' then
      return jsonb_build_object('status','HOLD','reason','SOURCE_ROW_INVALID');
    end if;
    v_record_id := case v_kind
      when 'inventory' then
        case when jsonb_typeof(v_record->'sku')='string' and nullif(btrim(v_record->>'sku'),'') is not null
                  and btrim(v_record->>'sku')=v_record->>'sku'
                  and jsonb_typeof(v_record->'unit')='string' and nullif(btrim(v_record->>'unit'),'') is not null
                  and btrim(v_record->>'unit')=v_record->>'unit'
             then case when v_scope='vyndi_inventory_by_venture:observation_v2' then
               case when jsonb_typeof(v_record->'venture')='string' and nullif(btrim(v_record->>'venture'),'') is not null
                 and btrim(v_record->>'venture')=v_record->>'venture'
                 then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else null end
               when not (v_record ? 'venture') then jsonb_build_array(v_record->>'sku',v_record->>'unit')::text else null end
             else null end
      when 'shortages' then nullif(v_record->>'job_card_line_id','')
      else nullif(v_record->>'id','') end;
    if v_record_id is null or length(v_record_id) > 300
       or v_record_id = any(v_ids) then
      return jsonb_build_object('status','HOLD','reason','SOURCE_OBJECT_ID_INVALID');
    end if;
    v_ids := array_append(v_ids,v_record_id);
  end loop;

  -- Concurrent cycles for a source serialize, including duplicate and out-of-order reads.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('vaos-ontology:' || v_kind));
  select last_extracted_at,last_source_digest
    into v_old_as_of,v_old_digest
    from vaos_private.ontology_source_watermarks
    where source_kind=v_kind for update;
  if v_old_as_of > v_as_of or
     (v_old_as_of = v_as_of and v_old_digest is distinct from v_digest) then
    return jsonb_build_object('status','HOLD','reason','OUT_OF_ORDER_OR_CONFLICTING_RECEIPT');
  end if;
  if v_old_as_of = v_as_of and v_old_digest = v_digest then
    return jsonb_build_object('status','SOURCE_UNVERIFIED','replay',true,
      'receiptId',(select receipt_id from vaos_private.ontology_source_watermarks where source_kind=v_kind),
      'sourceKind',v_kind,'durableReceiptStored',true,
      'sourceCompletenessVerified',false,'agentUsable',false,
      'actionAuthorized',false,'productionWriteAuthorized',false);
  end if;

  insert into vaos_private.ontology_source_receipts
    (source_kind,source_scope,source_digest,extracted_at,source_count,records)
  values (v_kind,v_scope,v_digest,v_as_of,v_count,p_receipt->'records')
  returning receipt_id into v_receipt_id;

  -- Preserve old evidence, but never expose an omitted object as current.
  update vaos_private.ontology_projection_objects
     set present_in_latest_receipt=false,authority_state='HOLD',updated_at=now()
    where source_kind=v_kind;

  for v_record in select value from jsonb_array_elements(p_receipt->'records') loop
    v_record_id := case v_kind
      when 'inventory' then case when v_scope='vyndi_inventory_by_venture:observation_v2' then jsonb_build_array(v_record->>'venture',v_record->>'sku',v_record->>'unit')::text else jsonb_build_array(v_record->>'sku',v_record->>'unit')::text end
      when 'shortages' then v_record->>'job_card_line_id'
      else v_record->>'id' end;
    insert into vaos_private.ontology_projection_objects
      (source_kind,object_type,object_id,properties,receipt_id,present_in_latest_receipt,authority_state)
    values (v_kind,v_object_type,v_record_id,v_record,v_receipt_id,true,'SOURCE_UNVERIFIED')
    on conflict (source_kind,object_id) do update
      set object_type=excluded.object_type,properties=excluded.properties,
          receipt_id=excluded.receipt_id,present_in_latest_receipt=true,
          authority_state='SOURCE_UNVERIFIED',updated_at=now();
  end loop;

  insert into vaos_private.ontology_source_watermarks
    (source_kind,receipt_id,last_extracted_at,last_source_digest,observed_count,status)
  values (v_kind,v_receipt_id,v_as_of,v_digest,v_count,'SOURCE_UNVERIFIED')
  on conflict (source_kind) do update
    set receipt_id=excluded.receipt_id,last_extracted_at=excluded.last_extracted_at,
        last_source_digest=excluded.last_source_digest,observed_count=excluded.observed_count,
        status='SOURCE_UNVERIFIED',updated_at=now();

  return jsonb_build_object('status','SOURCE_UNVERIFIED','receiptId',v_receipt_id,
    'sourceKind',v_kind,'storedObjectCount',v_count,'durableReceiptStored',true,
    'sourceCompletenessVerified',false,'agentUsable',false,
    'actionAuthorized',false,'productionWriteAuthorized',false);
end;
$$;

revoke all on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  from public, anon, authenticated;
grant execute on function public.vaos_ontology_ingest_read_receipt_v1(text,jsonb)
  to service_role;
