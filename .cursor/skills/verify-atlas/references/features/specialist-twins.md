# Legacy factory, product and engineering

## Purpose and status
P2 — **NOT VERIFIED** (whole workflow; individual test evidence is separate). Existing legacy source; separate apps target, not completed migration.

## Source locations
- `apps/web/factory-command-v5.mjs`
- `apps/web/v8-product-engineering.mjs`
- `apps/web/v8-factory-redirect.mjs`
- `apps/web/api/factory-digital-thread.mjs`
- `apps/web/api/factory-dpp-sign.mjs`
- `apps/web/api/factory-telemetry-ingest.mjs`
- `apps/web/api/factory-vyndi-snapshot.mjs`

## Routes and API endpoints
- `/api/factory-digital-thread`
- `/api/factory-vyndi-snapshot`
- `/api/factory-telemetry-ingest`
- `/api/factory-dpp-sign`


## Database dependencies and user roles
Existing legacy source; separate apps target, not completed migration. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Verify legacy links and specialist handoff; separately qualify simulation.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Simulation is not operational or manufacturing proof.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run test:factory-twin
```
- `apps/web/api/factory-digital-thread.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Existing legacy source; separate apps target, not completed migration.  
