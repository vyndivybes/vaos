# Data integrity and RLS

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Service role via VAOS control RPC; no production DB writes.

## Source locations
- `platform/persistence/supabase-store.mjs`
- `apps/web/lib/durable-control-provider.mjs`
- `supabase/migrations/20261006223142_enable_legacy_control_plane_rls.sql`

## Routes and API endpoints
- None identified in this snapshot.


## Database dependencies and user roles
Service role via VAOS control RPC; no production DB writes. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Check migration inventory, isolated grants, transactions, tenant isolation.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Cross-tenant read/write denied; unavailable durable storage fails closed.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
node --test platform/persistence/supabase-store.test.mjs platform/runtime/multi-tenant.test.mjs
```
- None identified in this snapshot.
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Service role via VAOS control RPC; no production DB writes.  
