# V8-only convergence and V3/V5 retirement contract

Founder directive, 2026-12-12. V8 is the sole presentation system. Absorb reusable engines, workflows and canonical data only. Do not migrate V3/V5 themes, CSS, decorative motion, logos, layout, application chrome or dashboard HTML into live V8. Keep the approved V8 tokens, visual identity and controls; structural changes are permitted. Security and source/actuation holds are unchanged.

## Migration boundaries

| Existing dependency | Retain / extract | Native V8 consumer | Retire only after parity |
| --- | --- | --- | --- |
| v3-spatial-evidence.mjs | constrained DES evidence projection | Factory > Native DES | V3 scenario panel |
| v3-evidence.mjs, v3-jarvis-handoff.mjs | source validation, governed draft contract | Enterprise, Academy, Workforce, JARVIS | V3 dashboard DOM and motion |
| v3-executive-scenario-ui.mjs, v3-ply-thread-ui.mjs | controller logic and validated inputs/results; extract UI-independent functions | Command, Product | legacy dialogs and styling |
| factory-command-v5-babylon.mjs, facilities, industrial layout, robotics, utility, DES modules | geometry, selection, simulation, rendering lifecycle, equipment IDs | Factory and Product | full-document factory iframe |
| factory-command-v5-operations.mjs, workbench, business-ui, scientific-lab, control-layer | operational state transitions, validation and evidence; separate DOM adapters | Factory, Quality, Enterprise | V5 menus, duplicate KPI cards and app chrome |
| engineering-thread.mjs and VAEA adapters | revision-bound CAD/material/ply/BOM and manufacturing projection | Product and Digital Thread | duplicate product controls |

A versioned filename does not make an engine legacy. Retain all transitive imports until consumer inventory and tests demonstrate a safe move to a neutral name. Never delete engineering source records, CAD, material data, event logs, provenance, test evidence or rollback history.

## Native integration

- Use one V8 route registry, one V8 control surface and one lifecycle per active renderer. Native controllers take a scoped host, state, source clients and dispose callback; do not import old page-level scripts that bind to global DOM or auto-boot. Use V8 components for every visible control and metric.
- The current migration candidate uses the existing Babylon engine directly and the V3 constrained evidence projection. Preserve source/simulation labels and observed-zero vs unknown. Renderer geometry and safety/material colors are functional semantics, not imported UI themes.
- Make a single revisioned scenario state (validated units, source revision, variant, parameters, seed and results); migrate legacy browser-storage settings only through a schema-validated adapter. Do not create new authoritative enterprise or engineering records. Invalidate dependent results on revision/input changes.
- Keep temporary specialist document embeds explicit until individual controls have native parity. They are not an accepted final architecture. No additional V3/V5 page embeds.
- Do not copy v3.css, vaos-v3-motion.mjs, factory-command-v5.css or legacy dashboard chrome into V8. Any canvas sizing, keyboard focus, label placement or fallback style needed by a shared renderer must be implemented as scoped V8 component styles, not imported legacy themes.

## Retirement sequence (fail closed)

1. Inventory all old HTML routes, hashes, scripts, styles, asset bindings, storage keys, jobs, test fixtures and consumers with source/commit evidence. Record one V8 target and a functional acceptance test per workflow, including every specialist anchor in v8-specialist-routes.mjs.
2. Extract and mount only engines and workflow controllers. Verify equivalent calculations, state, source authorization, navigation and negative cases. Compare old/new outputs for the same inputs. No manufactured actuals.
3. Confirm authenticated desktop/mobile Playwright journeys through V8, including rotate/select/inspect, 2D fallback, DES replay, what-if, PLC/robot/utility simulations, CAD/ply revision invalidation, BI freshness and JARVIS handoffs. Assert zero nested V3/V5 documents, zero old theme requests, zero unexpected page errors, no orphan render loop and no duplicate dashboard. Exercise back/forward and direct deep links.
4. Change existing /v3 and /factory-command-v5 aliases to validated V8 destinations (preserve supported fragment context client-side; HTTP cannot observe URL fragments). Replace every V8 specialist mapping to old page anchors with equivalent native routes. No redirect loops. Maintain explicit HOLD when a function is not implemented.
5. Retire old UI-only assets from deployment and source after the dependency graph and exact-SHA CI prove zero active references: v3.css, vaos-v3-motion.mjs and old V3 shell assets if present; factory-command-v5.html and factory-command-v5.css; page boot scripts only after extracting every needed controller and deleting all dependencies on the old DOM. Preserve tests by porting their behavioral assertions to native V8; do not delete tests simply because they mention a retired filename. Keep rollback via tagged prior release, not a second daily-use UI.
6. Run full npm test, factory-twin and canonical engineering qualification, web/Cloudflare smoke, browser and security tests; verify the controlled deployment SHA and signed-in production behavior. Only then mark old presentation retirement complete.

## Acceptance status

PR #848 is the first candidate, not the retirement completion. Full specialist parity, old-theme network checks and authenticated production browser evidence are outstanding. Do not merge a destructive removal until all gates above pass. No new paid dependencies or authority expansion.
