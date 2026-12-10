import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createDurableMemoryStore } from './durable-memory-store.mjs';
import { createSemanticSpatialOntology } from '../ontology/semantic-spatial-ontology.mjs';

test('Phase 1: 3-tier durable memory records, isolates tenants, and recalls hybrid semantic+lexical matches', async () => {
  const persisted = [];
  const store = createDurableMemoryStore({
    persistence: { saveMemory: async (rec) => persisted.push(rec) },
  });

  await store.record({
    tenantId: 'tenant-alpha',
    agentId: 'jarvis',
    tier: 'episodic',
    modality: 'image',
    content: 'Carbon layup curing oven Line 2 temperature spike observed at 192C',
    summary: 'Line 2 curing oven thermal spike',
    tags: ['curing', 'oven', 'thermal'],
    entityRefs: ['factory_asset::oven-line-2'],
    spatial: { zone: 'curing-bay-2', x: 14, y: 8, z: 1.5 },
    provenance: { sourceAuthority: 'founder-camera-capture', sourceRevision: 'rev-1' },
    founderCorrection: true,
  });

  await store.record({
    tenantId: 'tenant-beta',
    agentId: 'jarvis',
    tier: 'episodic',
    modality: 'text',
    content: 'Tenant beta curing oven secret note',
    provenance: { sourceAuthority: 'beta-ops', sourceRevision: 'rev-1' },
  });

  assert.equal(persisted.length, 2);

  const hits = await store.recall({
    tenantId: 'tenant-alpha',
    query: 'curing oven temperature spike',
    zone: 'curing-bay-2',
    topK: 3,
  });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].modality, 'image');
  assert.equal(hits[0].spatial.zone, 'curing-bay-2');
  assert.ok(hits[0].score > 0.4);

  const corrections = store.listFounderCorrections({ tenantId: 'tenant-alpha', agentId: 'jarvis' });
  assert.equal(corrections.length, 1);
  assert.equal(store.stats({ tenantId: 'tenant-alpha' }).total, 1);
});

test('Phase 1: semantic-spatial ontology supports hybrid search, 3D proximity, and multimodal ingestion', async () => {
  const sso = createSemanticSpatialOntology();

  await sso.upsertEntityWithSemantics({
    tenantId: 'tenant-alpha',
    type: 'factory_asset',
    id: 'oven-line-2',
    label: 'Autoclave Curing Oven Line 2',
    attributes: { maxTempC: 185, status: 'RUNNING' },
    spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
    sourceAuthority: 'factory-twin-v5',
    sourceRevision: 'rev-10',
  });

  await sso.upsertEntityWithSemantics({
    tenantId: 'tenant-alpha',
    type: 'factory_asset',
    id: 'cnc-mill-9',
    label: 'CNC Trim Mill 9',
    attributes: { status: 'IDLE' },
    spatial: { zone: 'machining-bay-1', x: 80, y: 90, z: 0 },
    sourceAuthority: 'factory-twin-v5',
    sourceRevision: 'rev-10',
  });

  const searchHits = await sso.searchEntities({
    tenantId: 'tenant-alpha',
    query: 'autoclave curing oven',
    zone: 'curing-bay-2',
  });
  assert.equal(searchHits.length, 1);
  assert.equal(searchHits[0].entity.id, 'oven-line-2');

  const nearby = sso.findNearbyEntities({ tenantId: 'tenant-alpha', x: 12, y: 21, z: 0, radius: 5 });
  assert.equal(nearby.length, 1);
  assert.equal(nearby[0].entity.id, 'oven-line-2');

  const obs = await sso.ingestMultimodalObservation({
    tenantId: 'tenant-alpha',
    modality: 'voice',
    summary: 'Operator reported abnormal seal vibration on oven-line-2',
    entityRefs: [{ type: 'factory_asset', id: 'oven-line-2' }],
    spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
    sourceAuthority: 'u01-voice-composer',
    sourceRevision: 'rev-1',
  });
  assert.equal(obs.linkedEdges.length, 1);
  assert.equal(obs.linkedEdges[0].relation, 'OBSERVED_ON');
});

test('Phase 1 & 2 SQL migration applies cleanly in PGlite and enforces server-key gated RPCs', async () => {
  const db = new PGlite();
  await db.exec(`
    do $$ begin
      if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
      if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
      if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role; end if;
    end $$;
    create schema if not exists vaos_private;
    create or replace function vaos_private.assert_server_key(p_key text) returns void language plpgsql as $$
    begin
      if p_key is distinct from 'test-secret-key' then raise exception 'UNAUTHORIZED_SERVER_KEY'; end if;
    end $$;
  `);

  const sql = await fs.readFile(
    new URL('../../supabase/migrations/20261206220000_jarvis_durable_memory_and_academy_v1.sql', import.meta.url),
    'utf8'
  );
  await db.exec(sql);

  const memRes = await db.query(
    `select public.vaos_agent_memory_record($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb,$13,$14::jsonb) as res`,
    [
      'test-secret-key',
      'mem-1',
      'tenant-alpha',
      'jarvis',
      'episodic',
      'text',
      'Verified BOM lead time',
      'BOM lead time',
      '["bom"]',
      '["product::carbon-frame"]',
      '{"zone":"bay-1","x":1,"y":2,"z":0}',
      '{"sourceAuthority":"erp","sourceRevision":"v1"}',
      false,
      '[0.5,0.5]',
    ]
  );
  assert.equal(memRes.rows[0].res.stored, true);

  await db.exec(await fs.readFile(new URL('../../supabase/migrations/20261210063000_jarvis_durable_memory_readback_v1.sql',import.meta.url),'utf8'));
  const loaded = await db.query("select public.vaos_agent_memory_read_v1($1,$2) as res", ['test-secret-key','tenant-alpha']);
  assert.equal(loaded.rows[0].res.length,1);
  assert.equal(loaded.rows[0].res[0].memoryId,'mem-1');
  assert.equal(loaded.rows[0].res[0].tenantId,'tenant-alpha');
  const other = await db.query("select public.vaos_agent_memory_read_v1($1,$2) as res", ['test-secret-key','tenant-beta']);
  assert.deepEqual(other.rows[0].res,[]);
  await assert.rejects(db.query("select public.vaos_agent_memory_read_v1($1,$2)",['wrong-key','tenant-alpha']),/UNAUTHORIZED_SERVER_KEY/);
  const grants = await db.query("select has_function_privilege('anon','public.vaos_agent_memory_read_v1(text,text)','execute') as anon, has_function_privilege('authenticated','public.vaos_agent_memory_read_v1(text,text)','execute') as authenticated, has_function_privilege('service_role','public.vaos_agent_memory_read_v1(text,text)','execute') as service");
  assert.deepEqual(grants.rows[0],{anon:false,authenticated:false,service:true});
  await db.exec("insert into vaos_private.agent_memory_entries(memory_id,tenant_id,agent_id,tier,modality,content,provenance) select 'overflow-'||i,'tenant-overflow','jarvis','episodic','text','fixture','{\"sourceAuthority\":\"fixture\"}'::jsonb from generate_series(1,202) i");
  const overflow=await db.query("select public.vaos_agent_memory_read_v1($1,$2) as res",['test-secret-key','tenant-overflow']);
  assert.equal(overflow.rows[0].res.length,201);

  await assert.rejects(
    () =>
      db.query(
        `select public.vaos_academy_run_record($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)`,
        ['wrong-key', 'run-1', 'tenant-alpha', 'jarvis', 10, 0.9, 0.05, 0, 'HOLD', 'L1_READ_BRIEF', '{}']
      ),
    /UNAUTHORIZED_SERVER_KEY/
  );
  await db.close();
});
