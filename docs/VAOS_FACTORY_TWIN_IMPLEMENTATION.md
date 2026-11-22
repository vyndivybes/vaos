# VAOS Factory Twin — phased qualification and operating boundary

## Deployment target
- Home: VAOS JARVIS (`apps/web/factory-twin.html`), accessible via All Workspaces → Explore → Factory Twin.
- Sources: VYNDI OS remains authority for MES, QA, inventory, orders, dispatch, employees, engineering baselines; VAOS owns visualization, decisions and investigation.
- No new external services, tokens, Cloudflare variables, paid APIs or machine control credentials.

## Implemented in this draft branch
1. Clickable Three.js conceptual factory areas, inspection and accessible directory fallback.
2. Six editable 2D-layout coordinates represented in 3D; overlap and geometry validation; JSON export as **scenario**, not facility CAD.
3. Deterministic capacity/availability/yield/downtime/demand planning and approximate cost mathematical engine.
4. Factory process path and JARVIS specialist **reference** directory; explanations are projections, not running agents.
5. Read-only existing VAOS enterprise BI health probe for summary aggregates, never marketed as physical factory evidence.
6. Engineering and factory ontology references, evidence-identified graph link projector and fail-closed future telemetry shape.
7. Dedicated Node regression tests. Full suite, desktop/mobile browser and production verification still pending.

## Not implemented / HOLD
- Signed MES factory-level observations (work orders, WIP, BOM, lots, asset IDs) from VYNDI OS: needs authoritative data contracts and actual source qualification.
- Physical building survey and actual factory CAD, machinery or plant layout: design is conceptual.
- Workstation-level digital bicycle CAD rendering, engineering approval or serial-level traceability: requires authorized CAD / PLM assets.
- Discrete-event model with queueing, staffing, replenishment lead times, production routing and time-study calibration: the capacity engine is an assumption-based estimator only.
- Asset telemetry from PLCs, cameras, robots, sensors and energy meters: no physical hardware or gateways connected.
- Predictive maintenance, validated computer-vision inspection, safe robot path planning, AR/VR hardware and virtual commissioning certification: require dedicated qualified models, equipment and independently verified trials.
- Real autonomous factory command: disabled. Purchasing and external communications always use existing founder approval boundaries.

## Minimal qualification commands

```bash
npm run test:factory-twin
npm run lint
npm run test:web
npm test
```

Then perform authenticated route tests, WebGL context loss fallback, keyboard and mobile tests, source API outage/HOLD checks, CSP/static-asset checks, resource limits and release exact SHA verification. Keep PR draft and do not deploy before test evidence exists.

## Sensor/production trust contract
`VAOS_FACTORY_TWIN_OBSERVATION_V1` is a proposed scoped **read-only** projection with explicit zone ID, source ID, timestamp, verification state, metrics allowlist and no write authorization. Merely crafting a payload matching its shape does **not** certify a real source: producer-side signed identity, transport integrity and source ownership must also be qualified before any live observation is surfaced. Never copy source-asserted `sourceVerified` from an untrusted client.

## Roadmap acceptance gates
- Gate A — conceptual scene, safe layout and planning with all tests PASS.
- Gate B — actual authorized engineering asset/BOM and revision mapping.
- Gate C — governed VYNDI source reads and evidence lineage per factory zone.
- Gate D — calibrated discrete-event and equipment maintenance planning.
- Gate E — independently safety-commissioned, authenticated IoT read-only telemetry.
- Gate F — carefully bounded external actuation only after explicit founder authorization, physical risk assessment and interlock verification.
