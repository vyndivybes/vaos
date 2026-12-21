# Jarvis reports and agent exchange

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Founder-only GET; R2 archive, schedules; delivery distinct from report generation.

## Source locations
- `apps/web/agent-exchange.mjs`
- `apps/web/api/agent-exchange.mjs`
- `platform/execution/jarvis-agent-exchange.mjs`
- `apps/web/api/founder-agent-report.mjs`
- `apps/web/api/jarvis-operational-watch.mjs`
- `apps/web/api/project-schedule.mjs`

## Routes and API endpoints
- `/api/project-schedule`
- `/api/founder-agent-report`
- `/api/jarvis-operational-watch`
- `/api/agent-exchange`
- `/api/ag-ui/agent-exchange`


## Database dependencies and user roles
Founder-only GET; R2 archive, schedules; delivery distinct from report generation. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Inspect daily, weekly, monthly closed-period archive, role coverage and receipt.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Missing/stale archive or absent receipt never implies delivery; invalid period denied.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
node --test apps/web/api/agent-exchange.test.mjs apps/web/api/founder-agent-report.test.mjs
```
- `apps/web/api/agent-exchange.test.mjs`
- `apps/web/api/founder-agent-report.test.mjs`
- `apps/web/api/jarvis-operational-watch.test.mjs`
- `apps/web/api/project-schedule.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Founder-only GET; R2 archive, schedules; delivery distinct from report generation.  
