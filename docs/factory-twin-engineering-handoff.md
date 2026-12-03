# Two-line carbon bicycle factory twin

The browser twin covers a proposed frame line and fork line, with shared receiving, cold storage, cutting, curing, finishing, quality, logistics and utilities. Its equipment readings and exports carry SCENARIO_ONLY provenance. Use the existing Business BI workspace for authenticated business observations and keep those records separate from machine measurements.

## Equipment and facility planning

| Area | Equipment, fixtures and facilities to validate |
| --- | --- |
| Receiving and kitting | Lot and COA station, quarantine cages, cold storage and temperature logging, sealed thaw racks, ply cutter, scales and clean kitting benches |
| Layup and die transfer | Separate frame and fork benches, matched molds, mandrels, bladder leak-test manifold, compaction tools, tool storage, filtered HVAC and guarded roller transfer |
| Molding and curing | Line-specific presses, autoclave or oven as required by the qualified process, instrumented dies, cooling and demold bays, crane and rated lifting fixtures selected from measured tool weights |
| Dressing and finishing | Machining fixtures, bonding jigs, extracted sanding station, CNC cell, paint and bake booth, application robot, ventilation and extraction with interlocks |
| Quality | Frame and fork impact and fatigue rigs, calibrated force and displacement channels, metrology, NDT and witness-coupon testing. Confirm the applicable ISO 4210 methods and acceptance criteria with the test lab. |
| Store, packing and dispatch | Segregated storage, picking and packing cells, label and serial verification, palletizing, scale, staging and manifest reconciliation |
| Utilities and EHS | Compressed air, cooling, extraction, environmental monitoring, power recovery and guarded access. Commission equipment against site-specific safety assessments. |

## Product and predictive engineering

Use revision-controlled STEP and laminate schedules for the engineering record, with simplified GLB models for interactive inspection. Bind frame size, fork revision, material batch, ply schedule, mold, cure run, inspection and test result to a serial or lot. Validate laminate and insert models against coupons, representative parts and applicable physical tests before interpreting simulated fatigue or impact as engineering evidence.

Start predictive work with supplier cure kinetics, calibrated thermocouples and measured press/autoclave histories. Compare predicted temperatures and cure progression against held-out runs before using them for review. Track out-time from material history, and only calibrate defect risk, die wear and maintenance forecasts after obtaining historical failures or inspection labels. Preserve model revision, input provenance, uncertainty and missing inputs on every result.

## Training and OT handoff

Use OpenUSD for a locally authored Isaac Sim scene built from supplier CAD and surveyed cell dimensions. Start with layup and die-transfer walkthroughs, then verify crane exclusion zones and paint, store and packing robot tasks using manufacturer collision models and measured fixtures. Keep simulation outcomes distinct from operator sign-off and from safety commissioning.

For physical monitoring, commission a read-only gateway with an approved tag map, engineering units, source timestamps, quality flags, asset identity and stale-state handling. Preserve lot/serial references in the historian and export bounded, provenance-labeled aggregates for analytics.

Visual and platform references

- NVIDIA Industrial Facility Digital Twin reference architecture https://docs.omniverse.nvidia.com/arch-diagrams/latest/ref-arch-diagrams/factory-dt-diagram.html
- Siemens Digital Twin Composer case study https://www.nvidia.com/en-us/case-studies/siemens-accelerates-product-development-and-innovation-with-industrial-ai/
- Poly Haven Worn Concrete Floor 001 (CC0), bundled as the factory floor diffuse texture https://polyhaven.com/a/concrete_floor_worn_001
