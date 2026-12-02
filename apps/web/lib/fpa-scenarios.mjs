/**
 * Track 3: Saved Multi-Scenario FP&A Branching & Comparison.
 * Wraps B05 runDriverBasedFpaPlan to compare Base, 2x Ramp, FX+MOQ Shock,
 * and custom founder branches deterministically without inventing actuals.
 */
import { runDriverBasedFpaPlan } from './fpa-planner.mjs';

export const PRESET_FPA_SCENARIOS = Object.freeze({
  base: Object.freeze({
    name: 'Base plan',
    openingCashInr: 2_500_000,
    initialMonthlyUnits: 12,
    monthlyGrowthPct: 8,
    sellingPriceInr: 165_000,
    bomCostUsd: 620,
    usdInrRate: 84.5,
    moqUnits: 25,
    toolingCapexInr: 650_000,
    monthlyFixedOpexInr: 320_000,
    demandVolatilityPct: 15,
  }),
  'fast-ramp-2x': Object.freeze({
    name: '2x Ramp growth',
    openingCashInr: 2_500_000,
    initialMonthlyUnits: 24,
    monthlyGrowthPct: 12,
    sellingPriceInr: 165_000,
    bomCostUsd: 590,
    usdInrRate: 84.5,
    moqUnits: 40,
    toolingCapexInr: 950_000,
    monthlyFixedOpexInr: 390_000,
    demandVolatilityPct: 18,
  }),
  'fx-moq-stress': Object.freeze({
    name: 'FX +10% & MOQ stress',
    openingCashInr: 2_500_000,
    initialMonthlyUnits: 10,
    monthlyGrowthPct: 5,
    sellingPriceInr: 165_000,
    bomCostUsd: 680,
    usdInrRate: 93.0,
    moqUnits: 50,
    toolingCapexInr: 750_000,
    monthlyFixedOpexInr: 350_000,
    demandVolatilityPct: 25,
  }),
});

export function createScenarioBranchStore({
  storage = typeof globalThis !== 'undefined' ? globalThis.localStorage : null,
  storageKey = 'vaos.fpa-scenario-branches.v1',
} = {}) {
  const branches = new Map();
  if (storage && typeof storage.getItem === 'function') {
    try {
      const raw = storage.getItem(storageKey);
      const saved = raw ? JSON.parse(raw) : null;
      if (Array.isArray(saved)) {
        for (const entry of saved) {
          if (entry && typeof entry.name === 'string') {
            branches.set(entry.name.toLowerCase(), Object.freeze(entry));
          }
        }
      }
    } catch {}
  }

  function persist() {
    if (storage && typeof storage.setItem === 'function') {
      try { storage.setItem(storageKey, JSON.stringify([...branches.values()])); } catch {}
    }
  }

  function saveScenario(name, inputs) {
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 64) : '';
    if (!cleanName) throw new Error('SCENARIO_NAME_REQUIRED');
    const result = runDriverBasedFpaPlan({
      ...inputs,
      horizonMonths: 18,
      iterations: 250,
      seed: 42,
    });
    const entry = Object.freeze({
      name: cleanName,
      savedAt: new Date().toISOString(),
      inputs: Object.freeze({ ...inputs }),
      base: result.base,
      monteCarlo: result.monteCarlo,
      cashTroughAlert: result.base.fundingGapInr > 0 || result.monteCarlo.cashOutProbability > 0.25,
      actionAuthorized: false,
    });
    branches.set(cleanName.toLowerCase(), entry);
    persist();
    return entry;
  }

  function listScenarios() {
    return Object.freeze([...branches.values()]);
  }

  function compareAll() {
    const list = listScenarios();
    return Object.freeze({
      schemaVersion: 'vaos.fpa-scenario-branches.v1',
      mode: 'SCENARIO_COMPARISON_ONLY',
      count: list.length,
      scenarios: list,
      actionAuthorized: false,
    });
  }

  function exportComparisonJson() {
    return JSON.stringify(compareAll(), null, 2);
  }

  return Object.freeze({
    saveScenario,
    listScenarios,
    compareAll,
    exportComparisonJson,
  });
}

export function buildScenarioComparisonRows(scenarios = []) {
  return scenarios.map((s) => ({
    label: s.name,
    value: s.monteCarlo.finalP50CashInr,
    unit: 'INR P50',
    status: s.cashTroughAlert ? 'CASH_TROUGH_ALERT' : 'FUNDED_SCENARIO',
    note: `Gap: ${s.base.fundingGapInr.toLocaleString('en-IN')} INR · Cash-out: ${Math.round(s.monteCarlo.cashOutProbability * 100)}%`,
  }));
}
