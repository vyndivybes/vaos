/**
 * Order 12 — factory digital-thread functional qualification.
 *
 * End-to-end over the REAL read path:
 *   VAOS API contract (parse/validate)
 *     -> real HTTP edge-function contract (/functions/v1/vaos-control)
 *       -> native PostgreSQL 17 RPC (vaos_factory_digital_thread_read)
 *         with a scoped, hash-only, read-only dev credential.
 *
 * Then composes the manufacturing digital thread with the REAL scenario engine:
 *   ENGINEERING/PLANNED (scenario BOM + opening inventory)
 *   -> MO/DES (deterministic simulated release)
 *   -> QUALITY (pass / rework / reject / destructive sample)
 *   -> GENEALOGY (finished serial -> component serials)
 *   -> DISPATCH (saleable / sampled / scrapped)
 *   -> BI (simulated-only; no actual production claim).
 *
 * Strict separation is asserted: SCENARIO reads are labelled simulated and never
 * physical; VERIFIED_LIVE returns no frames instead of falling back to scenario;
 * a live claim without a signed gateway receipt is refused.
 *
 * Prerequisite: the Order-12 security run has replayed the schema and applied the
 * read-RPC adoption migration to the scratch database (default vaos_qual).
 */
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { parseFactoryThreadQuery, isFactoryThreadRead } from '../../packages/contracts/factory-digital-thread.mjs';
import { buildTraceabilityPassportView } from '../../apps/web/lib/factory-twin-next.mjs';
import { buildEnhancedScenarioParams } from '../../apps/web/factory-twin-enhanced-scenario.mjs';
import engine from '../../apps/web/factory-twin-enhanced-des.mjs';
import { runManufacturingWorkflow } from '../../apps/web/factory-command-v5-workbench.mjs';

const PSQL = process.env.PG17_PSQL || 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const HOST = process.env.PG17_HOST || '127.0.0.1';
const PORT = process.env.PG17_PORT || '55432';
const USER = process.env.PG17_USER || 'postgres';
const DB = process.env.PG17_DB || 'vaos_qual';

let failures = 0;
const check = (label, ok, extra = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' ' + extra : ''}`);
};
const digest = (value) => createHash('sha256').update(value).digest('hex');
const literal = (value) => `'${String(value).replace(/'/g, "''")}'`;
function psql(sql) {
  return execFileSync(PSQL, ['-w', '-h', HOST, '-p', PORT, '-U', USER, '-d', DB, '-v', 'ON_ERROR_STOP=1', '-tA'],
    { input: sql, encoding: 'utf8', env: { ...process.env, PGCLIENTENCODING: 'UTF8' } }).trim();
}

const adopted = psql(`select exists (
  select 1 from pg_proc p where p.pronamespace='public'::regnamespace
  and p.proname='vaos_factory_digital_thread_read'
  and pg_get_functiondef(p.oid) like '%assert_server_key_or_dev_readonly%')`);
check('digital-thread RPC is dev-credential gated', adopted === 't');
if (adopted !== 't') {
  console.log('DIGITAL_THREAD_BLOCKED_SCHEMA');
  process.exit(1);
}

// ---------------------------------------------------------------- credentials
const DEV = randomBytes(32).toString('hex');
psql(`
  insert into vaos_private.dev_credentials
    (credential_id, key_hash, tenant_id, environment, allowed_operations, enabled, expires_at)
  values ('order12-digital-thread', ${literal(digest(DEV))}, 'vayu-shastr', 'local-dev',
    '{factoryDigitalThreadRead,snapshot}', true, clock_timestamp() + interval '30 minutes')
  on conflict (credential_id) do update set key_hash = excluded.key_hash, enabled = true,
    revoked_at = null, expires_at = excluded.expires_at;
`);

// ------------------------------------------------- local edge emulation (RPC)
function rpc(functionName, params) {
  const args = Object.entries(params)
    .filter(([name]) => /^p_[a-z0-9_]+$/i.test(name))
    .map(([name, value]) => `${name} => ${literal(value)}`)
    .join(', ');
  try {
    // psql returns the JSONB as text; parse it so the transport serialises exactly once.
    return { ok: true, body: JSON.parse(psql(`select public.${functionName}(${args});`)) };
  } catch (error) {
    return { ok: false, message: String(error.stderr || error.message) };
  }
}

const server = createServer((req, res) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    const respond = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    const url = new URL(req.url, 'http://127.0.0.1');
    if (req.method !== 'POST') return respond(405, { error: { code: 'METHOD_NOT_ALLOWED' } });

    if (url.pathname === '/functions/v1/vaos-control') {
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
      catch { return respond(400, { error: { code: 'INVALID_JSON' } }); }
      const key = req.headers['x-vaos-server-key'] || '';
      if (body?.operation === 'factoryDigitalThreadRead') {
        const result = rpc('vaos_factory_digital_thread_read', {
          p_server_key: key, p_mode: body.payload?.mode, p_kind: body.payload?.kind, p_id: body.payload?.id,
        });
        if (!result.ok) {
          const invalidSelector = /INVALID_FACTORY_THREAD_SELECTOR/.test(result.message);
          const unauthorized = /VAOS_SERVER_KEY_INVALID/.test(result.message);
          return respond(invalidSelector ? 422 : unauthorized ? 401 : 503,
            { error: { code: invalidSelector ? 'INVALID_SELECTOR' : unauthorized ? 'UNAUTHENTICATED' : 'FACTORY_THREAD_UNAVAILABLE' } });
        }
        return respond(200, result.body);
      }
      return respond(422, { error: { code: 'INVALID_OPERATION' } });
    }

    const rpcMatch = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z0-9_]+)$/);
    if (rpcMatch) {
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
      catch { return respond(400, { error: { code: 'INVALID_JSON' } }); }
      const result = rpc(rpcMatch[1], body && typeof body === 'object' ? body : {});
      if (!result.ok) {
        return respond(/VAOS_SERVER_KEY_INVALID/.test(result.message) ? 401 : 503,
          { error: { code: /VAOS_SERVER_KEY_INVALID/.test(result.message) ? 'UNAUTHENTICATED' : 'RPC_FAILED' } });
      }
      return respond(200, result.body);
    }
    respond(404, { error: { code: 'NOT_FOUND' } });
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const readThread = async (query) => {
  const selector = parseFactoryThreadQuery(new URLSearchParams(query));
  if (!selector) return { status: 422, data: null, selector: null };
  const response = await fetch(`${base}/functions/v1/vaos-control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-vaos-server-key': DEV },
    body: JSON.stringify({ operation: 'factoryDigitalThreadRead', payload: selector }),
  });
  return { status: response.status, data: await response.json().catch(() => null), selector };
};

try {
  // ----------------------------------------------------------- scenario reads
  for (const [query, expectedCount] of [['serial=DEMO-F001', 1], ['lot=PP-101', 2], ['batch=CURE-DEMO-01', 2]]) {
    const read = await readThread(query);
    const valid = read.data && isFactoryThreadRead(read.data, read.selector);
    check(`${query} is served from the digital thread`, read.status === 200 && valid === true,
      `frames=${read.data?.frames?.length ?? 'n/a'}`);
    check(`${query} returns ${expectedCount} SCENARIO frames with simulated provenance`,
      read.data?.frames?.length === expectedCount
      && read.data.frames.every((f) => f.sourceMode === 'SCENARIO'
        && f.physicalFactoryVerified === false
        && (f.sourceReceipt === null || f.sourceReceipt === '')),
      `authority=${read.data?.authority} productionWriteAuthorized=${read.data?.productionWriteAuthorized}`);
    check(`${query} is explicitly non-actuating`,
      read.data?.authority === 'VAOS_SCENARIO'
      && read.data?.productionWriteAuthorized === false
      && read.data?.truncated === false);
  }

  // -------------------------------------------------------- strict separation
  const live = await readThread('serial=DEMO-F001&mode=VERIFIED_LIVE');
  check('VERIFIED_LIVE never falls back to scenario rows',
    live.status === 200 && live.data?.sourceMode === 'VERIFIED_LIVE'
    && live.data?.authority === 'VYNDI_OS' && live.data?.frames?.length === 0,
    `frames=${live.data?.frames?.length}`);
  const forgedLive = {
    schemaVersion: 1, sourceMode: 'VERIFIED_LIVE', authority: 'VYNDI_OS',
    productionWriteAuthorized: false, truncated: false,
    frames: [{
      serial: 'DEMO-F001', lotId: 'PP-101', stage: 'curing',
      sourceMode: 'VERIFIED_LIVE', physicalFactoryVerified: true, sourceReceipt: '',
    }],
  };
  check('a live claim without a signed gateway receipt is refused by the contract',
    isFactoryThreadRead(forgedLive, { mode: 'VERIFIED_LIVE', kind: 'serial', id: 'DEMO-F001' }) === false);
  const simulatedAsLive = { ...forgedLive, frames: live.data.frames };
  check('an empty live projection is still structurally valid and honest',
    isFactoryThreadRead(simulatedAsLive, { mode: 'VERIFIED_LIVE', kind: 'serial', id: 'DEMO-F001' }) === true);

  // ------------------------------------------------------------ selector guard
  check('two selectors are rejected before transport',
    parseFactoryThreadQuery(new URLSearchParams('serial=A&lot=B')) === null);
  check('a malformed serial is rejected before transport',
    parseFactoryThreadQuery(new URLSearchParams('serial=bad!id')) === null);
  const invalid = await readThread('serial=bad!id');
  check('the API surfaces a 422 for an invalid selector', invalid.status === 422);

  // ------------------------------------------------------------ mutation gate
  const mutation = await fetch(`${base}/rest/v1/rpc/vaos_decide_approval`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ p_server_key: DEV, p_approval_id: '00000000-0000-0000-0000-000000000000', p_decision: 'APPROVE', p_decided_by: 'order12' }),
  });
  check('the read-only dev credential cannot authorize a mutation', mutation.status === 401);

  // -------------------------------------------- composed digital-thread chain
  const scenario = 'NOMINAL_300_CONSTRAINED';
  const params = buildEnhancedScenarioParams(scenario);
  const planned = {
    scenario,
    engineeringBom: params.scenarioBom,
    openingInventory: params.openingInventory,
    dailyRelease: params.dailyRelease,
    productVariants: params.productVariants,
    dataLayer: 'PLANNED',
  };
  check('planned engineering/BOM and inventory inputs are present and labelled PLANNED',
    planned.engineeringBom && planned.openingInventory
    && Object.values(planned.engineeringBom).every((n) => Number.isInteger(n) && n > 0)
    && Object.values(planned.openingInventory).every((n) => Number.isInteger(n) && n > 0)
    && planned.dataLayer === 'PLANNED');

  const workflow = runManufacturingWorkflow(scenario);
  const des = engine.runEventDrivenSimulation({ ...params, recordEvents: true });
  check('MO/DES simulation is labelled SCENARIO_ONLY and deterministic',
    workflow.status === 'SCENARIO_ONLY' && des.assumptions.provenance === 'SCENARIO'
    && JSON.stringify(runManufacturingWorkflow(scenario)) === JSON.stringify(workflow)
    && JSON.stringify(engine.runEventDrivenSimulation({ ...params, recordEvents: true })) === JSON.stringify(des));
  check('simulation conserves material and consumes planned inventory only',
    workflow.conserved === true && des.conserved === true
    && Object.entries(des.remainingInventory).every(([kit, n]) => n >= 0 && n <= planned.openingInventory[kit]));
  check('quality outcomes and genealogy are internally consistent',
    workflow.dispatch.completed === workflow.dispatch.saleable + workflow.dispatch.sampled + workflow.dispatch.scrapped
    && workflow.dispatch.saleable === des.completedSaleableBicycles
    && des.finishedGenealogy.length === des.completedSaleableBicycles
    && des.finishedGenealogy.every((g) => Array.isArray(g.components) && g.components.length > 0)
    && workflow.example.serial === des.finishedGenealogy[0]?.serial
    && workflow.example.frameVariant === workflow.example.forkVariant);
  check('dispatch and BI figures are simulated-only, never actual production',
    workflow.dispatch.saleable === des.completedSaleableBicycles
    && live.data.frames.length === 0
    && workflow.status === 'SCENARIO_ONLY');

  const passportSim = buildTraceabilityPassportView({
    lotId: 'PP-101', serialId: workflow.example.serial, bomRevision: 'VEDM-PROPOSED',
    ncrIds: [], dataLayer: 'SIMULATED',
  });
  check('traceability passport labels simulated material and denies actuation',
    passportSim.dataLayer === 'SIMULATED' && passportSim.status === 'LAYER_LABELED'
    && passportSim.liveVerified === false && passportSim.physicalActuationEnabled === false
    && passportSim.actionAuthorized === false);
  const passportLive = buildTraceabilityPassportView({
    lotId: 'PP-101', serialId: 'LIVE-FRAME-001', bomRevision: 'VEDM-PROPOSED',
    ncrIds: [], dataLayer: 'LIVE_OT', signedGatewayVerified: false,
  });
  check('an unsigned live passport is held instead of promoted',
    passportLive.status === 'HOLD_UNVERIFIED_OT_GATEWAY' && passportLive.liveVerified === false);
  const passportNcr = buildTraceabilityPassportView({
    lotId: 'PP-101', serialId: 'NCR-FRAME-001', bomRevision: 'VEDM-PROPOSED',
    ncrIds: ['NCR-001'], capaIds: ['CAPA-001'], dataLayer: 'HISTORICAL',
  });
  check('quality nonconformance/capa links propagate to the passport',
    passportNcr.quarantineRecommended === true
    && passportNcr.ncrIds.includes('NCR-001') && passportNcr.capaIds.includes('CAPA-001'));

  console.log(failures === 0 ? 'DIGITAL_THREAD_FUNCTIONAL_PASS' : `DIGITAL_THREAD_FUNCTIONAL_FAIL:${failures}`);
} finally {
  try { psql(`delete from vaos_private.dev_credentials where credential_id = 'order12-digital-thread';`); } catch { /* best effort */ }
  await new Promise((resolve) => server.close(resolve));
}
if (failures !== 0) process.exitCode = 1;
