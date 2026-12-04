# Asset provenance, licensing, checksums (A14)

**Zero additional expenditure.** Only permitted open-source assets. **No proprietary VYNDI engineering CAD/FEA/mould/TANSAM-TANCAM.** **Restricted assets kept outside public Git tracking.** No fabricated equipment specs/dimensions. **Not certified engineering CAD.** Scenario-only authority.

## Assets in this repository (generated, permitted, not proprietary)

| Asset | Origin | License | Provenance / certification | SHA-256 | Bytes |
|---|---|---|---|---|---|
| `factory-twin/assets/vaos_cnc_trim_reconstructed.blend` | Blender 5.3.0 headless, `factory-twin/scripts/blender_machine_test.py` (this session) | generated in-session; no third-party assets | `RECONSTRUCTED_VISUAL_NOT_OEM_CAD`; not for FEA/machining/certification/production release; no fabricated OEM dims; editable Blender master | `CAF401217D5016015FA350B71780E13D793E5FA46F3F7A72DC63E8CE003722DF` | 117908 |
| `factory-twin/assets/vaos_cnc_trim_reconstructed.glb` | exported `export_scene.gltf` GLB from above | generated in-session | GLB 2.0; 19 meshes; 20 nodes; `selfContainedVerified=true`; **VAOS `validateOfflineGltfAsset` = `VALIDATED_OFFLINE_GLTF_V1` SCENARIO**; `surveyCertified=false`,`productionWriteAuthorized=false`,`actuationEnabled=false` | `33CF407CDC64FD71B5A79AADD995CB9183B804BCE6DF33A38068392BBAD3462E` | 64784 |
| `factory-twin/assets/vaos_cnc_trim_reconstructed.png` | Blender EEVEE/Workbench render, this session | generated in-session | **artifact for independent visual acceptance; NOT self-verified; model cannot read images**; PNG sig + non-blank checked programmatically | `724079186FC1D780B281016C3C250ABB2A8F3C17591ED783434A3D94F967F8AD` | 366255 |
| `factory-twin/assets/vaos_cnc_trim_reconstructed.provenance.json` | written by Blender script | generated in-session | machine-readable provenance | `8C9E47A6CDFD3AEEF248065871C92CC1800005D52520220AC4000967DDC76B6F` | 1111 |
| `factory-twin/scripts/blender_machine_test.py` | authored this session | n/a (script) | reproducible local Blender Python; no network; no secrets | n/a | n/a |

## Permitted third-party downloads (verified this session; **kept in TEMP outside git**, NOT committed; NOT restricted)

| Source | Asset | License (verified) | SHA-256 | Bytes | Status |
|---|---|---|---|---|---|
| `https://github.com/ros-industrial/abb` (ROS-Industrial; depth-1 clone) | `abb_irb6600_support/meshes/irb6640/collision/base_link.stl` (ABB IRB6640; 310 STL/DAE total; visual+collision) | repo `LICENSE.Apache-2.0` + `LICENSE.BSD-3-Clause` + per-package `LICENSE`; `package.xml <license>BSD-3-Clause / Apache-2.0` | `695014D2D065F846C41DA95CF17BA1E23E2505B3C6B36E393641C8DD8B7DFD4B` | 17784 | permitted; downloaded to temp; **not converted to GLB; not certified; not committed** |

## Sources reviewed / listed but NOT acquired this session (honest)

`https://www.interroll.com/resources/cad-download`, `https://www.aschome.com/products/autoclaves/models/ec1-5mx3m`, `https://www.eastmancuts.com/products/conveyor-cutting-system/`, `https://wabashmpi.com/.../vantage-series/`, `https://wabashmpi.com/.../genesis-series/`, `https://polyhaven.com/our-api`, `https://ambientcg.com/`, `https://www.traceparts.com/`, `https://www.3dfindit.com/`, `https://github.com/KhronosGroup/glTF-Sample-Assets`. **Reachability reviewed only; no permitted machinery GLB verified + checksummed + integrated; license terms not fully verified; NOT counted as acquired. Firecrawl unavailable; no paid; plain public fetch where accessible.** Order's full source list reconciled; **A01/A02 remain PARTIAL.**

## Protected — never touched

Proprietary **VYNDI engineering CAD, FEA, mould engineering, TANSAM/TANCAM** deliverables. Existing VAOS backend/auth/governance/JARVIS/VYNDI-OS bridge. No secrets read/printed/committed. **No unauthorized procurement/external communication. No live PLC.**

## Existing VAOS asset model (scenario-only, preserved)

Vendored Three.js `apps/web/vendor/three*.min.js` + license; `apps/web/assets/*` brand (`vayu-shastr-*`, `molecular-grid.svg`, `jarvis-stage.webp`); **procedural PBR machinery**; `apps/web/vendor/THREE-LICENSE.txt`; `.assetsignore`. No shipped CAD/GLB before this session. **No reference factory image in VAOS repo** (original found in `~/Downloads`; not viewable by model).

## Honesty

`physicalFactoryVerified=false`, `productionWriteAuthorized=false`, `actionAuthorized=false`, `surveyCertified=false`, `calibratedToPlant=false`, `certified_engineering_cad=false`, `certified=false`, `SOURCE_UNVERIFIED`. Reconstructed ≠ OEM. Scenario ≠ production. Not deployed. Not certified.
