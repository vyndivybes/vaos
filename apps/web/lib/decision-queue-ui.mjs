/**
 * Track 2: Founder Decision Queue client panel.
 * Read-only authenticated fetch + pure DOM rendering (zero innerHTML).
 * Local "Mark reviewed" / "Keep on Hold" toggles never authorize external writes.
 */

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (cls) node.className = cls;
  return node;
}

export function renderDecisionQueue(host, snapshot, { onStateChange } = {}) {
  if (!host) return;
  host.replaceChildren();
  const items = Array.isArray(snapshot?.queue) ? snapshot.queue : [];
  if (!items.length) {
    host.append(el('p', 'No open anomalies, holds, or pending founder drafts.', 'vaos-gen-sub'));
    return;
  }
  const grid = el('div', undefined, 'vaos-gen-grid');
  for (const item of items) {
    const card = el('article', undefined, 'vaos-gen-tile');
    card.dataset.severity = item.severity || 'MEDIUM';
    const badge = el('span', `${item.severity || 'INFO'} · ${item.status || 'HOLD'}`, 'vaos-gen-badge');
    if (item.status === 'HOLD') badge.dataset.provenance = 'HOLD';
    const title = el('strong', item.title || item.id);
    const detail = el('p', item.detail || '', 'vaos-gen-note');
    const actions = el('div', undefined, 'vaos-gen-head');
    const reviewBtn = el('button', 'Mark reviewed (local)', 'va-button va-button--outline');
    reviewBtn.type = 'button';
    reviewBtn.addEventListener('click', () => {
      badge.textContent = `${item.severity || 'INFO'} · REVIEWED (LOCAL ONLY)`;
      badge.dataset.provenance = 'SCENARIO';
      onStateChange?.({ id: item.id, decision: 'REVIEWED_LOCAL', actionAuthorized: false });
      window?.vaosNotify?.(`Marked ${item.id} reviewed locally (no external write executed).`, { level: 'info' });
    });
    const holdBtn = el('button', 'Keep on Hold', 'va-button va-button--outline');
    holdBtn.type = 'button';
    holdBtn.addEventListener('click', () => {
      badge.textContent = `${item.severity || 'INFO'} · HOLD`;
      badge.dataset.provenance = 'HOLD';
      onStateChange?.({ id: item.id, decision: 'HOLD', actionAuthorized: false });
      window?.vaosNotify?.(`${item.id} kept on HOLD.`, { level: 'hold' });
    });
    actions.append(reviewBtn, holdBtn);
    card.append(badge, title, detail, actions);
    grid.append(card);
  }
  host.append(grid);
}

export async function refreshDecisionQueue({
  fetchImpl = (typeof fetch === 'function' ? fetch : null),
  statusNode = (typeof document !== 'undefined' ? document.getElementById('decision-queue-status') : null),
  listNode = (typeof document !== 'undefined' ? document.getElementById('founder-decision-queue-list') : null),
} = {}) {
  if (!fetchImpl || !listNode) return null;
  if (statusNode) statusNode.textContent = 'Loading Founder Decision Queue…';
  try {
    const res = await fetchImpl('/api/decision-queue', { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) {
      if (statusNode) statusNode.textContent = `Decision Queue unavailable (HTTP ${res.status}).`;
      return null;
    }
    const payload = await res.json();
    const data = payload?.data;
    if (!data) {
      if (statusNode) statusNode.textContent = 'Decision Queue returned empty envelope.';
      return null;
    }
    if (statusNode) {
      const ts = data.generatedAt ? `Updated ${data.generatedAt}` : 'Live snapshot active';
      statusNode.textContent = `${ts} · ${data.counts?.total ?? 0} item(s) · ${data.counts?.skillsRegistered ?? 16} skills · ${data.counts?.ontologyEntityTypes ?? 17} ontology types · Read-only.`;
    }
    renderDecisionQueue(listNode, data);
    return data;
  } catch {
    if (statusNode) statusNode.textContent = 'Decision Queue unreachable (fail-closed).';
    return null;
  }
}

if (typeof document !== 'undefined') {
  const init = () => {
    const btn = document.getElementById('decision-queue-refresh');
    if (btn) btn.addEventListener('click', () => { void refreshDecisionQueue(); });
    if (document.getElementById('founder-decision-queue-list')) {
      void refreshDecisionQueue();
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}
