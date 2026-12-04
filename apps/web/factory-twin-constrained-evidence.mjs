// Snapshot from the committed 400-replication qualification evidence; not a live simulation.
export const CONSTRAINED_300_EVIDENCE=Object.freeze({
  "status": "SCENARIO",
  "operationalAcceptanceGranted": false,
  "productionWriteAuthorized": false,
  "calibratedToPlant": false,
  "execution": "V8 JavaScript isolate with JSON-compatible clone fallback; native Node CI pending",
  "seedFormula": "12345 + index * 104729",
  "batches": [
    "factory-twin/evidence/enhanced-des-batch-01.json",
    "factory-twin/evidence/enhanced-des-batch-02.json",
    "factory-twin/evidence/enhanced-des-batch-03.json",
    "factory-twin/evidence/enhanced-des-batch-04.json"
  ],
  "results": [
    {
      "id": "NOMINAL_300_CONSTRAINED",
      "runs": 200,
      "p10": 303,
      "p50": 308,
      "p90": 314,
      "hits": 194,
      "probabilityMeetingTargetPct": 97,
      "conserved": true,
      "capsVerified": true,
      "maxUnadmitted": 0,
      "min": 297,
      "max": 317
    },
    {
      "id": "QUALITY_STRESS_300_CONSTRAINED",
      "runs": 200,
      "p10": 309,
      "p50": 314,
      "p90": 319,
      "hits": 200,
      "probabilityMeetingTargetPct": 100,
      "conserved": true,
      "capsVerified": true,
      "maxUnadmitted": 0,
      "min": 304,
      "max": 324
    }
  ]
});
