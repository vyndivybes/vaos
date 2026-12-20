import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getVyndiBridgeRoute } from '../../packages/contracts/vyndi-write-bridge.mjs';

import { simulateStochasticFactoryDes } from './factory-twin-des-v3.mjs';
import { computeGlassTransitionC, evaluatePrepregOutTime, simulateCfrpCureCycle } from './factory-twin-cure-physics.mjs';
import { ALLOWED_FAULT_INJECTIONS, runSoftPlcCommissioningCycle } from './factory-twin-soft-plc.mjs';
import { createFactoryVyndiSnapshotHandler } from './api/factory-vyndi-snapshot.mjs';
import { summarizeVyndiFactorySnapshot } from './factory-twin-vyndi-thread.mjs';
import { evaluateWorkcellKinematicsAndErgonomics, projectMetricFacilityPlan, validateOfflineGltfAsset } from './factory-twin-metric-cad.mjs';
import { generatePassportSigningKeyPair, issueSignedProductPassport, REQUIRED_RELEASE_EVIDENCE_KEYS, verifySignedProductPassport } from './factory-twin-verifiable-dpp.mjs';
import { createFactoryTelemetryIngestHandler } from './api/factory-telemetry-ingest.mjs';

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

function toHex(buf) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

test('Wave 1: stochastic DES is deterministic by seed, enforces mould locking, and fails closed', () => {
  const a = simulateStochasticFactoryDes({ shifts: 8, replications: 25, seed: 42, mouldCount: 12 });
  const b = simulateStochasticFactoryDes({ shifts: 8, replications: 25, seed: 42, mouldCount: 12 });
  assert.equal(a.status, 'SCENARIO');
  assert.deepEqual(a, b);
  assert.equal(a.physicalFactoryVerified, false);
  assert.equal(a.productionWriteAuthorized, false);
  assert.ok(a.steadyGoodPerShift.p10 <= a.steadyGoodPerShift.p50);
  assert.ok(a.steadyGoodPerShift.p50 <= a.steadyGoodPerShift.p90);

  // Severe mould starvation (only 2 moulds) increases mould wait and constrains output
  const starved = simulateStochasticFactoryDes({ shifts: 8, replications: 20, seed: 42, mouldCount: 2 });
  assert.ok(starved.meanMouldWaitMinutes > a.meanMouldWaitMinutes);
  assert.ok(starved.totalGoodOutput.mean < a.totalGoodOutput.mean);
  assert.match(starved.primaryConstraint, /Mould pool/);

  // Zero kits released yields zero output safely
  const zero = simulateStochasticFactoryDes({ shifts: 4, replications: 5, kitsPerShift: 0 });
  assert.equal(zero.totalGoodOutput.mean, 0);

  // Invalid inputs fail closed
  for (const bad of [{ shifts: 0 }, { warmupShifts: 10, shifts: 5 }, { mouldCount: 0 }, { firstPassYield: 1.2 }, { varianceScale: -1 }]) {
    assert.equal(simulateStochasticFactoryDes(bad).status, 'HOLD');
  }
});

test('Wave 1: CFRP Kamal-Sourour cure kinetics and Arrhenius prepreg out-time ledger', () => {
  const nominal = simulateCfrpCureCycle({ layupThicknessMm: 3.2 });
  assert.equal(nominal.status, 'SCENARIO');
  assert.equal(nominal.cureProcessCertified, false);
  assert.ok(nominal.finalDegreeOfCure >= 0.95, `expected >=0.95, got ${nominal.finalDegreeOfCure}`);
  assert.ok(nominal.finalTgC > 125);
  assert.equal(nominal.windowPass, true);
  assert.ok(nominal.trace.length > 5);
  assert.ok(computeGlassTransitionC(0) < computeGlassTransitionC(0.98));

  // Thick bottom-bracket section (36 mm) traps exothermic reaction heat via low transverse k_z
  const thick = simulateCfrpCureCycle({ layupThicknessMm: 36 });
  assert.equal(thick.status, 'SCENARIO');
  assert.ok(thick.peakPartTempC > nominal.peakPartTempC, `thick peak ${thick.peakPartTempC} vs nominal ${nominal.peakPartTempC}`);
  assert.ok(thick.peakExothermDeltaC > nominal.peakExothermDeltaC);
  assert.equal(thick.windowPass, false);
  assert.ok(thick.warnings.some((w) => w.startsWith('EXOTHERM_OVERSHOOT')));

  // Prepreg out-time Arrhenius acceleration: 32 °C ages prepreg faster than 22 °C
  const cool = evaluatePrepregOutTime({
    lotId: 'PP-101',
    freezerDaysRemaining: 30,
    exposures: [{ hours: 20, ambientTempC: 22 }, { hours: 100, ambientTempC: -18 }],
  });
  const warm = evaluatePrepregOutTime({
    lotId: 'PP-101',
    freezerDaysRemaining: 30,
    exposures: [{ hours: 20, ambientTempC: 32 }],
  });
  assert.equal(cool.equivalentHoursAt22C, 20);
  assert.ok(warm.equivalentHoursAt22C > 40);
  assert.equal(cool.disposition, 'ELIGIBLE_IN_SCENARIO');

  const expired = evaluatePrepregOutTime({
    lotId: 'PP-102',
    freezerDaysRemaining: 0,
    exposures: [{ hours: 10, ambientTempC: 22 }],
  });
  assert.equal(expired.disposition, 'QUARANTINE_HOLD');
  assert.equal(simulateCfrpCureCycle({ systemId: 'NONEXISTENT' }).status, 'HOLD');
});

test('Wave 1: soft-PLC virtual commissioning completes nominally and trips fail-safe on all injected faults', () => {
  const nominal = runSoftPlcCommissioningCycle({ fault: 'NONE', holdMinutes: 45 });
  assert.equal(nominal.status, 'SCENARIO');
  assert.equal(nominal.finalState, 'COMPLETE');
  assert.equal(nominal.activeAlarm, null);
  assert.equal(nominal.doorUnlockPermitted, true);
  assert.equal(nominal.failSafeVerified, true);
  assert.equal(nominal.actuationEnabled, false);

  for (const fault of ALLOWED_FAULT_INJECTIONS.filter((f) => f !== 'NONE')) {
    const res = runSoftPlcCommissioningCycle({ fault, injectAtMinute: 45 });
    assert.equal(res.status, 'SCENARIO', fault);
    assert.ok(res.activeAlarm !== null, `expected alarm for ${fault}`);
    assert.equal(res.heaterCutOffConfirmed, true, `expected heater cutoff for ${fault}`);
    assert.equal(res.doorUnlockPermitted, false, `door must not unlock on fault ${fault}`);
    assert.equal(res.failSafeVerified, true, `failSafeVerified for ${fault}`);
  }
  assert.equal(runSoftPlcCommissioningCycle({ fault: 'BOGUS_FAULT' }).status, 'HOLD');
});

test('Wave 2: signed VYNDI OS Factory Digital Thread snapshot enforces founder auth and preserves HOLD domains', async () => {
  const unauthHandler = createFactoryVyndiSnapshotHandler({ sessionVerifier: () => null });
  const r401 = mockRes();
  await unauthHandler({ method: 'GET', url: 'https://vaos.local/api/factory-vyndi-snapshot', headers: {} }, r401);
  assert.equal(r401.statusCode, 401);

  const nonFounderHandler = createFactoryVyndiSnapshotHandler({
    sessionVerifier: () => ({ email: 'visitor@example.com' }),
  });
  const r403 = mockRes();
  await nonFounderHandler({ method: 'GET', url: 'https://vaos.local/api/factory-vyndi-snapshot', headers: {} }, r403);
  assert.equal(r403.statusCode, 403);

  // Missing VYNDI service binding fails closed with 503 HOLD
  const founderSession = () => ({ email: 'shyamsundhar1982@gmail.com' });
  const noBinding = createFactoryVyndiSnapshotHandler({ sessionVerifier: founderSession });
  const r503 = mockRes();
  await noBinding({ method: 'GET', url: 'https://vaos.local/api/factory-vyndi-snapshot', headers: {}, env: {} }, r503);
  assert.equal(r503.statusCode, 503);

  // Partial observed domains are reported accurately without fabricating failed ones
  const partialHandler = createFactoryVyndiSnapshotHandler({
    sessionVerifier: founderSession,
    getStore: () => ({}),
    bridgeFactory: () => ({
      async execute(job) {
        if (job.actionType === 'PRODUCTION.OBSERVE_WIP' || job.actionType === 'INVENTORY.OBSERVE_STOCK') {
          return {
            readOnly: true,
            actionType:job.actionType,effectClass:'read',actionAuthorized:false,productionWriteAuthorized:false,
            sourceCompletenessVerified:false,
            sourceAuthority:job.actionType==='PRODUCTION.OBSERVE_WIP'?'getProductionJobCards':'getAuthoritativeInventory',
            sourceReceiptChecked: false,
            bodySha256: 'a'.repeat(64),
            data: [{ id: 'JOB-1' }, { id: 'JOB-2' }],
          };
        }
        const err = new Error('unavailable');
        err.code = 'DOMAIN_OFFLINE';
        throw err;
      },
    }),
  });
  const r200 = mockRes();
  await partialHandler({
    method: 'GET',
    url: 'https://vaos.local/api/factory-vyndi-snapshot?limit=10',
    headers: {},
    env: { VYNDI: { fetch: async () => ({}) } },
  }, r200);
  assert.equal(r200.statusCode, 200);
  assert.equal(r200.body.data.overallStatus, 'PARTIAL_OBSERVED');
  assert.equal(r200.body.data.observedDomains, 2);
  assert.equal(r200.body.data.productionWriteAuthorized, false);
  assert.equal(r200.body.data.observedAt, null);
  assert.equal(r200.body.data.vaosCommitSha, null);
  assert.equal(r200.body.data.vyndiCommitSha, null);
  assert.equal(r200.body.data.domains.wip.bodySha256, 'a'.repeat(64));
  assert.match(r200.body.data.domains.wip.evidenceSha256, /^[a-f0-9]{64}$/);
  assert.notEqual(r200.body.data.domains.wip.evidenceSha256, r200.body.data.domains.wip.bodySha256);
  assert.equal(r200.body.data.domains.shortages.evidenceSha256, null);

  const summary = summarizeVyndiFactorySnapshot(r200.body);
  assert.equal(summary.status, 'PARTIAL_OBSERVED');
  assert.equal(summary.observedDomains, 2);
  assert.equal(summary.domains.find((d) => d.key === 'wip').recordCount, 2);
  assert.equal(summary.domains.find((d) => d.key === 'shortages').status, 'HOLD');
});

test('factory provenance keeps source observation, retrieval and revision attribution separate', async () => {
  const revision = 'b'.repeat(40);
  let vedmRevision = revision;
  const handler = createFactoryVyndiSnapshotHandler({
    sessionVerifier: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    getStore: () => ({}),
    now: () => '2026-10-15T03:00:00Z',
    bridgeFactory: () => ({
      async execute({ actionType }) {
        const vedm = actionType === 'KNOWLEDGE.OBSERVE_VEDM_GRAPH';
        return {
          actionType, readOnly: true, effectClass: 'read', actionAuthorized: false,
          productionWriteAuthorized: false, sourceCompletenessVerified: false,
          sourceAuthority: getVyndiBridgeRoute(actionType).authority,
          bodySha256: 'a'.repeat(64),
          vyndiCommitSha: vedm ? vedmRevision : revision,
          data: { observedAt: vedm ? '2026-10-15T01:00:00Z' : '2026-10-15T02:00:00Z' },
        };
      },
    }),
  });
  const req = {
    method: 'GET', url: 'https://vaos.local/api/factory-vyndi-snapshot',
    env: { VAOS_AI_VERSION_METADATA: { tag: 'c'.repeat(40) }, VYNDI: { fetch() {} } },
  };
  const complete = mockRes();
  await handler(req, complete);
  assert.equal(complete.body.data.vaosCommitSha, 'c'.repeat(40));
  assert.equal(complete.body.data.vyndiCommitSha, revision);
  assert.equal(complete.body.data.observedAt, '2026-10-15T01:00:00.000Z');
  assert.equal(complete.body.data.checkedAt, '2026-10-15T03:00:00Z');
  vedmRevision = 'd'.repeat(40);
  const mixed = mockRes();
  await handler(req, mixed);
  assert.equal(mixed.body.data.vyndiCommitSha, null);
  assert.equal(mixed.body.data.domains.vedm.vyndiCommitSha, vedmRevision);
});

test('Wave 3: metric 1:1 floor plan, offline glTF 2.0 / GLB security validator, and workcell RULA kinematics', () => {
  const plan = projectMetricFacilityPlan(1.5);
  assert.equal(plan.status, 'SCENARIO');
  assert.equal(plan.unit, 'metres');
  assert.equal(plan.rooms.length, 17);
  assert.equal(plan.aisleClearancePass, true);
  assert.ok(plan.rooms.some((r) => r.id === 'prepreg-storage' && r.pressureRegime === 'POSITIVE_CLEANROOM_PA'));
  assert.ok(plan.rooms.some((r) => r.id === 'paint-booth' && r.pressureRegime === 'NEGATIVE_EXTRACTION_PA'));

  // Valid self-contained glTF 2.0 JSON
  const validGltf = JSON.stringify({
    asset: { version: '2.0' },
    buffers: [{ byteLength: 4, uri: 'data:application/octet-stream;base64,AAAA' }],
    meshes: [{ primitives: [] }],
    nodes: [{ mesh: 0 }],
  });
  const okGltf = validateOfflineGltfAsset(validGltf, { expectedAssetId: 'CAD-01' });
  assert.equal(okGltf.status, 'SCENARIO');
  assert.equal(okGltf.selfContainedVerified, true);

  // External HTTP URI in glTF must be rejected to prevent SSRF / tracking leaks
  const externalGltf = JSON.stringify({
    asset: { version: '2.0' },
    buffers: [{ byteLength: 12, uri: 'https://evil.example/mesh.bin' }],
    meshes: [{ primitives: [] }],
  });
  assert.equal(validateOfflineGltfAsset(externalGltf).status, 'HOLD');
  assert.equal(validateOfflineGltfAsset(externalGltf).reason, 'EXTERNAL_URI_FORBIDDEN');

  // Valid binary GLB container
  const jsonBytes = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' }, meshes: [{}] }));
  const paddedLen = Math.ceil(jsonBytes.length / 4) * 4;
  const glb = new Uint8Array(20 + paddedLen);
  glb.fill(0x20, 20);
  glb.set(jsonBytes, 20);
  const dv = new DataView(glb.buffer);
  dv.setUint32(0, 0x46546c67, true);
  dv.setUint32(4, 2, true);
  dv.setUint32(8, glb.byteLength, true);
  dv.setUint32(12, paddedLen, true);
  dv.setUint32(16, 0x4e4f534a, true);
  assert.equal(validateOfflineGltfAsset(glb, { expectedAssetId: 'M-ROAD-R3' }).status, 'SCENARIO');

  // Kinematics & RULA ergonomics
  const safeCell = evaluateWorkcellKinematicsAndErgonomics({ cellId: 'TRIM-01' });
  assert.equal(safeCell.status, 'SCENARIO');
  assert.equal(safeCell.reachFeasible, true);
  assert.equal(safeCell.collisionDetected, false);
  assert.equal(safeCell.cellSafeInScenario, true);

  const strained = evaluateWorkcellKinematicsAndErgonomics({
    cellId: 'LAY-01',
    targetPointMm: [2500, 0, 300],
    ergonomics: { trunkFlexDeg: 75, shoulderElevDeg: 110, wristTwist: true, loadKg: 14, repsPerMinute: 8 },
  });
  assert.equal(strained.reachFeasible, false);
  assert.equal(strained.rulaScore, 7);
  assert.equal(strained.rulaActionLevel, 'IMMEDIATE_ERGONOMIC_HOLD');
});

test('Wave 4: ECDSA P-256 verifiable DPP and authenticated OT gateway telemetry ingest with anti-replay', async () => {
  const dppKeys = await generatePassportSigningKeyPair();

  // Preview passport (missing release evidence) signs cleanly but never claims complianceCertified
  const preview = await issueSignedProductPassport({
    frameSerial: 'DEMO-F001',
    model: 'Road',
    workOrder: 'WO-101',
    prepregLot: 'PP-101',
    cureSummary: { finalDegreeOfCure: 0.97, finalTgC: 136.4 },
    privateKey: dppKeys.privateKey,
  });
  assert.equal(preview.status, 'SCENARIO_SIGNED_PREVIEW');
  assert.equal(preview.claims.complianceCertified, false);
  assert.equal(preview.claims.missingReleaseGates.length, REQUIRED_RELEASE_EVIDENCE_KEYS.length);

  const verifiedPreview = await verifySignedProductPassport(preview, dppKeys.publicKey);
  assert.equal(verifiedPreview.valid, true);
  assert.equal(verifiedPreview.complianceCertified, false);

  // Tampering with any claim invalidates the P-256 cryptographic proof
  const tampered = {
    ...preview,
    claims: { ...preview.claims, complianceCertified: true },
  };
  const tamperedCheck = await verifySignedProductPassport(tampered, dppKeys.publicKey);
  assert.equal(tamperedCheck.valid, false);

  // Full 7-gate evidence unlocks VERIFIED_RELEASE_PASSPORT
  const fullEvidence = Object.fromEntries(REQUIRED_RELEASE_EVIDENCE_KEYS.map((k) => [k, `REF-${k.toUpperCase()}-2026`]));
  const released = await issueSignedProductPassport({
    frameSerial: 'VYN-R001',
    model: 'Road Pro',
    workOrder: 'WO-801',
    prepregLot: 'TORAY-T800-L9',
    releaseEvidence: fullEvidence,
    privateKey: dppKeys.privateKey,
  });
  assert.equal(released.status, 'VERIFIED_DPP');
  assert.equal(released.claims.tier, 'VERIFIED_RELEASE_PASSPORT');
  assert.equal(released.claims.complianceCertified, true);
  assert.equal((await verifySignedProductPassport(released, dppKeys.publicKey)).valid, true);

  // Authenticated OT Gateway Ingest + Anti-Replay
  const gwKeys = await generatePassportSigningKeyPair();
  const fixedNow = Date.parse('2026-11-28T18:00:00.000Z');
  const gateways = new Map([
    ['OT-GW-01', { publicKey: gwKeys.publicKey, allowedDevices: new Set(['CURE-01', 'ENV-01']) }],
  ]);
  const ingest = createFactoryTelemetryIngestHandler({
    sessionVerifier: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    gatewayPublicKeys: gateways,
    now: () => fixedNow,
  });

  const packetObj = {
    schemaVersion: 'VAOS_FACTORY_DEVICE_V1',
    deviceId: 'CURE-01',
    origin: 'LIVE',
    observedAt: new Date(fixedNow - 5000).toISOString(),
    sequence: 1,
    unitSystem: 'SI',
    readings: { temperatureC: 127.8, pressureBar: 5.5, cycleSeconds: 1800 },
  };
  const rawPacket = JSON.stringify(packetObj);
  const sig = toHex(await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    gwKeys.privateKey,
    new TextEncoder().encode(rawPacket),
  ));

  const okRes = mockRes();
  await ingest({
    method: 'POST',
    headers: { 'x-vaos-gateway-id': 'OT-GW-01', 'x-vaos-gateway-signature': sig },
    body: rawPacket,
  }, okRes);
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.data.status, 'OBSERVED');
  assert.equal(okRes.body.data.actuationEnabled, false);

  // Replaying the exact same signed packet (sequence=1) must fail closed with 422 REPLAY_OR_SEQUENCE
  const replayRes = mockRes();
  await ingest({
    method: 'POST',
    headers: { 'x-vaos-gateway-id': 'OT-GW-01', 'x-vaos-gateway-signature': sig },
    body: rawPacket,
  }, replayRes);
  assert.equal(replayRes.statusCode, 422);

  // Historian GET snapshot now reflects 1 observed device
  const getRes = mockRes();
  await ingest({ method: 'GET', headers: {} }, getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.body.data.observedDevices, 1);
});

test('Factory Command V5 HTML, workbench, and Worker expose Waves 1-4 controls', async () => {
  const [html, wb, worker] = await Promise.all([
    readFile(new URL('./factory-command-v5.html', import.meta.url), 'utf8'),
    readFile(new URL('./factory-command-v5-workbench.mjs', import.meta.url), 'utf8'),
    readFile(new URL('./cloudflare-worker.mjs', import.meta.url), 'utf8'),
  ]);
  for (const id of [
    'command-des-form', 'command-cure-physics-form', 'command-outtime-form',
    'command-softplc-form', 'command-kinematics-form', 'command-gltf-file',
    'command-vyndi-snapshot-btn', 'command-signed-dpp-btn',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `missing ${id}`);
  }
  assert.match(wb, /simulateStochasticFactoryDes\(/);
  assert.match(wb, /simulateCfrpCureCycle\(/);
  assert.match(wb, /runSoftPlcCommissioningCycle\(/);
  assert.match(wb, /issueSignedProductPassport\(/);
  assert.match(worker, /'\/api\/factory-vyndi-snapshot':\s*factoryVyndiSnapshot/);
  assert.match(worker, /'\/api\/factory-telemetry-ingest':\s*factoryTelemetryIngest/);
});

test('FT1: workcell rejects invalid keepout and detects obstruction between joint samples', () => {
  const input = { jointAnglesDeg: [0,0,0], targetPointMm: [800,0,250] };
  const collision = evaluateWorkcellKinematicsAndErgonomics({
    ...input, keepoutBoxMm: { min: [90,-5,245], max: [110,5,255] },
  });
  assert.equal(collision.status, 'SCENARIO');
  assert.equal(collision.collisionDetected, true);
  assert.equal(collision.cellSafeInScenario, false);
  assert.equal(collision.actuationEnabled, false);
  const invalid = evaluateWorkcellKinematicsAndErgonomics({
    ...input, keepoutBoxMm: { min: [110,-5,245], max: [90,5,255] },
  });
  assert.equal(invalid.status, 'HOLD');
  assert.equal(invalid.reason, 'INVALID_KEEPOUT_GEOMETRY');
  assert.equal(invalid.actuationEnabled, false);
});

test('P1A6 factory thread refuses substituted selector, authority or scenario mode',async()=>{
 const {queryVerifiedFactoryThread}=await import('./factory-twin-vyndi-thread.mjs');
 const frame={serial:'FRAME-1',lotId:'LOT-1',stage:'quality',sourceMode:'VERIFIED_LIVE',physicalFactoryVerified:true,sourceReceipt:'fixture-receipt'};
 const data={schemaVersion:1,sourceMode:'VERIFIED_LIVE',authority:'VYNDI_OS',productionWriteAuthorized:false,truncated:false,frames:[frame]};
 const read=async (value,mode='VERIFIED_LIVE')=>queryVerifiedFactoryThread({id:'FRAME-1',mode,fetcher:async()=>Response.json({data:value})});
 assert.equal((await read(data)).status,'OBSERVED');
 for(const bad of [{...data,authority:'VAOS_SCENARIO'},{...data,frames:[{...frame,serial:'OTHER'}]},{...data,frames:[]},{...data,productionWriteAuthorized:true},{...data,sourceMode:'SCENARIO'}]){
  const result=await read(bad);assert.equal(result.status,'HOLD');assert.equal(result.frames.length,0);
 }
 assert.equal((await read(data,'BOGUS')).status,'HOLD');
});
test('P1A6 factory snapshot cannot promote unknown domain or authority',()=>{
 const data={schemaVersion:'VAOS_FACTORY_VYNDI_SNAPSHOT_V1',readOnly:true,physicalPlcTelemetryVerified:false,productionWriteAuthorized:false,domains:{bogus:{status:'OBSERVED',recordCount:1}}};
 assert.equal(summarizeVyndiFactorySnapshot(data).status,'HOLD');
});
