/**
 * GENERATED from DES evidence — do not edit by hand.
 * Generator: factory-twin/scripts/order08d-bi-generate.mjs
 * Sources: factory-twin/evidence/order08d-scenario-validation.json, factory-twin/evidence/order08c-loss-decomposition.json
 * All values SCENARIO unless labelled. Actuals/finance lanes are explicit UNAVAILABLE (no sourced data in repo).
 */
export const BI_DATA = Object.freeze({
  "generatedFrom": [
    "factory-twin/evidence/order08d-scenario-validation.json",
    "factory-twin/evidence/order08c-loss-decomposition.json"
  ],
  "status": "SCENARIO",
  "planned": {
    "grossBaseline": 316,
    "grossCeiling": 330,
    "acceptedTarget": 300,
    "preferredCase": {
      "effectiveAvailability": 0.85,
      "shiftHours": 8,
      "grossStarts": 330,
      "frameMoulds": 5,
      "forkMoulds": 3
    },
    "contingency": {
      "shiftHours": 9,
      "grossStarts": 330
    },
    "baselinePreserved": "316 gross / 8h / 75% / moulds 4F2K remains the approved baseline; preferred case is an explicit planning scenario, not a silent replacement."
  },
  "simulated": {
    "baseline316": {
      "p50": 274,
      "probAtLeast300": 0,
      "runs": 50
    },
    "preferredAvail85": {
      "p50": 312,
      "probAtLeast300": 1,
      "runs": 100
    },
    "preferredControlledRelease": {
      "p50": 279
    },
    "downtimeStress": {
      "p50": 311
    },
    "shift9Contingency": {
      "p50": 311
    },
    "rollingMonth2DispatchCompletions": 329
  },
  "actual": {
    "status": "UNAVAILABLE_NO_SOURCED_ACTUALS",
    "note": "No measured production actuals exist in this workspace; actual lane is intentionally empty."
  },
  "losses": {
    "saleable": 275,
    "scrappedBikes": 14,
    "componentScrapBikeEquiv": 0,
    "unfinishedBikeEquiv": 27,
    "mouldsHeld": 3,
    "reworkCycles": 0
  },
  "bottleneck": {
    "stage": "FRAME_LAYUP",
    "utilisation": 0.992171717171717
  },
  "oeeProxy": {
    "status": "SCENARIO_PROXY_NOT_MEASURED",
    "formula": "availability x bottleneck utilisation x (1 - dispatch scrap rate)",
    "preferred": 0.8012,
    "baseline": 0.7069
  },
  "labour": {
    "operatorsInScenarioParams": 25
  },
  "transport": {
    "legs": 9,
    "minPerUnit": 10.34,
    "requiredTransporters": 1
  },
  "finance": {
    "status": "UNAVAILABLE_NO_SOURCED_FINANCIAL_INPUTS",
    "note": "Existing advisory modules (business-planning-cycle, startup-support-brief) hold no sourced CAPEX/OPEX/cash-flow figures. No values invented."
  }
});
