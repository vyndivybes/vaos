# Jarvis conversation, investigation and voice

## Purpose and status
P1 — **NOT VERIFIED** (whole workflow; individual test evidence is separate). Founder; L0–L3 capability-specific, higher authority separately authorized.

## Source locations
- `apps/web/v8-jarvis-console.mjs`
- `apps/web/founder-console.mjs`
- `apps/web/api/jarvis-converse.mjs`
- `apps/web/api/adaptive-intelligence.mjs`
- `apps/web/api/business-advisor.mjs`
- `apps/web/api/durable-memory.mjs`
- `apps/web/api/founder-chat.mjs`
- `apps/web/api/founder-conversation.mjs`
- `apps/web/api/jarvis-a01-evidence.mjs`
- `apps/web/api/jarvis-a01.mjs`
- `apps/web/api/jarvis-a03-evidence.mjs`
- `apps/web/api/jarvis-a03-read-canary.mjs`
- `apps/web/api/jarvis-a06-a10-drill.mjs`
- `apps/web/api/jarvis-authority-graph.mjs`
- `apps/web/api/jarvis-autonomy-investigate.mjs`
- `apps/web/api/jarvis-coordination.mjs`
- `apps/web/api/jarvis-data-agent.mjs`
- `apps/web/api/jarvis-g3-readiness.mjs`
- `apps/web/api/jarvis-l5-sandbox.mjs`
- `apps/web/api/jarvis-learning-review.mjs`
- `apps/web/api/jarvis-multimodal.mjs`
- `apps/web/api/jarvis-operational-watch.mjs`
- `apps/web/api/jarvis-project-memory.mjs`
- `apps/web/api/jarvis-source-audit.mjs`
- `apps/web/api/voice-ai-focus.mjs`
- `apps/web/api/voice-capabilities.mjs`
- `apps/web/api/voice-commercial.mjs`
- `apps/web/api/voice-discover.mjs`
- `apps/web/api/voice-evidence-ai.mjs`
- `apps/web/api/voice-insight.mjs`
- `apps/web/api/voice-speech.mjs`

## Routes and API endpoints
- `/api/founder-chat`
- `/api/jarvis-multimodal`
- `/api/jarvis-project-memory`
- `/api/founder-conversation`
- `/api/voice-capabilities`
- `/api/voice-speech`
- `/api/voice-discover`
- `/api/voice-commercial`
- `/api/voice-insight`
- `/api/business-advisor`
- `/api/jarvis-data-agent`
- `/api/jarvis-autonomy-investigate`
- `/api/jarvis-l5-sandbox`
- `/api/jarvis-operational-watch`
- `/api/jarvis-converse`
- `/api/adaptive-intelligence`
- `/api/jarvis-authority-graph`
- `/api/jarvis-source-audit`
- `/api/jarvis-g3-readiness`
- `/api/jarvis-coordination`
- `/api/jarvis-learning-review`
- `/api/durable-memory`
- `/api/voice-evidence-ai`
- `/api/jarvis-a01`
- `/api/jarvis-a03-read-canary`
- `/api/jarvis-a03-evidence`
- `/api/jarvis-a06-a10-drill`
- `/api/jarvis-a01-evidence`
- `/api/voice-ai-focus`


## Database dependencies and user roles
Founder; L0–L3 capability-specific, higher authority separately authorized. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Review conversation, cited source, draft and readback fixture.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Unknown evidence not invented; unapproved model calls and execution denied.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run test:jarvis-evaluation
```
- `apps/web/api/business-advisor.test.mjs`
- `apps/web/api/founder-chat.test.mjs`
- `apps/web/api/founder-conversation.test.mjs`
- `apps/web/api/jarvis-a01-evidence.test.mjs`
- `apps/web/api/jarvis-a01.test.mjs`
- `apps/web/api/jarvis-a03-evidence.test.mjs`
- `apps/web/api/jarvis-a03-read-canary.test.mjs`
- `apps/web/api/jarvis-a06-a10-drill.test.mjs`
- `apps/web/api/jarvis-autonomy-investigate.test.mjs`
- `apps/web/api/jarvis-converse.test.mjs`
- `apps/web/api/jarvis-data-agent.test.mjs`
- `apps/web/api/jarvis-l5-sandbox.test.mjs`
- `apps/web/api/jarvis-learning-review.test.mjs`
- `apps/web/api/jarvis-multimodal.test.mjs`
- `apps/web/api/jarvis-operational-watch.test.mjs`
- `apps/web/api/jarvis-project-memory.test.mjs`
- `apps/web/api/voice-ai-focus.test.mjs`
- `apps/web/api/voice-capabilities.test.mjs`
- `apps/web/api/voice-commercial.test.mjs`
- `apps/web/api/voice-discover.test.mjs`
- `apps/web/api/voice-evidence-ai.test.mjs`
- `apps/web/api/voice-insight.test.mjs`
- `apps/web/api/voice-speech.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Founder; L0–L3 capability-specific, higher authority separately authorized.  
