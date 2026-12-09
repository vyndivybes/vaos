/**
 * Order 12 â€” control-plane transport qualification (local, real PostgreSQL).
 *
 * Proves the authenticated read path without the production secret:
 *   real VAOS store + workspace model
 *     -> real HTTP edge-function contract (/functions/v1/vaos-control)
 *       -> PostgREST-contract RPC (/rest/v1/rpc/*)
 *         -> native PostgreSQL 17 with the reviewed dev credential.
 *
 * A scoped, expiring, read-only dev credential is provisioned through the
 * reviewed helper path (hash-only). No primary secret is retrieved or used.
 * The synthetic projection rows exist only in the scratch database and are
 * labelled SYNTHETIC; they are never presented as production agents.
 *
 * Prerequisite: the Order-12 security qualification has replayed the schema and
 * applied the adoption migration to the scratch database (default vaos_qual).
 */
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { createSupabaseControlStore } from '../../platform/persistence/supabase-store.mjs';
import { createDurableControlService } from '../../platform/services/durable-control-service.mjs';
import { buildWorkspaceModel } from '../../apps/web/lib/workspace-model.mjs';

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
function psql(sql) {
  return execFileSync(PSQL, ['-w', '-h', HOST, '-p', PORT, '-U', USER, '-d', DB, '-v', 'ON_ERROR_STOP=1', '-tA'],
    { input: sql, encoding: 'utf8', env: { ...process.env, PGCLIENTENCODING: 'UTF8' } }).trim();
}
const literal = (value) => `'${String(value).replace(/'/g, "''")}'`;

// ---------------------------------------------------------------- preflight
const schema = psql(`select to_regclass('vaos_private.dev_credentials') is not null`);
const adopted = psql(`select exists (
  select 1 from pg_proc p where p.pronamespace='public'::regnamespace
  and p.proname='vaos_control_snapshot_core'
  and pg_get_functiondef(p.oid) like '%assert_server_key_or_dev_readonly%')`);
check('scratch schema present', schema === 't');
check('read-RPC adoption present', adopted === 't');
if (schema !== 't' || adopted !== 't') {
  console.log('CONTROL_PLANE_TRANSPORT_BLOCKED_SCHEMA');
  process.exit(1);
}

// ---------------------------------------------------------- deterministic seed
psql(`
  insert into vaos_private.responsibility_contracts (id, role, mission)
  values
    ('synthetic-contract-a', 'production', 'Transport qualification only'),
    ('synthetic-contract-b', 'qa', 'Transport qualification only')
  on conflict (id) do nothing;
  insert into vaos_private.digital_employees
    (id, name, role, department, mission, responsibility_contract_id, owner, supervisor, status, qualification_level, autonomy_level, version)
  values
    ('synthetic-projection-a', 'Qualification Projection A (SYNTHETIC)', 'production', 'industrial_engineering_production',
     'Transport qualification only', 'synthetic-contract-a', 'founder', 'orchestrator', 'ACTIVE', 3, 2, 'order12-qual'),
    ('synthetic-projection-b', 'Qualification Projection B (SYNTHETIC)', 'qa', 'quality_assurance_capa',
     'Transport qualification only', 'synthetic-contract-b', 'founder', 'orchestrator', 'QUALIFIED', 3, 2, 'order12-qual')
  on conflict (id) do update set status = excluded.status, name = excluded.name;
`);

// ------------------------------------------------------------- credentials
const DEV = randomBytes(32).toString('hex');
psql(`
  insert into vaos_private.dev_credentials
    (credential_id, key_hash, tenant_id, environment, allowed_operations, enabled, expires_at)
  values ('order12-control-plane-qual', ${literal(digest(DEV))}, 'vayu-shastr', 'local-dev',
    '{snapshot,traceLinks}', true, clock_timestamp() + interval '1 hour')
  on conflict (credential_id) do update set key_hash = excluded.key_hash, enabled = true,
    revoked_at = null, expires_at = excluded.expires_at;
`);

// --------------------------------------------------------- local edge emulation
function rpc(functionName, params) {
  const args = Object.entries(params)
    .filter(([name]) => /^p_[a-z0-9_]+$/i.test(name))
    .map(([name, value]) => `${name} => ${literal(value)}`)
    .join(', ');
  const sql = `select public.${functionName}(${args});`;
  try {
    return { ok: true, body: psql(sql) };
  } catch (error) {
    const message = String(error.stderr || error.message);
    return { ok: false, unauthorized: message.includes('VAOS_SERVER_KEY_INVALID'), message };
  }
}

const READ_OPERATIONS = {
  snapshot: 'vaos_control_snapshot',
  traceLinks: 'vaos_trace_links_snapshot',
  factoryDigitalThreadRead: 'vaos_factory_digital_thread_read',
};

const server = createServer((req, res) => {
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    const respond = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(typeof body === 'string' ? body : JSON.stringify(body));
    };
    const url = new URL(req.url, 'http://127.0.0.1');
    if (req.method !== 'POST') return respond(405, { error: { code: 'METHOD_NOT_ALLOWED' } });

    if (url.pathname === '/functions/v1/vaos-control') {
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
      catch { return respond(400, { error: { code: 'INVALID_JSON' } }); }
      const serverKey = req.headers['x-vaos-server-key'] || '';
      const operation = body?.operation;
      const functionName = READ_OPERATIONS[operation];
      if (!functionName) return respond(422, { error: { code: 'INVALID_OPERATION' } });
      const result = rpc(functionName, { p_server_key: serverKey });
      if (!result.ok) {
        return respond(result.unauthorized ? 401 : 503, {
          error: { code: result.unauthorized ? 'UNAUTHENTICATED' : 'CONTROL_PLANE_UNAVAILABLE' },
        });
      }
      return respond(200, result.body);
    }

    const rpcMatch = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z0-9_]+)$/);
    if (rpcMatch) {
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
      catch { return respond(400, { error: { code: 'INVALID_JSON' } }); }
      const result = rpc(rpcMatch[1], body && typeof body === 'object' ? body : {});
      if (!result.ok) {
        return respond(result.unauthorized ? 401 : 503, {
          error: { code: result.unauthorized ? 'UNAUTHENTICATED' : 'RPC_FAILED' },
        });
      }
      return respond(200, result.body);
    }
    respond(404, { error: { code: 'NOT_FOUND' } });
  });
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const url = `http://127.0.0.1:${port}`;

try {
  // --------------------------------------------------- real store + model path
  const store = createSupabaseControlStore({ url, serverSecret: DEV });
  const service = createDurableControlService({ store });
  const snapshot = await service.snapshot();
  check('snapshot transport returns a durable projection', snapshot?.mode === 'DURABLE_POSTGRES');
  check('snapshot carries digital-thread links from the trace RPC', Array.isArray(snapshot?.digitalThreadLinks));
  const employees = snapshot?.workforce?.digitalEmployees;
  const employeeIds = new Set((Array.isArray(employees) ? employees : []).map((e) => e.id));
  check('snapshot carries the seeded synthetic digital-employee projections',
    employeeIds.has('synthetic-projection-a') && employeeIds.has('synthetic-projection-b'),
    `count=${Array.isArray(employees) ? employees.length : 'n/a'}`);
  check('workforce totals are computed by the database',
    Number(snapshot?.workforce?.metrics?.totalDigitalEmployees) === employees.length,
    `total=${snapshot?.workforce?.metrics?.totalDigitalEmployees} rows=${employees.length}`);

  const model = buildWorkspaceModel(snapshot);
  check('workspace model is produced from the real durable snapshot', Boolean(model) && typeof model === 'object');
  const ids = JSON.stringify(model);
  check('workspace model carries the projected agent set',
    ids.includes('orchestrator') && ids.includes('production'));

  // ------------------------------------------------------------ auth negatives
  const wrongKey = createSupabaseControlStore({ url, serverSecret: 'wrong-key-value' });
  let wrongRejected = false;
  let wrongDiagnostic = '';
  try { await wrongKey.snapshot(); }
  catch (error) { wrongRejected = true; wrongDiagnostic = String(error.message); }
  check('wrong key is rejected with an authentication failure',
    wrongRejected && /SUPABASE_EDGE_FAILED:401/.test(wrongDiagnostic), wrongDiagnostic);

  const mutationResponse = await fetch(`${url}/functions/v1/vaos-control`, {
    method: 'POST',
    headers: { 'x-vaos-server-key': DEV, 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation: 'decideApproval', payload: {} }),
  });
  check('dev credential cannot use a mutation operation', mutationResponse.status === 422);

  const mutationRpc = await fetch(`${url}/rest/v1/rpc/vaos_decide_approval`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ p_server_key: DEV, p_approval_id: '00000000-0000-0000-0000-000000000000', p_decision: 'APPROVE', p_decided_by: 'order12-qual' }),
  });
  check('dev credential cannot authorize the mutation RPC directly', mutationRpc.status === 401,
    `status=${mutationRpc.status} body=${(await mutationRpc.text()).slice(0, 160)}`);

  // ---------------------------------------------------------------- revocation
  check('revocation helper succeeds', psql(`select vaos_private.revoke_dev_credential('order12-control-plane-qual')`) === 't');
  let revokedRejected = false;
  try { await createSupabaseControlStore({ url, serverSecret: DEV }).snapshot(); }
  catch (error) { revokedRejected = /SUPABASE_EDGE_FAILED:401/.test(String(error.message)); }
  check('revoked credential stops reading immediately', revokedRejected);
  check('revocation timestamp recorded',
    psql(`select revoked_at is not null from vaos_private.dev_credentials where credential_id='order12-control-plane-qual'`) === 't');

  console.log(failures === 0 ? 'CONTROL_PLANE_TRANSPORT_QUAL_PASS' : `CONTROL_PLANE_TRANSPORT_QUAL_FAIL:${failures}`);
} finally {
  psql(`
    delete from vaos_private.digital_employees where id in ('synthetic-projection-a','synthetic-projection-b');
    delete from vaos_private.responsibility_contracts where id in ('synthetic-contract-a','synthetic-contract-b');
    delete from vaos_private.dev_credentials where credential_id = 'order12-control-plane-qual';
  `);
  server.close();
}
if (failures !== 0) process.exitCode = 1;

