# Alerts and background schedules

## Purpose and status
P1 — **BLOCKED** (whole workflow; individual test evidence is separate). Signed webhooks; founder approval for external sends.

## Source locations
- `apps/web/cloudflare-worker.mjs`
- `apps/web/lib/scheduled-routing.mjs`
- `apps/web/api/google-workspace.mjs`
- `apps/web/api/founder-inbox.mjs`
- `apps/web/api/slack-agent-status.mjs`
- `apps/web/api/slack-qualification.mjs`
- `apps/web/api/zapier-webhook.mjs`

## Routes and API endpoints
- `/api/slack-qualification`
- `/api/slack-agent-status`
- `/api/zapier-webhook`
- `/api/google-workspace/status`
- `/api/google-workspace/start`
- `/api/google-workspace/callback`
- `/api/google-workspace/brief`
- `/api/google-workspace/events`
- `/api/google-workspace/mail`
- `/api/google-workspace/drive`
- `/api/google-workspace/reminders`
- `/api/founder-inbox`
- `/api/slack/events`


## Database dependencies and user roles
Signed webhooks; founder approval for external sends. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Review alert fixture and existing schedule; inspect archive.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Replay denied; missing provider HOLD; external sends not performed.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
node --test integrations/slack/notification-adapter.test.mjs apps/web/api/slack-qualification.test.mjs
```
- `apps/web/api/founder-inbox.test.mjs`
- `apps/web/api/google-workspace.test.mjs`
- `apps/web/api/slack-agent-status.test.mjs`
- `apps/web/api/slack-qualification.test.mjs`
- `apps/web/api/zapier-webhook.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Signed webhooks; founder approval for external sends.  
