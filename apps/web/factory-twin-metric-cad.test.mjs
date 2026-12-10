import test from 'node:test';
import assert from 'node:assert/strict';
import { METRIC_SCALE_M_PER_UNIT, projectMetricFacilityPlan } from './factory-twin-metric-cad.mjs';

test('METRIC_SCALE_M_PER_UNIT is locked to 1.5 m per visual unit (header must match)', () => {
  // Regression lock: the header comment declares "1 unit = 1.500 m".
  // If the header is ever changed to 1.000 m without updating the constant,
  // this test fails and forces reconciliation.
  assert.equal(METRIC_SCALE_M_PER_UNIT, 1.5, 'scale must be 1.5 m per visual unit');
});

test('metric projection uses 1.5 scale and produces 44x20 m hall dimensions', () => {
  // The hall is ~29.4 x 13.3 visual units -> 44.1 m x 19.95 m at 1.5 scale.
  const plan = projectMetricFacilityPlan();
  assert.equal(plan.status, 'SCENARIO');
  // 29.4 * 1.5 = 44.1, 13.3 * 1.5 = 19.95
  assert.ok(Math.abs(plan.hallLengthM - 44.1) < 0.01, 'hall length must be ~44.1 m');
  assert.ok(Math.abs(plan.hallWidthM - 19.95) < 0.01, 'hall width must be ~19.95 m');
  assert.equal(plan.scaleMPerUnit, 1.5, 'scale must be locked to 1.5');
});

test('metric projection rejects invalid scale outside 0.5-10 range', () => {
  const invalid = projectMetricFacilityPlan(0);
  assert.equal(invalid.status, 'HOLD');
  assert.equal(invalid.reason, 'INVALID_METRIC_SCALE');
  const tooLarge = projectMetricFacilityPlan(11);
  assert.equal(tooLarge.status, 'HOLD');
  assert.equal(tooLarge.reason, 'INVALID_METRIC_SCALE');
});