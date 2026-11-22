# VAOS Factory Twin — multi-stage bicycle production scenario specification

**Status:** hypothetical engineering planning only, not a live MES observation, production commitment, ERP mutation or calibrated digital twin.

## Founder baseline

- Four parallel final-assembly workstations.
- Ninety minutes per complete bicycle at each workstation.
- One 8-hour shift; 75% **net effective utilization**, inclusive of downtime/interruptions. This means 360 effective minutes per workstation, not 342 (do not deduct another 5% by default).
- Theoretical stand-alone final assembly: floor(4 × 360 ÷ 90) = **16 bicycles/shift**. This is an upper-bound station capacity, **not finished output**.
- Initial startup assumption: 22 identical working days per month, with no inter-shift WIP handover. Monthly projection repeats a cold-start shift and may understate steady-state production.
- Initial material-completeness factor: 90% of standalone assembly capacity, with complete kit BOM quantities supplied by hypothetical per-shift stock. This is a deterministic scenario constraint, not probabilistic supply forecasting.
- These default values are *illustrative* and should be replaced by a time study, approved routing and actual material plan.

## Default six stages

| Stage | Resources | Service time/unit | Required precedence |
|---|---:|---:|---|
| Material kitting | 1 | 15 min | Start |
| Frame preparation | 2 | 30 min | Kitting |
| Drivetrain / brake installation | 2 | 45 min | Frame preparation |
| Final bicycle assembly | 4 | 90 min | Drivetrain/brakes |
| Final inspection / torque checks | 1 | 25 min | Assembly |
| Packing / dispatch preparation | 1 | 20 min | QA |

Each stage has a FIFO capacity-constrained queue. Each released kit flows sequentially through all stages; no downstream completion may precede its upstream completion. Machines in a stage run in parallel, with the next kit assigned to the earliest available resource. All jobs start as unreleased at time 0. Planned completion within the effective shift is counted as completed; remaining released kits form WIP.

## Material model

Illustrative material types: frame, wheelset, drivetrain kit, brake set and packaging set, each consumed one per bicycle when a complete kit is released. Starting stock defaults to 20 of each per shift. Admission is bounded by the minimum stock and the material availability factor applied to theoretical final-assembly capacity.

- **Zero wheelsets**: zero kits released, zero bicycles completed, material shortage.
- **Three brake sets**: at most three kits released, regardless of machine capacity.
- **No physical stock posting** is done. Remaining quantities are hypothetical scenario results.
- Stock is replenished to the specified opening level for every simulated cold-start shift. No purchase lead-time, stochastic delivery or lot-specific release is modeled.

## Bottleneck definitions

- **Nominal stage constraint:** minimum independently computed stage capacity over the effective shift, using station count and cycle time.
- **Material constraint:** when complete kits or material availability are lower than the nominal limiting stage's capacity.
- **Realized shift output:** count of bicycles traversing all six stages by the shift boundary. This can be lower than the nominal bottleneck capacity because the line needs to fill (cold startup).
- **WIP at shift end:** released complete kits minus fully completed bicycles. No product is deemed shipped or released; this is only an assembly/packing planning result.

The UI allows changing non-assembly stage cycles and parallel resource counts; assembly parameters are controlled by the primary scenario panel. Real-world manufacturing phases (carbon layup/curing, structural tests, painting and bonded process cure) often need different routing, equipment and batch processing. Their representative workcells exist in the separate proposed equipment registry, but they are **not** falsely treated as measured 90-minute sequential bicycle-assembly tasks.

## Explicit omissions and qualification limits

This is a deterministic **finite-shift forward schedule**, not yet a fully calibrated discrete-event plant model. Unbounded physical buffer sizes, shared labour and tools, batch curing, quality scrap/rework, product-mix variability, material delivery lead times, labor shifts, tool setup/changeover, lot release, supply chain disruptions and historical inter-shift WIP carryover are excluded. The separate simplified estimator applies hypothetical yield factors; this multi-stage flow currently models inspection *service time*, not statistical QA release yield.

To commission it: obtain approved station routing/BOM, measured cycle-time distributions, personnel availability, shift calendars, machine/buffer capacities and signed VYNDI OS observations. Compare predicted to realized station throughput, queue lengths and lead times across a holdout period before upgrading status from SCENARIO.

## Execution and governance

Read-only, no writes to VYNDI OS stock, orders, QA, machinery or maintenance. No purchasing or external messages. Reuse existing VAOS authenticated application shell, locally vendored Three.js and Cloudflare build; no additional paid service.

Tests: `npm run test:factory-twin` includes `apps/web/factory-twin-flow.test.mjs`; `npm run test:web` also includes those tests. Production merge remains gated by all required CI, authenticated browser acceptance and exact deployment SHA evidence.
