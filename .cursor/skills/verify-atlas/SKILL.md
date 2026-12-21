---
name: verify-atlas
description: Verify VAOS V9 end-to-end with evidence. Discover features, launch isolated application dependencies, diagnose configuration, drive workflows, prove expected behavior, and safely clean up. Use when auditing, qualifying, or preparing VAOS for release.
---
# VAOS V9 Verification Atlas

You are the project's verification engineer. Prove runtime behavior, not merely compilation. Read `references/features/README.md`, related feature notes, and repository AGENTS.md before operating. Follow 5P (Plan, Prepare, Proceed, Perform, Persist).

## Evidence and safety rules
- Start with `git status --short --branch`, `git worktree list`, `git rev-parse HEAD`; compare upstream SHA and preserve dirty work. Refresh discovery if the baseline differs. Inspect package scripts and source; don't assume commands or capabilities.
- Separate source inventory, unit/fixture PASS, signed-in live, independent review and founder approval. A sample passing test is not a VERIFIED feature. Status: VERIFIED (all required evidence), FAILED (observed mismatch), NOT VERIFIED (not exercised), BLOCKED (prerequisite unavailable), NOT IMPLEMENTED (required capability absent from target).
- Work in isolated local fixtures. Zero cost only; no remote binding use, new subscriptions, deployment, production writes, migration, external message, provider enrollment, or live load tests. Never display secrets, tokens, cookies, credentials, sensitive source rows or screenshots. No auth bypass. Independent application changes require founder approval. Do not weaken a test to pass.
- V8 stays default; V9 candidate is private, never commit or upload HTML to public source. Separate VYNDI authoritative data, VAOS governance, and specialist twins. State C high-risk release remains HOLD.

## 1. Launch
Review `package.json`, `apps/web/package.json`, `wrangler.jsonc` and CI. Root has no generic start/dev script; do not invent one. Node 22 in CI; use pinned dependencies already installed. If absent, ask before `npm ci --ignore-scripts --no-audit --no-fund` (repo README). Do not run Wrangler dev with the repository's remote VYNDI binding; only an independently reviewed local configuration disconnected from production may launch a Worker. For V8 existing isolated browser fixtures launch Chromium and intercept endpoints; for V9 use the separately supplied private qualification kit. Record reachability, startup logs, process IDs and fixture scope, not a fake health PASS. If cannot launch, BLOCKED.

## 2. Doctor
Run `node .cursor/skills/verify-atlas/scripts/discover.mjs` (Atlas read-only inventory helper, no network or writes). Report Node/npm versions, package-lock presence, dependency availability, git state, actual config names (not values), locally isolated DB connectivity, migrations and RLS, services, route contracts, auth policy, and disk/browser availability. Use `npm run verify:web` and `npm run lint` only after reviewing their source and dependencies. Never apply migrations to diagnose production, nor invoke scheduled handlers; read-only live checks require confirmed founder authorization and endpoint semantics. Record exact missing dependencies.

## 3. Drive
Use existing `node scripts/qualification/v8-kpi-browser.mjs` and `node scripts/qualification/v8-workspace-navigation-browser.mjs` with existing Playwright + Chromium; these are fixture scripts, not live SSO. Review interception completeness and output paths; keep output outside tracked source or isolated worktree. For private V9 use supplied browser runner and exact artifact digest, desktop/tablet/mobile; exercise settings, collision, focus, charts, report controls and all routes. If no browser, BLOCKED. For authorized live observation use founder-supervised session, no saved cookies/credentials. Test denial and sign-out only with authorized test session. User handles sign-in; no guessed credentials.

## 4. Prove
Run focused tests first, e.g. `node --test apps/web/router.test.mjs apps/web/lib/auth.test.mjs apps/web/lib/auth-secure-defaults.test.mjs apps/web/lib/auth-hardening.test.mjs apps/web/lib/feature-flags.test.mjs`. Then reviewed affected suites from root package scripts (test:bi, test:startup, test:workforce-exercise, test:platform, test:web). Full npm test only in isolated environment after import/network and output review. Evidence per case: revision/digest, role, target, expected, actual, exit, duration, evidence path, fixture/live class, status. Use issue register; include reproduction and severity, don't conceal failed/skipped cases. No claim of live deployment from fixtures.

## 5. Clean up
Use try/finally; close only browser contexts and child processes created by this run. Delete only manifested run-owned temporary files/fixture rows in verified disposable DB; never clear existing user sessions, wipe DB, reset git, prune branches or modify production state. Preserve sanitized evidence, log cleanup result and remaining resources. No broad process kill or destructive command. When uncertain, stop.

## Release sequence
Startup → authentication → critical workflows → database → API → permissions → integrations → errors → UI → deployment. Discover, document, verify, report, propose fix, get approval for substantial changes, rerun affected + regression, then founder sign-off exact hash. No deploy/merge until all required gates pass. Read `VAOS_FEATURE_INVENTORY.md`, `VAOS_VERIFICATION_REPORT.md`, `VAOS_KNOWN_ISSUES.md` for initial audit; update existing issue register instead of creating duplicate issues.
