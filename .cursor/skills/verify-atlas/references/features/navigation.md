# Workspace navigation

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Anonymous entry, founder V8; browser unavailable.

## Source locations
- `apps/web/router.mjs`
- `apps/web/lib/v8-home.mjs`
- `apps/web/v8-workspace-navigation.mjs`
- `apps/web/v8-specialist-routes.mjs`

## Routes and API endpoints
- `/api/v8/document-versions`
Public /, /login; protected /workspace and /v8 plus legacy redirects. See central route map.

## Database dependencies and user roles
Anonymous entry, founder V8; browser unavailable. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Open login, V8, deep links, back/reload, legacy URLs, keyboard and touch.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Unknown or untrusted routes fail closed.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
node --test apps/web/router.test.mjs apps/web/v8-workspace-navigation.test.mjs
```
- None identified in this snapshot.
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Anonymous entry, founder V8; browser unavailable.  Pure router tests passed; browser not exercised.
