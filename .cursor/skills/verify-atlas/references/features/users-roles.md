# Roles, tenants and authority

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Founder-only registry; durable RPC vs local fallback.

## Source locations
- `apps/web/api/tenants.mjs`
- `platform/runtime/multi-tenant.mjs`
- `governance/README.md`
- `apps/web/api/approvals.mjs`
- `apps/web/api/commissioning.mjs`
- `apps/web/api/control-plane.mjs`
- `apps/web/api/decision-queue.mjs`
- `apps/web/api/executions.mjs`
- `apps/web/api/intents.mjs`
- `apps/web/api/jarvis-authority-graph.mjs`

## Routes and API endpoints
- `/api/control-plane`
- `/api/intents`
- `/api/approvals`
- `/api/executions`
- `/api/commissioning`
- `/api/jarvis-authority-graph`
- `/api/decision-queue`
- `/api/tenants`


## Database dependencies and user roles
Founder-only registry; durable RPC vs local fallback. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Exercise isolated maker/checker draft and approval; verify tenant scope.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Cross-tenant, self-approval, replay and unauthorized execution denied.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
node --test platform/runtime/multi-tenant.test.mjs
```
- `apps/web/api/control-plane.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Founder-only registry; durable RPC vs local fallback.  
