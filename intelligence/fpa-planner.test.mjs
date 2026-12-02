import test from 'node:test';
import assert from 'node:assert/strict';
import { runDriverBasedFpaPlan } from './fpa-planner.mjs';

test('runDriverBasedFpaPlan models 18-month BOM/MOQ, FX, GST, working capital, and Monte Carlo intervals deterministically', () => {
  const input = {
    horizonMonths: 18,
    openingCashInr: 3000000,
    initialMonthlyUnits: 10,
    monthlyGrowthPct: 10,
    capacityUnitsPerMonth: 60,
    sellingPriceInr: 180000,
    bomCostUsd: 600,
    usdInrRate: 85,
    fxShockPct: 5,
    importDutyPct: 10,
    gstRatePct: 12,
    localConversionCostInr: 15000,
    moqUnits: 20,
    toolingCapexInr: 500000,
    monthlyFixedOpexInr: 250000,
    receivableDays: 15,
    payableDays: 30,
    demandVolatilityPct: 15,
    iterations: 200,
    seed: 7,
  };
  const a = runDriverBasedFpaPlan(input);
  const b = runDriverBasedFpaPlan(input);
  assert.deepEqual(a, b);
  assert.equal(a.schemaVersion, 'VAOS_FPA_DRIVER_PLAN_V1');
  assert.equal(a.base.schedule.length, 18);
  assert.equal(a.monteCarlo.monthlyDistribution.length, 18);
  assert.ok(a.monteCarlo.finalP10CashInr <= a.monteCarlo.finalP50CashInr);
  assert.ok(a.monteCarlo.finalP50CashInr <= a.monteCarlo.finalP90CashInr);
  assert.equal(a.sensitivities.length, 5);
  assert.equal(a.certifiedForecast, false);
  assert.equal(a.actionAuthorized, false);
  assert.equal(a.productionWriteAuthorized, false);
});

test('runDriverBasedFpaPlan captures MOQ cash spikes and FX sensitivity downside', () => {
  const plan = runDriverBasedFpaPlan({
    horizonMonths: 12,
    openingCashInr: 1000000,
    initialMonthlyUnits: 8,
    moqUnits: 40,
    bomCostUsd: 700,
    usdInrRate: 85,
    sellingPriceInr: 150000,
    iterations: 100,
  });
  const fxCase = plan.sensitivities.find(s => s.id === 'fx_up_10');
  assert.ok(fxCase.deltaEndingCashInr < 0);
  assert.ok(plan.base.schedule[0].moqBatchOutflowInr > 0);
});

test('runDriverBasedFpaPlan rejects invalid negative or non-finite inputs', () => {
  assert.throws(() => runDriverBasedFpaPlan({ horizonMonths: 0 }), /FPA_INPUT_INVALID:horizonMonths/);
  assert.throws(() => runDriverBasedFpaPlan({ moqUnits: 0 }), /FPA_INPUT_INVALID:moqUnits/);
  assert.throws(() => runDriverBasedFpaPlan({ sellingPriceInr: -5 }), /FPA_INPUT_INVALID:sellingPriceInr/);
});
