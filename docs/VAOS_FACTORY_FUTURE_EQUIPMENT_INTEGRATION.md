# Vāyú Shastr Factory Twin — future procurement, installation and integration standard

**Status:** adopted for software planning and synthetic interoperability; not a purchase authorization, OEM selection, machine installation, safety certification, qualified production process or live telemetry.

## Objectives and architecture

Maintain a persistent, vendor-neutral equipment identity for each proposed CFRP manufacturing workstation and adapter. Make future purchase and physical deployment an evidence-driven change: engineering specification → founder RFQ approval → vendor comparison → founder purchase approval → machine FAT → site SAT → independent functional safety tests → signed read-only integration → calibration and process validation → QA release.

Align manufacturing digital twin reference architecture to **ISO 23247** including digital thread and information exchange. Use **IEC 62541/OPC UA** as preferred read-only machine interoperability *where supported by the OEM*, with segmented OT networking, gateway identity and replay protection under **ISA/IEC 62443**. **ISO 10218-1/-2:2025** is an industrial robotics design reference. **ISO 4210-2/-6:2023** covers applicable bicycle/frame/fork safety requirements and tests. References are not certification. Source descriptions: https://www.iso.org/standard/78743.html ; https://www.iso.org/standard/87425.html ; https://www.iso.org/standard/78745.html ; https://opcfoundation.org/about/what-is-opc/ ; https://www.iso.org/standard/73934.html ; https://www.iso.org/standard/78081.html .

## Procurement plan — three budget gates

No financial assumption is made and every expense needs an independently approved quotation.

| Phase | Candidate IDs | Required minimum evidence |
|---|---|---|
| **Pilot** | CURE-01, QC-01, ENV-01, OT-GW-01, CAD-01, QR-01 | OEM cure compatibility, selected resin/laminate process, calibrated sensors, site power/ventilation, controlled engineering revision and lot identity, signed gateway configuration |
| **Expand** | CUT-01, LAY-01, NDT-01, ASSY-01, TEST-01, VISION-01, ENERGY-01 | Process work instructions, NDT competence, bicycle mechanical test plan, trained operators, camera acceptance and energy-meter qualifications |
| **Advanced** | TRIM-01, BOND-01, PAINT-01, FG-01, ROBOT-01, AR-01 | Dust extraction, fumes/fire risk, material handling, safety integration, robot-cell safeguarding and AR registration acceptance |

**Important:** Phase groupings are software planning candidates, not the minimum machinery necessary to physically fabricate a safe carbon frame. Physical process selection depends on validated resin, tooling, curing, cutting, layup, ventilation and QA; buying a curing workstation alone does not enable manufacturing.

## Stable device identities

All 12 equipment registry entries and 7 specialist interfaces in `apps/web/factory-twin-future-systems.mjs` use stable IDs. Actual serial numbers, OEM asset models, firmware and installation addresses must be added via controlled source-qualified revisions later. Never reuse an identifier for a different installed asset; preserve its historical provenance.

## Integration targets now implemented as synthetic interfaces

1. **Machine edge:** `VAOS_FACTORY_DEVICE_V1` signed gateway envelope design, bounds and replay checks (no actual gateway).
2. **Engineering digital thread:** `CAD_REVISION` proposed approved-revision and geometry-reference shape. Current synthetic geometry never counts as an approved frame design.
3. **Stores/MES:** `QR_LOT` proposed material lot scan shape; real lot and genealogy authority belongs to VYNDI OS.
4. **Quality vision:** `VISION_CANDIDATE` advisory candidate and human review gate. Requires independent defect labels, holdout validation and qualified physical inspection, especially for subsurface composite defects.
5. **Energy:** `ENERGY_METER` bounded kWh sample; future metering needs actual calibration and timestamped asset attribution.
6. **Robotics:** `ROBOT_STATUS` strictly offline simulation; no robot program transport or actuation. Functional safety is independent from VAOS.
7. **AR:** `AR_PROCEDURE` unregistered training/maintenance procedure; requires tested device registration and approved instructions.

**The browser and its JS must never supply trustworthy gateway identity or production release authority.** A separate authenticated backend with approved source ownership, credentials, audit, trust policy and rate limiting is required to turn verified physical read-only observations on. A UI field claiming `sourceVerified=true` is not a security control.

## Qualification gates for installation

Per asset, require manufacturer model and specifications, safe operating limits, hazard analysis, power/extraction/site feasibility, approved plant layout, regulatory applicability, parts/supplier/service availability, maintenance plan, calibration certificates, FAT/SAT records, safety system tests, authorized operators, OT segmentation, monitored data lineage, manufacturing process windows, test outcomes and configuration revision. All evidence must be independently checked and linked to VYNDI OS records before operations status changes.

For a robot: include ISO 10218-1/-2:2025 and applicable safeguarding, emergency stops, safe-speed/teach-mode, physical interlocks, proof testing and qualified system integration. No browser-initiated actuation.

For QA: human release authority and applicable ISO 4210 structural validation remain mandatory. Visual AI cannot replace frame/fork fatigue, impact, strength and subsurface inspection where required.

## Zero-cost rule and factory budget

Virtual models, regression tests, drafts and exported JSON use the existing VAOS stack without a new software subscription. Physical equipment, independent qualification, licensed standards, vendor visits, calibration and safety services may have material costs. No vendors were contacted, no procurement was issued, and no money was committed.

## Acceptance checks

- `npm run test:factory-twin` and `npm run test:web`
- Verify staged registry covers 12 proposed devices + 7 optional integration systems, with no purchased/installed flags
- Reject client-forged live records, unknown asset IDs, extra keys, bad numeric bounds and unreviewed vision/robot/AR states
- Generate synthetic samples and verify production writes/external communication/purchase issuance stay disabled
- Verify UI selection, RFQ JSON export, phase mapping, print/export readability, WebGL fallback and mobile accessibility
- Verify exact GitHub SHA, Cloudflare deployment SHA and authenticated browser acceptance before release

**Any real equipment commissioning remains HOLD pending actual physical evidence and competent independent verification.**
