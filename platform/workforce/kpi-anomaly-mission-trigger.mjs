/**
 * VAOS V9 — KPI Anomaly Cron-to-Mission Trigger (State A Observe → State B Prepare-Only)
 *
 * Detects deterministic anomalies from the scheduled KPI/VYNDI snapshot and
 * creates a single idempotent, prepare-only mission in the existing R2-backed
 * enterprise workforce orchestration engine for Founder approval review.
 *
 * Zero paid services, zero Gemini calls on nominal runs, zero autonomous writes.
 */
import {
  IT15_TENANT_ID,
  createEnterpriseWorkforceOrchestrationEngine,
} from './enterprise-workforce-orchestration.mjs';

export const DEFAULT_ANOMALY_THRESHOLDS = Object.freeze({
  compositeIndexMin: 75,
  dscrMin: 1.5,
  icrMin: 2.0,
  oeeMin: 65,
});

export function detectKpiAnomalies(kpiSnapshot, thresholds = DEFAULT_ANOMALY_THRESHOLDS) {
  const anomalies = [];
  if (!kpiSnapshot || typeof kpiSnapshot !== 'object') {
    return anomalies;
  }

  const metrics = kpiSnapshot.metrics || kpiSnapshot;
  const composite = Number(metrics.compositeIndex ?? kpiSnapshot.compositeIndex);
  if (Number.isFinite(composite) && composite < thresholds.compositeIndexMin) {
    anomalies.push({ key: 'compositeIndex', value: composite, threshold: thresholds.compositeIndexMin, owner: 'jarvis' });
  }

  const dscr = Number(metrics.dscr);
  if (Number.isFinite(dscr) && dscr < thresholds.dscrMin) {
    anomalies.push({ key: 'dscr', value: dscr, threshold: thresholds.dscrMin, owner: 'finance' });
  }

  const icr = Number(metrics.icr);
  if (Number.isFinite(icr) && icr < thresholds.icrMin) {
    anomalies.push({ key: 'icr', value: icr, threshold: thresholds.icrMin, owner: 'finance' });
  }

  const oee = Number(metrics.oee);
  if (Number.isFinite(oee) && oee < thresholds.oeeMin) {
    anomalies.push({ key: 'oee', value: oee, threshold: thresholds.oeeMin, owner: 'operations' });
  }

  const holdDomains = Array.isArray(kpiSnapshot.holdDomains)
    ? kpiSnapshot.holdDomains.filter(Boolean)
    : [];
  for (const domain of holdDomains) {
    anomalies.push({ key: `hold:${domain}`, value: 'HOLD', threshold: 'OBSERVED', owner: 'operations' });
  }

  return anomalies;
}

export async function runKpiAnomalyMissionTrigger({
  kpiSnapshot = null,
  env = {},
  scheduledTime = Date.now(),
  tenantId = IT15_TENANT_ID,
  thresholds = DEFAULT_ANOMALY_THRESHOLDS,
  engineFactory = ({ bucket, now }) => createEnterpriseWorkforceOrchestrationEngine({ bucket, now }),
} = {}) {
  const anomalies = detectKpiAnomalies(kpiSnapshot, thresholds);
  if (anomalies.length === 0) {
    return {
      triggered: false,
      status: 'NOMINAL',
      anomalyCount: 0,
      modelInvocation: false,
      externalWriteAuthorized: false,
      stateC: 'HOLD',
    };
  }

  const bucket = env?.VAOS_ARTIFACTS || null;
  if (!bucket) {
    return {
      triggered: false,
      status: 'HOLD_STORAGE_UNAVAILABLE',
      anomalyCount: anomalies.length,
      anomalies,
      modelInvocation: false,
      externalWriteAuthorized: false,
      stateC: 'HOLD',
    };
  }

  const isoDate = new Date(scheduledTime).toISOString().slice(0, 10);
  const sortedKeys = anomalies.map((a) => a.key).sort();
  const idempotencyKey = `kpi-anomaly:${isoDate}:${sortedKeys.join(',')}`;
  const summaryList = anomalies
    .map((a) => `${a.key}=${a.value} (min=${a.threshold})`)
    .join('; ');
  const instruction = `Prepare-only anomaly review for ${isoDate}: ${summaryList}. Route to owning digital employees for State B root-cause brief and queue for Founder approval.`;

  try {
    const engine = engineFactory({ bucket, now: () => new Date(scheduledTime) });
    const created = await engine.createMission({
      instruction,
      missionCode: 'A',
      priority: 'HIGH',
      idempotencyKey,
      marker: `cron:kpi-anomaly:${isoDate}`,
      tenantId,
    });
    return {
      triggered: true,
      status: created.replayed ? 'MISSION_REPLAYED' : 'MISSION_CREATED',
      missionId: created.mission?.missionId || created.missionId || null,
      replayed: Boolean(created.replayed),
      anomalyCount: anomalies.length,
      anomalies,
      modelInvocation: false,
      externalWriteAuthorized: false,
      stateC: 'HOLD',
    };
  } catch (err) {
    return {
      triggered: false,
      status: 'HOLD_TRIGGER_FAILED',
      error: err?.message || 'Unknown trigger failure',
      anomalyCount: anomalies.length,
      anomalies,
      modelInvocation: false,
      externalWriteAuthorized: false,
      stateC: 'HOLD',
    };
  }
}
