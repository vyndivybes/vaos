# Digital employees, missions and academy

## Purpose and status
P0 — **NOT VERIFIED** (whole workflow; individual test evidence is separate). State A read-only, B prepare-only, C not authorized.

## Source locations
- `apps/web/agent-supervision.mjs`
- `apps/web/mission-status.mjs`
- `agents/workforce/prepare-executor.test.mjs`
- `apps/web/api/academy-evidence.mjs`
- `apps/web/api/intelligence-academy.mjs`
- `apps/web/api/missions.mjs`
- `apps/web/api/prelaunch-recovery.mjs`
- `apps/web/api/prelaunch-workforce.mjs`
- `apps/web/api/skill-registry.mjs`
- `apps/web/api/workforce-analytics.mjs`
- `apps/web/api/workforce-exercise.mjs`

## Routes and API endpoints
- `/api/missions`
- `/api/prelaunch-workforce`
- `/api/prelaunch-recovery`
- `/api/workforce-exercise`
- `/api/workforce-analytics`
- `/api/academy-evidence`
- `/api/intelligence-academy`
- `/api/skill-registry`


## Database dependencies and user roles
State A read-only, B prepare-only, C not authorized. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Inspect roster, run role fixture read-only/prepare-only; verify handoff.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Unqualified role or physical release remains HOLD.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run test:workforce-exercise
```
- `agents/workforce/prepare-executor.test.mjs`
- `apps/web/api/academy-evidence.test.mjs`
- `apps/web/api/intelligence-academy.test.mjs`
- `apps/web/api/missions.test.mjs`
- `apps/web/api/prelaunch-workforce.test.mjs`
- `apps/web/api/workforce-analytics.test.mjs`
- `apps/web/api/workforce-exercise.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
State A read-only, B prepare-only, C not authorized.  
