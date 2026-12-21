# Theme, motion and layout

## Purpose and status
P1 — **BLOCKED** (whole workflow; individual test evidence is separate). V8 theme source; V9 component preferences are separate candidate.

## Source locations
- `apps/web/v8-workspace-theme.mjs`
- `apps/web/vaos-theme-engine.js`
- `apps/web/vaos-universal-theme.test.mjs`
- `apps/web/api/design-guidance.mjs`
- `apps/web/api/voice-capabilities.mjs`

## Routes and API endpoints
- `/api/design-guidance`
- `/api/voice-capabilities`


## Database dependencies and user roles
V8 theme source; V9 component preferences are separate candidate. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Change available theme, motion and layout settings; reopen and reset.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: No clipping, collision, preference leak; reduced motion honoured.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run test:visual-theme
```
- `apps/web/vaos-universal-theme.test.mjs`
- `apps/web/api/design-guidance.test.mjs`
- `apps/web/api/voice-capabilities.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
V8 theme source; V9 component preferences are separate candidate.  
