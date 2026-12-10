# Order 10 — Consolidated Release Candidate Qualification

Date: 2026-12-08. Branch: `release-candidate/order10` (worktree `vaos-order10-rc`), based on
`origin/factory-twin/a01-a15` @ `a5cd6c24`. **Not merged to main. Not deployed.**
Physical manufacturing release remains **HOLD**. ₹0 spend.

## P1 — Repository reconciliation (completed)

Layered integration onto the a01-a15 advance line (shallow-clone safe, patch-based):

| Layer | Source | Method | Result |
|---|---|---|---|
| L0 | `a5cd6c24` advance line | worktree base | 19-GLB library + layout + constrained MC |
| L1 | PR #773 (`813093fd`, 25 files vs main `aaae7871`) | squashed net-diff, per-file 3-way merges (base `a96a3724`) + import-closure pulls | `43fc7924`, `8590239b`, `5c566ef1` |
| L2 | PR #775 (`3cc88d10` orphan snapshot) | net diff vs `813093fd` (5 files) 3-way patch | `f3e539f9` |
| L3 | PR #776 (`3cc88d10..37d87b73`, 8 commits) | cherry-pick; package.json stage-3-way union | `701f672a` tip |
| L4 | PR #778 (`37d87b73..019acac2` + CI fix) | cherry-pick; FT3 fixture completed to canonical contract (assertions unchanged) | `27e231c8` on branch; RC `f4e66c9b` |
| L5 | PR #779 (`5fefb945`) | cherry-pick; package.json union | `5be19614` |
| L6 | PR #781 (`3b63b2cd`,`1e817c1d`,`b9daf99d`) | cherry-pick; GLB/register modify-delete resolved to #781 versions | `78fae7e0` |
| L7 | PR #782 uniques (`34cc520f`..`1b96b7cc` minus patch-equivalents) | cherry-pick each unique commit; register union-merge | `cc4aaea7`..`9c944fd8` |

#780 treated as superseded by #781 (ancestor; not separately integrated).
Patch equivalence for dropped equivalents was proven in Order 08/09 by 0-line diffs
vs both source tips (recorded in the commissioning register).

## P2 — CI defects resolved

- **#778 FT3 (all 3 red jobs, one root cause):** the new canonical-projection gate
  (`isFactoryThreadRead`) rejected the pre-contract test fixture (missing
  `schemaVersion`/`stage`/`physicalFactoryVerified`/`sourceReceipt`) before the
  signing-provider 409 gate. Fixture completed to the canonical shape production
  RPC returns; **all assertions unchanged, no handler/auth logic modified**.
  Pushed to `takeover/ply-to-pnl-evidence` as `27e231c8`; locally FT3 passes under
  both job-equivalent suites. Full #778 CI jobs (GitHub) are founder-merge-time checks.
- **#782 CONFLICTING:** resolved by construction — RC is based on the advanced
  a01-a15 tip with #782 uniques replayed; the draft PR #782 itself should be
  superseded by this RC branch at founder acceptance.
- **Pre-existing environmental failure fixed at root:** all 19 library GLBs failed
  the regenerated-hash pin due to `Math.pow` ulp variance in JSON `baseColorFactor`
  (binary buffers byte-identical — proven by diff analysis: 25 JSON diffs, all
  `baseColorFactor`). Generator now quantizes linear RGB to 12dp; 19 GLBs
  regenerated + manifest hashes refreshed (`totalBytes 347212 → 345208`).

## P3 — Asset dedupe (Babylon-compared)

Library vs Order-08 reconstructions compared with Babylon NullEngine loads
(`factory-twin/scripts/order10-asset-compare.mjs`):

| Category | Library (canonical) | Order-08 reconstruction | Decision |
|---|---|---|---|
| CURE autoclave | 36 meshes, 8 mats, ILLUSTRATIVE_KINEMATICS, 4.61×2.09×2.38 m | 13 meshes, door-swing clip, 5.76×4×2.8 m | **Library** (richer + runtime-integrated); reconstruction retired (record kept) |
| CUT ply cutter | 34 meshes, 7 mats, 4.3×1.49×1.73 m | laser gantry clip, 3.35×1.75×1.72 m | **Library**; reconstruction retired |
| PAINT booth | 53 meshes, 8 mats, no clips | door clip, 4.01×4.1×3 m | **Library**; reconstruction retired |
| LAY fork press | library `fork_press.glb` preserved | #781 verified GLB (5 real clips) | **Both kept**: library for scene, #781 GLB for prototype runtime/tests |
| LAY layup table | — | FreeCAD-sourced, exact dims | Kept (unique) |
| TRIM CNC | library `cnc_trim.glb` | Order-08 reconstructed CNC | Library canonical in scene; reconstruction retained as evidence asset |

Retired binaries removed from RC tree; scripts + `supersededBy` provenance retained.
44×28: advance-line `INDUSTRIAL_LAYOUT` (41 instances) is the geometry source;
Order-08 canonical module retained as validator; agreement enforced by
`factory-twin-layout-canonical-agreement.test.mjs` (3/3).

## P4 — Manufacturing intelligence

DES v2 finite buffers + transporter reservations + controlled release and the
enhanced constrained engine coexist; caps-off v2 ≡ frozen v1 (tested).
Preferred case (AVAIL85/8h/G330/moulds 5+3) and 9h contingency remain qualified
(Order 08D evidence); baseline 316/75% preserved. Advance-line constrained MC
evidence (`enhanced-des-constrained-*`) preserved verbatim.

## P5 — Visual architecture

Single V5 app page (no duplicate dashboard): canonical Babylon renderer from
#775/#773 with advance-line industrial scene (41 instances), BI panel restored
(Production Intelligence), product-twin Three.js viewer linked as engineering
viewer. Authenticated RC evidence (founder session profile):
- V5 desktop canvas 906×788, BI `RENDERED`, overflowX=false
- V5 mobile canvas 374×448, BI `RENDERED`, overflowX=false
- Residual errors: 3× fail-closed 503 data APIs (digital-thread needs local
  `VAOS_DB_RPC_SECRET`; enterprise-bi needs signed records) — recorded, not hidden.

Browser-blocking defect found & fixed during RC: DES scenario wrappers imported
`node:module` (`createRequire` on `.cjs`), breaking the browser module graph.
Engines now load via mechanically generated verbatim ESM twins
(`factory-twin-corrected-des.mjs`, `-v2-engine.mjs`, `-engine.mjs` for enhanced);
frozen `.cjs` files untouched. Equivalence proven identical (saleable + genealogy)
across v1/v2-tight/v2-off/enhanced parameter sets.

## P6 — Digital-thread / financial (incomplete order text — best-effort closure)

- Digital-thread: founder-only gate present; local 503 = absent `VAOS_DB_RPC_SECRET`
  (founder action: add to local `.dev.vars`, restart once — same pattern as auth).
- Enterprise-BI: VYNDI binding reachable locally (`remote:true` dev-only in
  wrangler.jsonc); returns `ENTERPRISE_BI_HOLD` for absent signed records (correct).
- Finance: ingestion contract in `factory-twin/FINANCE-INGESTION-CONTRACT.md`;
  no sourced inputs exist → lanes remain UNAVAILABLE. Nothing invented.

## Regression (this tree, 2026-12-08)

- Segment chain 0–24 (design-intelligence → academy): **ALL_SEGMENTS_DONE**, exit 0 each.
  Highlights: platform 1050/1050, web 1317 tests (1315 pass + 2 fixed-and-rerun green in segment),
  factory-twin **281/281**, composite-laminate 18/18 + fixtures 6/6, lint 1259 files clean,
  verify:web PASS (dev server stopped).
- Frozen 251 factory-twin tests preserved (suite grew to 281 via integrated suites).
- `npm test` end-to-end equivalent verified segment-wise; single-chain rerun is a founder CI step.

## Recommendation

Founder acceptance path: review this RC branch → close #780 (superseded) → merge chain
#773 → #775 → #776 → #778 (CI now repaired) → #781 → #779 → a01-a15 advance → this RC
as final consolidation (or rebase RC diff onto main directly). No production deploy
until founder acceptance. Rollback: revert merge commit / wrangler deployment rollback;
no data migration exists in any diff.
