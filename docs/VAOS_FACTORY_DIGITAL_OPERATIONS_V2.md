# Factory Digital Operations V2 — release and integration specification

## Software capability implemented

- Six-zone factory hall inherited from Factory Twin v1, with new proposed-equipment placement and bounded collision checks.
- Equipment floor-coordinate editor, suggested virtual clearance, revision export and local-browser save. Physical aisle/egress rules require an engineer and surveyed dimensions; visual units are **not metres**. Source code does not claim equipment is installed.
- Source-owned VYNDI OS digital thread registry covering inventory, manufacturing, procurement, engineering/VIBPE, quality, maintenance and dispatch. All record bindings remain **SOURCE_UNVERIFIED** until verified in a separately authenticated read-only server adapter.
- JARVIS scenario interrogation for capacity, material, delays and bottlenecks; serial genealogy questions correctly return HOLD, because no signed factory production lineage is present.
- Draft preparation only for purchase and external communication; no business mutation, purchase, email or robot/machine command.
- Carbon process model: illustrative batch cure cycle, batch size, staffed assembly stations, stock, yield losses, candidate rework, electricity and indicative per-good-bicycle cost. Bounded deterministic planning envelope, not a calibrated stochastic digital factory.
- Existing visual operations overlays, 3D scene, identity/evidence projections, ISO/IEC safety reference and standalone advanced equipment/AR/robot/vision panels remain intact.

## Critical qualifications — currently not delivered or not physically possible

- No actual CAD frame/bicycle geometry, released engineering BOM, official VIBPE revision, measured floor geometry, certified aisle clearance, or actual work-order/traceability history. Product twin is a symbolic 3D bicycle only.
- No direct MES, Store 01, QA, PLM, maintenance, HR or finance factory record ingestion; existing VAOS aggregate BI is not granular factory telemetry.
- No measured material lots, barcode scanners, QR labels, bin genealogy, purchased machinery or factory sensors. Source authorities require signed read mapping and fail closed.
- No validated machine cycle distributions, personnel rosters, batch cure process validation, resin/time-out control, queue buffer calibration or defect-model validation.
- No actual IoT, remote robotics, physical emergency-stop control, video defect model or qualified AR/VR hardware connection.
- No server-side persistence of V2 layouts. **Local browser save** is not a controlled PLM baseline; exported JSON can enter a future reviewed engineering workflow.
- All figures are assumed, user-supplied or model-generated; do not report them as live operations.

## Founder scenario and governance

Baseline: four parallel assembly stations, 90 minutes/bicycle, eight-hour shift, 75% net utilization. Main production throughput remains the existing deterministic six-stage planner; the V2 carbon envelope further constrains upstream curing and quality and must not be summed with v1 output.

Factory operations can be developed autonomously in software under existing permission, but never execute external communication or issue purchases without founder approval. Machine commands and product release require independently verified safety/quality controls.

## Qualification checklist

1. `npm run test:factory-twin` (includes layout V2, JARVIS/authority V2, composite process V2).
2. `npm run test:web`, dependency security, VAOS 5P and Cloudflare smoke.
3. Authenticated browser interactions: choose a machine, reject collisions, save/export local revision, read source HOLD panel, ask JARVIS about shortage/serial, vary curing/quality/operator scenarios, handle WebGL failure.
4. Re-run with reduced motion and mobile widths, monitor render frame cost, assess accidental browser data persistence.
5. Reconfirm Cloudflare release SHA and signed production routing; CI smoke alone is not proof of deployment or physical operation.

## Standards architecture

Adopted reference baseline: ISO 23247 manufacturing twin; IEC 62541/OPC UA for later read-only OT gateway; ISA/IEC 62443; ISO 12100 and ISO 13849 machine safety; ISO 10218 robot integration; ISO 4210 bicycle product validation. These are design references, **not certifications**.

## Prioritized next engineering integrations

- Connect approved VIBPE CAD/PLM engineering revision and safe viewer through signed VAOS/VYNDI OS read contracts.
- Add server-side signed read-only store/QA/MES adapter with lot/batch/serial record scope and evidence audit.
- Commission physical reference curing/QA cell, time studies, validated process and calibration, then refine stochastic production model.
- Consider a separately designed secure equipment registry, digital work instructions, batch traveller and barcode lineage after first authenticated operational records.
