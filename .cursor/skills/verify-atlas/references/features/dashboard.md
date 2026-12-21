# Executive dashboard and enterprise BI

## Purpose and status
P0 — **BLOCKED** (whole workflow; individual test evidence is separate). Founder; signed VYNDI aggregates, Supabase control store.

## Source locations
- `apps/web/vaos-v8.html`
- `apps/web/v8-live-runtime.mjs`
- `apps/web/enterprise-bi.mjs`
- `apps/web/bi-model.mjs`
- `apps/web/api/dashboards.mjs`
- `apps/web/api/enterprise-bi.mjs`
- `apps/web/api/finance-scorecard.mjs`
- `apps/web/api/group-portfolio.mjs`
- `apps/web/api/vyndi-department-report.mjs`
- `apps/web/api/workforce-analytics.mjs`

## Routes and API endpoints
- `/api/workforce-analytics`
- `/api/vyndi-department-report`
- `/api/finance-scorecard`
- `/api/enterprise-bi`
- `/api/dashboards`
- `/api/group-portfolio`


## Database dependencies and user roles
Founder; signed VYNDI aggregates, Supabase control store. Exact per-operation table/role contracts must be traced through the listed handler, persistence adapter, migrations and policy before exercising a write. Unknown is not none. Do not substitute a live role or production record for a fixture.

## Main workflow and expected behavior
Select period, inspect KPI drilldown, reconcile signed source.

## Test cases
- [ ] Positive: perform the described workflow with an authorized isolated fixture and verify the actual result and provenance.
- [ ] Negative: Missing/stale data = HOLD, not zero; no duplicate ERP records.
- [ ] Edge: empty, boundary, stale, duplicated and unavailable inputs where applicable; record expected response and actual result; verify denied operations have zero side effects.
- [ ] Role/scope: exercise anonymous, authorized and unauthorized fixture roles as applicable; never invent credentials.
- [ ] Browser/accessibility where applicable: desktop/mobile, keyboard focus, reduced motion, error states and console/network errors.

## Verification commands
From reviewed repository root, after Doctor and fixture inspection:

```sh
npm run test:bi
```
- `apps/web/api/dashboards.test.mjs`
- `apps/web/api/enterprise-bi.test.mjs`
- `apps/web/api/group-portfolio.test.mjs`
- `apps/web/api/vyndi-department-report.test.mjs`
- `apps/web/api/workforce-analytics.test.mjs`
For live acceptance, record sanitized HTTP status and timing only; no unreviewed remote call or state change.

## Evidence requirements
Exact commit, environment class, test command, case ID, expected/observed, exit code, duration, protected screenshot/log or digest, fixture versus live and cleanup outcome. Missing evidence = NOT VERIFIED or BLOCKED. See verification report.

## Known limitations
Founder; signed VYNDI aggregates, Supabase control store.  
