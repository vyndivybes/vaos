import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createCloudflareApp } from '../cloudflare-worker.mjs';
import { createSessionToken, SESSION_COOKIE } from '../lib/auth.mjs';

const url = 'https://vaos.example/api/factory-digital-thread';
const founder = 'shyamsundhar1982@gmail.com';
const request = (query, email = founder, method = 'GET') => new Request(url + query, {
  method,
  headers: email ? { cookie: SESSION_COOKIE + '=' + createSessionToken(email) } : {},
});
const app = createCloudflareApp({
  assetFetcher: async () => new Response(null, { status: 404 }),
  runtimeEnv: { SUPABASE_URL: 'https://supabase.example', VAOS_DB_RPC_SECRET: 'fixture-key' },
});

test('registered Worker route gates access and reads seeded Supabase projections', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema vaos_private;
    create function vaos_private.assert_server_key(text) returns void language plpgsql as $$
    begin
      if $1 is distinct from 'fixture-key' then raise exception 'VAOS_SERVER_KEY_INVALID'; end if;
    end;
    $$;
  `);
  const migration = await readFile(new URL(
    '../../../supabase/migrations/20261128000000_factory_digital_thread_read_v1.sql', import.meta.url), 'utf8');
  await db.exec(migration);
  await db.exec(migration);
  const execute = (key, mode, kind, id) => db.query(
    'select public.vaos_factory_digital_thread_read($1,$2,$3,$4) as data', [key, mode, kind, id]);

  const privileges = await db.query(`select
    has_table_privilege('authenticated', 'public.factory_frames', 'select') as table_read,
    has_function_privilege('anon', 'public.vaos_factory_digital_thread_read(text,text,text,text)', 'execute') as rpc_call`);
  assert.deepEqual(privileges.rows[0], { table_read: false, rpc_call: false });
  await assert.rejects(execute('wrong-key', 'SCENARIO', 'serial', 'DEMO-F002'), /VAOS_SERVER_KEY_INVALID/);

  const edge = t.mock.method(globalThis, 'fetch', async (endpoint, options) => {
    assert.equal(String(endpoint), 'https://supabase.example/functions/v1/vaos-control');
    const { operation, payload } = JSON.parse(options.body);
    assert.equal(operation, 'factoryDigitalThreadRead');
    const { rows } = await execute(options.headers['x-vaos-server-key'], payload.mode, payload.kind, payload.id);
    return Response.json(rows[0].data);
  });

  assert.equal((await app.fetch(request('?serial=DEMO-F002', null))).status, 401);
  assert.equal((await app.fetch(request('?serial=DEMO-F002', 'other@example.invalid'))).status, 401);
  assert.equal((await app.fetch(request('?serial=DEMO-F002', founder, 'POST'))).status, 405);
  assert.equal((await app.fetch(request('?serial=DEMO-F002&lot=PP-101'))).status, 422);
  assert.equal(edge.mock.callCount(), 0);

  const detail = await app.fetch(request('?serial=demo-f002'));
  assert.equal(detail.status, 200);
  assert.equal(detail.headers.get('cache-control'), 'no-store');
  const { data } = await detail.json();
  assert.equal(data.authority, 'VAOS_SCENARIO');
  assert.equal(data.productionWriteAuthorized, false);
  assert.equal(data.frames[0].physicalFactoryVerified, false);
  assert.equal(data.frames[0].lotId, 'PP-101');
  assert.equal(data.frames[0].finalQuality, 'HOLD');

  for (const selector of ['?lot=PP-101', '?batch=CURE-DEMO-01']) {
    const recall = await app.fetch(request(selector));
    assert.equal(recall.status, 200);
    assert.deepEqual((await recall.json()).data.frames.map(frame => frame.serial), ['DEMO-F001', 'DEMO-F002']);
  }
  assert.equal((await app.fetch(request('?serial=DEMO-F002&mode=VERIFIED_LIVE'))).status, 404);

  await db.exec(`
    insert into public.factory_prepreg_lots
      (lot_id, location, days_to_expiry, out_hours, source_mode, physical_factory_verified, source_receipt)
    values ('PP-101', 'Fixture', 10, 0, 'VERIFIED_LIVE', true, 'fixture-lot-receipt');
    insert into public.factory_frames
      (frame_serial, work_order, model_name, lot_id, ply_kit, mould_id, current_stage,
        frame_quality, final_quality, source_mode, physical_factory_verified, source_receipt)
    values ('DEMO-F002', 'LIVE-WO', 'Road', 'PP-101', 'KIT-202', 'M-ROAD-R3', 'dispatch',
      'VERIFIED_RELEASE', 'VERIFIED_RELEASE', 'VERIFIED_LIVE', true, 'fixture-frame-receipt');
    insert into public.factory_qa_ncr_events
      (frame_serial, gate, disposition, ncr_code, evidence_ref, recorded_by)
    values ('DEMO-F002', 'quality', 'HOLD', 'NCR-TEST', 'fixture-evidence', 'fixture-actor');
  `);
  const live = await app.fetch(request('?serial=DEMO-F002&mode=VERIFIED_LIVE'));
  assert.equal(live.status, 200);
  const liveData = (await live.json()).data;
  assert.equal(liveData.authority, 'VYNDI_OS');
  assert.equal(liveData.frames[0].workOrder, 'LIVE-WO');
  assert.equal(liveData.frames[0].sourceReceipt, 'fixture-frame-receipt');
  assert.deepEqual(liveData.frames[0].qaEvents, []);
  const scenario = await app.fetch(request('?serial=DEMO-F002'));
  const scenarioFrame = (await scenario.json()).data.frames[0];
  assert.equal(scenarioFrame.workOrder, 'WO-102');
  assert.equal(scenarioFrame.qaEvents[0].ncrCode, 'NCR-TEST');

  edge.mock.mockImplementation(async () => Response.json({ data: 'invalid' }));
  assert.equal((await app.fetch(request('?serial=DEMO-F002'))).status, 503);
});
