/**
 * Order 10 Phase 3 — ISOLATED control-plane qualification (local only).
 *
 * Replays the repository migrations in dependency order on PGlite,
 * stubbing ONLY the pre-existing Supabase baseline objects that the
 * migration set assumes (vaos_private.intents/approvals/events +
 * server_credentials + the real assert_server_key from the
 * cloudflare_runtime_identity migration is applied verbatim).
 *
 * A random test-only credential is generated in-process, its SHA-256
 * inserted as 'cloudflare-primary', and vaos_control_snapshot +
 * vaos_trace_links_snapshot are exercised: valid key must succeed,
 * wrong key must raise VAOS_SERVER_KEY_INVALID.
 *
 * This qualifies the REAL SQL implementation against synthetic local
 * data. It is NOT production integration and proves nothing about the
 * production database. The test secret never leaves this process.
 */
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readFile, readdir } from 'node:fs/promises';
import { randomBytes, createHash } from 'node:crypto';

const MIG_DIR = new URL('../../supabase/migrations/', import.meta.url);
const files = (await readdir(MIG_DIR)).filter(f => f.endsWith('.sql')).sort();
const db = new PGlite({ extensions: { pgcrypto } });
await db.exec(`
  create role anon;
  create role authenticated;
  create role service_role;
  create schema IF NOT EXISTS vaos_private;
  create schema IF NOT EXISTS extensions;
  create extension IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
  -- Baseline stubs (pre-existing in Supabase base schema; not in this repo):
  create table IF NOT EXISTS vaos_private.server_credentials (
    credential_id text PRIMARY KEY,
    key_hash text NOT NULL
  );
  create table IF NOT EXISTS vaos_private.intents (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    idempotency_key text UNIQUE,
    request_hash text NOT NULL DEFAULT '',
    agent_id text NOT NULL DEFAULT '',
    action_type text NOT NULL DEFAULT '',
    risk text NOT NULL DEFAULT 'low',
    reason text NOT NULL DEFAULT '',
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    authority integer NOT NULL DEFAULT 1,
    status text NOT NULL DEFAULT 'PROPOSED',
    result jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  create table IF NOT EXISTS vaos_private.approvals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    intent_id uuid REFERENCES vaos_private.intents(id),
    status text NOT NULL DEFAULT 'PENDING',
    agent_id text NOT NULL DEFAULT '',
    action_type text NOT NULL DEFAULT '',
    risk text NOT NULL DEFAULT 'low',
    authority integer NOT NULL DEFAULT 1,
    reason text NOT NULL DEFAULT '',
    requested_at timestamptz NOT NULL DEFAULT now(),
    decided_at timestamptz,
    decided_by text
  );
  create table IF NOT EXISTS vaos_private.events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    sequence bigint GENERATED ALWAYS AS IDENTITY,
    type text NOT NULL DEFAULT '',
    source text NOT NULL DEFAULT '',
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    occurred_at timestamptz NOT NULL DEFAULT now()
  );
  alter table vaos_private.server_credentials enable row level security;
  alter table vaos_private.intents enable row level security;
  alter table vaos_private.approvals enable row level security;
  alter table vaos_private.events enable row level security;
  create schema IF NOT EXISTS cron;
  create or replace function cron.schedule(jobname text, schedule text, command text)
  returns bigint language plpgsql as $$ begin return 0; end; $$;
`);

const failures = [];
let applied = 0;
// The cloudflare_runtime_identity migration renames the SOLE existing credential
// to 'cloudflare-primary' (fails if 0 or >1 rows). Seed one placeholder row first;
// the real test credential is inserted/updated after replay below.
await db.query(
  `insert into vaos_private.server_credentials (credential_id, key_hash) values ('bootstrap', $1)`,
  [createHash('sha256').update('bootstrap-placeholder-not-a-real-secret').digest('hex')],
);
for (const f of files) {
  const rawSql = await readFile(new URL(f, MIG_DIR), 'utf8');
  // PGlite has no pg_cron: drop the CREATE EXTENSION line (schedules stubbed above).
  const sql = rawSql.replace(/CREATE EXTENSION IF NOT EXISTS pg_cron[^;]*;/gi, '-- pg_cron unavailable in PGlite (isolated replay only)');
  try {
    await db.exec(sql);
    applied++;
  } catch (e) {
    if (String(e.message || e).includes('INFISICAL_WATCHDOG_PROMOTION_SOURCE_INVALID')) {
      // Seed the commissioning lease the promotion reads from, then retry once.
      const leaseHash = createHash('sha256').update('isolated-watchdog-test-lease').digest('hex');
      await db.query(
        `insert into vaos_private.infisical_commissioning_lease (credential_id, key_hash, expires_at)
         values ('github-infisical-commissioning', $1, clock_timestamp() + interval '1 hour')
         on conflict (credential_id) do update set key_hash = excluded.key_hash, expires_at = excluded.expires_at`,
        [leaseHash],
      );
      await db.exec(sql);
      applied++;
      console.log('SEEDED_LEASE_AND_RETRIED', f);
      continue;
    }
    failures.push(`${f}: ${String(e.message || e).slice(0, 200)}`);
    console.log('FAIL', f, String(e.message || e).slice(0, 200));
    break;
  }
}
console.log(`migrations=${files.length} applied=${applied} failures=${failures.length}`);

if (failures.length === 0) {
  const testSecret = randomBytes(32).toString('hex');
  const h = createHash('sha256').update(testSecret).digest('hex');
  await db.query(
    `insert into vaos_private.server_credentials (credential_id, key_hash) values ('cloudflare-primary', $1)
     on conflict (credential_id) do update set key_hash = excluded.key_hash`,
    [h],
  );
  const snap = await db.query(`select public.vaos_control_snapshot($1) as data`, [testSecret]);
  console.log('SNAPSHOT_VALID_KEY mode=', snap.rows[0].data?.mode, 'keys=', Object.keys(snap.rows[0].data || {}).join(','));
  try {
    await db.query(`select public.vaos_control_snapshot($1) as data`, ['wrong-key-value']);
    console.log('SNAPSHOT_WRONG_KEY: UNEXPECTEDLY ACCEPTED');
  } catch (e) {
    console.log('SNAPSHOT_WRONG_KEY_REJECTED:', String(e.message || e).slice(0, 160));
  }
  const tl = await db.query(`select public.vaos_trace_links_snapshot($1) as data`, [testSecret])
    .then(r => ({ ok: true, keys: Object.keys(r.rows[0].data || {}).join(',') }))
    .catch(e => ({ err: String(e.message || e).slice(0, 160) }));
  console.log('TRACE_LINKS:', tl.err || ('ok keys=' + tl.keys));
}
await db.close();
console.log('ISOLATED_QUAL_DONE');
