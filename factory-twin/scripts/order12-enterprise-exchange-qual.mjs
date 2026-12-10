/**
 * Order 12 — enterprise exchange qualification (local signed loopback).
 *
 * Exercises the REAL VAOS exchange path without any external credential:
 *   buildWorkforceAnalytics  (VAOS / AI Workforce evidence)
 *     -> collectAgentExchange / buildExchangeReport  (reconciliation)
 *     -> createVyndiReadBridgeClient                 (signed VYNDI read bridge)
 *       -> ECDSA-P256 signed loopback emulating VYNDI OS /api/vaos/bridge
 *
 * The loopback server verifies the canonical signature input, body digest,
 * timestamp freshness and nonce replay, so an unsigned or tampered request can
 * never be admitted. It is labelled LOCAL_SIGNED_LOOPBACK, not live VYNDI OS.
 *
 * Proves: provenance per system, acknowledgement honesty, retry semantics,
 * idempotent archival, and cross-system reconciliation (VAOS, Jarvis, Academy,
 * AI Workforce, VYNDI OS).
 */
import { createServer } from 'node:http';
import { createHash, generateKeyPairSync, sign as cryptoSign, verify as cryptoVerify, randomUUID } from 'node:crypto';
import { createVyndiReadBridgeClient, VYNDI_BRIDGE_KEY_ID } from '../../platform/execution/vyndi-read-bridge-client.mjs';
import { collectAgentExchange, runScheduledAgentExchange } from '../../platform/execution/jarvis-agent-exchange.mjs';
import { buildWorkforceAnalytics } from '../../intelligence/workforce-analytics.mjs';
import { AGENT_EXCHANGE_TRIGGER } from '../../intelligence/agent-intelligence-exchange.mjs';
import { VYNDI_OPERATIONAL_AGENT_IDS, VAOS_WORKFORCE_AGENT_IDS } from '../../platform/runtime/vaos-eight-operating-model.mjs';
import { getVyndiBridgeRoute } from '../../packages/contracts/vyndi-write-bridge.mjs';

let failures = 0;
const check = (label, ok, extra = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' ' + extra : ''}`);
};
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

// ------------------------------------------------------------------ key material
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const publicJwk = publicKey.export({ format: 'jwk' });
const signer = {
  async signVyndiBridgeRequest({ keyId, canonical }) {
    if (keyId !== VYNDI_BRIDGE_KEY_ID) return null;
    return { keyId, signature: cryptoSign('sha256', Buffer.from(canonical), privateKey).toString('base64') };
  },
};

const route = getVyndiBridgeRoute('ORCHESTRATOR.OBSERVE_ENTERPRISE_BI');

// ------------------------------------------------------------------ loopback
// mode controls server behaviour for reconciliation/retry drills.
const serverState = { mode: 'ok', failOnce: false, seenNonces: new Set(), captured: [], requests: 0 };

function enterpriseBiData(from, to) {
  return {
    schemaVersion: 'VYNDI_ENTERPRISE_BI_V1',
    readOnly: true,
    scope: 'all',
    period: { from, to },
    departments: VYNDI_OPERATIONAL_AGENT_IDS.map((employeeId) => ({
      employeeId,
      status: 'ACTIVE',
      sourceStatus: 'RECORDED',
      work: { total: 0, blocked: 0, failed: 0 },
    })),
  };
}

const server = createServer((req, res) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    const respond = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'POST' || req.url !== '/api/vaos/bridge') {
      return respond(404, { error: 'not_found' });
    }
    serverState.requests += 1;
    const body = Buffer.concat(chunks).toString('utf8');
    const header = (name) => String(req.headers[name] || '');
    const timestamp = header('x-vaos-timestamp');
    const nonce = header('x-vaos-nonce');
    const bodySha256 = header('x-vaos-body-sha256');
    const signature = header('x-vaos-signature');
    const keyId = header('x-vaos-key-id');

    if (keyId !== VYNDI_BRIDGE_KEY_ID) return respond(401, { error: 'unknown_key' });
    if (!/^\d{10,16}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp)) > 120000) {
      return respond(401, { error: 'stale_timestamp' });
    }
    if (!nonce || !/^[a-f0-9]{16,64}$/.test(nonce)) return respond(401, { error: 'bad_nonce' });
    if (bodySha256 !== sha256(body)) return respond(401, { error: 'body_digest_mismatch' });
    const canonical = `${timestamp}\n${nonce}\n${bodySha256}`;
    let verified = false;
    try {
      verified = cryptoVerify('sha256', Buffer.from(canonical), publicKey,
        Buffer.from(signature, 'base64'));
    } catch { verified = false; }
    if (!verified) return respond(401, { error: 'bad_signature' });

    if (serverState.seenNonces.has(nonce)) return respond(409, { error: 'nonce_replayed' });

    let parsed;
    try { parsed = JSON.parse(body); } catch { return respond(400, { error: 'bad_body' }); }
    if (parsed.protocolVersion !== 'vaos-vyndi-bridge.v2'
      || parsed.serviceIdentity !== 'vaos'
      || parsed.audience !== 'vyndi-os'
      || parsed.method !== 'POST'
      || parsed.path !== '/api/vaos/bridge'
      || parsed.purpose !== 'read-observe') {
      return respond(400, { error: 'protocol_mismatch' });
    }
    if (parsed.actionType !== 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI') {
      return respond(403, { error: 'route_not_commissioned' });
    }

    if (serverState.mode === 'fail-once' && serverState.failOnce === false) {
      serverState.failOnce = true;
      return respond(503, { error: 'temporarily_unavailable' });
    }

    serverState.seenNonces.add(nonce);
    serverState.captured.push({ headers: { ...req.headers }, body });

    const from = serverState.mode === 'wrong-period' ? '2000-01-01' : parsed.input.from;
    const to = serverState.mode === 'wrong-period' ? '2000-01-01' : parsed.input.to;
    const sourceAuthority = serverState.mode === 'wrong-authority'
      ? 'uncommissioned-source' : route.authority;

    return respond(200, {
      ok: true,
      readOnly: true,
      protocolVersion: 'vaos-vyndi-bridge.v2',
      nonce,
      bodySha256,
      effectClass: 'read',
      actionType: parsed.actionType,
      sourceAuthority,
      acknowledgementId: `vyndi-ack-${sha256(nonce).slice(0, 16)}`,
      data: enterpriseBiData(from, to),
    });
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const binding = { fetch: (url, init) => fetch(`http://127.0.0.1:${server.address().port}/api/vaos/bridge`, init) };
const client = createVyndiReadBridgeClient({ signer, serviceBinding: binding });

// -------------------------------------------------------------- VAOS evidence
const observedAt = new Date().toISOString();
const workforceRaw = {
  schemaVersion: 'VAOS_WORKFORCE_OVERVIEW_V1',
  readOnly: true,
  observedAt,
  employees: VAOS_WORKFORCE_AGENT_IDS.map((id) => ({
    id,
    name: id,
    workItems: [],
    work: { planned: 0, ready: 0, inProgress: 0, completed: 0, blocked: 0, failed: 0, cancelled: 0, total: 0 },
    lifecycle: 'ACTIVE',
    qualificationLevel: 2,
  })),
};
const vaosAnalytics = buildWorkforceAnalytics(workforceRaw);
check('VAOS workforce analytics are source-recorded for all 16 slots',
  vaosAnalytics.employees.every((e) => e.sourceStatus === 'RECORDED'),
  `coverage=${vaosAnalytics.dataCoverage}`);

const period = { kind: 'daily', from: '2026-12-08', to: '2026-12-08', date: '2026-12-09' };
const readVyndi = async () => {
  const response = await client.execute({
    id: randomUUID(), intentId: randomUUID(),
    actionType: 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI',
    payload: { missionId: 'order12:exchange', from: period.from, to: period.to, employeeId: 'all', limit: 30, offset: 0 },
  });
  return response.data;
};

try {
  // ------------------------------------------------------------ direct observe
  try {
    const probe = await readVyndi();
    console.log(`INFO direct vyndi ${probe?.schemaVersion} period=${probe?.period?.from}..${probe?.period?.to} departments=${probe?.departments?.length}`);
  } catch (error) {
    console.log(`INFO direct vyndi rejected: ${String(error.message)} status=${error.upstreamHttpStatus ?? '-'}`);
  }
  const live = await collectAgentExchange({
    env: {}, period, observedAt, live: true,
    readVaos: async () => vaosAnalytics,
    readVyndi,
  });
  check('exchange report schema is V1 and read-only', live.schemaVersion === 'VAOS_AGENT_EXCHANGE_V1'
    && live.readOnly === true && live.productionWriteAuthorized === false);
  check('VAOS source reconciles as OBSERVED', live.sources.vaos.status === 'OBSERVED'
    && live.sources.vaos.authority === 'GOVERNED_POSTGRES_WORK_PACKAGES');
  check('VYNDI OS source reconciles as OBSERVED over the signed bridge',
    live.sources.vyndi.status === 'OBSERVED' && live.sources.vyndi.authority === 'SIGNED_VYNDI_READ_BRIDGE');
  check('all 8 VYNDI operational agents observed, none invented',
    live.agents.filter((a) => a.system === 'VYNDI OS').every((a) => a.status === 'OBSERVED'
      && a.provenance === 'SIGNED_ENTERPRISE_BI_OBSERVATION'),
    `observed=${live.summary.observedAgents}/${live.summary.registeredSlots}`);
  check('all 8 original VAOS agents observed with workforce provenance',
    live.agents.filter((a) => a.system === 'VAOS').every((a) => a.status === 'OBSERVED'
      && a.provenance === 'LIVE_WORKFORCE_OBSERVATION'
      && a.sourceAuthority === 'VAOS_WORKFORCE_OVERVIEW_V1'));
  check('no exchange agent is claimed as agent-authored',
    live.agents.every((a) => a.agentAuthored === false));
  check('Jarvis acknowledgement is honestly NOT_OBSERVED',
    live.jarvis.acknowledgement === 'NOT_OBSERVED'
    && live.agents.every((a) => a.acknowledged === false && a.jarvisReceipt === 'PRESENTED_FOR_REVIEW'));
  check('semantic memory and learning promotion stay closed',
    live.jarvis.semanticMemoryUpdated === false
    && live.jarvis.memoryCandidatesPromoted === 0
    && live.jarvis.cognitiveImprovementVerified === false
    && live.summary.verifiedLearningImprovements === 0);
  check('Academy / AI Workforce handoff evidence reports absence instead of inventing reports',
    live.workforceHandoffEvidence.status === 'REPORT_SOURCE_UNAVAILABLE'
    && live.workforceHandoffEvidence.independentSignatureVerified === false
    && live.workforceHandoffEvidence.semanticMemoryUpdated === false);

  // ------------------------------------------------------- reconciliation hold
  serverState.mode = 'wrong-period';
  const mismatched = await collectAgentExchange({
    env: {}, period, observedAt, live: true,
    readVaos: async () => vaosAnalytics,
    readVyndi,
  });
  check('period-mismatched VYNDI payload reconciles to HOLD, not OBSERVED',
    mismatched.sources.vyndi.status === 'HOLD'
    && mismatched.agents.filter((a) => a.system === 'VYNDI OS').every((a) => a.status === 'HOLD'),
    `heldAgents=${mismatched.summary.heldAgents}`);

  serverState.mode = 'wrong-authority';
  let authorityRejected = false;
  try { await readVyndi(); } catch (error) { authorityRejected = /VYNDI_BRIDGE_AUTHORITY_MISMATCH/.test(String(error.message)); }
  check('authority-mismatched VYNDI response is rejected by the bridge', authorityRejected);

  serverState.mode = 'fail-once';
  serverState.failOnce = false;
  let retryable = null;
  try { await readVyndi(); }
  catch (error) { retryable = { code: error.code, retryable: error.retryable, status: error.upstreamHttpStatus }; }
  check('a transient 503 fails closed but is marked retryable',
    retryable?.code === 'VYNDI_BRIDGE_READ_FAILED' && retryable.retryable === true && retryable.status === 503);
  const retried = await readVyndi();
  check('the retry succeeds after the transient failure', retried?.schemaVersion === 'VYNDI_ENTERPRISE_BI_V1');
  serverState.mode = 'ok';

  // ------------------------------------------------------------- replay guard
  const captured = serverState.captured.at(-1);
  const replay = await fetch(`http://127.0.0.1:${server.address().port}/api/vaos/bridge`, {
    method: 'POST',
    headers: { ...captured.headers, 'content-length': String(Buffer.byteLength(captured.body)) },
    body: captured.body,
  });
  check('a replayed signed request is rejected as an idempotency conflict',
    replay.status === 409, `status=${replay.status}`);

  // ------------------------------------------------------- scheduled archive
  const objects = new Map();
  const bucket = {
    async get(key) {
      if (!objects.has(key)) return null;
      const value = objects.get(key);
      return { text: async () => value };
    },
    async put(key, value) { objects.set(key, value); },
  };
  const scheduled = await runScheduledAgentExchange({
    env: { VAOS_ARTIFACTS: bucket },
    cron: AGENT_EXCHANGE_TRIGGER,
    scheduledTime: '2026-12-09T02:35:00Z',
    readVaos: async () => vaosAnalytics,
    readVyndi,
  });
  check('scheduled exchange archives an OBSERVED report', scheduled.status === 'OBSERVED'
    && scheduled.agentAuthored === false && scheduled.productionWriteAuthorized === false
    && scheduled.sourceStatus.vaos === 'OBSERVED' && scheduled.sourceStatus.vyndi === 'OBSERVED',
    JSON.stringify(scheduled.sourceStatus));
  const archivedKey = 'runtime/jarvis-exchange/v1/latest/daily.json';
  const archived = JSON.parse(objects.get(archivedKey));
  check('archive carries history and latest pointers with read-only provenance',
    objects.has('runtime/jarvis-exchange/v1/daily/2026-12-09.json')
    && archived.schemaVersion === 'VAOS_AGENT_EXCHANGE_V1'
    && archived.readOnly === true
    && archived.agents.every((a) => a.jarvisReceipt === 'ARCHIVED_FOR_REVIEW' && a.acknowledged === false));
  const duplicate = await runScheduledAgentExchange({
    env: { VAOS_ARTIFACTS: bucket },
    cron: AGENT_EXCHANGE_TRIGGER,
    scheduledTime: '2026-12-09T02:35:00Z',
    readVaos: async () => { throw new Error('MUST_NOT_REREAD'); },
    readVyndi: async () => { throw new Error('MUST_NOT_REREAD'); },
  });
  check('re-running the same scheduled period is idempotent (ALREADY_ARCHIVED)',
    duplicate.status === 'ALREADY_ARCHIVED' && duplicate.sourceStatus === 'PREVIOUSLY_RECORDED');

  // ------------------------------------------------------------ route denial
  let uncommissioned = false;
  try {
    await client.execute({ id: 'x', intentId: 'y', actionType: 'FINANCE.APPROVE_PAYMENT', payload: {} });
  } catch (error) { uncommissioned = /VYNDI_READ_ROUTE_NOT_COMMISSIONED/.test(String(error.message)); }
  check('an uncommissioned route never reaches the transport', uncommissioned);

  console.log(failures === 0 ? 'ENTERPRISE_BRIDGE_FUNCTIONAL_PASS' : `ENTERPRISE_BRIDGE_FUNCTIONAL_FAIL:${failures}`);
} finally {
  await new Promise((resolve) => server.close(resolve));
}
if (failures !== 0) process.exitCode = 1;
