import test from 'node:test';
import assert from 'node:assert/strict';
import { forecastWithConformalIntervals } from './conformal-forecast.mjs';

test('forecastWithConformalIntervals selects best rolling-origin model and outputs P10/P50/P90 conformal intervals', () => {
  const series = Array.from({ length: 12 }, (_, i) => ({ year: 2015 + i, value: 100 + i * 12 }));
  const res = forecastWithConformalIntervals(series, {
    horizon: 3,
    confidence: 0.85,
    source: 'SYNTHETIC_SERIES',
    indicator: 'Demo Units',
    unit: 'units',
  });
  assert.equal(res.status, 'CONFORMAL_EXTRAPOLATION_ONLY');
  assert.equal(res.selectedModel, 'DAMPED_HOLT');
  assert.equal(res.forecasts.length, 3);
  assert.equal(res.forecasts[0].year, 2027);
  for (const f of res.forecasts) {
    assert.ok(f.lower <= f.point && f.point <= f.upper);
    assert.ok(f.p10 <= f.p50 && f.p50 <= f.p90);
  }
  assert.equal(res.demandForecastQualified, false);
  assert.equal(res.productionForecastCertified, false);
  assert.equal(res.actionAuthorized, false);
});

test('forecastWithConformalIntervals fails closed on short, non-consecutive, or invalid series', () => {
  assert.equal(forecastWithConformalIntervals([{ year: 2020, value: 1 }]).status, 'HOLD');
  const gap = Array.from({ length: 8 }, (_, i) => ({ year: 2018 + (i > 3 ? i + 1 : i), value: i }));
  assert.equal(forecastWithConformalIntervals(gap).reason, 'NONCONSECUTIVE_OBSERVATIONS');
  assert.equal(forecastWithConformalIntervals(gap, { horizon: 99 }).reason, 'INVALID_FORECAST_HORIZON');
});
