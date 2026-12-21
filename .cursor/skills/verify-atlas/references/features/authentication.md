# Identity, SSO and sessions

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Founder, checker, anonymous; #558 live acceptance.

## Source locations
- `apps/web/lib/auth.mjs`
- `apps/web/lib/session-revocation.mjs`
- `apps/web/api/founder-sso-routes.test.mjs`
- `apps/web/api/auth-cutover-readiness.mjs`
- `apps/web/api/founder-md-identity.mjs`
- `apps/web/api/founder-sso-callback.mjs`
- `apps/web/api/founder-sso-provider-health.mjs`
- `apps/web/api/founder-sso-start.mjs`
- `apps/web/api/jarvis-authority-graph.mjs`
- `apps/web/api/login.mjs`
- `apps/web/api/logout.mjs`
- `apps/web/api/session.mjs`

## Routes and API endpoints
- `/api/login`
- `/api/email-signup/config`
- `/api/session`
- `/api/auth-cutover-readiness`
- `/api/logout`
- `/api/jarvis-authority-graph`
- `/api/founder-md-identity`
- `/api/founder-sso-start`
- `/api/founder-sso-callback`
- `/api/founder-sso-provider-health`


## Database dependencies and user roles
Founder, checker, anonymous; #558 live acceptance. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Complete supported login, protected route and logout; G1–G4 exact redirect, rotation, replay rejection, revocation.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Expired/revoked/invalid credentials denied; no token leakage.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
node --test apps/web/lib/auth.test.mjs apps/web/lib/auth-secure-defaults.test.mjs apps/web/lib/auth-hardening.test.mjs
```
- `apps/web/api/founder-sso-routes.test.mjs`
- `apps/web/api/auth-cutover-readiness.test.mjs`
- `apps/web/api/founder-md-identity.test.mjs`
- `apps/web/api/founder-sso-provider-health.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Founder, checker, anonymous; #558 live acceptance. Selected source fixture tests passed; no live founder login or replay. 
