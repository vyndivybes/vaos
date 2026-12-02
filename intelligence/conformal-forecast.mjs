/**
 * B05: Rolling-Origin Conformal Prediction Interval Forecasting Engine.
 * Compares Naive, 3-Period Moving Average, and Damped Holt Linear Trend via
 * strict walk-forward cross-validation and computes empirical conformal error bands.
 * Never certifies commercial demand or production forecasts.
 */

const round4 = n => Math.round((n + Number.EPSILON) * 10000) / 10000;
const mean = xs => xs.reduce((s, x) => s + x, 0) / xs.length;

function hold(reason) {
  return Object.freeze({
    schemaVersion: 'VAOS_CONFORMAL_FORECAST_V1',
    status: 'HOLD',
    reason,
    forecasts: Object.freeze([]),
    metrics: null,
    demandForecastQualified: false,
    productionForecastCertified: false,
    actionAuthorized: false,
  });
}

function dampedHoltForecast(history, steps = 1, alpha = 0.5, beta = 0.3, phi = 0.85) {
  let level = history[0];
  let trend = history.length > 1 ? history[1] - history[0] : 0;
  for (let i = 1; i < history.length; i++) {
    const prevLevel = level;
    level = alpha * history[i] + (1 - alpha) * (level + phi * trend);
    trend = beta * (level - prevLevel) + (1 - beta) * phi * trend;
  }
  const out = [];
  let phiSum = 0;
  for (let h = 1; h <= steps; h++) {
    phiSum += Math.pow(phi, h);
    out.push(level + phiSum * trend);
  }
  return out;
}

const MODELS = {
  LAST_OBSERVATION: (xs, h) => Array(h).fill(xs[xs.length - 1]),
  MOVING_AVERAGE_3: (xs, h) => Array(h).fill(mean(xs.slice(-3))),
  DAMPED_HOLT: (xs, h) => dampedHoltForecast(xs, h),
};

export function forecastWithConformalIntervals(series, {
  horizon = 3,
  confidence = 0.8,
  source = 'UNSPECIFIED',
  indicator = 'UNSPECIFIED',
  unit = 'UNSPECIFIED',
} = {}) {
  if (!Array.isArray(series) || series.length < 8 || series.length > 120) {
    return hold('MIN_EIGHT_CONSECUTIVE_OBSERVATIONS');
  }
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > 12) {
    return hold('INVALID_FORECAST_HORIZON');
  }
  if (typeof confidence !== 'number' || !Number.isFinite(confidence) || confidence <= 0.5 || confidence >= 0.99) {
    return hold('INVALID_CONFIDENCE_LEVEL');
  }

  const sorted = [...series].sort((a, b) => a.year - b.year);
  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i];
    if (!p || !Number.isInteger(p.year) || p.year < 1950 || p.year > 2150 ||
        typeof p.value !== 'number' || !Number.isFinite(p.value) || Math.abs(p.value) > 1e12) {
      return hold('INVALID_OBSERVATION');
    }
    if (i > 0 && p.year !== sorted[i - 1].year + 1) {
      return hold('NONCONSECUTIVE_OBSERVATIONS');
    }
  }

  const values = sorted.map(x => x.value);
  const startFold = Math.max(4, Math.floor(values.length * 0.5));
  const scores = {};

  for (const [name, fn] of Object.entries(MODELS)) {
    const absErrors = [];
    const sqErrors = [];
    const signedErrors = [];
    const actuals = [];
    for (let cut = startFold; cut < values.length; cut++) {
      const pred = fn(values.slice(0, cut), 1)[0];
      const err = values[cut] - pred;
      absErrors.push(Math.abs(err));
      sqErrors.push(err * err);
      signedErrors.push(err);
      actuals.push(Math.abs(values[cut]));
    }
    const mae = mean(absErrors);
    const rmse = Math.sqrt(mean(sqErrors));
    const bias = mean(signedErrors);
    const denom = actuals.reduce((s, a) => s + a, 0);
    const wape = denom > 0 ? absErrors.reduce((s, e) => s + e, 0) / denom : null;
    scores[name] = { mae, rmse, bias, wape, absErrors };
  }

  const selectedName = Object.entries(scores)
    .sort((a, b) => a[1].mae - b[1].mae)[0][0];
  const selected = scores[selectedName];

  // Finite-sample conformal quantile: ceil((n + 1) * confidence) / n capped to max residual.
  const sortedResiduals = [...selected.absErrors].sort((a, b) => a - b);
  const n = sortedResiduals.length;
  const qRank = Math.min(n - 1, Math.max(0, Math.ceil((n + 1) * confidence) - 1));
  const q10_90 = sortedResiduals[Math.min(n - 1, Math.ceil((n + 1) * 0.8) - 1)];
  const qConf = sortedResiduals[qRank];

  const points = MODELS[selectedName](values, horizon);
  const lastYear = sorted.at(-1).year;
  const forecasts = points.map((pt, idx) => {
    const h = idx + 1;
    // Scale conformal radius conservatively by sqrt(h) for multi-step horizon.
    const radius = qConf * Math.sqrt(h);
    const radius80 = q10_90 * Math.sqrt(h);
    return Object.freeze({
      year: lastYear + h,
      step: h,
      point: round4(pt),
      p10: round4(pt - radius80),
      p50: round4(pt),
      p90: round4(pt + radius80),
      lower: round4(pt - radius),
      upper: round4(pt + radius),
      confidence,
    });
  });

  return Object.freeze({
    schemaVersion: 'VAOS_CONFORMAL_FORECAST_V1',
    status: 'CONFORMAL_EXTRAPOLATION_ONLY',
    source,
    indicator,
    unit,
    selectedModel: selectedName,
    metrics: Object.freeze({
      folds: n,
      mae: round4(selected.mae),
      rmse: round4(selected.rmse),
      wape: selected.wape === null ? null : round4(selected.wape),
      bias: round4(selected.bias),
      conformalQuantile: round4(qConf),
    }),
    forecasts: Object.freeze(forecasts),
    demandForecastQualified: false,
    productionForecastCertified: false,
    actionAuthorized: false,
  });
}
