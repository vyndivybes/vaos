/**
 * Production-assumption verification (Execution Order 08, Task E).
 *
 * Founder assumptions: 4 parallel stations, 90-minute reference cycle,
 * 8-hour shift, 75% utilization, 316 gross-start baseline, 330 gross-start
 * ceiling, 300 accepted bicycles/month.
 *
 * This module does NOT invent numbers. It reads the corrected-DES
 * scenario parameters (SCENARIO_STAGE_DEFINITIONS +
 * buildCorrectedScenarioParams) and derives station capacities
 * analytically, then checks each assumption against the derivation.
 * Analytical capacity is a cross-check, not a DES result: the corrected
 * DES baseline saleable output differs because of batching, mould
 * pools, autoclave rate and scrap/downtime modelling. Calibrated to
 * plant: false. Scenario only.
 */
import { SCENARIO_STAGE_DEFINITIONS, buildCorrectedScenarioParams } from './factory-twin-corrected-des-scenario.mjs';

export const ORDER08_ASSUMPTIONS = Object.freeze({
  parallelStations: 4,
  referenceCycleMin: 90,
  shiftHours: 8,
  utilization: 0.75,
  grossStartBaseline: 316,
  grossStartCeiling: 330,
  acceptedTargetMonthly: 300,
});

/** Analytical units/day for one stage: equip x avail-minutes / (duration+setup) x batch. */
export function stationDailyCapacity(stage, { shiftHours, effectiveAvailability, includeSetup = true }) {
  const cycleMin = stage.durationMin + (includeSetup ? stage.setupMin : 0);
  return (stage.equipmentCount * shiftHours * 60 * effectiveAvailability * stage.batchSize) / cycleMin;
}

function stageDefs(params) {
  const counts = new Map();
  for (const e of params.equipment) counts.set(e.stage, (counts.get(e.stage) || 0) + 1);
  return SCENARIO_STAGE_DEFINITIONS.map(([stage, n, batchSize, durationMin, setupMin]) => ({
    stage,
    equipmentCount: counts.get(stage) ?? n,
    batchSize,
    durationMin,
    setupMin,
  }));
}

export function verifyProductionAssumptions(params = buildCorrectedScenarioParams()) {
  const { shiftHours, workingDays, effectiveAvailability, yieldRate } = params;
  const defs = stageDefs(params);
  const capacities = defs.map(d => ({
    stage: d.stage,
    equipmentCount: d.equipmentCount,
    batchSize: d.batchSize,
    durationMin: d.durationMin,
    setupMin: d.setupMin,
    unitsPerDay: stationDailyCapacity(d, { shiftHours, effectiveAvailability }),
  }));
  const minPerDay = Math.min(...capacities.map(c => c.unitsPerDay));
  const bottleneckStages = capacities.filter(c => c.unitsPerDay === minPerDay).map(c => c.stage);
  const monthlyGrossCapacity = Math.floor(minPerDay * workingDays);
  const noSetupMinPerDay = Math.min(...defs.map(d => stationDailyCapacity(d, { shiftHours, effectiveAvailability, includeSetup: false })));
  const theoreticalMonthlyNoSetup = Math.floor(noSetupMinPerDay * workingDays);
  const acceptedFromBaseline = Math.floor(ORDER08_ASSUMPTIONS.grossStartBaseline * yieldRate);
  const frameLayup = defs.find(d => d.stage === 'FRAME_LAYUP');

  const checks = [
    {
      id: 'REFERENCE_STAGE_90MIN_X4',
      ok: !!frameLayup && frameLayup.equipmentCount === ORDER08_ASSUMPTIONS.parallelStations && frameLayup.durationMin === ORDER08_ASSUMPTIONS.referenceCycleMin,
      detail: frameLayup ? `FRAME_LAYUP equip=${frameLayup.equipmentCount} durationMin=${frameLayup.durationMin}` : 'FRAME_LAYUP stage missing',
    },
    {
      id: 'SHIFT_8H_UTIL_75',
      ok: shiftHours === ORDER08_ASSUMPTIONS.shiftHours && effectiveAvailability === ORDER08_ASSUMPTIONS.utilization,
      detail: `shiftHours=${shiftHours} effectiveAvailability=${effectiveAvailability}`,
    },
    {
      id: 'MONTHLY_GROSS_316_DERIVED',
      ok: monthlyGrossCapacity === ORDER08_ASSUMPTIONS.grossStartBaseline,
      detail: `floor(${minPerDay} units/day x ${workingDays} days) = ${monthlyGrossCapacity}`,
    },
    {
      id: 'ACCEPTED_300_FROM_316_AT_YIELD',
      ok: acceptedFromBaseline === ORDER08_ASSUMPTIONS.acceptedTargetMonthly,
      detail: `floor(316 x yieldRate ${yieldRate}) = ${acceptedFromBaseline}`,
    },
    {
      id: 'CEILING_330_BETWEEN_BASELINE_AND_THEORETICAL',
      ok: ORDER08_ASSUMPTIONS.grossStartBaseline < ORDER08_ASSUMPTIONS.grossStartCeiling
        && ORDER08_ASSUMPTIONS.grossStartCeiling <= theoreticalMonthlyNoSetup,
      detail: `316 < 330 <= ${theoreticalMonthlyNoSetup} (no-setup theoretical monthly capacity); 330 is a planning ceiling, its exact shop-floor derivation is not asserted`,
    },
  ];

  return Object.freeze({
    status: 'SCENARIO',
    consistent: checks.every(c => c.ok),
    inputs: Object.freeze({ shiftHours, workingDays, effectiveAvailability, yieldRate }),
    stageCapacities: Object.freeze(capacities),
    bottleneck: Object.freeze({ unitsPerDay: minPerDay, stages: Object.freeze(bottleneckStages) }),
    monthlyGrossCapacity,
    theoreticalMonthlyNoSetup,
    acceptedFromBaseline,
    checks: Object.freeze(checks),
    calibratedToPlant: false,
    productionWriteAuthorized: false,
    caveat: 'Analytical cross-check of planning assumptions against corrected-DES scenario parameters. Not a DES result and not a production forecast; DES saleable output additionally reflects batching, mould pools, autoclave rate, scrap and downtime.',
  });
}
