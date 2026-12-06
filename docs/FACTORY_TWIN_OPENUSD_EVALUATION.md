# Factory Twin: NVIDIA Omniverse, OpenUSD & PhysX Evaluation (Zero-Cost Constraint)

Status: Stage 1 Architecture Evaluation (Wave 2 / A06). Does not replace VAOS's browser Three.js renderer or authorize paid cloud infrastructure.

## Evaluation Summary

| Technology | Zero-Cost Local Fit | Browser Runtime Compatibility | Recommendation for VAOS |
| :--- | :--- | :--- | :--- |
| **OpenUSD (`.usd` / `.usdz`)** | Open-source (Apache-2.0); native import/export in **Blender 5.3** | Not natively parsed by WebGL; requires conversion to `.glb` (glTF 2.0) for zero-bloat Cloudflare Assets delivery | **Adopt as offline authoring interchange** alongside Blender 5.3 + `CLI-Anything` (`cli-anything-blender`), exporting `<250 KB` `.glb` runtime meshes with SHA-256 provenance manifests. |
| **NVIDIA PhysX (via Omniverse / Isaac Sim)** | Free local SDK / Omniverse Launcher on RTX GPUs; heavy VRAM footprint (>8 GB) | Not suitable for Cloudflare Workers or 16 GB workstation browser runtime | **Defer to offline qualification only** (FT4 virtual commissioning); keep VAOS's deterministic JS stochastic DES (`factory-twin-des-v3.mjs`) and CFRP cure physics (`factory-twin-carbon-sim-v2.mjs`) authoritative in-browser. |
| **Three.js / Babylon.js** | Open-source (MIT / Apache-2.0) | Native WebGL2/WebXR in `apps/web/vendor/three.module.min.js` | **Retain existing Three.js** (`factory-command-v5-scene.mjs`) as the single browser renderer per `VAOS_VISUAL_WORKSPACE_STANDARD.md`; do not introduce a duplicate Babylon.js runtime. |
