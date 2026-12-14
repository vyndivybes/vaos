export const HISTORICAL_FAILURE_CUTOFF_ISO = '2026-11-29T00:00:00Z';
export const DEFAULT_EXECUTION_SAMPLE_LIMIT = 50;

function nonNegInt(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export function summarizeExecutionQueue(metrics = {}, executions = []) {
  const safeMetrics = metrics && typeof metrics === 'object' ? metrics : {};
  const rows = Array.isArray(executions) ? executions : [];

  const pendingCount = nonNegInt(safeMetrics.pendingCount);
  const activeFailedCount = nonNegInt(safeMetrics.activeFailedCount);
  const historicalFailedCount = nonNegInt(safeMetrics.historicalFailedCount);
  const disposedCount = nonNegInt(safeMetrics.disposedCount);
  const dispositionRecordCount = nonNegInt(safeMetrics.dispositionRecordCount);
  const reviewedDispositionCount = nonNegInt(safeMetrics.reviewedDispositionCount);
  const unverifiedDispositionCount = nonNegInt(safeMetrics.unverifiedDispositionCount);
  const unreviewedHistoricalFailureCount = nonNegInt(safeMetrics.unreviewedHistoricalFailureCount);
  const reviewEvidenceAvailable = [
    dispositionRecordCount,
    reviewedDispositionCount,
    unverifiedDispositionCount,
    unreviewedHistoricalFailureCount,
  ].every((value) => value !== null);

  const authoritative =
    pendingCount !== null &&
    activeFailedCount !== null &&
    historicalFailedCount !== null &&
    disposedCount !== null;

  const executionPending = nonNegInt(safeMetrics.executionPending);
  const executionDeadLetter = nonNegInt(safeMetrics.executionDeadLetter);
  const executionLeased = nonNegInt(safeMetrics.executionLeased);
  const executionSucceeded = nonNegInt(safeMetrics.executionSucceeded);

  const sampleLimit = nonNegInt(safeMetrics.sampleLimit) ?? DEFAULT_EXECUTION_SAMPLE_LIMIT;
  const sampleCount = rows.length;

  const legacyTotal =
    (executionPending ?? 0) +
    (executionDeadLetter ?? 0) +
    (executionLeased ?? 0) +
    (executionSucceeded ?? 0);
  const authoritativeTotal = authoritative
    ? pendingCount + activeFailedCount + historicalFailedCount + (executionLeased ?? 0) + (executionSucceeded ?? 0)
    : 0;
  const knownTotal = Math.max(legacyTotal, authoritativeTotal);

  const sampleTruncated =
    typeof safeMetrics.sampleTruncated === 'boolean'
      ? safeMetrics.sampleTruncated
      : knownTotal > sampleLimit || sampleCount >= sampleLimit;

  const cutoffMs = Date.parse(HISTORICAL_FAILURE_CUTOFF_ISO);
  let sampleHistorical = 0;
  let sampleSinceCutoff = 0;
  let sampleUndated = 0;
  let sampleDisposed = 0;

  for (const job of rows) {
    if (!['FAILED', 'DEAD_LETTER'].includes(job?.status)) continue;
    if (job?.disposition || job?.disposedAt) sampleDisposed++;
    const time = typeof job.updatedAt === 'string' ? Date.parse(job.updatedAt) : NaN;
    if (!Number.isFinite(time)) sampleUndated++;
    else if (time < cutoffMs) sampleHistorical++;
    else sampleSinceCutoff++;
  }

  let status;
  if (authoritative) {
    const needsReview = pendingCount > 0 || activeFailedCount > 0 || historicalFailedCount > 0;
    status = needsReview ? 'ATTENTION' : 'HEALTHY';
  } else {
    const needsReview =
      (executionPending !== null && executionPending > 0) ||
      (executionDeadLetter !== null && executionDeadLetter > 0) ||
      sampleHistorical + sampleSinceCutoff + sampleUndated > 0;
    status = needsReview
      ? 'ATTENTION'
      : executionPending === null || executionDeadLetter === null
        ? 'UNKNOWN'
        : 'HEALTHY';
  }

  return Object.freeze({
    authoritative,
    status,
    cutoffIso: HISTORICAL_FAILURE_CUTOFF_ISO,
    pendingCount,
    activeFailedCount,
    historicalFailedCount,
    disposedCount,
    dispositionRecordCount,
    reviewedDispositionCount,
    unverifiedDispositionCount,
    unreviewedHistoricalFailureCount,
    reviewEvidenceAvailable,
    sampleLimit,
    sampleCount,
    sampleTruncated,
    sampleBreakdown: Object.freeze({
      historical: sampleHistorical,
      sinceCutoff: sampleSinceCutoff,
      undated: sampleUndated,
      disposed: sampleDisposed,
    }),
    executionPending,
    executionDeadLetter,
    executionLeased,
    executionSucceeded,
  });
}
