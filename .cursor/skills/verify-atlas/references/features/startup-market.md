# Startup and market intelligence

## Purpose and status
P1 — **NOT VERIFIED** (whole workflow; individual test evidence is separate). Founder, read-only/draft; separate V9 planning evidence.

## Source locations
- `apps/web/prelaunch-workspace.mjs`
- `apps/web/market-intelligence.mjs`
- `intelligence/startup-support-brief.test.mjs`
- `apps/web/api/market-case-bridge.mjs`
- `apps/web/api/market-case-studies.mjs`
- `apps/web/api/market-public-intelligence.mjs`
- `apps/web/api/quality-register.mjs`

## Routes and API endpoints
- `/api/quality-register`
- `/api/market-case-studies`
- `/api/market-public-intelligence`
- `/api/market-case-bridge`


## Database dependencies and user roles
Founder, read-only/draft; separate V9 planning evidence. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Inspect startup evidence and market assumptions, source dates, drafts.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Scenario not actual; missing quotes no inference; no spending.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run test:startup
```
- `intelligence/startup-support-brief.test.mjs`
- `apps/web/api/market-case-bridge.test.mjs`
- `apps/web/api/market-case-studies.test.mjs`
- `apps/web/api/market-public-intelligence.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Founder, read-only/draft; separate V9 planning evidence.  
