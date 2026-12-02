/**
 * B05: 18-Month Driver-Based Startup FP&A, BOM/MOQ, FX, GST & Working-Capital Planner.
 * Pure deterministic + seeded Monte Carlo scenario engine.
 * Served directly via Cloudflare Assets (/lib/fpa-planner.mjs) and re-exported from
 * intelligence/fpa-planner.mjs with zero duplicate code.
 * Never certifies forecasts, revenue, or spending authority.
 */

const round2 = v => Math.round((v + Number.EPSILON) * 100) / 100;

function bound(value, name, min, max, integer = false) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    throw new Error(`FPA_INPUT_INVALID:${name}`);
  }
  return n;
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(rand) {
  const u = Math.max(Number.MIN_VALUE, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = p * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return round2(sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo));
}

export function validateFpaInputs(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('FPA_INPUT_INVALID:object');
  }
  return Object.freeze({
    horizonMonths: bound(raw.horizonMonths ?? 18, 'horizonMonths', 1, 36, true),
    openingCashInr: bound(raw.openingCashInr ?? 2500000, 'openingCashInr', -1e10, 1e11),
    initialMonthlyUnits: bound(raw.initialMonthlyUnits ?? 12, 'initialMonthlyUnits', 0, 100000, true),
    monthlyGrowthPct: bound(raw.monthlyGrowthPct ?? 8, 'monthlyGrowthPct', -50, 200),
    capacityUnitsPerMonth: bound(raw.capacityUnitsPerMonth ?? 80, 'capacityUnitsPerMonth', 1, 100000, true),
    sellingPriceInr: bound(raw.sellingPriceInr ?? 165000, 'sellingPriceInr', 0, 1e8),
    bomCostUsd: bound(raw.bomCostUsd ?? 620, 'bomCostUsd', 0, 1e6),
    usdInrRate: bound(raw.usdInrRate ?? 84.5, 'usdInrRate', 1, 500),
    fxShockPct: bound(raw.fxShockPct ?? 0, 'fxShockPct', -50, 100),
    importDutyPct: bound(raw.importDutyPct ?? 12, 'importDutyPct', 0, 200),
    gstRatePct: bound(raw.gstRatePct ?? 12, 'gstRatePct', 0, 50),
    localConversionCostInr: bound(raw.localConversionCostInr ?? 14000, 'localConversionCostInr', 0, 1e7),
    moqUnits: bound(raw.moqUnits ?? 25, 'moqUnits', 1, 50000, true),
    toolingCapexInr: bound(raw.toolingCapexInr ?? 650000, 'toolingCapexInr', 0, 1e10),
    monthlyFixedOpexInr: bound(raw.monthlyFixedOpexInr ?? 320000, 'monthlyFixedOpexInr', 0, 1e9),
    receivableDays: bound(raw.receivableDays ?? 15, 'receivableDays', 0, 180),
    payableDays: bound(raw.payableDays ?? 30, 'payableDays', 0, 180),
    demandVolatilityPct: bound(raw.demandVolatilityPct ?? 15, 'demandVolatilityPct', 0, 150),
    iterations: bound(raw.iterations ?? 400, 'iterations', 100, 2000, true),
    seed: bound(raw.seed ?? 42, 'seed', 0, 4294967295, true),
  });
}

function simulateDeterministic(p, { demandMultiplier = 1, delayMonths = 0 } = {}) {
  const effectiveFx = p.usdInrRate * (1 + p.fxShockPct / 100);
  const landedBomUnitInr = p.bomCostUsd * effectiveFx * (1 + p.importDutyPct / 100);
  const variableUnitCostInr = landedBomUnitInr + p.localConversionCostInr;
  let cash = p.openingCashInr;
  let rawInventoryUnits = 0;
  let prevAr = 0;
  let prevAp = 0;
  let minCash = cash;
  let minCashMonth = 0;
  let breakEvenMonth = null;
  let firstDeficitMonth = cash < 0 ? 0 : null;
  const schedule = [];

  for (let m = 1; m <= p.horizonMonths; m++) {
    const activeMonth = m > delayMonths;
    const rawDemand = activeMonth
      ? p.initialMonthlyUnits * Math.pow(1 + p.monthlyGrowthPct / 100, m - 1 - delayMonths) * demandMultiplier
      : 0;
    const unitsSold = Math.min(p.capacityUnitsPerMonth, Math.round(rawDemand));
    const revenueExGst = round2(unitsSold * p.sellingPriceInr);
    const outputGst = round2(revenueExGst * (p.gstRatePct / 100));

    let moqOutflow = 0;
    if (activeMonth && rawInventoryUnits < unitsSold) {
      const batches = Math.ceil((unitsSold - rawInventoryUnits) / p.moqUnits);
      const orderedUnits = batches * p.moqUnits;
      rawInventoryUnits += orderedUnits;
      moqOutflow = round2(orderedUnits * landedBomUnitInr);
    }
    rawInventoryUnits = Math.max(0, rawInventoryUnits - unitsSold);

    const conversionOutflow = round2(unitsSold * p.localConversionCostInr);
    const cogsInr = round2(unitsSold * variableUnitCostInr);
    const inputGstCredit = round2(moqOutflow * (p.gstRatePct / 100));
    const netGstCash = round2(outputGst - inputGstCredit);

    const nextAr = round2(revenueExGst * (p.receivableDays / 30));
    const nextAp = round2((moqOutflow + conversionOutflow) * (p.payableDays / 30));
    const wcDelta = round2((nextAr - prevAr) - (nextAp - prevAp));
    prevAr = nextAr;
    prevAp = nextAp;

    const capexInr = m === 1 ? p.toolingCapexInr : 0;
    const opexInr = p.monthlyFixedOpexInr;
    const ebitdaInr = round2(revenueExGst - cogsInr - opexInr);
    if (breakEvenMonth === null && activeMonth && ebitdaInr > 0) breakEvenMonth = m;

    const netCashFlowInr = round2(revenueExGst - moqOutflow - conversionOutflow - opexInr - capexInr - netGstCash - wcDelta);
    cash = round2(cash + netCashFlowInr);
    if (cash < minCash) {
      minCash = cash;
      minCashMonth = m;
    }
    if (firstDeficitMonth === null && cash < 0) firstDeficitMonth = m;

    schedule.push(Object.freeze({
      month: m,
      unitsSold,
      revenueInr: revenueExGst,
      cogsInr,
      moqBatchOutflowInr: moqOutflow,
      netGstCashInr: netGstCash,
      workingCapitalDeltaInr: wcDelta,
      capexInr,
      opexInr,
      ebitdaInr,
      netCashFlowInr,
      endingCashInr: cash,
    }));
  }

  return {
    landedBomUnitInr: round2(landedBomUnitInr),
    variableUnitCostInr: round2(variableUnitCostInr),
    unitContributionInr: round2(p.sellingPriceInr - variableUnitCostInr),
    endingCashInr: cash,
    minCashInr: round2(minCash),
    minCashMonth,
    fundingGapInr: round2(Math.max(0, -minCash)),
    breakEvenMonth,
    firstDeficitMonth,
    schedule: Object.freeze(schedule),
  };
}

export function runDriverBasedFpaPlan(rawInput = {}) {
  const p = validateFpaInputs(rawInput);
  const base = simulateDeterministic(p);

  const rand = mulberry32(p.seed);
  const effectiveFx = p.usdInrRate * (1 + p.fxShockPct / 100);
  const landedBom = p.bomCostUsd * effectiveFx * (1 + p.importDutyPct / 100);
  const monthlyCashSamples = Array.from({ length: p.horizonMonths }, () => []);
  let cashOutTrials = 0;

  for (let t = 0; t < p.iterations; t++) {
    let cash = p.openingCashInr;
    let rawInv = 0;
    let prevAr = 0;
    let prevAp = 0;
    let wentNegative = cash < 0;
    for (let m = 1; m <= p.horizonMonths; m++) {
      const shock = p.demandVolatilityPct === 0 ? 0 : normal(rand) * (p.demandVolatilityPct / 100);
      const demand = Math.max(0, p.initialMonthlyUnits * Math.pow(1 + p.monthlyGrowthPct / 100, m - 1) * (1 + shock));
      const units = Math.min(p.capacityUnitsPerMonth, Math.round(demand));
      const rev = units * p.sellingPriceInr;
      let moqOut = 0;
      if (rawInv < units) {
        const batches = Math.ceil((units - rawInv) / p.moqUnits);
        const ordered = batches * p.moqUnits;
        rawInv += ordered;
        moqOut = ordered * landedBom;
      }
      rawInv = Math.max(0, rawInv - units);
      const conv = units * p.localConversionCostInr;
      const gst = (rev - moqOut) * (p.gstRatePct / 100);
      const nextAr = rev * (p.receivableDays / 30);
      const nextAp = (moqOut + conv) * (p.payableDays / 30);
      const wcDelta = (nextAr - prevAr) - (nextAp - prevAp);
      prevAr = nextAr;
      prevAp = nextAp;
      const capex = m === 1 ? p.toolingCapexInr : 0;
      cash += rev - moqOut - conv - p.monthlyFixedOpexInr - capex - gst - wcDelta;
      if (cash < 0) wentNegative = true;
      monthlyCashSamples[m - 1].push(cash);
    }
    if (wentNegative) cashOutTrials += 1;
  }

  const distribution = monthlyCashSamples.map((vals, idx) => Object.freeze({
    month: idx + 1,
    p10CashInr: percentile(vals, 0.1),
    p50CashInr: percentile(vals, 0.5),
    p90CashInr: percentile(vals, 0.9),
  }));

  const sensitivitySpecs = [
    { id: 'fx_up_10', label: 'USD/INR +10% FX shock', patch: { fxShockPct: p.fxShockPct + 10 }, opts: {} },
    { id: 'price_down_10', label: 'Selling price -10%', patch: { sellingPriceInr: round2(p.sellingPriceInr * 0.9) }, opts: {} },
    { id: 'bom_up_15', label: 'Landed BOM +15%', patch: { bomCostUsd: round2(p.bomCostUsd * 1.15) }, opts: {} },
    { id: 'demand_down_20', label: 'Demand -20%', patch: {}, opts: { demandMultiplier: 0.8 } },
    { id: 'launch_delay_1m', label: 'Supplier/tooling 1-month delay', patch: {}, opts: { delayMonths: 1 } },
  ];

  const sensitivities = sensitivitySpecs.map(s => {
    const res = simulateDeterministic({ ...p, ...s.patch }, s.opts);
    return Object.freeze({
      id: s.id,
      label: s.label,
      endingCashInr: res.endingCashInr,
      deltaEndingCashInr: round2(res.endingCashInr - base.endingCashInr),
      fundingGapInr: res.fundingGapInr,
    });
  });

  return Object.freeze({
    schemaVersion: 'VAOS_FPA_DRIVER_PLAN_V1',
    classification: 'FOUNDER_ASSUMPTION_SCENARIO',
    currency: 'INR',
    inputs: p,
    base,
    monteCarlo: Object.freeze({
      iterations: p.iterations,
      cashOutProbability: round2(cashOutTrials / p.iterations),
      finalP10CashInr: distribution.at(-1).p10CashInr,
      finalP50CashInr: distribution.at(-1).p50CashInr,
      finalP90CashInr: distribution.at(-1).p90CashInr,
      monthlyDistribution: Object.freeze(distribution),
    }),
    sensitivities: Object.freeze(sensitivities),
    certifiedForecast: false,
    actualsVerified: false,
    actionAuthorized: false,
    productionWriteAuthorized: false,
  });
}
