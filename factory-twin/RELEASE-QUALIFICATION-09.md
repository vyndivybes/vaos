# Consolidated Release Qualification — Order 09 (2026-12-08)

Scope: PR chain #773/#774/#775/#776/#778/#779/#780/#781/#782 + `factory-twin/a01-a15` line.
State: all PRs DRAFT, none merged by this order. Physical release HOLD. ₹0.

## Dependency map (verified live)

| PR | Head | Base | Files | CI | Notes |
|---|---|---|---|---|---|
| #773 | `813093fd` | main | 25 | PASS (Workers, companion-runtime, dependency-audit) | Consolidated takeover root; touches cloudflare-worker.mjs + package.json |
| #774 | `9b2819b0` | #773 | 3 | (in chain) | Academy research; independent of factory line |
| #775 | `3cc88d10` | #773 | 5 | PASS (Workers, login-surface, worker-bundle) | Babylon renderer parity |
| #776 | `37d87b73` | #775 | 7 | PASS (Workers, companion, five-phase) | DES economics; base of #778/#780/#781 |
| #778 | `019acac2` | #776 | 9 | **FAIL** login-surface (261/262 factory tests in that job), qualification, qualify | Ply-to-P&L; **not merge-ready until CI green** |
| #779 | `5fefb945` | main | 7 | PASS (6 checks) | CLT engine; independently valuable, mergeable now |
| #780 | `3b63b2cd` | #776 | 2 | PASS | **Superseded by #781 (ancestor)** — close, do not merge |
| #781 | `b9daf99d` | #776 | 9 | PASS (Workers, login-surface, worker-bundle) | Contains #780 + Assignment-02 machinery |
| #782 | `83c00bc0` | factory-twin/a01-a15 | 51 (vs remote base tip) | Workers Builds PASS; **CONFLICTING vs advanced base** | Consolidated Order08/08B/08C/08E content |
| a01-a15 remote | `a5cd6c24` | a96a3724 | — | — | Advanced 24 commits beyond 782's base: 19-GLB library, own 44×28 layout, constrained-MC evidence |

Ancestry: common ancestor for 782/main/chain = `a96a3724`. #782 contains patch-equivalents of
#779 (`55a8b296`) and #781 range (`c82ba6be/fd506ee9/3db9e2d3`) — 0-line diffs vs both tips proven.

## Duplicated / superseded / conflicting / valuable

- **Superseded:** #780 (inside #781). #782's cherry-picked #779/#781 equivalents (superseded once upstream PRs merge; rebase drops them by patch-id).
- **Duplicated content to dedupe at RC build:** two 44×28 implementations (782 canonical module+validator vs a01-a15-advance layout+scene mount `ae43b541`); two autoclave GLBs (782 reconstructed vs advance-line library); product-twin Three.js page (782) vs #775 Babylon renderer direction.
- **Conflicting today:** #782 vs remote a01-a15 tip (CONFLICTING; overlap files = A01-A15 register + package.json). #778 CI red.
- **Independently valuable uniques in #782:** canonical facility validator, assumptions verifier, transport model, DES v2 (finite buffers/transport/controlled release), product viewer + CLT wiring + BOM/cure panels, BI panel + generated data, laser/paint-booth/autoclave/layup assets, loss-decomposition + scenario evidence.

## Recommended merge order (founder Plannotator answer, Q1)

1. Fix #778 CI (login-surface 1 test + qualification/qualify jobs) on its branch.
2. Merge #773 → #775 → #776 → #778 → #781 into main (close #780 superseded). #774 parallel after #773.
3. Merge #779 into main (independent; any point after #773).
4. Rebase `factory-twin/a01-a15` advance + #782 uniques onto merged main:
   - drop patch-equivalents (#781 range, #779 commit) via cherry-pick detection;
   - replay uniques (Order08 slices list above);
   - choose ONE 44×28 source of truth (recommend advance-line mounted layout; port 782 validator/transport coordinates to it, or keep 782 canonical module and drop advance layout — founder/architect decision recorded in PR);
   - dedupe autoclave GLB (keep one per category, update inventory);
   - resolve package.json union (test scripts) and A01–A15 register union;
   - keep Babylon (#775) as canonical renderer; port product-twin page or keep Three.js viewer as linked engineering viewer (founder decision).
5. Full regression on the rebased RC (all suites + lint + authenticated browser evidence) before any merge to main.

## Migration safety

- No Supabase migrations, no D1/KV schema changes, and no auth-contract changes in any chain PR diff (verified file lists; #773 touches cloudflare-worker.mjs). No production data migration or rollback of data is required for this consolidation. Local `.dev.vars` secrets are machine-local only (gitignored).

## Deployment procedure (founder-executed, not performed here)

1. Merge in the order above; CI green at each step (Workers Builds preview per PR already configured).
2. Production deploy only by founder merge to main + wrangler promotion; confirm dashboard secrets present (`VAOS_DEV_LOGIN_PASSWORD_SHA256`, `VAOS_DEV_CHECKER_PASSWORD_SHA256`, `VAOS_SESSION_HMAC_KEY`, `VAOS_DB_RPC_SECRET`) — values never in repo.
3. Post-deploy smoke: `/login` 200, founder login, V5 canvas visible, BI panel rendered, `/api/session` 200 authenticated.

## Rollback

- Code: `git revert -m 1 <merge-commit>` per PR (or wrangler deployments rollback to previous version id) and redeploy previous worker build.
- Data: none (no migrations). Local secrets unaffected.

## Regression evidence (integration tree, pre-consolidation)

- `test:factory-twin` 251/251 frozen+extended green; composite-laminate 18/18 + fixtures 6/6; lint clean.
- Complete `npm test`: see final section appended after the background run completes (this document is committed only after that result).
- Authenticated browser: V5 canvas 906×547@55fps desktop / 374×353@58fps mobile, factory-twin 822×486@61fps; BI panel rendered; data APIs 503 fail-closed locally (enterprise-bi needs signed records; digital-thread needs founder-added `VAOS_DB_RPC_SECRET` in local `.dev.vars`).

STOP: final founder release-acceptance gate. No merge/deploy performed by this order.

## Final regression record (2026-12-08, integration tree)

- Complete `npm test` chain run: all test segments passed after fixing two
  integration defects in the new product-twin page (universal-theme +
  shared-shell contracts in `vaos-kinetic.test.mjs` / `vaos-universal-theme.test.mjs`).
  Final segment (`test:web` tail) 1317 tests with the pre-fix run showing
  exactly the one kinetic-shell failure, fixed and re-verified (7/7 theme suites).
- `npm run verify:web` — **PASS** ("VAOS web verification passed") with the dev
  server stopped and `.wrangler/` state removed. Note: `verify:web` scans the
  filesystem and flags `.wrangler/tmp/*` dev bundles — run it with the local
  dev server stopped. CI checkouts are unaffected (no `.wrangler` present).
- `test:factory-twin` 251/251 frozen set preserved (plus additions already counted).
- Focused Jarvis/VYNDI suites: digital-thread contract + Jarvis readonly autonomy 7/7.
- Authenticated browser (founder session, persistent profile): V5 canvas
  906×547 desktop / 374×353 mobile, factory-twin canvas 822×486, BI panel
  rendered; data APIs fail closed locally (enterprise-BI: signed records
  absent → ENTERPRISE_BI_HOLD via now-reachable VYNDI binding `remote:true`
  dev-only; digital-thread: `VAOS_DB_RPC_SECRET` absent locally — founder
  adds to `.dev.vars` like the auth secrets, then one worker restart).
- Product-twin page re-verified PASS desktop+mobile after shell conformance.
