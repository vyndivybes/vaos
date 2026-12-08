/**
 * Track 2: Inline Generative UI Slot for JARVIS replies.
 * Builds schema-bounded `vaos.generative-ui.v1` cards from structured payloads
 * and renders via pure DOM (`renderGenerativeComponent`) without innerHTML or eval.
 */
import {
  GENERATIVE_UI_SCHEMA,
  validateGenerativeSpec,
  renderGenerativeComponent,
} from './generative-ui-registry.mjs';

function asCleanString(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function buildJarvisGenerativeSpec(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;

  const sourceRef = asCleanString(payload.sourceRef || payload.evidenceSource || payload.source, 160) || undefined;
  const holdReason = asCleanString(payload.holdReason || payload.holdMessage, 190);
  if (holdReason || payload.status === 'HOLD') {
    return validateGenerativeSpec({
      schemaVersion: GENERATIVE_UI_SCHEMA,
      component: 'hold-banner',
      provenance: 'HOLD',
      title: asCleanString(payload.title, 120) || 'Action held pending evidence or authority',
      subtitle: 'Governed fail-closed boundary',
      sourceRef,
      actionAuthorized: false,
      items: [
        {
          label: 'Hold condition',
          value: null,
          note: holdReason || 'Required verification or source evidence is incomplete.',
        },
      ],
    });
  }

  if (payload.approvalRequired === true || payload.draftId) {
    const draftLabel = asCleanString(payload.draftId, 60);
    return validateGenerativeSpec({
      schemaVersion: GENERATIVE_UI_SCHEMA,
      component: 'approval-card',
      provenance: 'SCENARIO',
      title: asCleanString(payload.title, 120) || (draftLabel ? `Draft ${draftLabel}` : 'Governed draft proposal'),
      subtitle: 'Maker-checker review required before external execution',
      sourceRef,
      actionAuthorized: false,
      approval: {
        actionType: asCleanString(payload.actionType, 70) || 'DRAFT_PREPARED_FOR_REVIEW',
        summary: asCleanString(payload.summary || payload.answer, 220) || 'Draft prepared under read/draft governance without autonomous execution.',
        approvalRequired: true,
        executed: false,
      },
    });
  }

  const metricItems = [];
  if (Array.isArray(payload.metrics)) {
    for (const m of payload.metrics.slice(0, 6)) {
      if (!m || typeof m !== 'object') continue;
      const label = asCleanString(m.label || m.name, 120);
      const val = typeof m.value === 'number' && Number.isFinite(m.value) ? m.value : null;
      if (label) {
        metricItems.push({
          label,
          value: val,
          unit: asCleanString(m.unit, 32) || undefined,
          note: asCleanString(m.note, 180) || undefined,
        });
      }
    }
  } else if (payload.sourceCoverage && typeof payload.sourceCoverage === 'object') {
    const sc = payload.sourceCoverage;
    if (Number.isFinite(sc.observed)) {
      metricItems.push({ label: 'Observed sources', value: sc.observed, unit: 'sources' });
    }
    if (Number.isFinite(sc.held)) {
      metricItems.push({ label: 'Held domains', value: sc.held, unit: 'holds' });
    }
  }

  if (metricItems.length > 0) {
    return validateGenerativeSpec({
      schemaVersion: GENERATIVE_UI_SCHEMA,
      component: 'kpi-strip',
      provenance: sourceRef ? 'OBSERVED' : 'SCENARIO',
      title: asCleanString(payload.title, 120) || 'Observed Evidence Snapshot',
      subtitle: sourceRef ? 'Bounded source-linked metrics' : 'Scenario summary (unverified)',
      sourceRef,
      actionAuthorized: false,
      items: metricItems,
    });
  }

  return null;
}

export function mountJarvisGenerativeSlot(container, payload, { onReviewAction } = {}) {
  if (!container) return null;
  container.replaceChildren();
  const spec = buildJarvisGenerativeSpec(payload);
  if (!spec) return null;

  return renderGenerativeComponent(container, spec, {
    onAction: (action) => {
      if (typeof window !== 'undefined' && typeof window.vaosNotify === 'function') {
        window.vaosNotify(`Draft ${action?.approval?.actionType || ''} queued for Founder Command review (not executed).`, { level: 'info' });
      }
      onReviewAction?.(action);
    },
  });
}
