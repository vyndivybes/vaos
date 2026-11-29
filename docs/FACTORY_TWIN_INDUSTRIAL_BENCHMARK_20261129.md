# Factory Twin industrial benchmark and commissioning plan

Status: Stage 0 research baseline; not a release or operational certificate. 2026-11-29.

## Public references and independent design

- Siemens Tecnomatix: https://www.siemens.com/en-us/products/tecnomatix/
- Siemens Process Simulate: https://www.siemens.com/en-us/products/tecnomatix/process-simulate-software/
- Siemens Digital Twin Composer: https://www.siemens.com/en-us/company/digital-transformation/industrial-metaverse/introducing-digital-twin-composer/
- Dassault DELMIA Virtual Factory: https://www.3ds.com/products/delmia/industrial-engineering/virtual-factory
- Dassault DELMIA manufacturing: https://www.3ds.com/products/delmia/virtual-twin-manufacturing
- Dassault DELMIA Ortems: https://www.3ds.com/products/delmia/ortems
- ECC (Everything Claude Code): https://github.com/affaan-m/everything-claude-code
- CLI-Anything: https://github.com/HKUDS/CLI-Anything

These are capability benchmarks, not claims of equivalence, vendor certification or permission to reproduce proprietary source, UI assets or licensed software. Keep source URL, retrieval date, version, assumptions and derived requirement IDs. Review licenses and pin upstream revisions before importing any third-party code. No paid subscriptions, additional production secrets or automatic installation of upstream hooks.

## Baseline

Existing implementation documentation: [factory twin boundary](VAOS_FACTORY_TWIN_IMPLEMENTATION.md).
Existing test registry: [package.json](../package.json), [industrial wave tests](../apps/web/factory-twin-industrial-waves.test.mjs).
The source contains a Three.js scene, stochastic discrete-event simulation, cure physics, prepreg tracking, virtual PLC, VYNDI thread, metric CAD checks, product passport and telemetry ingestion. Existing LangGraph, Windmill, Infisical and OpenTelemetry integrations should be reused. A test file is not evidence of a passing test, deployment or calibrated physical performance.

## Engineering stages

| ID | Upgrade | Reuse / optional dependency | Acceptance evidence |
| --- | --- | --- | --- |
| FT0 | Benchmark and inventory | Existing factory-twin suite, ECC research-first methodology | Immutable baseline commit, source-to-requirement matrix, dependency/license review, focused tests before changes |
| FT1 | Spatial model and assets | Existing Three.js; CLI-Anything FreeCAD/Blender harnesses after review | Metric coordinates, revision and asset lineage, collision checks, keyboard/mobile fallback, bounded asset size; conceptual vs measured labels |
| FT2 | Process simulation | Existing stochastic DES and CFRP cure models; optional OR-Tools for constrained schedules | Seeded reproducibility, material/WIP conservation, queue and bottleneck invariants, shift calendars, confidence intervals, comparison against independently computed fixture; calibration only with authorized measurements |
| FT3 | Digital thread | Existing VYNDI signed snapshot, ontology, DPP | Source-owned stable IDs, BOM/routing revisions, lot/serial genealogy, NCR/CAPA links, replay/idempotency, expired or missing evidence produces HOLD |
| FT4 | Virtual commissioning | Existing soft PLC and kinematics; optional offline Gazebo/ROS 2 | Simulated nominal/fault scenarios, collision and interlock tests, explicit simulation-only scope; independent safety review before any physical control |
| FT5 | Operations and scheduling | Existing planning and BI, optional OR-Tools | Read-only MES and inventory reconciliation, feasible schedule under finite capacity, changeover and material constraints, plan vs actual timestamps, no unsupported KPI |
| FT6 | Telemetry and predictive intelligence | Existing telemetry ingestion, OpenTelemetry; optional MQTT/OPC UA read-only adapters, River/PyOD offline | Authenticated source, timestamp/sequence, dedupe, stale/out-of-order/replay tests, held-out fault detection, false alarms and drift; no physical-source claim from fixtures |
| FT7 | JARVIS spatial/multimodal command | Existing LangGraph, agent tools, voice and knowledge graph; optional approved offline CAD/document tools | Grounded explanations with evidence IDs, voice and visual task evaluation, ambiguity rejection, human-confirmed proposed changes; no machine actuation |
| FT8 | Qualification and controlled release | Existing CI, controlled release workflow, browser checks | All focused and full regression gates pass on exact SHA, authenticated desktop/mobile checks, source outage and rollback drills, retained evidence; independent physical validation remains separate |

Stages FT1–FT7 can be split into small focused PRs but each dependency gate must pass before a downstream claim is promoted. Keep one Factory Twin workspace and shared design language. Do not add a second renderer or workflow engine without a measured need.

## ECC and CLI-Anything execution controls

Adopt research-first, planning, test-first, code review and security-review practices from ECC. Treat agent instructions, fetched pages and generated harnesses as untrusted input until reviewed. Use only scoped, pinned, approved skills; do not execute arbitrary install hooks or connect new external MCP servers by default.

Use CLI-Anything's harness methodology to expose supported local software through versioned machine-readable interfaces. Initial candidates: FreeCAD for authorized CAD metadata, Blender for offline glTF preparation, and draw.io for process mapping. Harnesses must use allowlisted commands, bounded time/output, isolated directories, schema-validated JSON, tool version, artifact digest, exit status, and captured stderr. Never expose raw shell, production credentials, vendor license bypasses, or machine control to agents. Mocked tools and actual execution evidence remain distinct.

## Release gates

Run Node 22 and the existing locked dependency install; run npm run test:factory-twin, npm run lint, npm run test:web and npm test per project documentation. Record exact SHA and CI run URLs, test counts, failures, skipped checks, source timestamps and rollback target. Use existing protected release workflow; no deployment claim until independently verified.

VYNDI OS remains authoritative for business/engineering data; VAOS remains the visualization, analysis and governed proposal layer. Physical factory commands remain disabled. Purchase issuance and external communications retain explicit approval. No simulation output may authorize product release, safety certification or change to production parameters. Zero-cost execution is a constraint, not an assumption: validate resource quotas and runtime footprint before each integration.

This document is the initial research/plan deliverable only. No software changes, tests, deployment or vendor software installation are claimed by this commit.
