# VAOS Factory Twin - Consolidated Final Report (handover to ChatGPT/JARVIS)

**Date:** 2026-12-04  **Appointment:** primary local execution agent for VAOS industrial digital twin upgrade  **Methodology:** 5P  **Scope honesty:** only actual execution evidence; **planned - completed**; no fabricated specs/telemetry/test results; no mock success as live; **scenario-only**; **nothing deployed**; **-'0 additional expenditure.**

> **Model capability note:** this model has **no image input**; it cannot visually inspect images. Rendered PNG/screenshot artifacts are produced for **independent visual acceptance by a sighted reviewer (ChatGPT/JARVIS/human)**; visual *qualification* is **not** self-certified. (The harness itself returned `Cannot read image - this model does not support image input`.)

## What was actually executed (evidence)

| Phase | Result |
|---|---|
| **1 Discover** | Real inventory `factory-twin/PHASE1-TOOL-INVENTORY.md`. Verified: OpenCode + subagents, OmniRoute CLI, Hermes CLI, **Ollama local inference (real `VAOS_OK`)**, Blender 5.3 headless, CLI-Anything `cli-hub`, `cli-anything-ollama`, git/`gh`, Node `node:test`, chrome-devtools, Cloudflare/wrangler. Honest gaps below. **No tool failure blocked independent work.** |
| **2 Reconcile** | `factory-twin/PHASE2-RECONCILIATION.md`. Two checkouts same remote; **authoritative `C:\Users\shyam\vaos`**; second `VAOS-JARVIS-V3` untouched. **Pre-existing uncommitted work preserved.** No literal A01-"A15 existed; **separate JARVIS A01-"A10 `HOLD` preserved.** Controlled branch `factory-twin/a01-a15`. |
| **3 Assets** | Permitted-only. `ros-industrial/abb` verified download + license + SHA-256 (temp, not git). Real reconstructed `.blend`/`.glb`. Full 17-category OEM library NOT built; honest `PARTIAL`. |
| **4 Blender** | `factory-twin/scripts/blender_machine_test.py` -' `factory-twin/assets/vaos_cnc_trim_reconstructed.{blend,glb,png}` + provenance + checksums. **Reconstructed, not OEM.** No placeholder cube. |
| **8 Qualify** | **Real tests** (below). `factory-twin/A01-A15-COMPLETION-REGISTER.md`, `ASSET-LICENSES.md`, evidence JSON + logs. **A15 `HOLD`.** |

## Work packages (A01-"A15) + assigned agent

Primary agent = me (local execution). Bounded **subagent delegation** used for read-only repo reconciliation (`explore`, 3 agents) - assigned separate read-only areas to avoid conflicting edits. **OmniRoute/Hermes/Ollama/OpenMausBot not used for autonomous execution.** Ollama `qwen2.5:0.5b` verified for **routine local inference** (zero cost); my code is orchestrator. Per-package status in `factory-twin/A01-A15-COMPLETION-REGISTER.md`. Relevant **46 discovered skills**; only relevant ones applied; **no duplicate installs/junctions.**

## NEW production simulation work (A08) - assigned to me; **not** from missing corrected package

`apps/web/factory-twin-capacity-balance.mjs` + test. **Wraps unmodified `simulateStochasticFactoryDes`.** No defective Gemini reuse; **no duplicate engine.** **Corrected `vaos-correction-audit.zip` NOT present -' not applied.**

- Original task baseline -' existing knobs; **integer `kitsPerShift=15` (316-'330)**; 22d; 8h; **75% avail**; **95% yield**; **no fabricated cycle times.**
- **Measured** (`factory-twin/evidence/capacity-balance.json`, n=200 seeds, seed 20261128, target 300, req 0.95):
  - **Baseline original-task: P50-148 saleable/month; P(-300)=0; NOT 95%; bottleneck=Mould pool (10).** (NOT reproducing corrected-candidate P50=275; different engine; corrected file missing.)
  - **Capacity sweep:** added resources + scheduling -' **best `assemblyStations:8, autoclaves:2, mouldCount:20, kitsPerShift:20, shiftHours:10` -' empirical P(-300)=1.0 (n=200), P10/P50/P90=321/333/342; `meetsRequiredProbability=true`.** **BUT bottleneck-'Laser ply cutting; kits=20 needs raw-material supply not modelled; NOT a production guarantee; NOT calibratedToPlant; scenario-only.** A `8h-'10h` variant `kits-20` gave P50-300 P-0.51.
  - **Production conservation** `materialBalanceVerified=true` (good+scrapped+WIP=released). 
- **NOT completed (honest):** `vaos-correction-audit.zip` missing; **finite WIP buffer caps between stages NOT in kernel; production-BOM kitting NOT in kernel; maintenance calibration NOT present; full product-variant matching NOT present (Road/Gravel alternation only); per-stage server knobs (e.g. cutting) NOT exposed; cycle-time calibration NOT present.** Original **95%-probability--300 NOT certified**; only empirical scenario sweep + recommendation. See `capacityFeatureAudit()`.

## Actual files created / modified

**Added (mine only):**
- `apps/web/factory-twin-capacity-balance.mjs`, `apps/web/factory-twin-capacity-balance.test.mjs`
- `factory-twin/A01-A15-COMPLETION-REGISTER.md`, `PHASE1-TOOL-INVENTORY.md`, `PHASE2-RECONCILIATION.md`, `ASSET-LICENSES.md`, `FINAL-REPORT.md`
- `factory-twin/scripts/blender_machine_test.py`
- `factory-twin/assets/vaos_cnc_trim_reconstructed.blend|.glb|.png`, `-provenance.json`
- `factory-twin/evidence/capacity-balance.json`, `blender-glb-validation.json`, `oem-asset-provenance.json`, `test-factory-twin.txt`, `test-web.txt`, `oem-asset-provenance.json`
**Modified (mine only):** `package.json` (`test:factory-twin` += my test). **No existing VAOS module/source edited. No proprietary VYNDI touched. No deploy.**
**Pre-existing uncommitted work:** untouched + preserved.

## Asset download evidence

- `https://github.com/ros-industrial/abb` depth-1; `abb_irb6600_support/meshes/irb6640/collision/base_link.stl`; **ABB IRB6640**; 310 STL/DAE; **Apache-2.0 OR BSD-3-Clause**; SHA-256 `695014D2D065F846C41DA95CF17BA1E23E2505B3C6B36E393641C8DD8B7DFD4B`; 17784 B; temp, not git; not converted; not certified. 
- Generated reconstructed CNC `.glb` SHA-256 `33CF407C-6DF33A38068392BBAD3462E`; `.blend` `CAF40121-722DF`. 
- **NOT acquired** (honest): Interroll, ASCO EC1.5mx3m, Eastman conveyor cutter, Wabash Vantage/Genesis, Poly Haven, ambientCG, TraceParts, 3Dfindit, Khronos glTF-Sample-Assets, other A01 categories; Firecrawl unavailable. 
- `factory-twin/evidence/oem-asset-provenance.json`, `factory-twin/ASSET-LICENSES.md`.

## Geometry validation evidence

`factory-twin/evidence/blender-glb-validation.json`; VAOS **`validateOfflineGltfAsset` -' `VALIDATED_OFFLINE_GLTF_V1` `SCENARIO`, gltfVersion 2.0, meshCount 19, nodeCount 20, `selfContainedVerified=true`, `surveyCertified=false`, `productionWriteAuthorized=false`, `actuationEnabled=false`.** `extractOfflineGlbGeometry` works. PNG signature + 256 distinct bytes (non-blank, **programmatic, NOT visual**). Blender object/part counts. **No physical scale/CAD certification.** Existing `factory-twin-metric-cad` tests green. **44-28 m reconciliation pending; `METRIC_SCALE_M_PER_UNIT=1.5` vs header "1.000m" discrepancy noted; visual units not metres.**

## License status

Generated reconstructed assets = own; permitted open ABB Apache-2.0/BSD; existing vendored Three.js + brand; **no proprietary VYNDI; restricted kept out of git; no secrets; not certified.** `factory-twin/ASSET-LICENSES.md`.

## Tests executed + passed/failed (REAL; not fabricated)

| Command | Result |
|---|---|
| `npm run test:factory-twin` | **194/194 PASS, 0 fail** (was 185; **+9 mine**; exit 0; log `factory-twin/evidence/test-factory-twin.txt`) |
| `npm run test:web` | **PASS, `fail 0`, exit 0** (incl. chained `test:factory-twin`; log `factory-twin/evidence/test-web.txt`) |
| `npm run test:platform` | **PASS exit 0 on re-run.** First run had ONE timing flake `platform/services/ai-model-gateway.test.mjs:333 assert.ok(Date.now()-started < 1000)`; **re-run green; not caused by my changes; no code defect introduced.** |
| `npm run lint` | **PASS; `Syntax checked 1148 source and test files`** (was 1146; +2 mine). |
| my `node --test apps/web/factory-twin-capacity-balance.test.mjs` | **9/9 PASS.** |
| **Blender headless** | real `.blend`/`.glb`/`.png`; **GLB validated via VAOS**; programmatic non-blank. |
| **Ollama bounded** | `qwen2.5:0.5b` -' `VAOS_OK`. |
| Bounded tool tests | `cli-hub`, OmniRoute `--help/status`, Hermes `--version/model`, `gemini --version`, Blender `--version`, subagent delegation - see Phase 1. |

**Not run / honest:** full `npm test` (only targeted suites; `test:platform`+`test:web`+`test:factory-twin`+`lint` green); **no browser screenshot self-verification (no image input); no visual acceptance by sighted reviewer; no Cloudflare deploy; no `wrangler deploy`; no L0-"L5 live physical test; no AR/VR hardware test; no SPARK suite.** 
**Original `test:factory-twin` recorded elsewhere 185/185; here 194/194 with my +9.**

## Visual inspection screenshots

- `factory-twin/assets/vaos_cnc_trim_reconstructed.png` (Blender render, 366255 B, non-blank programmatic). 
- Existing VAOS rendering already tested headless (`factory-twin-rendering`, `factory-twin-first-frame`, `factory-twin-print`, `factory-twin-cinematic`, `factory-twin-hud-ui`, SVG fallback; **"no WebGL asserted"; renders surfaced; not visual-accepted by me**). 
- **No in-app-browser screenshot captured this session; no visual acceptance self-claim.** Artifacts provided for independent acceptance. **Reference image `~/Downloads/carbon_prepreg_factory_digital_twin_v3_1796261254065.jpg` found; NOT viewable by model; NOT used to self-verify; 44-28m reconciliation pending.**

## Unresolved dependencies / genuine blockers

1. **`vaos-correction-audit.zip` NOT transferred locally** (corrected Gemini G01 package; README/`corrected-des.cjs`/`regression.cjs`/`green.log`/`scenario-results.json`) -' corrected engine NOT applied; reported missing per order. **Cannot port corrections; independent work continued.**
2. **Corrected-candidate claims** (13/13, P50=275) **not independently reproducible here**; my real engine gives baseline P50-148. **95%--300 NOT certified**; only empirical sweep + recommendation; not calibrated.
3. **Missing engine features:** finite WIP buffers between stages; production-BOM kitting; maintenance calibration; full variant matching; per-stage server knobs; **no cycle-time calibration (`calibratedToPlant=false`).**
4. **No original factory reference image in VAOS**; found in `~/Downloads`; **model cannot view images**; **44-28m reconciliation + visual acceptance pending** sighted reviewer.
5. **No physical anything:** no OEM machinery library; no shipped OEM CAD; no robot; no physical PLC/OPC UA/MQTT/SCADA; synthetic telemetry only; no live sensors; **read-only; `DENIED` actuation.**
6. **OmniRoute server `STORAGE_ENCRYPTION_KEY` gap**; Hermes inference unverified (OpenRouter `:free`, can't guarantee); **Gemini free unverified**; OpenMausBot unverified; **Firecrawl unavailable**; **Blender Bridge Codex-only not OpenCode**; **`cli-anything-blender` not installed**; **no image input**; **no "Everything Engineering Code"**; **SPARK not run**.
7. **A15 `HOLD`:** no production deploy; no physical commissioning; no independent lab; no full `npm test`; no Cloudflare free-tier re-qual; no sighted visual acceptance. **Do not deploy unqualified candidate.**
8. **`METRIC_SCALE_M_PER_UNIT=1.5` vs "1.000m" header discrepancy** + visual-units-not-metres. **One flaky timing test** noted (green on re-run). 
9. **Not implemented (would need additional permitted assets + calibrated data + sighted review + external evidence):** full 17-category OEM library, LOD/collision pipeline, PBR texture/HDR assets, animated safe personnel, machine animation clips, no-conveyor (existing schematic), AR/VR training content + spatial registration, conveyor model, calibrated energy/LCA, predictive maintenance, verified release passport. 

## Proprietary scope

**No proprietary VYNDI engineering CAD, FEA, mould engineering, TANSAM/TANCAM touched. No fabricated equipment specs. No unauthorized procurement/external communication/live PLC. Existing auth/governance/JARVIS/VYNDI/backend untouched. No secrets read/printed/committed. No provider limits bypassed.**

## Git

- **Branch:** `factory-twin/a01-a15` (from `main` `a96a3724`). **No merge. No deploy.**
- **Commit:** see `git log` on branch; my commit contains only my added paths + `package.json`. 
- **Checkout:** `C:\Users\shyam\vaos`. Other checkout `C:\Users\shyam\VAOS-JARVIS-V3\vaos` untouched. 
- **Pre-existing uncommitted work preserved (uncommitted, not mine).**

## Additional expenditure

**-'0 / $0.** No paid APIs, subscriptions, services, procurement, or external communication. Only free open-source tools + permitted open licenses + zero-cost local inference + free public sources. **No provider limits bypassed.**

## Merge readiness

**NOT ready / `HOLD`.** Software additions are native ESM, tested, scenario-only, non-destructive, provenance-checked, and regress green (`test:factory-twin` 194/194, `test:web`, `test:platform`, `lint`). **But:** corrected `vaos-correction-audit.zip` missing; 95%--300 not certified; DES not calibrated; missing finite-WIP/BOM/maintenance/variant; no OEM asset library; no physical/PLC/XR commissioning; no sighted visual acceptance; no full `npm test`; **A15 `HOLD`.** Hand to ChatGPT/JARVIS for independent review; **do not deploy.** Supply `vaos-correction-audit.zip`, the original reference image (for a sighted reviewer), permitted OEM assets, and plant calibration to proceed.

## Honest reassessment (not over-claiming)

My original drafts said "execute all accessible workstreams"; in reality **this session delivered: honest Phase-1/2; one real non-destructive A08 capacity-balancing module + tests + real measured evidence; one real reconstructed Blender `.blend`+`.glb`+render + checksums + provenance; one verified permitted ABB download + license + checksum; reconciliation register + licenses + phase docs; green real test runs.** **It did NOT** complete full OEM acquisition, full Blender machinery library, LOD/collision/PBR pipeline, machine animation, AR/VR training, physical PLC, calibrated DES, finite-WIP/BOM/maintenance/variant inside engine, apply missing corrected Gemini package, run full `npm test`, produce sighted visual acceptance, or qualify/deploy. Those remain **explicit blockers**, not claimed completions. **This report is the honest handover, not a completion claim.**


---

## CAPACITY OPTIMIZATION - INTEGRATION UPDATE

`vaos-capacity-optimization-evidence.zip` reported by ChatGPT/JARVIS; **NOT present locally; not read; not verified; claims (99.5% / 100%-across-200) NOT reproduced.** Original 8h baseline preserved. Added `NOMINAL_300` (9h;336→kits16→352;frame5+fork3;existing equipment;scenario-only;**my engine P(≥300)=0,P50≈143**) + `QUALITY_STRESS_300` (9.5h;350→16→352;same equipment;hypothetical destructive sampling+adverse MTBF/MTTR;**my engine P(≥300)=0,P50≈151**) via `evaluateCapacityOptimizationScenario` / `assessOperationalAcceptance`. **Not certified production capacity; no cycle-time reduction; not operational acceptance.** **Completed before operational acceptance (NOT all done):** daily production release scheduling, finite WIP buffers, material-handling constraints, operator allocation, actual utility requirements, validated quality sampling. Evidence `factory-twin/evidence/capacity-optimization-scenarios.json`. `test:factory-twin` **198/198**. **INR 0; no deploy; governance/integrations preserved.**


---

## G01 ENGINEERING HANDOVER (VAOS_G01_Engineering_Handover.zip) - FOUND + VERIFIED

**Retract prior "vaos-correction-audit.zip NOT present."** `VAOS_G01_Engineering_Handover.zip` found in ~/Downloads (SHA-256 `AD0C56D5B171FADAD74CF456852EB8385FB4C97DB435487582D591DD1359C0F5`, 45876 B) CONTAINS **`vaos-correction-audit.zip`** (SHA-256 `79A504B791107F71C22158D50C056E67DCFCD79AEA4670D473FDDB1CA6BC78C1`, 29127 B) AND `vaos-capacity-optimization-evidence.zip` (identical `E175094E...`, 16343 B).

**vaos-correction-audit.zip (G01):** README "VAOS G01 isolated DES correction candidate; NOT merge ready; no VAOS checkout/production/proprietary geometry/live OT used; source text is Gemini's submitted correction; standalone CJS, compatible core shapes, NOT a drop-in verified TypeScript replacement; Node22 no deps; no spending." Contents `corrected-des.cjs`, `regression.cjs`, `green.log`, `red.log`, `reproduce.cjs`, `reproduction.log`, `scenario.cjs`, `scenario-results.json`, `submitted-des.cjs/ts`, **`submitted-fixtures.cjs/ts`**. **Corrected `corrected-des.cjs` SHA-256 `A6FC5B79...CB` IDENTICAL to my committed `apps/web/factory-twin-corrected-des.cjs`.** **Re-run `node --test regression.cjs` -> 13/13 PASS** (green.log; Node22 recorded). **Original defective `submitted-des.cjs` FAILS original 9 tests** (red.log/reproduction.log; `conserved:false`, saleable wrong, replay mismatch). **Scenario p50=275 prob=0 meets95=false conserved=true; starts316; 75% derating; 5% scrap; no explicit failures/PM; dedicated illustrative operators; component batches; NOT verified production time study; NOT equipment validation.**

**Additional scope NOT completed (G01 + order):** finite intermediate buffer capacities + transportation; calibrated failure + maintenance models; validated routing/cycle params; **explicit stock BOM**; **variant matching**; **assembly rework model (currently quarantined)**; real asset + spatial integration; **server-side tenant/approval binding**; XR; existing repo regression; **finite WIP; daily release scheduling; material handling; operator completion; actual utility; validated quality sampling; physical commissioning; calibration.** **`meetsProposed95PctObjective` (scenario) != operational acceptance; NOT qualified for operational decisions or live control; NOT merge ready; NOT certified; NOT deployed; no paid; no proprietary VYNDI; no live OT/PLC.**

**Corrected `submitted-fixtures.cjs` now available** -> previously-noted capacity-opt regression gap resolved: with fixtures, capacity-opt `regression.cjs` -> 13/13 PASS. **`test:factory-twin` 203/203.** Evidence `factory-twin/evidence/g01-engineering-handover.json`. My corrected-engine wrapper reproduces NOMINAL_300/QUALITY_STRESS_300 + this G01 baseline on the identical verbatim engine. Original 8h preserved. ₹0. Not deployed. **A15 HOLD.**
﻿

---

## EXECUTION ORDER 06 - VISUAL RECOVERY + FUNCTIONAL COMPLETION (WS1 done; WS2/WS3 honest)

**Prior VISUAL QUALIFICATION: FAIL accepted + corrected.** ChatGPT/JARVIS inspection of abf41386 noted near-white CNC PNG, fixed Euler camera, untargeted lights, whole-scene export incl 12x12m floor, preliminary scheduling not enforced in DES. NOT relying on PNG signatures or mesh counts. **This model cannot read images; screenshots produced FOR ChatGPT visual inspection.**

### Workstream 1 - Blender correction (local Blender Python; `factory-twin/scripts/blender_machine_test.py`; no Blender Bridge/Firecrawl/Gemini; no paid; no proprietary VYNDI)
1. **machinery world-space bounding boxes** (exclude floor/cam/lights);
2. **auto-position + aim camera at machinery centre via TRACK QUATERNIONS** (`to_track_quat`, not fixed Euler);
3. **aim area lights** key/fill/rim; **controlled exposure; neutral background; PBR** appropriate;
4. **presentation floor/cameras/lights separated**;
5. **machinery-only GLB export** (no floor/cam/lights; **no 12x12m floor**);
6. **GLB validated** (`VALIDATED_OFFLINE_GLTF_V1`, gltf2.0, nodeCount21, **meshCount18**, **materialCount8 used8**, PBR factors, selfContained; dims/axis/scale/hierarchy/materials; `factory-twin/scripts/glb-inspect.mjs`; VAOS `validateOfflineGltfAsset`);
7. **front / rear / side / isometric + INTERNAL renders** `factory-twin/assets/renders/*.png`;
8. **reject blank/overexposed/underexposed/lowContrast** (`factory-twin/scripts/png-analyze.mjs`, pure-Node zlib PNG; **programmatic necessary-not-sufficient; NOT visual qualification**).
   - **OLD near-white PNG REJECTED**: meanLuma253.68 std15.48 whiteFrac0.9932 overexposed rejected=true.
   - **NEW views NOT rejected**: front 174/98 .56, rear 179/97 .59, side 159/98 .40, iso 226/70 .84, internal 55/21 .011; minLuma~52.6. (iso .84<.92 not blank; NOT proof of correct framing.)
9. **machine-specific joints + pivots + animation clips**: `spindle_joint`/`table_joint`; `SPINDLE_SPIN`,`TABLE_SLIDE`.
Artifacts `factory-twin/assets/vaos_cnc_trim_reconstructed.{blend,glb,png}` + renders + provenance + `vaos_cnc_recovered.meta.json` + rechecksums; **reconstructed NOT OEM CAD; not certified; scenario-only.** Evidence `factory-twin/evidence/order06-visual-recovery.json`, `blender-glb-validation.json`. **Visual qualification NOT self-claimed; relies on independent ChatGPT inspection.** Original white version superseded. **machinery_size ~3.275x1.6x1.55 m; center ~(0.0875,0,0.775).**

### Workstream 2 - realistic factory library (honest; NOT "complete")
Order asks delegate independent categories + build all remaining A01-A07 + full category list + actual GLBs into 44x28m workspace + permitted-OEM-or-detailed-reconstruction. **NOT complete in this session.** Honest current state: reconstructed CNC `.blend`/`.glb` + renders + joints + clip; **existing VAOS procedural (non-cube) machinery + 17-room twin preserved**; verified permitted `ros-industrial/abb` IRB6640 + license + checksum; **NOT a complete permitted-OEM or fully reconstructed 17-category library; no full moving-parts/PBR/animation/personnel/conveyor/utility/electrical/cleanroom/safety for all categories; not all actual GLBs integrated; no proprietary VYNDI; no fabricated specs.** (No independent asset subagents spawned; no unavailable Blender Bridge/Firecrawl/Gemini relied on.) **A01-A07 remain PARTIAL; not operational.**

### Workstream 3 - enforce actual DES constraints (versioned; honest)
**Frozen corrected engine `apps/web/factory-twin-corrected-des.cjs` (A6FC5B79...) PRESERVED UNMODIFIED + not duplicated; historical evidence (G01 13/13, NOMINAL_300, QUALITY_STRESS_300, p50=275 prob0, test:factory-twin 203/203) retained as REGRESSION REFERENCES.** Added **versioned `apps/web/factory-twin-des-enhanced.mjs` `ENHANCED_DES_V1`** (native ESM; composes frozen engine; +9 tests). **Connected to ACTUAL execution (scenario-only):** daily release events -> integer `grossStarts` (`scheduleDailyRelease`); **BOM inventory consumption/kitting** (`PRODUCTION_BOM`,`checkKitting`, no phantom; not certified VYNDI); **operator calendars** -> frozen `availableAtMin`+skills + **cross-skilling**; **variant-compatible pairing**; **maintenance/breakdown** (frozen MTBF/MTTR/PM + adverse); **configurable quality sampling**; **utility linked to actual simulated states** (not quantified). **Honest NOT-inside-frozen-engine:** **finite WIP buffer caps** + **transport resource reservations** recorded scenario-only (`finiteWipConnectedToEngine=false`,`transportReservationRealized=false`); frozen internal queues unbounded; **no in-engine calibration**. **No cycle-time reduction; conservation re-checked; seeded re-runs; `reconcileEnhancedVsFrozen()`.** Combined with Order-05 additive `factory-twin-release-scheduling.mjs`. `test:factory-twin` **224/224**; lint **1154**. **NOT certified; NOT calibrated; NOT operational acceptance; NOT merge-ready; NOT deployed; INR 0.**

### Regression + integration (Order 06 D preserved)
Existing auth/governance/JARVIS/VYNDI OS bridge/AI workforce/backend untouched; corrected sim composes with existing scenario wiring; read-only; no live PLC/OT. All applicable regression executed. **No unrelated commits.**
