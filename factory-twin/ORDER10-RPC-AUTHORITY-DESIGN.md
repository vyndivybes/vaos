# RPC Authority Trace & Development Credential Design (Order 10, Phases 1–2)

Date: 2026-12-09. Scope: read-only trace. No production change made or proposed
without founder authorization in §4.

## 1. Receiving mechanism (exact)

```
Worker (apps/web)                        Supabase Edge Function                PostgreSQL
---------------------                    ------------------------                ----------
VAOS_DB_RPC_SECRET (env)                 vaos-control/index.ts                    public.vaos_control_snapshot(p_server_key)
  |  header x-vaos-server-key      ->      serverKey = header                       | perform vaos_private.assert_server_key(p)
  |  POST /functions/v1/vaos-control       admin.rpc(name, {p_server_key,...})      |   sha256(p) =? server_credentials.key_hash
  operation snapshot/traceLinks/...        (service_role client, server-side)      |     where credential_id='cloudflare-primary'
                                                                                   |   else RAISE VAOS_SERVER_KEY_INVALID (28000)
```

- Credential format: opaque shared secret; only its SHA-256 hex is stored
  (`vaos_private.server_credentials.key_hash`, migration `20261007193758…`).
  `assert_server_key` digests the presented key and compares (`extensions.digest`).
- Storage: **only the hash** in Postgres. No plaintext in repo, migrations, or Vault
  (no `vault.decrypted_secrets` usage anywhere in `supabase/`).
- Permitted operations for `cloudflare-primary`: **all** `vaos-control` operations
  (snapshot, traceLinks, dashboards, missions, approvals, executions, digital-thread
  reads, OT historian, …). It is the sole credential accepted by `assert_server_key`.
- Scoped precedents (do NOT cover control-plane ops):
  `github-infisical-evidence-only` (evidence append/list + providerStateGet only),
  `github-infisical-commissioning` → promoted watchdog identity (health/commissioning only).
- Provisioning history: no INSERT of `server_credentials` exists in migrations;
  the founding row was seeded out-of-band (hash of the original random secret).
  The plaintext therefore exists only in: Cloudflare Worker secret (write-only),
  GitHub Actions secret (write-only), and the founder's original generation record.
  Infisical holds only an 11-char placeholder under this name (both envs).
- Supabase service-role key is a *different* credential (Edge Function's own
  `SUPABASE_SERVICE_ROLE_KEY`); it is not accepted as `p_server_key` anywhere.

## 2. Isolated qualification (Phase 3 — executed, local only)

`factory-twin/scripts/order10-pglite-isolated-qual.mjs` replays **all 85 migrations**
on PGlite (pgcrypto contrib), stubbing only: Supabase base tables
(`intents/approvals/events/server_credentials` — assumed by migration 1) and
`pg_cron` (unavailable in PGlite; schedule calls no-op'd). One lease seed was
required by the watchdog-promotion migration's own guard. Result (rerun-stable):

```
migrations=85 applied=85 failures=0
SNAPSHOT_VALID_KEY mode= DURABLE_POSTGRES keys= mode,events,domains,metrics,approvals,workforce,executions
SNAPSHOT_WRONG_KEY_REJECTED: VAOS_SERVER_KEY_INVALID
TRACE_LINKS: ok
```

This qualifies the **real SQL implementation** (real `assert_server_key`, real
snapshot RPCs, real migrations) against a random test-only credential on synthetic
local data. It is **not** production integration and proves nothing about prod data.
Evidence: `factory-twin/evidence/order10-pglite-isolated-qual.log`
(SHA-256 `DEADB5A4E5A83FBB311F548B28FE4DF9FAB0BDD707671EEAC63F0D003DA83798`).

## 3. Development credential design (prepared, NOT executed)

Goal: revocable, least-privilege dev credential for local control-plane reads,
without touching production functions/permissions today.

Proposed additive migration (founder-authorized, future):
1. New table `vaos_private.dev_credentials(credential_id PK CHECK ='local-dev-readonly',
   key_hash, enabled, expires_at, created_at)` with RLS on, no grants to anon/authenticated.
2. New `vaos_private.assert_server_key_or_dev_readonly(p_key, p_operation)`:
   accepts the dev hash **only** for read operations (`snapshot`, `traceLinks`,
   `factoryDigitalThreadRead`, `ontologySourceHealth`); production key path unchanged.
3. Edge Function: pass `p_operation` into the assert for those four operations.
4. Provisioning: founder generates a 256-bit random secret locally (never in chat),
   inserts only its SHA-256 via Supabase SQL editor/dashboard; plaintext goes to
   local `.dev.vars` + Infisical dev `/vaos/allowed` (replacing the placeholder).
5. Revocation: `enabled=false` or delete row; expiry enforced in assert.
6. Rollback: drop the new function/table and revert the 4 caller sites; primary
   credential path untouched throughout.

Rejected alternatives: using service-role key as RPC secret (wrong credential class,
explicitly prohibited); copying production secret locally (write-only, impossible
by design); generating arbitrary replacement (would lock out production).

## 4. Exact founder authorization requested (boundary)

To unblock local control-plane qualification (choose one):

- **Option A (fastest, no DB change):** founder places the existing production
  `VAOS_DB_RPC_SECRET` value into RC `.dev.vars` (from founder's own store).
  Agent restarts 8788 once and verifies authenticated 200. No code/DB change.
- **Option B (durable, needs approval):** authorize the §3 migration + Edge Function
  change on a feature branch, then founder provisions the dev hash. Agent implements,
  tests (incl. PGlite replay), and submits for review — no production deploy by agent.

Production health (read-only, verified): `vaos.vayushastr.workers.dev/login` 200,
`/api/session` 401 unauthenticated, `vyndios…/api/runtime/health` 200
`database: ok, schema: current`. Edge function rejects keyless calls (401).

No production functions, permissions, secrets, or migrations were modified by
this order. ₹0. Physical release HOLD.
