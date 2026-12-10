# Order 11 — Final Functional Recovery

Date: 2026-12-09. Branch: `factory-twin/order11-functional-recovery`
(worktree `vaos-order11-fix`), based on Order 10 RC `45504f14`.
**Not merged. Not deployed. No production migration applied.** ₹0 additional spend.

## Outcome

| Qualification | Result | Basis |
|---|---|---|
| `FACTORY_SCENARIO_FUNCTIONAL_PASS` | **PASS** | Simulated factory scenario is fully interactive: 303/303 factory-twin tests, 26/26 Order 11 tests, 15/15 authenticated browser E2E, 10/10 P6 interaction checks, 0 page errors. |
| `CONTROL_PLANE_FUNCTIONAL_PASS` | **NOT PASSED — blocked** | `/api/control-plane` correctly fails closed with `503 CONTROL_PLANE_UNAVAILABLE` / `VAOS_DB_RPC_SECRET_MISSING`. Live agent/snapshot data cannot be qualified without the production DB RPC credential. No fabricated workspace data is rendered. |
| `ENTERPRISE_BRIDGE_FUNCTIONAL_PASS` | **NOT PASSED — blocked** | `/api/enterprise-bi` returns `503 ENTERPRISE_BI_HOLD` and `/api/factory-digital-thread` returns `503 FACTORY_THREAD_UNAVAILABLE` without live signed sources. Exchange signing/provenance boundaries are tested; live transport is unqualified. |
| `VISUAL_ACCEPTANCE_PENDING` | **PENDING** | Founder visual review of authenticated screenshots and the interaction recording is outstanding. |
| `PRODUCTION_RELEASE_READY` | **NO** | Requires dev-credential migration review, live control-plane/enterprise credentials, visual acceptance, PR merge and an approved deploy. |

## Guardrails observed

- ₹0 additional expenditure; no paid inference; synthetic/pinned fixtures only.
- No authentication bypass and no weakened auth path.
- No dummy data presented as actual: every unavailable lane renders `HOLD`,
  `UNAVAILABLE`, `NOT_COMMISSIONED` or `SCENARIO` explicitly.
- No silent error suppression: failures surface as explicit diagnostics and
  the qualification harness FAILS on unobserved state.
- No secret printed, logged, committed or placed in argv. `.dev.vars` remains
  gitignored; the production secret is write-only and was never retrieved.
- No production credential rotation, migration, merge or deploy.
- Order 10 reconciliation was not repeated; work started from `45504f14` on an
  isolated branch.

## Work packages

### P0 — Dev credential architecture

Additive migration `supabase/migrations/20261209120000_local_dev_readonly_credential_v1.sql`:

- `vaos_private.dev_credentials`: hash-only keys (`sha256`), tenant `vayu-shastr`,
  env `local-dev`, explicit read-op allowlist, `enabled`, `expires_at`,
  `revoked_at`, RLS on, grants revoked from public roles.
- `assert_dev_readonly_key`: enabled + unexpired + tenant + env + operation check.
- `assert_server_key_or_dev_readonly`: primary `cloudflare-primary` path first,
  then the narrow dev path — a dev key can never satisfy a primary-only RPC
  (snapshot RPC stays primary-only).
- `revoke_dev_credential`: audited revocation helper.
- `dev_credentials_check` enforces `expires_at > created_at`.

Isolated qualification (PGlite): `factory-twin/scripts/order11-dev-credential-qual.mjs`
→ 86/86 migration replay, 19/19 assertions covering valid read, mutation denial,
wrong/empty key, wrong tenant, wrong env, combined primary+dev, expiry, revocation,
and primary-only snapshot RPC rejection of a dev key.
Evidence: `factory-twin/evidence/order11-dev-credential-qual.log`
(`AA9DEFE3B26B12BA4FEA4D93CE2E98506D18CFD0F120D3DDAEBF7BD07FEEC421`).

**Not applied to any database.** Prepared for founder review only.

### P1 — Runtime initialization and module graph

- Authenticated module-graph probe: every V5 module resolves; zero
  module-load failures and zero page errors; only the expected fail-closed 503s.
- `apps/web/order11-module-graph.test.mjs`: static Worker/Workspace/V5 module
  graphs resolve, published `lib/` dependencies are allowlisted, exactly one
  canonical spatial renderer (Babylon) is used, dynamic imports resolve.
- Wired into `test:factory-twin`.

### P2 — Explicit degradation

`apps/web/order11-degradation.test.mjs`: bridge failure/malformed payload fails
closed; missing source yields `HOLD`/`NOT_COMMISSIONED` with null counts; URL
window bounds are enforced; HTML labels are explicitly non-live; UI catches
bridge failure; DES modules stay pure (no fetch).

Observed surfaces: `VYNDI OS BI HOLD`, `Digital Thread Scenario (browser local)`,
`Local Companion Not linked`, `Shop-Floor Telemetry Unconnected`,
`BI HOLD · VIRTUAL FACTORY`, energy `HOLD_NO_INPUTS`, demand `HOLD`.
A missing live credential never crashes authorized simulation.

### P3 — Spatial and department reconciliation

- `factory-twin/scripts/order11-spatial-inspection.mjs`: 17 departments,
  19 industrial assets (byte SHA-256 + node/accessor + metre bounds), 41 base
  equipment instances, 44 × 28 m hall, 2.4 m aisle ring, 7 ISO test stations,
  receiving and dispatch docks, 0 failures.
  Evidence: `order11-spatial-inspection.json`
  (`8E7FB037216D2F1041F6367CA46E3E7EC399F1C8F1B93D8AD5E46DC9D3ED3B54`).
- `apps/web/order11-department-mapping.test.mjs`: the three taxonomies are
  distinct and reconciled — 17 spatial rooms ↔ operational plan, 10 operational
  departments each mapping to a real `zoneId`, 10 cutaway sections with their own
  equipment dashboards, and a contiguous 13-step material route that only
  traverses canonical rooms.

### P4 — DES events bound to machinery states

- `MACHINERY_LIFECYCLE_STATES` and `summarizeMachineryStates` added to
  `apps/web/factory-command-v5-des-motion.mjs`; `runManufacturingWorkflow` returns
  `machineryStates`. The scene replay consumes the same modeled frame.
- `apps/web/order11-des-state-binding.test.mjs`: Idle → Running → Completed
  transitions with dwell, paused/down/repaired behaviour, deterministic replay
  from a fixed seed, and completions reconciled with stage job counts.
- Browser E2E check 08 submits the workbench scenario and verifies
  `SCENARIO ONLY`, the seed, the conservation check, the modeled-minute readout,
  timeline scrubbing and return to reference motion.

### P5 — Numeric reconciliation

`apps/web/order11-bi-reconciliation.test.mjs`: 316 baseline → 330 ceiling → 300
target ordering, losses summing to 316, scenario cases never replacing the
baseline, and `actual`/`finance` staying `UNAVAILABLE` with no invented numbers.
Browser check 10 verifies the Bottleneck/WIP KPI cards, the `Layer: SIMULATED`
label and explicit `UNAVAILABLE` actual/finance lanes.

### P6 — Dashboard and 3D interaction

`factory-twin/scripts/order11-p6-interactions.mjs` (10 checks, authenticated):

1. Orbit drag rotates the paused camera and is not misread as equipment click.
2. Wheel zoom changes the view and keeps the renderer ready.
3. Walkthrough advances 13 stops, opens the equipment reference, closes cleanly.
4. Overhead plan view and camera reset are explicit.
5. 10 cutaway callouts bind to real equipment tags.
6. All 10 operational departments retarget the scene.
7. All 17 rooms are selectable and update the inspector.
8. Flow/blueprint/bottleneck/quality/EHS modes render distinctly; night/thermal/day lighting works.
9. Mobile 390 × 844 keeps an interactive READY scene without horizontal overflow.
10. Status panels stay explicitly labelled as scenario data.

Evidence: `order11-p6-interactions.json`
(`9CCBCA6B348CBE8CCFEC829E09222F795539AF03EBDFF76FDB3C1C4E70D39C0D`).
Recording: `order11-interaction-recording.json` (video 17,459,444 bytes,
`2D581549E2E12F02434E445040F90C7630E656A26C9A66EE07AD5D149DC7A184`,
gitignored under `factory-twin/evidence/order11-recordings/`).

### P7 — Exchange provenance

`platform/execution/order11-exchange-provenance.test.mjs`: a read bridge requires
signer and binding; unsigned or wrong-key requests never leave VAOS; an
uncommissioned route never reaches transport. Existing exchange suites: 105/105
pass. Live VAOS→Jarvis→Academy→workforce→VYNDI OS transport remains unqualified
without live credentials and is not claimed.

### P8 — End-to-end browser qualification

`factory-twin/scripts/order11-browser-e2e.mjs` (15 checks): login, workspace
initialization (live or explicit fail-closed), snapshot source state, twin
navigation, asset load, selection metadata, simulation pause/resume/reset, DES
replay sync, facility directory and material route, bottleneck/WIP labelling,
BI source state, invalid credentials rejected, degraded dependencies, mobile,
and reload preserving the governed session.

Result: **15/15 PASS, 0 page errors** (21 console errors, all expected fail-closed
503s). Evidence: `order11-browser-e2e.json`
(`637AB837B0B4D09C5C5441340AD7AAF50CA66CCDD0F459880C04A9A8512748CB`),
screenshots in `factory-twin/evidence/order11-shots/`.

## Defect closure matrix

| # | Finding | Type | Disposition | Evidence |
|---|---|---|---|---|
| 1 | No revocable, expiring, tenant/env-scoped dev credential | Security gap | New additive migration + revocation helper + 19 assertions; production provisioning pending | P0 log |
| 2 | Runtime module graph unverified | Coverage gap | Authenticated probe + regression test (4 assertions) | `order11-module-graph.test.mjs` |
| 3 | Machinery lifecycle not modeled per machine | Functional gap | `MACHINERY_LIFECYCLE_STATES` + summary + workflow binding | `order11-des-state-binding.test.mjs` (4) |
| 4 | Degradation surfaces implicit | Honesty/robustness gap | Formal fail-closed behaviour + regression test (6) | `order11-degradation.test.mjs` |
| 5 | Three department taxonomies at risk of conflation | Data-model gap | Explicit mapping test + spatial inspection evidence | `order11-department-mapping.test.mjs` (4) |
| 6 | BI numerics not reconciled | Reporting risk | 316/330/300 reconciliation test; finance stays UNAVAILABLE | `order11-bi-reconciliation.test.mjs` (4) |
| 7 | Exchange could be assumed signed | Boundary risk | Provenance tests: unsigned/wrong-key never leaves VAOS | `order11-exchange-provenance.test.mjs` (4) |
| 8 | No authenticated end-to-end browser proof | Evidence gap | 15-check E2E with screenshots and JSON report | `order11-browser-e2e.json` |
| 9 | 3D gesture/walkthrough/overlay interactions unqualified | Evidence gap | 10-check P6 probe + recording | `order11-p6-interactions.json` |
| 10 | Workspace "no agents" during qualification | Not a defect | Correct fail-closed behaviour; E2E asserts diagnostic, hidden shell, 0 agents | E2E check 02 |
| 11 | Mobile media query reported "missing canvas" | Not a defect | Probe-timing artifact; mobile reaches `READY` in ~5 s | E2E check 14, P6-09 |
| 12 | `npx` resolved a sibling worktree's wrangler and wedged port 8789 | Operational hazard | Use the worktree-local `.\node_modules\.bin\wrangler.cmd`; documented | This document |

## Regression gates

| Gate | Result |
|---|---|
| `npm run test:factory-twin` | 303/303 pass |
| `npm run test:order11` | 26/26 pass |
| `npm run test:platform` | 1050/1050 pass |
| `npm run test:web` | 382/382 pass |
| `npm run test:bi` | 56/56 pass |
| `npm run test:design-intelligence` | 11/11 pass |
| `npm run test:composite-laminate` | 6/6 fixtures pass |
| `npm run lint` | 1265 files checked, pass |
| `npm run verify:web` | pass (dev Worker stopped, `.wrangler/` cleared) |
| Browser E2E | 15/15, 0 page errors |
| P6 interactions | 10/10, 0 page errors |

Remote CI (GitHub Actions, `Factory Twin qualification`, run
[48176808965](https://github.com/vyndivybes/vaos/actions/runs/48176808965),
head `f849c2f3`): **success** — focused factory-twin regression 303/303,
syntax qualification 1265 files, full repository regression 29 test files /
3728 tests, 0 failures. The workflow runs on `pull_request`; the consolidated
PR is draft [#784](https://github.com/vyndivybes/vaos/pull/784).

## Authorization dependencies

1. **Founder decision on the dev credential.** Either (A) supply the production
   `VAOS_DB_RPC_SECRET` to the local RC/Order 11 `.dev.vars` for live
   control-plane qualification, or (B) approve applying the dev-credential
   migration and provisioning one scoped local-dev key. Until then,
   `CONTROL_PLANE_FUNCTIONAL_PASS` cannot be claimed and only the fail-closed
   path is proven.
2. **Production migration review.** `20261209120000_local_dev_readonly_credential_v1.sql`
   must be reviewed and approved before application; it has not been applied.
3. **Enterprise BI / digital-thread live sources.** Live signed records are
   required for `ENTERPRISE_BRIDGE_FUNCTIONAL_PASS`.
4. **Visual acceptance.** Founder review of authenticated screenshots and the
   interaction recording.
5. **PR merge and deployment.** Not performed; rollback path below is prepared
   but unexecuted.

## Deployment / rollback procedure (prepared, not executed)

Deploy (after approval): merge the consolidated PR to `main`; apply the additive
migration in a reviewed transaction; provision no credential without the founder;
deploy the Worker; re-run the authenticated E2E against the deployed origin;
confirm `/api/control-plane`, `/api/enterprise-bi` and `/api/factory-digital-thread`
return live projections or explicit HOLD.

Rollback: redeploy the previous Worker version; the migration is additive and
leaves existing tables and primary-key paths untouched, so it can remain in place
while the dev credential is disabled or revoked (`revoke_dev_credential`). No
destructive down-migration is required for rollback.

## Limitations

- P0 was qualified against PGlite with stubbed Supabase roles, not production
  Postgres; production provisioning is pending approval.
- Live workspace agents, live enterprise BI and live digital-thread frames are
  unobservable without credentials; every such lane is explicitly HOLD/UNAVAILABLE.
- Visual/aesthetic acceptance is a human judgement and remains pending.
- The interaction video is gitignored (17 MB); its SHA-256 is recorded in
  `order11-interaction-recording.json`.
- The draft PR is based on `45504f14`; `main` has advanced since, so GitHub
  reports it conflicting. Making it mergeable is a separate reconciliation
  decision and was deliberately not attempted here.
