/**
 * Order 11 P5 — numerical reconciliation of the 300 / 316 / 330 production
 * story and the planned-vs-simulated-vs-actual BI lanes.
 *
 * Gross starts, completions, WIP and saleable output are distinct quantities;
 * finance and measured actuals have no sourced inputs and must stay
 * UNAVAILABLE (never zero, never fabricated).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BI_DATA } from './factory-command-v5-bi-data.mjs';
import { ORDER08_ASSUMPTIONS, verifyProductionAssumptions } from './factory-twin-assumptions.mjs';
import { buildCorrectedScenarioParams } from './factory-twin-corrected-des-scenario.mjs';
import { factoryOperationalRibbon } from './factory-command-v5-business-bi.mjs';

test('300 / 316 / 330 ordering is explicit and internally consistent', () => {
  const { acceptedTargetMonthly: acceptedTarget, grossStartBaseline, grossStartCeiling } = ORDER08_ASSUMPTIONS;
  assert.equal(acceptedTarget, 300);
  assert.equal(grossStartBaseline, 316);
  assert.equal(grossStartCeiling, 330);
  assert.ok(acceptedTarget < grossStartBaseline && grossStartBaseline < grossStartCeiling);
  const v = verifyProductionAssumptions(buildCorrectedScenarioParams());
  assert.equal(v.consistent, true, JSON.stringify(v.checks));
  assert.equal(v.monthlyGrossCapacity, 316);
  assert.equal(v.acceptedFromBaseline, 300);
});

test('loss lanes reconcile exactly to the 316 gross-start baseline', () => {
  const { saleable, scrappedBikes, componentScrapBikeEquiv, unfinishedBikeEquiv } = BI_DATA.losses;
  assert.equal(saleable + scrappedBikes + componentScrapBikeEquiv + unfinishedBikeEquiv, ORDER08_ASSUMPTIONS.grossStartBaseline);
  // Saleable output is a completion figure, not a gross-start figure.
  assert.ok(saleable < ORDER08_ASSUMPTIONS.grossStartBaseline);
  assert.equal(BI_DATA.planned.grossBaseline, 316);
  assert.equal(BI_DATA.planned.grossCeiling, 330);
  assert.equal(BI_DATA.planned.acceptedTarget, 300);
  assert.ok(BI_DATA.simulated.rollingMonth2DispatchCompletions <= BI_DATA.planned.grossCeiling);
});

test('planned scenario cases never silently replace the approved baseline', () => {
  assert.match(BI_DATA.planned.baselinePreserved, /remains the approved baseline/);
  assert.equal(BI_DATA.planned.preferredCase.grossStarts, 330);
  assert.equal(BI_DATA.planned.preferredCase.effectiveAvailability, 0.85);
  assert.equal(BI_DATA.status, 'SCENARIO');
  assert.equal(BI_DATA.oeeProxy.status, 'SCENARIO_PROXY_NOT_MEASURED');
});

test('actual and finance lanes are explicit UNAVAILABLE with no invented numbers', () => {
  assert.equal(BI_DATA.actual.status, 'UNAVAILABLE_NO_SOURCED_ACTUALS');
  assert.equal(BI_DATA.actual.note.length > 0, true);
  assert.equal(BI_DATA.finance.status, 'UNAVAILABLE_NO_SOURCED_FINANCIAL_INPUTS');
  // No numeric fields may claim measured financial or actual output.
  for (const key of ['revenue', 'cost', 'margin', 'cash', 'acceptedActual', 'attainmentPct']) {
    assert.equal(BI_DATA.actual[key], undefined, `actual lane must not fabricate ${key}`);
    assert.equal(BI_DATA.finance[key], undefined, `finance lane must not fabricate ${key}`);
  }
  const ribbon = factoryOperationalRibbon({ status: 'UNAVAILABLE' });
  assert.equal(ribbon.acceptedActual, null);
  assert.equal(ribbon.attainmentPct, null);
  assert.equal(ribbon.productionWriteAuthorized, false);
  assert.equal(ribbon.targetPerMonth, 300);
});
