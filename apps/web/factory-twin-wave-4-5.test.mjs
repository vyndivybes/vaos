import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createFactoryTelemetryIngestHandler } from './api/factory-telemetry-ingest.mjs';
import { createFactoryDppSignHandler } from './api/factory-dpp-sign.mjs';
import { generatePassportSigningKeyPair, REQUIRED_RELEASE_EVIDENCE_KEYS, verifySignedProductPassport } from './factory-twin-verifiable-dpp.mjs';
import { extractOfflineGlbGeometry } from './factory-twin-metric-cad.mjs';
import { resolveOperationsThreadRecord } from './factory-command-v5-operations.mjs';

function mockRes() {
  return {
    code: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; return this; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

function toHex(buf) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function buildTestGlb({ positionsFloat32, indicesUint16 }) {
  const posBytes = new Uint8Array(positionsFloat32.buffer, positionsFloat32.byteOffset, positionsFloat32.byteLength);
  const idxBytes = new Uint8Array(indicesUint16.buffer, indicesUint16.byteOffset, indicesUint16.byteLength);
  const rawBinLen = posBytes.byteLength + idxBytes.byteLength;
  const paddedBinLen = (rawBinLen + 3) & ~3;
  const binChunk = new Uint8Array(paddedBinLen);
  binChunk.set(posBytes, 0);
  binChunk.set(idxBytes, posBytes.byteLength);

  const jsonObj = {
    asset: { version: '2.0', generator: 'vaos-wave4-5-test' },
    buffers: [{ byteLength: paddedBinLen }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes.byteLength },
      { buffer: 0, byteOffset: posBytes.byteLength, byteLength: idxBytes.byteLength },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: positionsFloat32.length / 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5123, count: indicesUint16.length, type: 'SCALAR' },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
    nodes: [{ mesh: 0 }],
  };
  const jsonText = JSON.stringify(jsonObj);
  const jsonEncoded = new TextEncoder().encode(jsonText);
  const paddedJsonLen = (jsonEncoded.byteLength + 3) & ~3;
  const jsonChunk = new Uint8Array(paddedJsonLen);
  jsonChunk.fill(0x20);
  jsonChunk.set(jsonEncoded, 0);

  const totalLen = 12 + 8 + paddedJsonLen + 8 + paddedBinLen;
  const out = new Uint8Array(totalLen);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true); // 'glTF'
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLen, true);
  view.setUint32(12, paddedJsonLen, true);
  view.setUint32(16, 0x4e4f534a, true); // 'JSON'
  out.set(jsonChunk, 20);
  const binOff = 20 + paddedJsonLen;
  view.setUint32(binOff, paddedBinLen, true);
  view.setUint32(binOff + 4, 0x004e4942, true); // 'BIN\0'
  out.set(binChunk, binOff + 8);
  return out;
}

test('Wave 4.5: durable PostgreSQL OT historian enforces RLS, immutability, and cross-isolate anti-replay', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());

  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema vaos_private;
    create function vaos_private.assert_server_key(text) returns void language plpgsql as $$
    begin
      if $1 is distinct from 'fixture-ot-key' then raise exception 'VAOS_SERVER_KEY_INVALID'; end if;
    end;
    $$;
  `);

  const migration = await readFile(
    new URL('../../supabase/migrations/20261129210000_factory_ot_historian_and_gateways_v1.sql', import.meta.url),
    'utf8',
  );
  await db.exec(migration);
  await db.exec(migration); // Idempotency proof

  const privs = await db.query(`select
    has_table_privilege('anon', 'public.factory_ot_gateways', 'select') as anon_gw,
    has_table_privilege('authenticated', 'public.factory_ot_telemetry_events', 'select') as auth_events,
    has_function_privilege('anon', 'public.vaos_factory_ot_historian_snapshot(text)', 'execute') as anon_rpc`);
  assert.deepEqual(privs.rows[0], { anon_gw: false, auth_events: false, anon_rpc: false });

  await assert.rejects(
    db.query('select public.vaos_factory_ot_historian_snapshot($1)', ['wrong-key']),
    /VAOS_SERVER_KEY_INVALID/,
  );

  // Enroll an ECDSA P-256 OT gateway in PostgreSQL
  const gwKeyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pubJwk = await crypto.subtle.exportKey('jwk', gwKeyPair.publicKey);
  await db.query(
    `insert into public.factory_ot_gateways (gateway_id, public_key_jwk, allowed_devices, enabled)
     values ($1, $2::jsonb, $3::text[], true)`,
    ['OT-GW-01', JSON.stringify(pubJwk), ['CURE-01', 'ENV-01']],
  );

  // Simulated vaos-control Edge dispatcher backed by PGlite
  const controlRpc = async (env, _signal, operation, payload) => {
    const key = env.VAOS_DB_RPC_SECRET;
    if (operation === 'factoryOtGatewayGet') {
      const r = await db.query('select public.vaos_factory_ot_gateway_get($1, $2) as data', [key, payload.gatewayId]);
      return r.rows[0].data;
    }
    if (operation === 'factoryOtTelemetryRecord') {
      const r = await db.query(
        'select public.vaos_factory_ot_telemetry_record($1,$2,$3,$4,$5,$6::jsonb,$7) as data',
        [key, payload.gatewayId, payload.deviceId, payload.sequence, payload.observedAt, JSON.stringify(payload.readings), payload.payloadSha256],
      );
      return r.rows[0].data;
    }
    if (operation === 'factoryOtHistorianSnapshot') {
      const r = await db.query('select public.vaos_factory_ot_historian_snapshot($1) as data', [key]);
      return r.rows[0].data;
    }
    throw new Error('UNKNOWN_OPERATION');
  };

  const nowMs = Date.parse('2026-11-29T15:00:00Z');
  const founder = () => ({ email: 'shyamsundhar1982@gmail.com' });
  const env = { SUPABASE_URL: 'https://supabase.example', VAOS_DB_RPC_SECRET: 'fixture-ot-key' };

  // Isolate A ingests sequence 1
  const isolateA = createFactoryTelemetryIngestHandler({ sessionVerifier: founder, controlRpc, now: () => nowMs });
  const packet1 = JSON.stringify({
    schemaVersion: 'VAOS_FACTORY_DEVICE_V1',
    deviceId: 'CURE-01',
    origin: 'LIVE',
    sequence: 1,
    unitSystem: 'SI',
    observedAt: new Date(nowMs - 2000).toISOString(),
    readings: { temperatureC: 128.4, pressureBar: 6.1, cycleSeconds: 1800 },
  });
  const sig1 = toHex(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, gwKeyPair.privateKey, new TextEncoder().encode(packet1)));

  const res1 = mockRes();
  await isolateA({
    method: 'POST',
    headers: { cookie: 'vaos_session=ok', 'x-vaos-gateway-id': 'OT-GW-01', 'x-vaos-gateway-signature': sig1 },
    body: packet1,
    env,
  }, res1);
  assert.equal(res1.code, 200);
  assert.equal(res1.body.data.durablePersisted, true);

  // Brand-new stateless Worker Isolate B MUST reject replayed sequence 1 via PostgreSQL state!
  const isolateB = createFactoryTelemetryIngestHandler({ sessionVerifier: founder, controlRpc, now: () => nowMs });
  const resReplay = mockRes();
  await isolateB({
    method: 'POST',
    headers: { cookie: 'vaos_session=ok', 'x-vaos-gateway-id': 'OT-GW-01', 'x-vaos-gateway-signature': sig1 },
    body: packet1,
    env,
  }, resReplay);
  assert.equal(resReplay.code, 422);

  // Isolate B GET reads durable historian state written by Isolate A
  const resSnap = mockRes();
  await isolateB({ method: 'GET', headers: { cookie: 'vaos_session=ok' }, env }, resSnap);
  assert.equal(resSnap.code, 200);
  assert.equal(resSnap.body.data.persistenceMode, 'DURABLE_SUPABASE');
  assert.equal(resSnap.body.data.observedDevices, 1);
  assert.equal(resSnap.body.data.devices.find((d) => d.deviceId === 'CURE-01').lastSequence, 1);

  // Append-only historian immutability trigger blocks UPDATE and DELETE
  await assert.rejects(
    db.query(`delete from public.factory_ot_telemetry_events where device_id = 'CURE-01'`),
    /OT_HISTORIAN_IMMUTABLE/,
  );
});

test('Wave 4.5: server-side DPP endpoint signs claims from server Digital Thread and rejects client release smuggling', async () => {
  const founder = () => ({ email: 'shyamsundhar1982@gmail.com' });
  const handler = createFactoryDppSignHandler({
    sessionVerifier: founder,
    readThread: async (_env, _sig, { mode, serial }) => {
      if (mode === 'VERIFIED_LIVE' && serial === 'LIVE-F900') {
        const releaseEvidence = Object.fromEntries(REQUIRED_RELEASE_EVIDENCE_KEYS.map((k) => [k, k==='cureControllerTraceHash'?'a'.repeat(64):`VYNDI-VERIFIED-${k}`]));
        return {
          schemaVersion:1,productionWriteAuthorized:false,truncated:false,
          sourceMode: 'VERIFIED_LIVE',
          authority: 'VYNDI_OS',
          frames: [{
            sourceMode: 'VERIFIED_LIVE',
            serial: 'LIVE-F900',
            stage:'dispatch',
            workOrder: 'WO-LIVE-900',
            model: 'Aero Road',
            lotId: 'TORAY-T800-99',
            physicalFactoryVerified: true,
            frameQuality: 'VERIFIED_RELEASE',
            finalQuality: 'VERIFIED_RELEASE',
            sourceReceipt: 'vyndi-receipt-900',
            releaseEvidence,
          }],
        };
      }
      return null;
    },
  });

  // Reject client-supplied releaseEvidence smuggling
  const smuggled = mockRes();
  await handler({
    method: 'POST',
    url: 'https://vaos.local/api/factory-dpp-sign',
    headers: { origin: 'https://vaos.local', 'content-type': 'application/json', cookie: 'vaos_session=ok' },
    body: { frameSerial: 'DEMO-F001', releaseEvidence: { qaReleaseApprovalId: 'FAKE' } },
  }, smuggled);
  assert.equal(smuggled.code, 422);

  // Scenario frame produces SCENARIO_SIGNED_PREVIEW verifiable with exported server publicKeyJwk
  const scen = mockRes();
  await handler({
    method: 'POST',
    url: 'https://vaos.local/api/factory-dpp-sign',
    headers: { origin: 'https://vaos.local', 'content-type': 'application/json', cookie: 'vaos_session=ok' },
    body: { frameSerial: 'DEMO-F001', mode: 'SCENARIO' },
  }, scen);
  assert.equal(scen.code, 200);
  assert.equal(scen.body.data.passport.status, 'SCENARIO_SIGNED_PREVIEW');
  const pubKey = await crypto.subtle.importKey('jwk', scen.body.data.publicKeyJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const verified = await verifySignedProductPassport(scen.body.data.passport, pubKey);
  assert.equal(verified.valid, true);
  assert.equal(verified.complianceCertified, false);

  // Verified live frame without commissioned persistent signing key must fail closed with 409
  const uncommissionedLive = mockRes();
  await handler({
    method: 'POST',
    url: 'https://vaos.local/api/factory-dpp-sign',
    headers: { origin: 'https://vaos.local', 'content-type': 'application/json', cookie: 'vaos_session=ok' },
    body: { frameSerial: 'LIVE-F900', mode: 'VERIFIED_LIVE' },
    env: {},
  }, uncommissionedLive);
  assert.equal(uncommissionedLive.code, 409);

  // Verified live frame with commissioned persistent non-extractable P-256 JWK produces VERIFIED_DPP without leaking private `d`
  const persistentKeys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const persistentPrivateJwk = await crypto.subtle.exportKey('jwk', persistentKeys.privateKey);
  const live = mockRes();
  await handler({
    method: 'POST',
    url: 'https://vaos.local/api/factory-dpp-sign',
    headers: { origin: 'https://vaos.local', 'content-type': 'application/json', cookie: 'vaos_session=ok' },
    body: { frameSerial: 'LIVE-F900', mode: 'VERIFIED_LIVE' },
    env: { VAOS_DPP_SIGNING_PRIVATE_JWK: JSON.stringify({ ...persistentPrivateJwk, kid: 'vaos-prod-dpp-2026' }) },
  }, live);
  assert.equal(live.code, 200);
  assert.equal(live.body.data.keyPersistence, 'COMMISSIONED_SERVER_KEY');
  assert.equal(live.body.data.publicKeyJwk.d, undefined);
  assert.equal(live.body.data.passport.status, 'VERIFIED_DPP');
  assert.equal(live.body.data.passport.proof.keyId, 'vaos-prod-dpp-2026');
  assert.equal(live.body.data.passport.claims.complianceCertified, true);
  const livePubKey = await crypto.subtle.importKey('jwk', live.body.data.publicKeyJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.equal((await verifySignedProductPassport(live.body.data.passport, livePubKey)).valid, true);
});

test('DPP live signing rejects incomplete canonical source evidence even with a persistent signing key',async()=>{
 const keys=await generatePassportSigningKeyPair();
 const jwk=await crypto.subtle.exportKey('jwk',keys.privateKey);
 const frame={serial:'LIVE-F900',workOrder:'WO-900',model:'Road',lotId:'PP-900',stage:'dispatch',
  sourceMode:'VERIFIED_LIVE',physicalFactoryVerified:true,sourceReceipt:'source-900',frameQuality:'VERIFIED_RELEASE',finalQuality:'VERIFIED_RELEASE'};
 const projection={schemaVersion:1,sourceMode:'VERIFIED_LIVE',authority:'VYNDI_OS',productionWriteAuthorized:false,truncated:false,frames:[frame]};
 const request={method:'POST',url:'https://vaos.local/api/factory-dpp-sign',headers:{origin:'https://vaos.local','content-type':'application/json',cookie:'vaos_session=ok'},body:{frameSerial:'LIVE-F900',mode:'VERIFIED_LIVE'},env:{VAOS_DPP_SIGNING_PRIVATE_JWK:JSON.stringify(jwk)}};
 for(const data of [projection,{...projection,schemaVersion:2},{...projection,truncated:true},{...projection,frames:[frame,frame]}]){
  const handler=createFactoryDppSignHandler({sessionVerifier:()=>({email:'shyamsundhar1982@gmail.com'}),readThread:async()=>data});
  const res=mockRes();await handler(request,res);
  assert.ok([409,422].includes(res.code));assert.equal(res.body?.data?.passport,undefined);
 }
});

test('Wave 4.5: offline GLB geometry extractor and Operations Lab live/scenario thread resolver', () => {
  const glb = buildTestGlb({
    positionsFloat32: new Float32Array([
      0, 0, 0,
      0.98, 0, 0,
      0.49, 0.56, 0,
      0.49, 0.28, 0.42,
    ]),
    indicesUint16: new Uint16Array([0, 1, 2, 0, 1, 3, 1, 2, 3, 2, 0, 3]),
  });

  const extracted = extractOfflineGlbGeometry(glb, { expectedAssetId: 'FRAME-ROAD-54' });
  assert.equal(extracted.status, 'SCENARIO');
  assert.equal(extracted.vertexCount, 4);
  assert.equal(extracted.triangleCount, 4);
  assert.deepEqual(extracted.dimensionsM, [0.98, 0.56, 0.42]);
  assert.ok(extracted.positions instanceof Float32Array);
  assert.ok(extracted.indices instanceof Uint16Array);

  // Operations Lab thread resolver accepts genuine VERIFIED_LIVE with receipt, rejects forged VERIFIED_LIVE without receipt
  const validLive = resolveOperationsThreadRecord({
    sourceMode: 'VERIFIED_LIVE',
    authority: 'VYNDI_OS',
    frames: [{ serial: 'DEMO-F001', sourceMode: 'VERIFIED_LIVE', physicalFactoryVerified: true, sourceReceipt: 'rcpt-123' }],
  }, 'DEMO-F001');
  assert.equal(validLive?.mode, 'VERIFIED_LIVE');
  assert.equal(validLive?.sourceReceipt, 'rcpt-123');

  const forgedLive = resolveOperationsThreadRecord({
    sourceMode: 'VERIFIED_LIVE',
    authority: 'VYNDI_OS',
    frames: [{ serial: 'DEMO-F001', sourceMode: 'VERIFIED_LIVE', physicalFactoryVerified: true, sourceReceipt: '' }],
  }, 'DEMO-F001');
  assert.equal(forgedLive, null);
});
