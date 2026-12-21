# Provider adapters and VYNDI integration

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Binding presence not proof; no paid provider calls or enrollment.

## Source locations
- `platform/execution/vyndi-read-bridge-client.mjs`
- `wrangler.jsonc`
- `apps/web/api/activepieces-mcp.mjs`
- `apps/web/api/dify-exact-verification.mjs`
- `apps/web/api/dify-live-qualification.mjs`
- `apps/web/api/dify-live-reconciliation.mjs`
- `apps/web/api/enterprise-ontology.mjs`
- `apps/web/api/factory-vyndi-snapshot.mjs`
- `apps/web/api/federated-knowledge.mjs`
- `apps/web/api/langgraph.mjs`
- `apps/web/api/spark-bridge.mjs`
- `apps/web/api/stirling-qualification.mjs`
- `apps/web/api/universe-repositories.mjs`
- `apps/web/api/vyndi-department-report.mjs`
- `apps/web/api/windmill-live-do-qualification.mjs`
- `apps/web/api/windmill-runtime-status.mjs`
- `apps/web/api/windmill-scoped-run.mjs`

## Routes and API endpoints
- `/api/factory-vyndi-snapshot`
- `/api/activepieces-mcp`
- `/api/dify-live-qualification`
- `/api/dify-live-reconciliation`
- `/api/dify-exact-verification`
- `/api/stirling-qualification/status`
- `/api/activepieces-mcp/start`
- `/api/activepieces-mcp/enroll/start`
- `/api/activepieces-mcp/verify`
- `/api/activepieces-mcp/callback`
- `/api/activepieces-mcp/status`
- `/api/activepieces-mcp/synthetic-evidence`
- `/api/activepieces-mcp/synthetic-diagnostic`
- `/api/activepieces-mcp/synthetic-reconciliation`
- `/api/activepieces-mcp/synthetic-preflight`
- `/api/activepieces-mcp/synthetic-repair`
- `/api/activepieces-mcp/code-recovery`
- `/api/activepieces-mcp/discovery-health`
- `/api/windmill-runtime-status`
- `/api/windmill-scoped-run`
- `/api/windmill-live-do-qualification`
- `/api/langgraph`
- `/api/vyndi-department-report`
- `/api/spark-bridge`
- `/api/federated-knowledge`
- `/api/universe-repositories`
- `/api/ontology/source-status`
- `/api/ontology/ingest-canary`
- `/api/ontology/health`
- `/api/nvidia/ontology/readiness`
- `/api/enterprise-ontology`


## Database dependencies and user roles
Binding presence not proof; no paid provider calls or enrollment. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Review provider scope and fixture, then authorized read-only status and signed digest.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Wrong signature, stale receipt, quota or missing source reject/HOLD.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
node --test platform/execution/vyndi-read-bridge-client.test.mjs
```
- `apps/web/api/activepieces-mcp.test.mjs`
- `apps/web/api/dify-exact-verification.test.mjs`
- `apps/web/api/dify-live-qualification.test.mjs`
- `apps/web/api/dify-live-reconciliation.test.mjs`
- `apps/web/api/federated-knowledge.test.mjs`
- `apps/web/api/langgraph.test.mjs`
- `apps/web/api/spark-bridge.test.mjs`
- `apps/web/api/stirling-qualification.test.mjs`
- `apps/web/api/universe-repositories.test.mjs`
- `apps/web/api/vyndi-department-report.test.mjs`
- `apps/web/api/windmill-live-do-qualification.test.mjs`
- `apps/web/api/windmill-runtime-status.test.mjs`
- `apps/web/api/windmill-scoped-run.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Binding presence not proof; no paid provider calls or enrollment.  
