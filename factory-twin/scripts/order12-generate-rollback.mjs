/**
 * Order 12 — generate the reviewed rollback for the additive read-RPC adoption.
 *
 * Creates a throwaway database (`vaos_rollback`), replays every repository
 * migration EXCEPT the Order 12 adoption migration against native PostgreSQL 17
 * with the same bootstrap as the security harness, then captures the exact
 * pre-adoption function definitions and writes a deterministic rollback script.
 *
 * No secrets are involved. Read-only against the scratch cluster.
 *
 * Usage:
 *   PG17_PORT=55432 node factory-twin/scripts/order12-generate-rollback.mjs
 */
import { execFileSync } from 'node:child_process';
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const PSQL = process.env.PG17_PSQL || 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe';
const HOST = process.env.PG17_HOST || '127.0.0.1';
const PORT = process.env.PG17_PORT || '55432';
const USER = process.env.PG17_USER || 'postgres';
const DB = process.env.PG17_DB || 'vaos_rollback';

const ADOPTION_FILE = '20261209150000_order12_read_rpc_dev_gate_adoption_v1.sql';
const here = dirname(fileURLToPath(import.meta.url));
const MIG_DIR = resolve(here, '../../supabase/migrations');

const sha256 = (v) => createHash('sha256').update(v).digest('hex');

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

// ---------------------------------------------------------------- fresh db
run(`drop database if exists ${DB} with (force); create database ${DB};`, 'postgres');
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
const files = (await readdir(MIG_DIR))
  .filter((f) => f.endsWith('.sql') && f !== ADOPTION_FILE)
  .sort();
let applied = 0;
let failed = null;
for (const file of files) {
  const raw = await readFile(resolve(MIG_DIR, file), 'utf8');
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
  if (!attempt.ok) { failed = `${file}: ${attempt.out.split('\n').slice(0, 4).join(' | ')}`; break; }
  applied += 1;
}
if (failed) {
  console.error(`REPLAY_FAILED ${applied}/${files.length} ${failed}`);
  process.exit(1);
}
console.log(`REPLAY_OK ${applied}/${files.length} pre-adoption`);

function definition(schema, name) {
  const out = run(`select pg_get_functiondef(p.oid)
    from pg_proc p where p.pronamespace = '${schema}'::regnamespace and p.proname = '${name}';`).trim();
  if (!out) throw new Error(`MISSING_FUNCTION:${schema}.${name}`);
  return out.endsWith(';') ? out : `${out};`;
}

const parts = [];
for (const [schema, name, sig] of [
  ['vaos_private', 'assert_server_key_or_dev_readonly', 'text,text,text,text'],
  ['vaos_private', 'revoke_dev_credential', 'text'],
  ['public', 'vaos_control_snapshot_core', 'text'],
  ['public', 'vaos_trace_links_snapshot', 'text'],
  ['public', 'vaos_factory_digital_thread_read', 'text,text,text'],
]) parts.push({ schema, name, sig, sql: definition(schema, name) });

const outDir = resolve(here, '../../supabase/rollback');
await mkdir(outDir, { recursive: true });
const path = resolve(outDir, '20261209150000_order12_read_rpc_dev_gate_adoption_v1.rollback.sql');

const header = `-- Order 12 rollback: restore the exact pre-adoption read-RPC definitions.
-- Generated deterministically on native PostgreSQL 17 (server ${run('show server_version;').trim()})
-- from a replay of ${applied} repository migrations stopping before
-- ${ADOPTION_FILE}.
-- Review before use. This restores primary-key-only read-RPC behaviour and
-- removes the adoption-only audit/constraint additions. It does NOT drop the
-- Order 11 dev_credentials table or its helpers.
begin;
`;

const body = `
-- The unique index and revoked_at column are additions of the adoption migration.
drop index if exists vaos_private.dev_credentials_key_hash_key;
alter table vaos_private.dev_credentials drop column if exists revoked_at;
`;

const funcs = parts.map((p) => `-- ${p.schema}.${p.name}\n${p.sql}`).join('\n\n');
const footer = `
revoke all on function vaos_private.assert_server_key_or_dev_readonly(text,text,text,text) from public, anon, authenticated, service_role;
revoke all on function vaos_private.revoke_dev_credential(text) from public, anon, authenticated, service_role;

commit;
`;

const text = `${header}${body}\n${funcs}\n${footer}`;
await writeFile(path, text, 'utf8');
const digest = sha256(text);
console.log(`ROLLBACK_WRITTEN ${path}`);
console.log(`ROLLBACK_SHA256 ${digest} ${Buffer.byteLength(text)} bytes`);
