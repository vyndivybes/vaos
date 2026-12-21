# Knowledge and historical retrieval

## Purpose and status
P1 — **NOT VERIFIED** (whole workflow; individual test evidence is separate). Founder; approved scope; external connectors require permission.

## Source locations
- `apps/web/neural-knowledge-ui.mjs`
- `platform/knowledge/history-index.test.mjs`
- `apps/web/api/engineering-knowledge.mjs`
- `apps/web/api/federated-knowledge.mjs`
- `apps/web/api/historical-knowledge-index.mjs`
- `apps/web/api/historical-knowledge-search.mjs`
- `apps/web/api/neural-knowledge.mjs`

## Routes and API endpoints
- `/api/engineering-knowledge`
- `/api/federated-knowledge`
- `/api/neural-knowledge`
- `/api/historical-knowledge-index`
- `/api/historical-knowledge-search`


## Database dependencies and user roles
Founder; approved scope; external connectors require permission. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Search authorized sources; inspect provenance and artifact version.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: No out-of-scope access, invented retrieval or confidential export.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run test:neural-knowledge
```
- `platform/knowledge/history-index.test.mjs`
- `apps/web/api/engineering-knowledge.test.mjs`
- `apps/web/api/federated-knowledge.test.mjs`
- `apps/web/api/historical-knowledge-index.test.mjs`
- `apps/web/api/historical-knowledge-search.test.mjs`
- `apps/web/api/neural-knowledge.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Founder; approved scope; external connectors require permission.  
