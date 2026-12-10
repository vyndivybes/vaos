/**
 * Order 12 — independent security commissioning on native PostgreSQL 17.
 *
 * Replays every repository migration in order on a scratch PostgreSQL 17
 * cluster with trust auth, then exercises the dev-credential surface with real
 * roles, grants and RLS:
 *   valid read / mutation denial / wrong+empty key / wrong tenant / wrong env /
 *   expiry boundary / revocation / direct-table denial / execute-grant denial /
 *   primary-only RPC rejection / hash-only storage.
 *
 * Secrets are generated in-process and passed to psql on stdin only. They are
 * never written to argv, logs or files. Local synthetic qualification only.
 *
 * Usage:
 *   PG17_PSQL="C:\Program Files\PostgreSQL\17\bin\psql.exe" \
 *   PG17_PORT=55432 PG17_USER=postgres \
 *   node factory-twin/scripts/order12-pg17-security-qual.mjs
 */
import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { randomBytes, createHash } from 'node:crypto';

const PSQL = process.env.PG17_PSQL || 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const HOST = process.env.PG17_HOST || '127.0.0.1';
const PORT = process.env.PG17_PORT || '55432';
const USER = process.env.PG17_USER || 'postgres';
const DB = process.env.PG17_DB || 'vaos_qual';
const ADOPTION = process.env.ORDER12_ADOPTION_MIGRATION || '';

let failures = 0;
function check(label, ok, extra = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' ' + extra : ''}`);
}
function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}
function run(sql, database = DB) {
  return execFileSync(PSQL, [
    '-w', '-h', HOST, '-p', PORT, '-U', USER, '-d', database,
    '-v', 'ON_ERROR_STOP=1', '-tA',
  ], { input: sql, encoding: 'utf8', env: { ...process.env, PGCLIENTENCODING: 'UTF8' } });
}
function tryRun(sql, database = DB) {
  try { return { ok: true, out: run(sql, database) }; }
  catch (error) { return { ok: false, out: String(error.stderr || error.message) }; }
}
function query(sql) { return run(sql).trim(); }

// ---------------------------------------------------------------- bootstrap
run('drop database if exists vaos_qual with (force); create database vaos_qual;', 'postgres');
run(`
  do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
  end $$;
  create schema if not exists vaos_private;
  create schema if not exists extensions;
  create extension if not exists pgcrypto with schema extensions;
  create table if not exists vaos_private.server_credentials (
    credential_id text primary key, key_hash text not null);
  insert into vaos_private.server_credentials (credential_id, key_hash)
  values ('bootstrap', 'bootstrap-placeholder-not-a-real-secret')
  on conflict (credential_id) do nothing;
  create table if not exists vaos_private.intents (
    id uuid primary key default gen_random_uuid(), idempotency_key text unique,
    request_hash text not null default '', agent_id text not null default '',
    action_type text not null default '', risk text not null default 'low',
    reason text not null default '', payload jsonb not null default '{}'::jsonb,
    authority integer not null default 1, status text not null default 'PROPOSED',
    result jsonb, created_at timestamptz not null default now());
  create table if not exists vaos_private.approvals (
    id uuid primary key default gen_random_uuid(),
    intent_id uuid references vaos_private.intents(id),
    status text not null default 'PENDING', agent_id text not null default '',
    action_type text not null default '', risk text not null default 'low',
    authority integer not null default 1, reason text not null default '',
    requested_at timestamptz not null default now(), decided_at timestamptz, decided_by text);
  create table if not exists vaos_private.events (
    id uuid primary key default gen_random_uuid(),
    sequence bigint generated always as identity,
    type text not null default '', source text not null default '',
    payload jsonb not null default '{}'::jsonb,
    occurred_at timestamptz not null default now());
  alter table vaos_private.server_credentials enable row level security;
  alter table vaos_private.intents enable row level security;
  alter table vaos_private.approvals enable row level security;
  alter table vaos_private.events enable row level security;
  create schema if not exists cron;
  create or replace function cron.schedule(jobname text, schedule text, command text)
  returns bigint language plpgsql as $$ begin return 0; end; $$;
`);

// ---------------------------------------------------------------- replay
const MIG_DIR = new URL('../../supabase/migrations/', import.meta.url);
const adoptionFile = ADOPTION ? ADOPTION.split(/[\\/]/).pop() : '';
const files = (await readdir(MIG_DIR))
  .filter((f) => f.endsWith('.sql') && f !== adoptionFile)
  .sort();
let applied = 0;
let firstFailure = null;
for (const file of files) {
  const raw = await readFile(new URL(file, MIG_DIR), 'utf8');
  const sql = raw.replace(/CREATE EXTENSION IF NOT EXISTS pg_cron[^;]*;/gi,
    '-- pg_cron unavailable in isolated replay');
  let attempt = tryRun(sql);
  if (!attempt.ok && attempt.out.includes('INFISICAL_WATCHDOG_PROMOTION_SOURCE_INVALID')) {
    const leaseHash = sha256('isolated-watchdog-test-lease');
    run(`insert into vaos_private.infisical_commissioning_lease (credential_id, key_hash, expires_at)
         values ('github-infisical-commissioning', '${leaseHash}', clock_timestamp() + interval '1 hour')
         on conflict (credential_id) do update set key_hash = excluded.key_hash, expires_at = excluded.expires_at`);
    attempt = tryRun(sql);
  }
  if (!attempt.ok) {
    firstFailure = `${file}: ${attempt.out.split('\n').slice(0, 6).join(' | ').slice(0, 400)}`;
    break;
  }
  applied += 1;
}
check(`native PostgreSQL 17 migration replay ${applied}/${files.length}`, applied === files.length, firstFailure || '');
if (applied !== files.length) {
  console.log('REPLAY_INCOMPLETE');
  process.exitCode = 1;
  process.exit();
}

const serverVersion = query('show server_version;');
console.log(`INFO server_version ${serverVersion}`);

// Order-12 adoption migration (optional, applied after the primary-only test).
const adoptionSql = ADOPTION ? await readFile(ADOPTION, 'utf8') : '';

// ---------------------------------------------------------------- credentials
const PRIMARY = randomBytes(32).toString('hex');
const DEV = randomBytes(32).toString('hex');
const EXPIRING = randomBytes(32).toString('hex');
const EXPIRED = randomBytes(32).toString('hex');
run(`
  insert into vaos_private.server_credentials (credential_id, key_hash)
  values ('cloudflare-primary', '${sha256(PRIMARY)}')
  on conflict (credential_id) do update set key_hash = excluded.key_hash;
  insert into vaos_private.dev_credentials
    (credential_id, key_hash, tenant_id, environment, allowed_operations, enabled, expires_at)
  values ('local-dev-readonly', '${sha256(DEV)}', 'vayu-shastr', 'local-dev',
    '{snapshot,traceLinks,factoryDigitalThreadRead,ontologySourceHealth}', true,
    clock_timestamp() + interval '7 days')
  on conflict (credential_id) do update set key_hash = excluded.key_hash, enabled = true,
    expires_at = excluded.expires_at;
  insert into vaos_private.dev_credentials
    (credential_id, key_hash, tenant_id, environment, allowed_operations, enabled, expires_at)
  values ('local-dev-expiring', '${sha256(EXPIRING)}', 'vayu-shastr', 'local-dev',
    '{snapshot}', true, clock_timestamp() + interval '2 seconds')
  on conflict (credential_id) do update set key_hash = excluded.key_hash, enabled = true,
    expires_at = excluded.expires_at;
  insert into vaos_private.dev_credentials
    (credential_id, key_hash, tenant_id, environment, allowed_operations, enabled, created_at, expires_at)
  values ('local-dev-expired', '${sha256(EXPIRED)}', 'vayu-shastr', 'local-dev',
    '{snapshot}', true, clock_timestamp() - interval '2 days', clock_timestamp() - interval '1 day')
  on conflict (credential_id) do update set key_hash = excluded.key_hash, enabled = true,
    expires_at = excluded.expires_at;
`);

const assertDev = (key, op, tenant = 'vayu-shastr', env = 'local-dev') => {
  const esc = (v) => `'${String(v).replace(/'/g, "''")}'`;
  return query(`select vaos_private.assert_dev_readonly_key(${esc(key)},${esc(op)},${esc(tenant)},${esc(env)})`) === 't';
};
const assertCombinedOk = (key, op, tenant = 'vayu-shastr', env = 'local-dev') => {
  const esc = (v) => `'${String(v).replace(/'/g, "''")}'`;
  return tryRun(`select vaos_private.assert_server_key_or_dev_readonly(${esc(key)},${esc(op)},${esc(tenant)},${esc(env)})`).ok;
};

check('valid dev key permits snapshot', assertDev(DEV, 'snapshot'));
check('valid dev key permits traceLinks', assertDev(DEV, 'traceLinks'));
check('valid dev key permits factoryDigitalThreadRead', assertDev(DEV, 'factoryDigitalThreadRead'));
check('dev key denies unlisted mutation operation', assertDev(DEV, 'decideApproval') === false);
check('wrong dev key denied', assertDev('wrong-key-value', 'snapshot') === false);
check('empty dev key denied', assertDev('', 'snapshot') === false);
check('wrong tenant denied', assertDev(DEV, 'snapshot', 'other-tenant') === false);
check('wrong environment denied', assertDev(DEV, 'snapshot', 'vayu-shastr', 'prod') === false);
check('already-expired credential denied', assertDev(EXPIRED, 'snapshot') === false);
check('primary key works through combined gate', assertCombinedOk(PRIMARY, 'snapshot'));
check('dev key works through combined gate for read', assertCombinedOk(DEV, 'snapshot'));
check('dev key cannot pass combined gate for mutation', assertCombinedOk(DEV, 'decideApproval') === false);
check('garbage key cannot pass combined gate', assertCombinedOk('not-a-key', 'snapshot') === false);

// revoke helper is not executable by API roles
check('anon cannot execute revoke_dev_credential',
  tryRun(`set role anon; select vaos_private.revoke_dev_credential('local-dev-readonly');`).ok === false);
check('authenticated cannot execute revoke_dev_credential',
  tryRun(`set role authenticated; select vaos_private.revoke_dev_credential('local-dev-readonly');`).ok === false);
check('service_role cannot execute revoke_dev_credential',
  tryRun(`set role service_role; select vaos_private.revoke_dev_credential('local-dev-readonly');`).ok === false);

// direct table access denied to API roles
for (const role of ['anon', 'authenticated', 'service_role']) {
  check(`${role} cannot read dev_credentials directly`,
    tryRun(`set role ${role}; select 1 from vaos_private.dev_credentials limit 1;`).ok === false);
  check(`${role} cannot insert dev_credentials directly`,
    tryRun(`set role ${role}; insert into vaos_private.dev_credentials (credential_id,key_hash,expires_at)
      values ('x-attack', repeat('a',64), now() + interval '1 day');`).ok === false);
  check(`${role} cannot execute assert_dev_readonly_key directly`,
    tryRun(`set role ${role}; select vaos_private.assert_dev_readonly_key('x','snapshot');`).ok === false);
}

// RLS is enabled and there are no permissive policies
check('RLS enabled on dev_credentials',
  query(`select relrowsecurity from pg_class where oid = 'vaos_private.dev_credentials'::regclass`) === 't');
check('no RLS policies on dev_credentials',
  query(`select count(*) from pg_policies where schemaname='vaos_private' and tablename='dev_credentials'`) === '0');

// hash-only storage: raw key never present, digest matches
check('stored hash is the SHA-256 of the key (hash-only storage)',
  query(`select key_hash from vaos_private.dev_credentials where credential_id='local-dev-readonly'`) === sha256(DEV));
check('raw dev key never stored anywhere',
  query(`select count(*) from vaos_private.dev_credentials where key_hash = '${DEV.replace(/'/g, "''")}'`) === '0');
check('key_hash column is constrained to 64 lowercase hex',
  tryRun(`insert into vaos_private.dev_credentials (credential_id,key_hash,expires_at)
    values ('bad-hash', 'NOT-A-HASH', now() + interval '1 day');`).ok === false);

// expiry boundary (real clock)
execFileSync('powershell', ['-NoProfile', '-Command', 'Start-Sleep -Seconds 3']);
check('credential expires on schedule (real clock boundary)', assertDev(EXPIRING, 'snapshot') === false);

// primary-only RPC must reject the dev key before adoption
const snapshotCall = (key) => {
  const esc = key.replace(/'/g, "''");
  return tryRun(`select public.vaos_control_snapshot('${esc}');`);
};
const preAdoption = snapshotCall(DEV);
check('primary-only snapshot RPC rejects dev key before adoption',
  preAdoption.ok === false && /VAOS_SERVER_KEY_INVALID/.test(preAdoption.out));

// revocation through the owner-only helper
check('owner revoke helper succeeds', query(`select vaos_private.revoke_dev_credential('local-dev-readonly')`) === 't');
check('revoked dev key denied', assertDev(DEV, 'snapshot') === false);
check('primary unaffected by dev revocation', assertCombinedOk(PRIMARY, 'snapshot'));

// ---------------------------------------------------------------- adoption
if (adoptionSql) {
  const adopted = tryRun(adoptionSql);
  check('Order-12 adoption migration applies to native PostgreSQL 17', adopted.ok, adopted.ok ? '' : adopted.out.slice(0, 300));
  if (adopted.ok) {
    run(`update vaos_private.dev_credentials set enabled = true, revoked_at = null where credential_id='local-dev-readonly';`);
    const devAfterAdoption = snapshotCall(DEV);
    check('adopted snapshot RPC accepts a live dev key for its listed read op', devAfterAdoption.ok);
    const traceAfterAdoption = tryRun(`select public.vaos_trace_links_snapshot('${DEV.replace(/'/g, "''")}');`);
    check('adopted trace RPC accepts a live dev key for its listed read op', traceAfterAdoption.ok);
    check('owner revoke helper succeeds after adoption', query(`select vaos_private.revoke_dev_credential('local-dev-readonly')`) === 't');
    const revokedDenied = snapshotCall(DEV);
    check('adopted snapshot RPC still rejects a revoked dev key', revokedDenied.ok === false);
    const primaryStill = snapshotCall(PRIMARY);
    check('adopted snapshot RPC keeps the primary path working', primaryStill.ok);
    const mutationDenied = tryRun(`select public.vaos_decide_approval('${DEV.replace(/'/g, "''")}','00000000-0000-0000-0000-000000000000','APPROVE','test');`);
    check('dev key cannot authorize a mutation RPC after adoption', mutationDenied.ok === false);
    const revokedByDev = tryRun(`set role service_role; select vaos_private.revoke_dev_credential('local-dev-readonly');`);
    check('service_role still cannot revoke credentials after adoption', revokedByDev.ok === false);
  }
} else {
  console.log('INFO adoption migration not supplied; pre-adoption boundary only');
}

console.log(failures === 0 ? 'PG17_SECURITY_QUAL_PASS' : `PG17_SECURITY_QUAL_FAIL:${failures}`);
if (failures !== 0) process.exitCode = 1;
