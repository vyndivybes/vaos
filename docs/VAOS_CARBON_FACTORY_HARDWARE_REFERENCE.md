# VAOS / VYNDI — Carbon Bicycle Factory Twin: Reference Plant & Hardware Qualification

> Status: **proposed engineering reference**; no physical manufacturing facility, sensor, robot, camera or AR device is certified by this document. Model inputs and machine ratings are to be supplied by selected OEMs. Software is designed to adapt to budget and hardware revisions without replacing device IDs in historical evidence.

## Factory baseline: phased make/buy

**Stage A: startup virtual / outsource-intensive model (no hardware expenditure).**
- Use VAOS Three.js model and VYNDI engineering baseline references for planning only.
- Use external qualified composite production or testing vendors where practical, and store supplier certificates, frame/fork serial and test evidence in VYNDI OS.
- Simulate proposed machinery and sensor profiles using local deterministic test data. No cloud AI/vision subscription or factory machine assumed.
- Track capability gates rather than displaying imaginary production, defect predictions or equipment operating hours.

**Stage B: minimum viable physical carbon workshop (requires approved budget and engineering HAZOP/risk assessment).**
- Controlled humidity/temp material storage and traceability; PPE, ventilation, dust and resin handling infrastructure.
- Ply cutting/layup benches, calibrated scales and consumables with lot provenance.
- Choose process-specific tool, heat/pressure cure infrastructure (press, oven, or autoclave **only after** validated laminate / resin / tooling process window and OEM specification).
- Dust-controlled trimming, tooling and industrial extraction, bonding/finishing; suitable inspection, dimensional metrology and traceability scanners.
- Buy or outsource independent frame/fork mechanical tests and NDT as applicable. Never substitute an AI classification for physical ISO 4210 validation.

**Stage C: instrumented and synchronized manufacturing.**
- Read-only industrial edge gateway on segmented OT network with OPC UA where supplied by OEM, optional secured MQTT gateway transport; do not expose PLC ports to the Internet.
- Qualified timestamp, asset IDs, per-device sequences, source authentication and tamper-evident ingest. Reject stale/replayed/non-allowlisted sensor data; warehouse and MES records retain VYNDI OS source authority.
- Sensors: cure temperature/pressure/dwell records, equipment current/vibration, extraction pressure/airflow, ambient climate, torque-tool readings, quality station context and power metering as available.
- Scope independent gateway device identity, certificate/key rotation, OT network isolation, monitoring, retained signed evidence and incident response before any production claim.
- Historical telemetry calibrated **per asset, duty cycle, sensor, model and maintenance events**. An illustrative z-score is an advisory feature only; not predictive accuracy proof.

**Stage D: vision, robots and AR (only when justified by demonstrated return and safeguards).**
- Fixed calibrated cameras with controlled lighting for visual and dimensional inspection; annotated carbon defects (voids, delamination, wrinkles, porosity, cracks) and physical validation. Surface and subsurface defects require different validated methods; visual images alone cannot certify internal structural integrity.
- Independent labelled holdout datasets across batches/lighting, false-negative targets, drift monitoring, QA approval. Computer vision triages defects; certified inspection and frame release stay with accountable humans.
- Robot work cell only if risk-reduced by integrator: risk assessment, independent emergency stops, physical guarding, safeguarding distance, lockout/tagout, teach-mode verification, proof of functional safety, system acceptance and training. VAOS displays a read-only simulated work envelope and cannot issue robot/PLC/oven commands.
- AR overlay for approved SOPs, part IDs, hazard reminders and step-by-step human inspection; device alignment, spatial accuracy, operator validation, offline safe fallbacks and configuration checks are required. No AR overlay bypasses interlocks or determines production safety.

## Asset registry reference (illustrative IDs, never supplier SKU)
CUT-01 cutting | LAY-01 layup | CURE-01 cure tooling | TRIM-01 extraction-controlled CNC trim | NDT-01 ultrasonic/visual | QC-01 dimension | BOND-01 bonding | PAINT-01 finishing | ASSY-01 assembly torque | TEST-01 mechanical test | FG-01 finished product storage | ENV-01 environmental monitoring.

The browser UI and `factory-twin-commissioning.mjs` use the same descriptive registry. Equipment selections and sensor plan are **not procurement recommendations** and no price/vendor has been qualified. Add OEM profile version and serial on actual installation.

## Integration contract and security boundary
1. **Physical layer:** independently commissioned PLC, machine controller and safety relay/PLC with physical E-stop and interlocks, not dependent on VAOS/Cloudflare.
2. **OT edge:** isolated, allowlisted read-only device observation; OPC UA client or manufacturer-certified protocol converter; signed upstream envelope under authenticated gateway identity, strict timestamp and monotonic sequence.
3. **Ingest (future):** separate authenticated server route that validates certificate/device mapping, origin, bounds, replay protection, rate limits, schema, asset ownership and logs. Never trust a browser-supplied `qualifiedGateway` object.
4. **VAOS:** read-only state, warnings and evidence exploration. Synthetic adapter must remain explicitly labelled SIMULATED.
5. **VYNDI OS:** system of record for production work orders, inventory, quality, BOM and engineering approval. Signed reads follow existing bridge policies.
6. **Maintenance:** advisory anomaly projection only after independent calibration, false-alert evaluation, asset history and QA/safety acceptance. Work order *drafts* require policy and founder approval if they create external spend or a physical intervention.
7. **Physical outputs:** prohibited from the Factory Twin app. Later physical control requires a separate safety-certified OT control plane, design review, safety study, commissioning and explicit authorization. Never route emergent safety functions through browser, AI agent, cloud Worker or LLM.

## Standards crosswalk
- **ISO 23247-1/-2/-4 and 2026 parts:** digital twin reference architecture, data exchange and digital thread (verify applicability by adopted edition).
- **IEC 62541 / OPC UA:** interoperable industrial data model and secure device integration, subject to OEM support.
- **ISA/IEC 62443:** industrial automation cybersecurity, asset segmentation, risk assessment, supplier/operator responsibilities.
- **ISO 12100, ISO 13849-1:2023:** machinery risk reduction and safety-related control system design.
- **ISO 10218-1/-2:2025:** robot manufacturer and robot application/cell safety.
- **ISO 4210-2:2023 and ISO 4210-6:2023:** applicable bicycle and frame/fork requirements and test methods.
- **AS9102-style first article practice** may inform traceability procedures but does not replace bicycle product regulatory conformance.

Sources: https://www.iso.org/standard/75066.html ; https://www.iso.org/standard/73933.html ; https://www.iso.org/standard/73934.html ; https://www.iso.org/standard/73481.html ; https://www.iso.org/standard/78081.html ; https://www.iso.org/standard/78077.html ; https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards

## Hardware commissioning evidence checklist
- OEM manuals/specifications; machine identities and firmware; calibration certificates.
- Site utilities, exhaust, electrical, fire protection and hazardous-substance controls reviewed by competent personnel.
- Risk assessment and safety performance level / SIL evidence where required.
- Physical emergency stop, guards, interlocks, loss-of-power and network-loss functional tests with independent signoff.
- Sensors calibrated against reference; verified edge gateway identity, source timestamps, drift/replay and secure transport.
- Operator training, work instructions, maintenance / LOTO and emergency response.
- Process validation by actual Toray resin/laminate/tooling technical documents and VYNDI engineering authority.
- Product validation to applicable ISO 4210/BIS requirements and independent sample testing.
- Separate browser, backend, OT cybersecurity and production acceptance evidence.

## Budget governance
All **software simulation** remains zero-extra-cost and uses existing VAOS code/infrastructure. Hardware purchases, industrial software licensing, testing-lab engagements and safety certification cannot be assumed free. Provide itemized OEM quotations and approve each new expenditure before commitment.

## Gate accounting
Software module present != configured gateway != authenticated real physical data != machine safety accepted != product quality independently certified. Actual live operation, AI defect verification, calibrated predictive maintenance, robotics motion and AR hardware commissioning all remain **HOLD** until external physical evidence exists.
