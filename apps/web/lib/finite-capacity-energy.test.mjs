import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FINITE_CAPACITY_ENERGY_SCHEMA,
  PRODUCTION_ENVELOPE,
  PROVENANCE_STAMP,
  validateProductionEnvelope,
  scheduleFiniteCapacityProduction,
  computeMachineBoundEnergyDemand,
  runFiniteCapacityEnergyScenario,
} from './finite-capacity-energy.mjs';

test('canonical VAOS production envelope constants and provenance stamps are enforced', () => {
  assert.equal(FINITE_CAPACITY_ENERGY_SCHEMA, 'VAOS_FINITE_CAPACITY_ENERGY_V1');
  assert.equal(PRODUCTION_ENVELOPE.monthlySaleableTarget, 300);
  assert.equal(PRODUCTION_ENVELOPE.baselineGrossStarts, 316);
  assert.equal(PRODUCTION_ENVELOPE.planningCeilingGrossStarts, 330);
  assert.equal(PROVENANCE_STAMP.status, 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT');
  assert.equal(PROVENANCE_STAMP.measuredPlantData, false);
  assert.equal(PROVENANCE_STAMP.calibratedToPlant, false);
  assert.equal(PROVENANCE_STAMP.sizingAuthorized, false);
  assert.equal(PROVENANCE_STAMP.productionWriteAuthorized, false);
});

test('planning ceiling of 330 gross starts is strictly enforced (reject by default, clamp on policy)', () => {
  const rejected = runFiniteCapacityEnergyScenario({ requestedGrossStarts: 331 });
  assert.equal(rejected.status, 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT');
  assert.equal(rejected.measuredPlantData, false);
  assert.equal(rejected.feasible, false);
  assert.equal(rejected.envelopeViolation, true);
  assert.equal(rejected.reason, 'EXCEEDS_PLANNING_CEILING_330');
  assert.equal(rejected.production.scheduledGrossStarts, 0);

  const clamped = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 400,
    ceilingPolicy: 'CLAMP',
  });
  assert.equal(clamped.status, 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT');
  assert.equal(clamped.measuredPlantData, false);
  assert.equal(clamped.envelopeViolation, false);
  assert.equal(clamped.production.effectiveGrossStarts, 330);
  assert.ok(clamped.production.scheduledGrossStarts <= 330);

  const invalid = validateProductionEnvelope(-5);
  assert.equal(invalid.valid, false);
  assert.equal(invalid.envelopeViolation, true);
  assert.equal(invalid.status, 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT');
  assert.equal(invalid.measuredPlantData, false);
});

test('baseline 316 gross starts schedules deterministically and meets 300 saleable target', () => {
  const runA = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 316,
    workingDays: 22,
    shiftsPerDay: 1,
    shiftHours: 9,
    shiftLaborHeadcount: 16,
    autoclaveBatchCapacity: 12,
    prepregOutTimeLimitHours: 48,
  });
  const runB = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 316,
    workingDays: 22,
    shiftsPerDay: 1,
    shiftHours: 9,
    shiftLaborHeadcount: 16,
    autoclaveBatchCapacity: 12,
    prepregOutTimeLimitHours: 48,
  });

  // Strict determinism
  assert.deepEqual(runA, runB);

  // Provenance
  assert.equal(runA.status, 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT');
  assert.equal(runA.measuredPlantData, false);

  // Production envelope & feasibility
  assert.equal(runA.feasible, true);
  assert.equal(runA.production.requestedGrossStarts, 316);
  assert.equal(runA.production.scheduledGrossStarts, 316);
  assert.equal(runA.production.completedGrossStarts, 316);
  assert.equal(runA.production.projectedSaleableFrames, 300);
  assert.equal(runA.production.meetsSaleableTarget, true);
  assert.equal(runA.production.materialBlockedKits, 0);
  assert.equal(runA.production.capacityBlockedKits, 0);
  assert.equal(runA.production.outTimeViolations, 0);
  assert.ok(runA.production.maxOutTimeHoursObserved <= 48);

  // Autoclave batch capacity & non-overlap
  const autoclaveOps = runA.operations.filter((op) => op.stage === 'AUTOCLAVE');
  assert.equal(autoclaveOps.length, Math.ceil(316 / 12));
  assert.ok(runA.production.maxAutoclaveBatchSizeUsed <= 12);
  for (let i = 1; i < autoclaveOps.length; i += 1) {
    assert.ok(
      autoclaveOps[i].startMin >= autoclaveOps[i - 1].endMin,
      `Autoclave ops overlapped: ${autoclaveOps[i - 1].endMin} > ${autoclaveOps[i].startMin}`,
    );
  }

  // Shift labor headcount never exceeded
  assert.ok(runA.utilization.shiftLabor.peakConcurrentOperators <= 16);
  assert.ok(runA.utilization.bottleneck.utilizationPct > 0);
});

test('autoclave batch capacity constraint increases batches and utilization when tightened', () => {
  const cap12 = scheduleFiniteCapacityProduction({ requestedGrossStarts: 240, autoclaveBatchCapacity: 12 });
  const cap6 = scheduleFiniteCapacityProduction({ requestedGrossStarts: 240, autoclaveBatchCapacity: 6 });

  assert.equal(cap12.production.autoclaveBatchesScheduled, 20);
  assert.equal(cap6.production.autoclaveBatchesScheduled, 40);
  assert.ok(cap6.production.maxAutoclaveBatchSizeUsed <= 6);

  const util12 = cap12.utilization.byResource.find((r) => r.stage === 'AUTOCLAVE').utilizationPct;
  const util6 = cap6.utilization.byResource.find((r) => r.stage === 'AUTOCLAVE').utilizationPct;
  assert.ok(util6 > util12, `Expected autoclave utilization to increase (${util6} > ${util12})`);
});

test('shift labor headcount constraint limits concurrent operators and becomes bottleneck when tight', () => {
  const tightLabor = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 316,
    shiftLaborHeadcount: 4,
    workingDays: 22,
    shiftHours: 9,
  });

  assert.equal(tightLabor.status, 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT');
  assert.equal(tightLabor.measuredPlantData, false);
  assert.ok(tightLabor.utilization.shiftLabor.peakConcurrentOperators <= 4);
  assert.equal(tightLabor.feasible, false);
  assert.ok(tightLabor.production.completedGrossStarts < 316);
  assert.equal(tightLabor.utilization.bottleneck.resource, 'SHIFT_LABOR');
});

test('prepreg cold-room inventory FEFO, freezer expiry, and out-time shelf-life constraints are enforced', () => {
  // Material shortage: only 120 kits available in cold room across two non-expired lots
  const shortage = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 200,
    prepregLots: [
      { lotId: 'EXPIRING-SOON', availableAtHour: 0, quantityKits: 50, freezerExpiryHour: 240, outTimeLimitHours: 48 },
      { lotId: 'LATER-LOT', availableAtHour: 0, quantityKits: 70, freezerExpiryHour: 600, outTimeLimitHours: 48 },
    ],
  });

  assert.equal(shortage.feasible, false);
  assert.equal(shortage.production.materialBlockedKits, 80);
  assert.equal(shortage.production.scheduledGrossStarts, 120);
  assert.equal(shortage.utilization.bottleneck.bindingConstraint, 'PREPREG_COLD_ROOM_MATERIAL');

  // FEFO check: EXPIRING-SOON lot must be fully consumed
  const soonLot = shortage.prepregLots.find((l) => l.lotId === 'EXPIRING-SOON');
  assert.equal(soonLot.consumedKits, 50);
  assert.equal(soonLot.remainingKits, 0);

  // Freezer expiry check: lot expiring at hour 48 cannot supply kits scheduled after day 2
  const freezerExpired = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 200,
    prepregLots: [
      { lotId: 'SHORT-FREEZER-LIFE', availableAtHour: 0, quantityKits: 200, freezerExpiryHour: 48, outTimeLimitHours: 48 },
    ],
  });
  assert.equal(freezerExpired.feasible, false);
  assert.ok(freezerExpired.production.materialBlockedKits > 0);
  assert.ok(freezerExpired.prepregLots[0].remainingKits > 0);

  // Out-time shelf-life violation: impossibly tight 1-hour out-time limit
  const outTimeTight = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 48,
    prepregOutTimeLimitHours: 1,
  });
  assert.equal(outTimeTight.feasible, false);
  assert.ok(outTimeTight.production.outTimeViolations > 0);
  assert.equal(outTimeTight.utilization.bottleneck.bindingConstraint, 'PREPREG_OUT_TIME_SHELF_LIFE');
  assert.equal(outTimeTight.production.completedGrossStarts, 0);
});

test('machine-bound dynamic utility and energy demand engine computes hourly curves, peaks, and kWh/frame', () => {
  const result = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: 316,
    workingDays: 22,
    shiftsPerDay: 1,
    shiftHours: 9,
    shiftLaborHeadcount: 16,
  });

  assert.equal(result.hourlyProfile.length, 22 * 24);
  assert.ok(result.energy.totalElectricalKwh > 0);
  assert.ok(result.energy.processElectricalKwh > 0);
  assert.ok(result.energy.compressedAirElectricalKwh > 0);
  assert.ok(result.energy.hvacElectricalKwh > 0);
  assert.ok(result.energy.dustExtractionElectricalKwh > 0);
  assert.ok(result.energy.totalHvacThermalKwh > 0);
  assert.ok(result.energy.totalCompressedAirCfmHours > 0);
  assert.ok(result.energy.totalDustExtractionCfmHours > 0);

  // Accounting consistency: itemized electrical components sum to totalElectricalKwh
  const itemizedSum =
    result.energy.processElectricalKwh +
    result.energy.compressedAirElectricalKwh +
    result.energy.hvacElectricalKwh +
    result.energy.dustExtractionElectricalKwh;
  assert.ok(Math.abs(itemizedSum - result.energy.totalElectricalKwh) < 0.05);

  // Integral of hourly totalElectricalKw equals totalElectricalKwh
  const hourlyIntegral = result.hourlyProfile.reduce((acc, row) => acc + row.totalElectricalKw, 0);
  assert.ok(Math.abs(hourlyIntegral - result.energy.totalElectricalKwh) < 0.5);

  // Per-frame KPIs and peak demand ordering
  assert.ok(result.energy.kwhPerGrossStart > 0);
  assert.ok(result.energy.kwhPerSaleableFrame > result.energy.kwhPerGrossStart);
  assert.ok(result.energy.peakElectricalKw > 0);
  assert.ok(result.energy.peak15MinElectricalKw >= result.energy.peakElectricalKw);
  assert.ok(result.energy.peakCompressedAirCfm > 0);
  assert.ok(result.energy.peakHvacThermalKw > 0);
  assert.ok(result.energy.peakDustExtractionKw > 0);
  assert.ok(result.energy.peakDustExtractionCfm > 0);

  // Off-shift hours still retain cold-room & cleanroom setback baseload, while active shift hours are higher
  const activeHours = result.hourlyProfile.filter((h) => h.shiftActive);
  const offShiftHours = result.hourlyProfile.filter((h) => !h.shiftActive);
  const avgActiveKw = activeHours.reduce((s, r) => s + r.totalElectricalKw, 0) / activeHours.length;
  const avgOffShiftKw = offShiftHours.reduce((s, r) => s + r.totalElectricalKw, 0) / offShiftHours.length;
  assert.ok(avgOffShiftKw > 0, 'Cold-room and cleanroom setback baseload must remain positive off-shift');
  assert.ok(avgActiveKw > avgOffShiftKw, `Active shift demand (${avgActiveKw}) must exceed off-shift (${avgOffShiftKw})`);

  // Dust extraction is specifically bound to machining / demoulding / surface-prep / painting / drying
  assert.ok(result.energyByStage.MACHINING.dustExtractionKwh > 0);
  assert.ok(result.energyByStage.PAINTING.dustExtractionKwh > 0);
  assert.equal(result.energyByStage.FRAME_LAYUP.dustExtractionKwh, 0);
  assert.ok(result.energyByStage.AUTOCLAVE.processElectricalKwh > 0);
  assert.ok(result.energyByStage.AUTOCLAVE.hvacThermalKwh > 0);

  // Invalid schedule guard on standalone energy engine
  const invalidEnergy = computeMachineBoundEnergyDemand(null);
  assert.equal(invalidEnergy.valid, false);
  assert.equal(invalidEnergy.status, 'SCENARIO_OPTIMIZATION_NOT_MEASURED_PLANT');
  assert.equal(invalidEnergy.measuredPlantData, false);
});
