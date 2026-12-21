# Startup, runtime and deployment

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Node 22 in CI; Cloudflare/R2 and remote VYNDI binding.

## Source locations
- `package.json`
- `wrangler.jsonc`
- `apps/web/cloudflare-entry.mjs`
- `.github/workflows/web-smoke.yml`
- `.github/workflows/v8-kpi-browser-qualification.yml`

## Routes and API endpoints
- None identified in this snapshot.


## Database dependencies and user roles
Node 22 in CI; Cloudflare/R2 and remote VYNDI binding. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Inspect Node, lockfile and Worker config; use isolated browser fixture or reviewed local emulator with remote bindings disabled.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Missing dependencies block; no production deploy or default change.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run verify:web
```
- None identified in this snapshot.
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Node 22 in CI; Cloudflare/R2 and remote VYNDI binding.  
