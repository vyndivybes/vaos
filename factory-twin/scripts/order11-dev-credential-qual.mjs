/**
 * Order 11 P0 — isolated qualification of the scoped dev credential.
 *
 * Replays all repo migrations (incl. the new dev-credential migration)
 * on PGlite with the same labelled stubs as the Order-10 harness, then
 * exercises the REAL assert functions + snapshot RPC gate behaviour:
 *   valid dev (read op) / invalid / expired / revoked /
 *   wrong-tenant / wrong-env / unauthorized-operation / primary still works.
 *
 * Local synthetic qualification only. NOT production integration.
 * The test secret is generated in-process and never persisted or printed.
 */
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto as pgcryptoExt } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFile, readdir } from 'node:fs/promises';
import { randomBytes, createHash } from 'node:crypto';

const MIG_DIR = new URL('../../supabase/migrations/', import.meta.url);
const files = (await readdir(MIG_DIR)).filter(f => f.endsWith('.sql')).sort();
const check = (label, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'} ${label} ${extra}`);
const db = new PGlite({ extensions: { pgcrypto: pgcryptoExt } });
await db.exec(`
  create role anon;
  create role authenticated;
  create role service_role;
  create schema IF NOT EXISTS vaos_private;
  create schema IF NOT EXISTS extensions;
  create extension IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
  create table IF NOT EXISTS vaos_private.server_credentials (
    credential_id text PRIMARY KEY, key_hash text NOT NULL);
  create table IF NOT EXISTS vaos_private.intents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), idempotency_key text UNIQUE,
    request_hash text NOT NULL DEFAULT '', agent_id text NOT NULL DEFAULT '',
    action_type text NOT NULL DEFAULT '', risk text NOT NULL DEFAULT 'low',
    reason text NOT NULL DEFAULT '', payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    authority integer NOT NULL DEFAULT 1, status text NOT NULL DEFAULT 'PROPOSED',
    result jsonb, created_at timestamptz NOT NULL DEFAULT now());
  create table IF NOT EXISTS vaos_private.approvals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    intent_id uuid REFERENCES vaos_private.intents(id),
    status text NOT NULL DEFAULT 'PENDING', agent_id text NOT NULL DEFAULT '',
    action_type text NOT NULL DEFAULT '', risk text NOT NULL DEFAULT 'low',
    authority integer NOT NULL DEFAULT 1, reason text NOT NULL DEFAULT '',
    requested_at timestamptz NOT NULL DEFAULT now(), decided_at timestamptz, decided_by text);
  create table IF NOT EXISTS vaos_private.events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sequence bigint GENERATED ALWAYS AS IDENTITY,
    type text NOT NULL DEFAULT '', source text NOT NULL DEFAULT '',
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    occurred_at timestamptz NOT NULL DEFAULT now());
  alter table vaos_private.server_credentials enable row level security;
  alter table vaos_private.intents enable row level security;
  alter table vaos_private.approvals enable row level security;
  alter table vaos_private.events enable row level security;
  create schema IF NOT EXISTS cron;
  create or replace function cron.schedule(jobname text, schedule text, command text)
  returns bigint language plpgsql as $$ begin return 0; end; $$;
`);
await db.query(
  `insert into vaos_private.server_credentials (credential_id, key_hash) values ('bootstrap', $1)`,
  [createHash('sha256').update('bootstrap-placeholder-not-a-real-secret').digest('hex')],
);
let applied = 0;
for (const f of files) {
  const rawSql = await readFile(new URL(f, MIG_DIR), 'utf8');
  const sql = rawSql.replace(/CREATE EXTENSION IF NOT EXISTS pg_cron[^;]*;/gi, '-- pg_cron unavailable in PGlite (isolated replay only)');
  try {
    await db.exec(sql);
    applied++;
  } catch (e) {
    if (String(e.message || e).includes('INFISICAL_WATCHDOG_PROMOTION_SOURCE_INVALID')) {
      const leaseHash = createHash('sha256').update('isolated-watchdog-test-lease').digest('hex');
      await db.query(
        `insert into vaos_private.infisical_commissioning_lease (credential_id, key_hash, expires_at)
         values ('github-infisical-commissioning', $1, clock_timestamp() + interval '1 hour')
         on conflict (credential_id) do update set key_hash = excluded.key_hash, expires_at = excluded.expires_at`,
        [leaseHash],
      );
      await db.exec(sql);
      applied++;
      continue;
    }
    console.log('FAIL', f, String(e.message || e).slice(0, 240));
    break;
  }
}
check(`migration replay ${applied}/${files.length}`, applied === files.length);

// Primary credential (test-only, in-process)
const primarySecret = randomBytes(32).toString('hex');
const primaryHash = createHash('sha256').update(primarySecret).digest('hex');
await db.query(
  `insert into vaos_private.server_credentials (credential_id, key_hash) values ('cloudflare-primary', $1)
   on conflict (credential_id) do update set key_hash = excluded.key_hash`,
  [primaryHash],
);

// Dev credential (test-only, in-process)
const devSecret = randomBytes(32).toString('hex');
const devHash = createHash('sha256').update(devSecret).digest('hex');
const READ_OPS = ['snapshot', 'traceLinks', 'factoryDigitalThreadRead', 'ontologySourceHealth'];
await db.query(
  `insert into vaos_private.dev_credentials (credential_id, key_hash, tenant_id, environment, allowed_operations, enabled, expires_at)
   values ('local-dev-readonly', $1, 'vayu-shastr', 'local-dev', $2::text[], true, clock_timestamp() + interval '7 days')`,
  [devHash, READ_OPS],
);

const assertDev = async (key, op, tenant = 'vayu-shastr', env = 'local-dev') => {
  const r = await db.query(
    `select vaos_private.assert_dev_readonly_key($1,$2,$3,$4) as ok`,
    [key, op, tenant, env],
  );
  return r.rows[0].ok;
};
const assertCombined = async (key, op, tenant = 'vayu-shastr', env = 'local-dev') => {
  try {
    await db.query(`select vaos_private.assert_server_key_or_dev_readonly($1,$2,$3,$4)`, [key, op, tenant, env]);
    return true;
  } catch { return false; }
};

check('valid dev + snapshot', await assertDev(devSecret, 'snapshot') === true);
check('valid dev + traceLinks', await assertDev(devSecret, 'traceLinks') === true);
check('valid dev + factoryDigitalThreadRead', await assertDev(devSecret, 'factoryDigitalThreadRead') === true);
check('valid dev + mutation denied (decideApproval)', await assertDev(devSecret, 'decideApproval') === false);
check('wrong key denied', await assertDev('wrong-key-value', 'snapshot') === false);
check('empty key denied', await assertDev('', 'snapshot') === false);
check('wrong tenant denied', await assertDev(devSecret, 'snapshot', 'other-tenant') === false);
check('wrong env denied (prod)', await assertDev(devSecret, 'snapshot', 'vayu-shastr', 'prod') === false);
check('combined: primary still works', await assertCombined(primarySecret, 'snapshot') === true);
check('combined: dev read works', await assertCombined(devSecret, 'snapshot') === true);
check('combined: dev mutation denied', await assertCombined(devSecret, 'decideApproval') === false);

// Expiry: insert a second credential already expired at creation time
// (created_at check requires expires_at > created_at, so set both in the past).
const expiredSecret = randomBytes(32).toString('hex');
const expiredHash = createHash('sha256').update(expiredSecret).digest('hex');
await db.query(
  `insert into vaos_private.dev_credentials (credential_id, key_hash, tenant_id, environment, allowed_operations, enabled, created_at, expires_at)
   values ('local-dev-expired', $1, 'vayu-shastr', 'local-dev', $2::text[], true, clock_timestamp() - interval '2 days', clock_timestamp() - interval '1 day')`,
  [expiredHash, READ_OPS],
);
check('expired dev denied', await assertDev(expiredSecret, 'snapshot') === false);
check('main dev credential unaffected', await assertDev(devSecret, 'snapshot') === true);

// Revocation via helper
const revoked = await db.query(`select vaos_private.revoke_dev_credential('local-dev-readonly') as ok`);
check('revoke helper returns true', revoked.rows[0].ok === true);
check('revoked dev denied', await assertDev(devSecret, 'snapshot') === false);
check('primary unaffected by dev revoke', await assertCombined(primarySecret, 'snapshot') === true);

// Real snapshot RPC still gated by primary only (dev key must NOT pass assert_server_key)
try {
  await db.query(`select public.vaos_control_snapshot($1)`, [devSecret]);
  check('snapshot RPC rejects dev key (primary-only path intact)', false);
} catch (e) {
  check('snapshot RPC rejects dev key (primary-only path intact)', String(e.message || e).includes('VAOS_SERVER_KEY_INVALID'));
}
const snap = await db.query(`select public.vaos_control_snapshot($1) as data`, [primarySecret]);
check('snapshot RPC accepts primary', snap.rows[0].data?.mode === 'DURABLE_POSTGRES');

await db.close();
console.log('DEV_CRED_QUAL_DONE');
