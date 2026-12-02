/**
 * B05: Schema-validated Generative UI Component Registry.
 * Zero-eval, zero-innerHTML component rendering from strict declarative specs.
 * Served directly via Cloudflare Assets (/lib/generative-ui-registry.mjs) and
 * re-exported from packages/generative-ui/registry.mjs with zero duplicate logic.
 */

export const GENERATIVE_UI_SCHEMA = 'vaos.generative-ui.v1';

export const APPROVED_COMPONENTS = Object.freeze([
  'kpi-strip',
  'bar-chart',
  'waterfall',
  'sensitivity-grid',
  'evidence-table',
  'approval-card',
  'hold-banner',
  'timeline-gantt',
]);

export const PROVENANCE_CLASSES = Object.freeze([
  'OBSERVED',
  'SCENARIO',
  'FORECAST_UNQUALIFIED',
  'HOLD',
]);

const COMPONENT_SET = new Set(APPROVED_COMPONENTS);
const PROVENANCE_SET = new Set(PROVENANCE_CLASSES);
const UNSAFE_TEXT = /<script|javascript:|onerror\s*=|onload\s*=|\beval\s*\(|\bFunction\s*\(|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/i;

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

function cleanText(value, field, maxLen = 220) {
  if (typeof value !== 'string') throw fail('GENERATIVE_UI_TEXT_INVALID', field);
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen || UNSAFE_TEXT.test(trimmed)) {
    throw fail('GENERATIVE_UI_TEXT_UNSAFE', field);
  }
  return trimmed;
}

function finiteNumber(value, field) {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 1e15) {
    throw fail('GENERATIVE_UI_NUMBER_INVALID', field);
  }
  return value;
}

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
  for (const child of Object.values(obj)) deepFreeze(child);
  return Object.freeze(obj);
}

export function validateGenerativeSpec(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    throw fail('GENERATIVE_UI_SPEC_INVALID', 'object');
  }
  if (spec.schemaVersion !== GENERATIVE_UI_SCHEMA) {
    throw fail('GENERATIVE_UI_SCHEMA_INVALID', String(spec.schemaVersion || ''));
  }
  if (!COMPONENT_SET.has(spec.component)) {
    throw fail('GENERATIVE_UI_COMPONENT_UNAPPROVED', String(spec.component || ''));
  }
  if (!PROVENANCE_SET.has(spec.provenance)) {
    throw fail('GENERATIVE_UI_PROVENANCE_INVALID', String(spec.provenance || ''));
  }
  const title = cleanText(spec.title, 'title', 160);
  const subtitle = spec.subtitle ? cleanText(spec.subtitle, 'subtitle', 260) : '';
  const sourceRef = spec.sourceRef ? cleanText(spec.sourceRef, 'sourceRef', 180) : null;
  if (spec.provenance === 'OBSERVED' && !sourceRef) {
    throw fail('GENERATIVE_UI_SOURCE_REF_REQUIRED', 'sourceRef');
  }
  if (spec.actionAuthorized !== false && spec.component !== 'approval-card') {
    throw fail('GENERATIVE_UI_AUTHORITY_DENIED', 'actionAuthorized');
  }

  let items = [];
  if (Array.isArray(spec.items)) {
    if (spec.items.length > 64) throw fail('GENERATIVE_UI_ITEMS_LIMIT', 'items');
    items = spec.items.map((item, idx) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw fail('GENERATIVE_UI_ITEM_INVALID', `items[${idx}]`);
      }
      const label = cleanText(item.label, `items[${idx}].label`, 140);
      const unit = item.unit ? cleanText(item.unit, `items[${idx}].unit`, 40) : '';
      const note = item.note ? cleanText(item.note, `items[${idx}].note`, 200) : '';
      const value = item.value === null || item.value === undefined ? null : finiteNumber(item.value, `items[${idx}].value`);
      const lower = item.lower === undefined || item.lower === null ? null : finiteNumber(item.lower, `items[${idx}].lower`);
      const upper = item.upper === undefined || item.upper === null ? null : finiteNumber(item.upper, `items[${idx}].upper`);
      const status = item.status ? cleanText(item.status, `items[${idx}].status`, 48) : null;
      return { label, value, lower, upper, unit, note, status };
    });
  }

  let approval = null;
  if (spec.component === 'approval-card') {
    if (!spec.approval || typeof spec.approval !== 'object') {
      throw fail('GENERATIVE_UI_APPROVAL_INVALID', 'approval');
    }
    if (spec.approval.approvalRequired !== true || spec.approval.executed !== false) {
      throw fail('GENERATIVE_UI_APPROVAL_BYPASS_DENIED', 'approval');
    }
    approval = {
      actionType: cleanText(spec.approval.actionType, 'approval.actionType', 80),
      summary: cleanText(spec.approval.summary, 'approval.summary', 240),
      approvalRequired: true,
      executed: false,
    };
  }

  return deepFreeze({
    schemaVersion: GENERATIVE_UI_SCHEMA,
    component: spec.component,
    provenance: spec.provenance,
    title,
    subtitle,
    sourceRef,
    actionAuthorized: false,
    items,
    approval,
  });
}

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (cls) node.className = cls;
  return node;
}

const PROVENANCE_LABELS = Object.freeze({
  OBSERVED: 'OBSERVED SOURCE',
  SCENARIO: 'SCENARIO · ASSUMPTION ONLY',
  FORECAST_UNQUALIFIED: 'FORECAST · UNQUALIFIED',
  HOLD: 'HOLD · REVIEW REQUIRED',
});

export function renderGenerativeComponent(host, rawSpec, { onAction } = {}) {
  if (!host) throw fail('GENERATIVE_UI_HOST_REQUIRED');
  const spec = validateGenerativeSpec(rawSpec);
  const card = el('section', undefined, 'vaos-gen-card');
  card.dataset.component = spec.component;
  card.dataset.provenance = spec.provenance;
  card.setAttribute('aria-label', spec.title);

  const head = el('header', undefined, 'vaos-gen-head');
  const titleWrap = el('div');
  titleWrap.append(el('h3', spec.title));
  if (spec.subtitle) titleWrap.append(el('p', spec.subtitle, 'vaos-gen-sub'));
  const badge = el('span', PROVENANCE_LABELS[spec.provenance], 'vaos-gen-badge');
  badge.dataset.provenance = spec.provenance;
  head.append(titleWrap, badge);
  card.append(head);

  if (spec.component === 'hold-banner') {
    const msg = spec.items[0]?.note || spec.subtitle || 'Required evidence or authority is missing.';
    card.append(el('p', msg, 'vaos-gen-hold-msg'));
  } else if (spec.component === 'approval-card' && spec.approval) {
    const body = el('div', undefined, 'vaos-gen-approval');
    body.append(el('strong', spec.approval.actionType), el('p', spec.approval.summary));
    const btn = el('button', 'Review for founder approval', 'va-button va-button--primary');
    btn.type = 'button';
    btn.addEventListener('click', () => onAction?.({ type: 'REVIEW_APPROVAL', approval: spec.approval }));
    body.append(btn);
    card.append(body);
  } else if (spec.component === 'kpi-strip' || spec.component === 'sensitivity-grid') {
    const grid = el('div', undefined, 'vaos-gen-grid');
    for (const item of spec.items) {
      const tile = el('article', undefined, 'vaos-gen-tile');
      tile.append(el('small', item.label));
      const valText = item.value === null ? 'Unavailable' : `${item.value.toLocaleString('en-IN')}${item.unit ? ' ' + item.unit : ''}`;
      tile.append(el('strong', valText));
      if (item.lower !== null && item.upper !== null) {
        tile.append(el('span', `Band: ${item.lower.toLocaleString('en-IN')} – ${item.upper.toLocaleString('en-IN')}`, 'vaos-gen-band'));
      }
      if (item.note) tile.append(el('span', item.note, 'vaos-gen-note'));
      grid.append(tile);
    }
    card.append(grid);
  } else if (spec.component === 'bar-chart' || spec.component === 'waterfall' || spec.component === 'timeline-gantt') {
    const maxAbs = Math.max(1, ...spec.items.map((x) => Math.abs(x.value ?? 0)));
    const list = el('div', undefined, 'vaos-gen-bars');
    for (const item of spec.items) {
      const row = el('div', undefined, 'vaos-gen-bar-row');
      const label = el('span', item.label, 'vaos-gen-bar-label');
      const track = el('div', undefined, 'vaos-gen-bar-track');
      const fill = el('div', undefined, 'vaos-gen-bar-fill');
      const pct = item.value === null ? 0 : Math.min(100, Math.round((Math.abs(item.value) / maxAbs) * 100));
      fill.style.width = `${pct}%`;
      if ((item.value ?? 0) < 0) fill.dataset.negative = 'true';
      track.append(fill);
      const val = el('strong', item.value === null ? 'Unavailable' : `${item.value.toLocaleString('en-IN')}${item.unit ? ' ' + item.unit : ''}`, 'vaos-gen-bar-val');
      row.append(label, track, val);
      list.append(row);
    }
    card.append(list);
  } else if (spec.component === 'evidence-table') {
    const table = el('table', undefined, 'vaos-gen-table');
    const thead = el('thead');
    const hr = el('tr');
    for (const col of ['Item', 'Value', 'Status', 'Notes']) hr.append(el('th', col));
    thead.append(hr);
    const tbody = el('tbody');
    for (const item of spec.items) {
      const tr = el('tr');
      tr.append(
        el('td', item.label),
        el('td', item.value === null ? 'Unknown' : `${item.value.toLocaleString('en-IN')}${item.unit ? ' ' + item.unit : ''}`),
        el('td', item.status || spec.provenance),
        el('td', item.note || '—'),
      );
      tbody.append(tr);
    }
    table.append(thead, tbody);
    card.append(table);
  }

  if (spec.sourceRef) {
    card.append(el('footer', `Source: ${spec.sourceRef}`, 'vaos-gen-footer'));
  }
  host.append(card);
  return card;
}
