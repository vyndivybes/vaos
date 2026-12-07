# Product Twin Visual Specification — Frame and Fork (Issue #777)

Status: `SPECIFICATION_ONLY` · `PHYSICAL_RELEASE_HOLD`
Target Workspace: Accepted VAOS V3 (`/v3/`) and canonical Babylon.js renderer (`apps/web/factory-command-v5-babylon.mjs`).
Language Standard: ASD-STE100 Simplified Technical English.

## 1. Scope and Constraints

1. Reuse the accepted VAOS V3 glassmorphic workspace and canonical Babylon.js renderer.
2. Do not create a separate website or duplicate simulation engines.
3. Do not generate false CAD geometry, synthetic material properties, or fabricated stress results.
4. Display explicit evidence state (`REFERENCE`, `SYNTHETIC`, `APPROVED`, `MEASURED`) on all geometry, ply, and solver overlays.

## 2. Visual Architecture Modules

### 2.1 Interactive Product Geometry
- Load approved STEP-derived GLB assets into a dedicated Babylon.js `TransformNode` (`vaos-product-twin-root`) inside the V3 stage.
- Preserve source scale (SI meters) and coordinate frame.
- Support orbit, pan, zoom, and part isolation without replacing the factory floor scene.

### 2.2 Exploded Assembly Views
- Group frame, fork, steerer, dropouts, and bearing seats as child meshes under `vaos-product-twin-root`.
- Interpolate explosion offset vectors along the canonical assembly axis using a bounded slider (`0%` to `100%`).
- Display part IDs and BOM revision tags only from canonical VEDM/VYNDI OS records.

### 2.3 Composite Ply Visualization
- Render ply zones as color-coded translucent shell overlays mapped to region IDs (`head-tube`, `down-tube`, `bottom-bracket`, `fork-blade`, `crown`).
- Provide a layer/ply selector showing ply index, fiber orientation (`0°`, `±45°`, `90°`), and nominal thickness.
- Hide or lock ply overlays when approved layup data is absent.

### 2.4 Laminate Section Views
- Provide a Babylon.js clipping plane (`scene.clipPlane`) controlled by an axis/offset slider to slice the frame or fork.
- Render a synchronized 2D cross-section legend showing ply stack order and resin/fiber volume fraction from approved records.

### 2.5 Structural Stress Visualization
- Map verified solver results (for example, CalculiX or Code_Aster) to vertex colors on the product mesh.
- Display a calibrated scalar bar with units (MPa), load case ID (ISO 4210), solver version, and timestamp.
- Show `NO_APPROVED_SOLVER_DATA` when no verified solver receipt exists; never render fabricated stress plots.

### 2.6 Tooling and Mould Visualization
- Render upper/lower mould halves and bladder/mandrel geometry in wireframe or translucent glass material around the part.
- Link mould IDs to cure lot and release-agent status.

### 2.7 Manufacturing Process Visualization
- Synchronize product twin state with existing Factory DES and Kamal-Sourour/DiBenedetto cure physics (`apps/web/factory-twin-cure-physics.mjs`).
- Highlight active process stage: `KIT_CUT` → `LAYUP` → `AUTOCLAVE_CURE` → `CNC_TRIM` → `NDT_INSPECT` → `PAINT_BOND`.

### 2.8 Product Serial-Number Genealogy
- Bind each rendered instance to a read-only signed factory thread serial number (`packages/contracts/factory-digital-thread.mjs`).
- Display material lot, freezer out-time, cure cycle ID, trim/NDT status, and NCR/CAPA holds in the V3 right-hand inspection panel.
