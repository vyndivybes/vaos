# Vāyú Shastr / VYNDI Factory Twin — adopted industry-reference baseline

**Status:** engineering reference adopted for VAOS architectural design; **NOT** a claim of ISO certification, machinery regulatory compliance, verified plant telemetry, bicycle compliance testing or physical safety acceptance.

## Adoption architecture

1. **ISO 23247-1:2021 and ISO 23247-5:2026** — arrange the observables, entity IDs, lifecycle records, evidence, product baseline and manufacturing digital thread between VYNDI OS (system of record) and VAOS (interpretation / visualization). Keep synthetic and observed data strictly separated.
2. **IEC 62541 / OPC UA (IEC 62541-2:2026 security model)** — standardize read-only device information models, timestamps, access and gateway identity where selected OEM supports OPC UA. MQTT is optional gateway transport, not a direct alternative to OT identity and attestation.
3. **ISA/IEC 62443** — asset inventory, segmented OT zones and conduits, credential management, incident response, security-level risk assessment, and secure OT edge architecture. Never expose PLCs, oven controllers, robotics, emergency stops or functional-safety circuits directly to Cloudflare or browser code.
4. **ISO 12100:2010; ISO 13849-1:2023; ISO 14119:2024; ISO 13850:2015; ISO 13857:2019** — machine hazard analysis, safeguarding, safety-related controls, interlocks, E-stops and protective distances. Selection of PLr, physical safety architecture and compliance evidence belongs to a competent engineer and equipment integrator.
5. **ISO 10218-1/-2:2025** — robot and robot-cell integration safety. Robot movement is impossible through the present VAOS Factory Twin.
6. **ISO 4210-2:2023 and ISO 4210-6:2023** — applicable bicycle and frame/fork product safety requirements and tests, with independent competent test evidence prior to release. Verify India-specific BIS / applicable legal requirements before commercialization.
7. **ISO 9001:2015 and ISO/IEC 17025:2017** — QMS processes, controlled documented information, engineering revision/traceability, calibrations, test lab competence and acceptance authority. Adopt best practices now without claiming third-party certification.
8. **Carbon composite-specific validation** — actual Toray/approved pre-preg, resin chemistry, layup schedule, tooling, cure temperature/pressure, storage out-time, trimming, ventilation, NDT, destructive tests and laminate property evidence to be justified by the selected OEM/material documentation and applicable tests. Do not invent a universal cure cycle.

## Data and safety trust chain

```text
REAL FACTORY (future)
    PLC / cure instruments / CMM / QA camera / torque tools / energy meter
                  |
         segregated OT subnet
                  |
      authenticated read-only OPC UA edge collector
         + bounded SI units, timestamp, sequence
         + device-signed gateway identity and audit
                  |
      VAOS verified observation ingest (future)
                  |
        Factory Twin + anomaly/advisory models
                  |
      VYNDI OS engineering / MES / QA authority

Physical emergency stops, interlocks, guards and robotics safety PLCs
are independent of cloud, VAOS JARVIS, voice, digital twin and AI.
```

## Required evidence gates

| Gate | Evidence required | Owner | Current state |
|---|---|---|---|
| Digital thread | Approved frame/fork CAD revision, BOM, route and serial genealogy | Engineering / MES | HOLD |
| OT cybersecurity | Threat and zone risk analysis, signed read-only gateway and security tests | OT integrator | HOLD |
| Machine safety | Independent risk assessment, physical E-stop, guards, interlocks, trained operators and witnessed test | Machine safety professional | HOLD |
| Carbon process | Actual pre-preg/specifications, approved cure and tooling, calibrated sensors, process window | Process engineering / QA | HOLD |
| Product conformity | Applicable bicycle and frame/fork laboratory reports and approved release | Product QA / qualified lab | HOLD |
| Robotics | Robot/system integrator acceptance, mechanical guarding and safety function validation | Robot integrator | HOLD |
| AR assistance | Calibrated registration accuracy, validated SOP and safe human fallback | Engineering / QA | HOLD |

The `factory-twin-standards.mjs` implementation defines reference ownership and review gating. A user-provided flag does not certify compliance and cannot turn on machine control. Issuing purchases or external communication remains subject to explicit founder approval.

## Adoption phases
**P0 (software-only, zero extra spend):** digital-twin data contracts, proposed equipment registry, simulated process flows, engineering controls, SI-unit telemetry validation, and standards evidence placeholders.

**P1 (selected first physical pilot):** pick a curing or QA work cell, obtain OEM specifications, risk assessment, secured read-only gateway, traceable sensor calibration, controlled trial data and independent acceptance. Add real sources only after authentication and failure/replay testing.

**P2 (production quality):** validate real layup and cure processes, NDT / mechanical tests, traceability, QA release permissions and product compliance; calibrate predictive reliability using measured outcomes.

**P3 (robotics and AR):** execute physical safety studies and integrator validations prior to any device integration, then certify facility / cell behavior as applicable.

**Cost rule:** all present software changes remain free-tier and no equipment purchases, certifications or paid platforms are initiated without approval. Standards documents themselves may require licensed access; public official summaries inform the references, not a claim to reproduce their normative text.

## Official reference sources
- https://www.iso.org/standard/75066.html
- https://www.iso.org/standard/87425.html
- https://webstore.iec.ch/en/publication/81514
- https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards
- https://www.iso.org/standard/73933.html
- https://www.iso.org/standard/73934.html
- https://committee.iso.org/standard/78077.html
- https://www.iso.org/standard/78081.html
