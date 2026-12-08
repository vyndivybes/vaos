# Execution Order 08 — Baseline reconciliation and checkpoint 1

Date: 2026-12-08. Branch: `factory-twin/order08-closure` (isolated worktree `C:\Users\shyam\vaos-order08`, base `2507d2d8` = `factory-twin/a01-a15` HEAD). Main checkout uncommitted work (78 porcelain entries) preserved untouched. No merge, no deploy, no push in this checkpoint.

## Repository and PR state (verified live)

- Current line: `factory-twin/a01-a15` @ `2507d2d8`. A01–A15 register reconciled in `factory-twin/A01-A15-COMPLETION-REGISTER.md` (statuses PARTIAL/HOLD as recorded there; this order does not upgrade those statuses without evidence).
- Open draft chain (all MERGEABLE, none merged by this order):
  `#773 takeover/consolidated-commissioning >> main` → `#775 (v3 renderer+DES)`, `#774` → `#776 takeover/executive-des-economics` → `#778 ply-to-P&L/cure >> #776`, `#780 >> #776` ⊂ `#781 >> #776` (Assignment 02 prototype; head `b9daf99d`). **#780 is an ancestor of #781: merge #781 only at founder acceptance; close #780 as superseded. Do not duplicate #780.** #781 is NOT an ancestor of `factory-twin/a01-a15` HEAD; its files (visual spec, equipment prototype, v3.css deltas) are not in this line.
- `#779 factory-twin/order777-composite >> main`: CLT plane-stress engine, `packages/composite-laminate/` (7 files). **Qualified in place in its own worktree: 18/18 tests PASS.** Order 08 does not duplicate it; the product viewer below injects its `analyzeLaminate` interface.
- `#771` (DES machinery motion + GLB qualification), `#772` (utility overlays + energy calculator), `#778` (digital thread/cure evidence) cover parts of Tasks C/F on the takeover line; reconciliation at founder merge time, not duplicated here.

## Assignment 07 (missing commit 64371cb)

- Commit `64371cb…` remains unrecovered (register addendum 2026-12-08 §1: absent from all local stores, bundles, remote; parent unknown). No specification artifact naming its delta was found in repo, brain transcripts, or bunches searched. **No recovery is claimed.**
- Independently identified replacement slices implemented here (starting from qualified work, tests first): canonical 44×28 m facility (C1–C3), production-assumption verifier (E), product-viewer state with CLT injection (D). Remaining #777 P0–P4 items stay as recorded gaps below.

## Implemented in this checkpoint (TDD, evidence)

1. `apps/web/factory-twin-facility-canonical-44x28.mjs` + test (6/6): canonical 44×28 m hall, all 17 existing departments preserved (derived from `COMMAND_FACILITIES`), 2 m main-aisle ring, maintenance envelopes, dispatch/receiving docks, fail-closed placement validator (outside/overlap/clearance/rotation/unknown/missing). Scenario planning geometry, not surveyed CAD. Reconciles the prior 44.1×20.0 m metric projection to the canonical 44×28 envelope.
2. `apps/web/factory-twin-assumptions.mjs` + test (4/4): derives bottleneck 14.4 units/day (FRAME_LAYUP 4×90 min and FORK_LAYUP, 8 h, 75%) → floor(14.4×22 days)=316 gross; floor(316×0.95)=300 accepted; 330 ceiling consistent between 316 and 352 no-setup theoretical. Reads corrected-DES scenario params; drift breaks tests loudly. Analytical cross-check only (DES saleable differs: batching/moulds/scrap).
3. `apps/web/factory-twin-product-viewer.mjs` + test (5/5): solid/wireframe/transparent/sectional modes (sectional gated on clip plane), component/ply selection bounded, ply overlay locked without valid schedule, CLT delegated to injected PR #779 engine (ENGINE_UNAVAILABLE fail-closed; mm→m conversion), stress view `NO_APPROVED_SOLVER_DATA` without verified receipt. No material data invented; analytical ≠ physical validation.

Regression: `npm run test:factory-twin` in worktree **239/239 PASS** (baseline was 221 pass + 1 file failure caused solely by uninstalled `@electric-sql/pglite` in shared node_modules; isolated `npm install` in worktree resolves it — wave-4-5 passes). `package.json` change is +1 line (three new suites registered; surgical edit, no reformat churn).

Browser qualification (worktree static server rooted at `apps/web`, system Chrome via Playwright): `factory-twin.html` PASS 200 both viewports (shell); `engineering-viewer.html` PASS both (canvas present, body 1550–1562 chars, no overflow); `factory-command-v5.html` PASS shell render both viewports, **canvas count 0 under static hosting** (needs worker backend/data; 1×404 each) — recorded, not claimed as interactive 3D qualification. Evidence: commissioning workspace `work-browser/pw-order08-results.json`, `pw-order08-v5-results.json`, screenshots `order08-*.png`.

## Genuinely outstanding (not claimed)

- C4–C15 beyond canonical geometry: realistic full equipment library/animation, conveyor/material handling in-engine, finite WIP caps and transport reservations inside frozen DES (register WS3 honesty), energy/environmental calibration, traceable physical qualification — sample/reconstructed/procedural state preserved as-is; physical release **HOLD**.
- D: Babylon product geometry loading, exploded/section rendering in-engine, ISO 4210 matrix, BOM/cost reconciliation — state model only in this checkpoint; PR #779 CLT + #778 thread integration at founder merge.
- E: planned-vs-simulated-vs-actual wiring, cash-flow/36-month plan — assumptions verified analytically; actuals do not exist and were not invented.
- F: V3 visual polish via Stitch is available (00D qualified); no UI redesign attempted in this checkpoint; duplicate-page elimination not yet executed.
- A07/original commit: unrecovered; replacement slices above are new work, not recovery.

## Holds

Physical manufacturing release **HOLD**. No deployment. No merge. No push in this checkpoint. ₹0 spend.
