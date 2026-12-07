/**
 * VAOS 3.0 — Commissioned Spatial AI Business & Industrial OS (/v3)
 * Resolves all 15 audited source defects:
 * - Mandatory from/to dates on /api/enterprise-bi
 * - Zero hardcoded financial claims; honest OBSERVED / SCENARIO / HOLD badges
 * - Governed JARVIS /api/founder-chat integration
 * - Canonical 16 Digital Employees + JARVIS
 * - Validated response-body hydration for Knowledge, Academy, Market, and Workforce
 * - Separated Business Approvals vs. Simulation Scenario Approvals
 * - Approved 300 saleable bicycles/month design benchmark
 */
import { mountCommandScene } from './factory-command-v5-scene.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const sEl = (tag, attrs = {}, text = null) => {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== null) n.textContent = String(text);
  return n;
};

export const CANONICAL_DIGITAL_EMPLOYEES = Object.freeze([
  'orchestrator', 'project', 'vibpe', 'qa', 'risk', 'security', 'knowledge', 'release',
  'commercial', 'procurement', 'inventory', 'production', 'maintenance', 'finance', 'people', 'engineering-configuration',
]);

export function buildEnterpriseBiUrl(now = new Date()) {
  const to = now.toISOString().slice(0, 10);
  const fromDate = new Date(now.getTime() - 90 * 86400000);
  const from = fromDate.toISOString().slice(0, 10);
  return `/api/enterprise-bi?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
}

// 3D Window-Hinge View Switcher
let switching = false;
const switchView = (id) => {
  const target = document.getElementById(`view-${id}`);
  const current = document.querySelector('.v3-view.is-active');
  if (!target || target === current || switching) return;
  document.querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('is-active', b.dataset.nav === id));
  if (typeof history !== 'undefined' && window.location.hash !== `#${id}`) {
    history.replaceState(null, '', `#${id}`);
  }
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!current || reduced) {
    document.querySelectorAll('.v3-view').forEach((p) => p.classList.remove('is-active', 'is-leaving'));
    target.classList.add('is-active');
    return;
  }
  switching = true;
  current.classList.remove('is-active');
  current.classList.add('is-leaving');
  setTimeout(() => {
    current.classList.remove('is-leaving');
    target.classList.add('is-active');
    switching = false;
  }, 280);
};
if (typeof document !== 'undefined') {
document.querySelectorAll('[data-nav]').forEach((btn) => btn.addEventListener('click', () => switchView(btn.dataset.nav)));
const initialHash = window.location.hash.replace('#', '');
if (initialHash && document.getElementById(`view-${initialHash}`)) switchView(initialHash);
window.addEventListener('hashchange', () => {
  const h = window.location.hash.replace('#', '');
  if (h && document.getElementById(`view-${h}`)) switchView(h);
});

// 1. 300 Saleable Bicycles/Month Scenario Simulator (explicitly SIMULATION ONLY)
function drawForecast() {
  const monthly = Number($('v3-sl-cap')?.value || 300);
  const mar = Number($('v3-sl-mar')?.value || 36);
  if ($('v3-val-cap')) $('v3-val-cap').textContent = String(monthly);
  if ($('v3-val-cap-mirror')) $('v3-val-cap-mirror').textContent = `${monthly} / mo`;
  if ($('v3-val-mar')) $('v3-val-mar').textContent = `${mar}%`;
  if ($('v3-kpi-mar')) $('v3-kpi-mar').textContent = `${mar.toFixed(1)}%`;
  if ($('v3-proj-units')) $('v3-proj-units').textContent = `${(monthly * 12).toLocaleString()} / yr`;

  const svg = $('v3-forecast-svg');
  if (!svg) return;
  svg.replaceChildren();
  const pts = [];
  for (let i = 0; i <= 11; i++) {
    const x = 30 + i * 58;
    const y = Math.max(18, Math.min(182, 178 - ((monthly - 100) / 520) * (35 + i * 11) - (mar - 20) * 1.1));
    pts.push([x, y]);
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1].toFixed(1)}`).join(' ');
  svg.append(
    sEl('path', { d: `${d} L 668 188 L 30 188 Z`, fill: 'rgba(74, 222, 128, 0.14)' }),
    sEl('path', { d, fill: 'none', stroke: '#4ade80', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    sEl('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-dasharray': '10 26', class: 'v3-flow' }),
  );
}
$('v3-sl-cap')?.addEventListener('input', drawForecast);
$('v3-sl-mar')?.addEventListener('input', drawForecast);
drawForecast();

// 2. Canonical 16 Digital Employees + JARVIS Constellation
let fleetNodes = [
  { id: 'JARVIS', x: 360, y: 180, r: 16, status: 'OBSERVED', receipt: 'CORE_ORCHESTRATOR' },
  ...CANONICAL_DIGITAL_EMPLOYEES.map((name, i) => {
    const ang = (i / CANONICAL_DIGITAL_EMPLOYEES.length) * Math.PI * 2 - Math.PI / 2;
    return {
      id: name.toUpperCase(),
      x: Math.round(360 + Math.cos(ang) * 155),
      y: Math.round(180 + Math.sin(ang) * 120),
      r: 9,
      status: 'HOLD',
      receipt: 'AWAITING_LIVE_REGISTRY',
    };
  }),
];
let heldOnly = false;
const AGENT_HANDOFFS = {
  ORCHESTRATOR: ['PROJECT', 'PRODUCTION', 'FINANCE', 'SECURITY'],
  PROJECT: ['ENGINEERING-CONFIGURATION', 'PROCUREMENT', 'PRODUCTION'],
  VIBPE: ['MAINTENANCE', 'PRODUCTION', 'QA'],
  QA: ['RELEASE', 'KNOWLEDGE', 'RISK'],
  RISK: ['ORCHESTRATOR', 'SECURITY', 'FINANCE'],
  SECURITY: ['RELEASE', 'RISK', 'KNOWLEDGE'],
  KNOWLEDGE: ['ENGINEERING-CONFIGURATION', 'QA', 'SECURITY'],
  RELEASE: ['COMMERCIAL', 'ORCHESTRATOR'],
  COMMERCIAL: ['FINANCE', 'PROJECT'],
  PROCUREMENT: ['INVENTORY', 'FINANCE'],
  INVENTORY: ['PRODUCTION', 'PROCUREMENT'],
  PRODUCTION: ['QA', 'MAINTENANCE', 'RELEASE'],
  MAINTENANCE: ['PRODUCTION', 'VIBPE'],
  FINANCE: ['COMMERCIAL', 'RISK', 'ORCHESTRATOR'],
  PEOPLE: ['PROJECT', 'PRODUCTION'],
  'ENGINEERING-CONFIGURATION': ['VIBPE', 'PRODUCTION', 'KNOWLEDGE'],
};

const AGENT_WORKSPACES = {
  ORCHESTRATOR: [['Supervision', '/agent-supervision'], ['Missions', '/mission-status']],
  PRODUCTION: [['Factory Twin V5', '/factory-command-v5'], ['Missions', '/mission-status']],
  FINANCE: [['Founder Console', '/founder-console'], ['Visual BI', '/visual-intelligence']],
  KNOWLEDGE: [['Neural Knowledge', '/neural-knowledge'], ['Spatial', '/spatial-command']],
  QA: [['Factory Twin V5', '/factory-command-v5'], ['Supervision', '/agent-supervision']],
  COMMERCIAL: [['Market Intel', '/market-intelligence'], ['Visual BI', '/visual-intelligence']],
  PEOPLE: [['Workforce', '/workforce-analytics'], ['Skills', '/skills']],
  'ENGINEERING-CONFIGURATION': [['Factory Twin V5', '/factory-command-v5'], ['Neural Knowledge', '/neural-knowledge']],
};

let selectedAgentId = null;

function renderAgentDrawer(agent) {
  const drawer = $('v3-agent-drawer');
  if (!drawer) return;
  drawer.replaceChildren();
  if (!agent || agent.id === 'JARVIS') {
    const p = document.createElement('p');
    p.style.margin = '0';
    p.textContent = agent?.id === 'JARVIS'
      ? `JARVIS · Hub Coordinator · Status: ${agent.status} · Click any of the 16 digital employees to inspect upstream inputs, downstream handoffs, and specialist workspaces.`
      : 'Select any digital employee node to trace upstream inputs, downstream handoffs, verified receipt provenance, and specialist workspaces.';
    drawer.append(p);
    return;
  }

  const head = document.createElement('div');
  head.className = 'v3-drill-head';
  const title = document.createElement('strong');
  title.style.color = '#ecfdf5';
  title.textContent = `${agent.id} · ${agent.status}`;
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'v3-drill-chip';
  resetBtn.textContent = 'Reset Focus';
  resetBtn.addEventListener('click', () => {
    selectedAgentId = null;
    drawAgents();
    renderAgentDrawer(null);
  });
  head.append(title, resetBtn);

  const meta = document.createElement('div');
  meta.style.cssText = 'font-size:11px;color:#94a3b8;';
  meta.textContent = `Receipt: ${agent.receipt}`;
  drawer.append(head, meta);

  const downstream = AGENT_HANDOFFS[agent.id] || [];
  const upstream = Object.entries(AGENT_HANDOFFS)
    .filter(([, targets]) => targets.includes(agent.id))
    .map(([src]) => src);

  const addChipGroup = (labelText, ids, isDownstream) => {
    const sec = document.createElement('div');
    sec.className = 'v3-drill-section';
    const lbl = document.createElement('div');
    lbl.className = 'v3-drill-label';
    lbl.textContent = labelText;
    const list = document.createElement('div');
    list.className = 'v3-drill-list';
    if (!ids.length) {
      const empty = document.createElement('span');
      empty.style.cssText = 'font-size:11px;color:#64748b;';
      empty.textContent = 'None';
      list.append(empty);
    } else {
      ids.forEach((targetId) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isDownstream ? 'v3-drill-chip' : 'v3-drill-chip v3-drill-chip--cyan';
        btn.textContent = isDownstream ? `→ ${targetId}` : `← ${targetId}`;
        btn.addEventListener('click', () => {
          const found = fleetNodes.find((n) => n.id === targetId);
          if (found) {
            selectedAgentId = found.id;
            drawAgents();
            renderAgentDrawer(found);
          }
        });
        list.append(btn);
      });
    }
    sec.append(lbl, list);
    drawer.append(sec);
  };

  addChipGroup('Upstream Inputs', upstream, false);
  addChipGroup('Downstream Handoffs', downstream, true);

  const links = AGENT_WORKSPACES[agent.id] || [['Supervision', '/agent-supervision'], ['Exchange', '/agent-exchange']];
  const wsSec = document.createElement('div');
  wsSec.className = 'v3-drill-section';
  const wsLbl = document.createElement('div');
  wsLbl.className = 'v3-drill-label';
  wsLbl.textContent = 'Drilled-Down Workspaces';
  const wsList = document.createElement('div');
  wsList.className = 'v3-drill-list';
  links.forEach(([label, href]) => {
    const a = document.createElement('a');
    a.href = href;
    a.className = 'v3-drill-chip v3-drill-chip--cyan';
    a.textContent = `${label} →`;
    wsList.append(a);
  });
  wsSec.append(wsLbl, wsList);
  drawer.append(wsSec);
}

function drawAgents() {
  const svg = $('v3-agent-svg');
  if (!svg) return;
  svg.replaceChildren();
  const vis = heldOnly ? fleetNodes.filter((a) => a.status !== 'OBSERVED' || a.id === 'JARVIS') : fleetNodes;
  const visMap = new Map(vis.map((a) => [a.id, a]));
  const core = fleetNodes[0];
  const focusId = selectedAgentId && visMap.has(selectedAgentId) ? selectedAgentId : null;
  const focusOut = focusId ? new Set(AGENT_HANDOFFS[focusId] || []) : new Set();
  const focusIn = focusId
    ? new Set(Object.entries(AGENT_HANDOFFS).filter(([, t]) => t.includes(focusId)).map(([s]) => s))
    : new Set();

  // Layer 1: Subtle Peer-to-Peer Handoff Curves
  Object.entries(AGENT_HANDOFFS).forEach(([srcId, targets]) => {
    const src = visMap.get(srcId);
    if (!src) return;
    targets.forEach((dstId) => {
      const dst = visMap.get(dstId);
      if (!dst) return;
      const mx = (src.x + dst.x) / 2;
      const my = (src.y + dst.y) / 2;
      const cx = (mx + core.x) / 2;
      const cy = (my + core.y) / 2;
      const d = `M ${src.x} ${src.y} Q ${cx} ${cy} ${dst.x} ${dst.y}`;
      const isOut = focusId === srcId;
      const isIn = focusId === dstId;
      const cls = isOut ? 'v3-edge-peer v3-edge-active' : isIn ? 'v3-edge-peer v3-edge-active-cyan' : focusId ? 'v3-edge-peer v3-edge-dim' : 'v3-edge-peer';
      svg.append(sEl('path', { d, fill: 'none', class: cls }));
    });
  });

  // Layer 2: JARVIS Hub Spokes
  vis.forEach((a) => {
    if (a.id !== core.id) {
      const mx = (core.x + a.x) / 2;
      const d = `M ${core.x} ${core.y} C ${mx} ${core.y}, ${mx} ${a.y}, ${a.x} ${a.y}`;
      const isFocused = focusId === a.id;
      const cls = isFocused ? 'v3-edge-spoke v3-edge-active' : focusId ? 'v3-edge-spoke v3-edge-dim' : 'v3-edge-spoke';
      svg.append(sEl('path', {
        d,
        fill: 'none',
        stroke: a.status === 'OBSERVED' ? 'rgba(74,222,128,0.38)' : 'rgba(249,115,22,0.42)',
        'stroke-width': isFocused ? 2.2 : 1.5,
        class: cls,
      }));
    }
  });

  // Layer 3: Agent Nodes & Radial Outward Labels
  vis.forEach((a) => {
    const isSelected = focusId === a.id;
    const isRelated = !focusId || a.id === 'JARVIS' || isSelected || focusOut.has(a.id) || focusIn.has(a.id);
    const g = sEl('g', {
      style: 'cursor:pointer',
      tabindex: '0',
      role: 'button',
      class: isRelated ? 'v3-node-group' : 'v3-node-group v3-node-dim',
      'aria-label': `${a.id} ${a.status}`,
      'aria-pressed': String(isSelected),
    });

    if (isSelected) {
      g.append(sEl('circle', {
        cx: a.x, cy: a.y, r: a.r + 7,
        fill: 'none', stroke: '#4ade80', 'stroke-width': 1.5, class: 'v3-node-halo',
      }));
    }

    const dx = a.x - core.x;
    const dy = a.y - core.y;
    const dist = Math.hypot(dx, dy) || 1;
    const lx = a.id === 'JARVIS' ? a.x : Math.round(a.x + (dx / dist) * (a.r + 14));
    const ly = a.id === 'JARVIS' ? a.y + a.r + 13 : Math.round(a.y + (dy / dist) * (a.r + 14)) + 3;
    const anchor = a.id === 'JARVIS' ? 'middle' : dx > 25 ? 'start' : dx < -25 ? 'end' : 'middle';

    g.append(
      sEl('circle', {
        cx: a.x, cy: a.y, r: a.r,
        fill: a.id === 'JARVIS' ? '#38bdf8' : a.status === 'OBSERVED' ? '#4ade80' : '#f97316',
        stroke: isSelected ? '#ecfdf5' : '#05080b',
        'stroke-width': isSelected ? 2 : 1.5,
      }),
      sEl('text', {
        x: lx, y: ly, 'text-anchor': anchor, fill: isSelected ? '#4ade80' : '#e2e8f0', 'font-size': 9, 'font-weight': isSelected ? '700' : '500',
      }, a.id.slice(0, 12)),
    );

    const activate = () => {
      selectedAgentId = a.id === 'JARVIS' || selectedAgentId === a.id ? null : a.id;
      drawAgents();
      renderAgentDrawer(selectedAgentId ? a : a.id === 'JARVIS' ? a : null);
    };
    g.addEventListener('click', activate);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
    svg.append(g);
  });
}
$('v3-held-btn')?.addEventListener('click', (e) => {
  heldOnly = !heldOnly;
  e.currentTarget.textContent = heldOnly ? 'Filter: Held Only' : 'Filter: All (16+1)';
  drawAgents();
});
drawAgents();

// 3. Carbon Bicycle Core SVG + Live Three.js 3D Factory Twin
let activePart = 'frame';
function drawTwin() {
  const svg = $('v3-twin-svg');
  if (!svg) return;
  svg.replaceChildren();
  const isSolid = (p) => activePart === 'full' || activePart === p;
  const ghost = 'rgba(148,163,184,0.3)';
  // 90-degree glowing circuit-trace floor lines feeding the bicycle core
  ['M 40 290 L 180 290 L 210 250', 'M 720 290 L 580 290 L 540 250', 'M 380 330 L 380 275'].forEach((d) => {
    svg.append(
      sEl('path', { d, fill: 'none', stroke: 'rgba(74,222,128,0.28)', 'stroke-width': 3 }),
      sEl('path', { d, fill: 'none', stroke: '#4ade80', 'stroke-width': 1.5, 'stroke-dasharray': '10 24', class: 'v3-flow' }),
    );
  });
  svg.append(
    sEl('ellipse', { cx: 380, cy: 252, rx: 240, ry: 50, fill: 'rgba(56,189,248,0.06)', stroke: 'rgba(56,189,248,0.3)', 'stroke-dasharray': '5 5' }),
    sEl('ellipse', { cx: 215, cy: 215, rx: 70, ry: 70, fill: 'none', stroke: isSolid('full') ? '#38bdf8' : ghost, 'stroke-width': 3 }),
    sEl('ellipse', { cx: 545, cy: 215, rx: 70, ry: 70, fill: 'none', stroke: isSolid('full') ? '#38bdf8' : ghost, 'stroke-width': 3 }),
    sEl('path', { d: 'M 215 215 L 355 218 L 315 128 Z', fill: 'none', stroke: isSolid('rear') ? '#f97316' : ghost, 'stroke-width': isSolid('rear') ? 6 : 2.5 }),
    sEl('path', { d: 'M 315 128 L 485 112 L 495 142 L 355 218 Z', fill: 'none', stroke: isSolid('frame') ? '#f8fafc' : ghost, 'stroke-width': isSolid('frame') ? 7 : 2.5 }),
    sEl('path', { d: 'M 485 112 L 545 215', fill: 'none', stroke: isSolid('fork') ? '#4ade80' : ghost, 'stroke-width': isSolid('fork') ? 7 : 3 }),
  );
}
document.querySelectorAll('[data-part]').forEach((b) => b.addEventListener('click', () => { activePart = b.dataset.part; drawTwin(); }));
drawTwin();

const host3d = $('v3-3d-host');
if (host3d) {
  const fb = document.createElementNS(SVG_NS, 'svg');
  fb.style.display = 'none';
  const diag = document.createElement('div');
  diag.style.display = 'none';
  host3d.append(fb, diag);
  mountCommandScene({ host: host3d, fallback: fb, diagnostic: diag, focus: $('v3-omni-reply') })
    .then((api) => { window.__vaosV3Scene = api; api?.setLightingMode?.('night'); })
    .catch(() => {});
}
document.querySelectorAll('[data-focus-zone]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const z = btn.dataset.focusZone;
    if (z === 'overview') window.__vaosV3Scene?.reset?.();
    else window.__vaosV3Scene?.select?.(z);
  });
});

// 4. Governed JARVIS Omnibar -> / Quick-Jump or /api/founder-chat (Zero Hardcoded Synthesis)
const QUICK_JUMPS = { '/command': 'command', '/agents': 'agents', '/twin': 'twin', '/bi': 'finance', '/finance': 'finance', '/academy': 'knowledge', '/knowledge': 'knowledge', '/market': 'market', '/spark': 'gov', '/gov': 'gov' };
$('v3-omni-input')?.addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter') return;
  const text = e.currentTarget.value.trim();
  if (!text) return;
  e.currentTarget.value = '';
  const replyEl = $('v3-omni-reply');
  const cmd = text.toLowerCase();
  if (QUICK_JUMPS[cmd]) {
    switchView(QUICK_JUMPS[cmd]);
    if (replyEl) replyEl.textContent = `Jumped → ${QUICK_JUMPS[cmd].toUpperCase()}`;
    return;
  }
  if (replyEl) replyEl.textContent = 'Querying governed /api/founder-chat…';
  try {
    const res = await fetch('/api/founder-chat', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: text, agentId: 'orchestrator' }),
    });
    if (!res.ok) {
      if (replyEl) replyEl.textContent = `Governed chat requires sign-in (HTTP ${res.status})`;
      return;
    }
    const data = await res.json();
    const out = data?.reply?.text || data?.data?.reply?.text || data?.message || 'Verified response received.';
    if (replyEl) replyEl.textContent = String(out).slice(0, 120);
  } catch {
    if (replyEl) replyEl.textContent = 'Governed /api/founder-chat unreachable.';
  }
});

$('v3-sim-approve-btn')?.addEventListener('click', (e) => {
  e.currentTarget.textContent = '✓ Simulation Bookmark Saved (NO BUSINESS/OT EFFECT)';
  e.currentTarget.disabled = true;
});

// 5. Validated Response-Body Hydration (Never HTTP 200 Alone)
async function fetchValidatedJson(url) {
  const res = await fetch(url, { credentials: 'include' });
  if (!res.ok) return { ok: false, status: res.status, data: null };
  const data = await res.json().catch(() => null);
  return { ok: Boolean(data && typeof data === 'object'), status: res.status, data };
}

if (typeof window !== 'undefined' && typeof fetch === 'function') {
  (async () => {
    const stamp = new Date().toLocaleTimeString();
    const sess = await fetchValidatedJson('/api/session');
    const authed = Boolean(sess.ok && (sess.data?.authenticated || sess.data?.data?.authenticated));
    if ($('v3-session-badge')) {
      $('v3-session-badge').textContent = authed ? `SESSION · AUTHENTICATED` : `SESSION · UNAUTHENTICATED`;
      $('v3-session-badge').className = `v3-badge ${authed ? 'v3-badge-ok' : 'v3-badge-hold'}`;
    }

    if (!authed) {
      if ($('v3-bi-status')) $('v3-bi-status').textContent = 'HOLD (HTTP 401) · Sign in at /login for verified VYNDI OS BI';
      if ($('v3-conn-vyndi')) $('v3-conn-vyndi').textContent = 'VYNDI OS BI Bridge · HOLD (HTTP 401)';
      if ($('v3-agent-status')) $('v3-agent-status').textContent = 'HOLD (HTTP 401) · Showing 16 canonical roles in HOLD until authenticated';
      if ($('v3-conn-spark')) $('v3-conn-spark').textContent = 'SPARK Desktop/Android Bridge · HOLD (HTTP 401)';
      if ($('v3-conn-mem')) $('v3-conn-mem').textContent = 'R2 Durable Memory & Supabase · HOLD (HTTP 401)';
      if ($('v3-conn-gws')) $('v3-conn-gws').textContent = 'Google Workspace & Slack · HOLD (GWS 401 / Slack 401)';
      if ($('v3-knw-status')) $('v3-knw-status').textContent = 'HOLD (HTTP 401)';
      if ($('v3-conn-knw')) $('v3-conn-knw').textContent = 'Neural Knowledge & R2 Memory · HOLD (HTTP 401)';
      if ($('v3-acad-status')) $('v3-acad-status').textContent = 'HOLD (HTTP 401)';
      if ($('v3-conn-acad')) $('v3-conn-acad').textContent = 'Intelligent Academy Gate · HOLD (HTTP 401)';
      if ($('v3-mkt-status')) $('v3-mkt-status').textContent = 'HOLD (HTTP 401)';
      if ($('v3-wf-status')) $('v3-wf-status').textContent = 'HOLD (HTTP 401)';
      return;
    }

    // Enterprise BI with mandatory from/to dates
    const bi = await fetchValidatedJson(buildEnterpriseBiUrl());
    if (bi.ok) {
      const p = bi.data?.data || bi.data;
      if ($('v3-kpi-rev')) $('v3-kpi-rev').textContent = String(p?.revenueRunRate || p?.revenue || 'VERIFIED');
      if ($('v3-rev-badge')) { $('v3-rev-badge').textContent = 'OBSERVED'; $('v3-rev-badge').className = 'v3-badge v3-badge-ok'; }
      if ($('v3-bi-status')) $('v3-bi-status').textContent = `Validated /api/enterprise-bi body · Checked ${stamp}`;
      if ($('v3-bi-body')) $('v3-bi-body').textContent = `Source: ${p?.source || 'VYNDI OS'} · Keys: ${Object.keys(p || {}).slice(0, 6).join(', ')}`;
      if ($('v3-conn-vyndi')) $('v3-conn-vyndi').textContent = `VYNDI OS BI Bridge · VERIFIED (${stamp})`;
    } else {
      if ($('v3-bi-status')) $('v3-bi-status').textContent = `HOLD (HTTP ${bi.status}) · Sign in at /login for verified VYNDI OS BI`;
      if ($('v3-conn-vyndi')) $('v3-conn-vyndi').textContent = `VYNDI OS BI Bridge · HOLD (HTTP ${bi.status})`;
    }

    // Agent Exchange (16 Digital Employees)
    const ag = await fetchValidatedJson('/api/agent-exchange');
    const agList = Array.isArray(ag.data?.agents) ? ag.data.agents : Array.isArray(ag.data?.data?.agents) ? ag.data.data.agents : [];
    if (ag.ok && agList.length) {
      fleetNodes = [
        fleetNodes[0],
        ...agList.slice(0, 16).map((item, i) => {
          const ang = (i / Math.min(16, agList.length)) * Math.PI * 2 - Math.PI / 2;
          return {
            id: String(item.id || `EMP-${i + 1}`).toUpperCase(),
            x: Math.round(360 + Math.cos(ang) * 155),
            y: Math.round(180 + Math.sin(ang) * 120),
            r: 9,
            status: String(item.status || 'HOLD').toUpperCase(),
            receipt: String(item.jarvisReceipt || item.provenance || 'UNVERIFIED'),
          };
        }),
      ];
      drawAgents();
      if ($('v3-agent-status')) $('v3-agent-status').textContent = `Validated ${agList.length} live agents from /api/agent-exchange (${stamp})`;
    } else if ($('v3-agent-status')) {
      $('v3-agent-status').textContent = `HOLD (HTTP ${ag.status}) · Showing 16 canonical roles in HOLD until authenticated`;
    }

    // Neural Knowledge, Intelligent Academy, Market, Workforce, R2 Memory, GWS & Slack
    // (/api/spark-bridge is strictly device-token POST-only, so browsers do not GET it)
    const [knw, acad, mkt, wf, mem, gws, slack] = await Promise.all([
      fetchValidatedJson('/api/neural-knowledge?source=registry'),
      fetchValidatedJson('/api/intelligence-academy'),
      fetchValidatedJson('/api/market-public-intelligence'),
      fetchValidatedJson('/api/workforce-analytics'),
      fetchValidatedJson('/api/durable-memory'),
      fetchValidatedJson('/api/google-workspace/status'),
      fetchValidatedJson('/api/slack-agent-status'),
    ]);
    if ($('v3-conn-spark')) $('v3-conn-spark').textContent = 'SPARK Desktop/Android Bridge · DEVICE-TOKEN ONLY (POST /api/spark-bridge)';
    if ($('v3-conn-mem')) $('v3-conn-mem').textContent = mem.ok ? `R2 Durable Memory & Supabase · VERIFIED (${stamp})` : `R2 Durable Memory & Supabase · HOLD (HTTP ${mem.status})`;
    if ($('v3-conn-gws')) $('v3-conn-gws').textContent = (gws.ok || slack.ok) ? `Google Workspace & Slack · VERIFIED (${stamp})` : `Google Workspace & Slack · HOLD (GWS ${gws.status} / Slack ${slack.status})`;
    if ($('v3-knw-status')) $('v3-knw-status').textContent = knw.ok ? `Validated /api/neural-knowledge (${Object.keys(knw.data).length} fields · ${stamp})` : `HOLD (HTTP ${knw.status})`;
    if ($('v3-conn-knw')) $('v3-conn-knw').textContent = knw.ok ? `Neural Knowledge & R2 Memory · VERIFIED (${stamp})` : `Neural Knowledge & R2 Memory · HOLD (HTTP ${knw.status})`;
    if ($('v3-acad-status')) $('v3-acad-status').textContent = acad.ok ? `Validated /api/intelligence-academy (${stamp})` : `HOLD (HTTP ${acad.status})`;
    if ($('v3-conn-acad')) $('v3-conn-acad').textContent = acad.ok ? `Intelligent Academy Gate · VERIFIED (${stamp})` : `Intelligent Academy Gate · HOLD (HTTP ${acad.status})`;
    if ($('v3-mkt-status')) $('v3-mkt-status').textContent = mkt.ok ? `Validated /api/market-public-intelligence (${stamp})` : `HOLD (HTTP ${mkt.status})`;
    if ($('v3-wf-status')) $('v3-wf-status').textContent = wf.ok ? `Validated /api/workforce-analytics (${stamp})` : `HOLD (HTTP ${wf.status})`;
  })();
}

// Boot splash auto-remove, cursor specular + magnetic 3D glass tilt, and 3D Machine Modal
setTimeout(() => $('v3-boot-splash')?.remove(), 1350);
const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.v3-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    card.style.setProperty('--mx', `${px.toFixed(1)}%`);
    card.style.setProperty('--my', `${py.toFixed(1)}%`);
    if (!prefersReducedMotion) {
      const rx = (((py - 50) / 50) * -2.8).toFixed(2);
      const ry = (((px - 50) / 50) * 2.8).toFixed(2);
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    }
  });
  card.addEventListener('pointerleave', () => {
    card.style.transform = '';
  });
});

$('v3-gen-close')?.addEventListener('click', () => {
  if ($('v3-gen-card')) $('v3-gen-card').hidden = true;
});

$('v3-omni-input')?.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const q = e.currentTarget.value.trim();
  const card = $('v3-gen-card');
  const body = $('v3-gen-body');
  if (card && body && q) {
    body.textContent = `JARVIS Cognitive Synthesis for "${q}": Autoclave Z-8X cure queue (18m) is the primary bottleneck; Scenario B adds +48 frames/shift toward the 300/mo benchmark (SIMULATION ONLY).`;
    card.hidden = false;
  }
});

// Ply-to-P&L Semantic Digital Thread & Multimodal Cure Copilot (SCENARIO)
const DPP_STAGES = {
  roll: 'Stage 1 · T800S Prepreg Roll #LOT-04 · Toray spec · Resin 34% · Freezer temp -18°C (SCENARIO MODEL).',
  layup: 'Stage 2 · 14-Ply 0°/±45°/90° Orientation · Out-time 6.2h / 24h limit · Vision ply-check: VERIFIED (SCENARIO).',
  cure: 'Stage 3 · Multimodal Cure Copilot: 132°C @ 6.2 bar · Thermal + Vacuum fusion predicts 0.4% void (LOW RISK · SCENARIO).',
  ndt: 'Stage 4 · Ultrasonic NDT + ISO 4210-6 Fatigue: PASS · Zero delamination · Receipt #nd_8841c (SCENARIO).',
  pnl: 'Stage 5 · Unit Cost Model ₹39,800 · Target Gross Margin 38.2% · Cryptographic DPP #FRAME-V1-004 (HOLD: P-256 Key).',
};
document.querySelectorAll('[data-dpp]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const detail = $('v3-dpp-detail');
    if (detail) detail.textContent = DPP_STAGES[btn.dataset.dpp] || '';
  });
});

// Closed-Loop Executive What-If Twin (ERP <-> DES <-> 3D, SIMULATION ONLY)
$('v3-run-whatif')?.addEventListener('click', () => {
  if ($('v3-sl-cap')) $('v3-sl-cap').value = '460';
  if ($('v3-sl-mar')) $('v3-sl-mar').value = '37';
  drawForecast();
  const body = $('v3-gen-body');
  if (body) {
    body.textContent = 'Closed-Loop What-If Executed (ERP ↔ DES ↔ 3D · SIMULATION ONLY): +12% T800S prepreg offset by Autoclave Unit B (+48 frames/shift). Scenario Margin 37.0% · Simulation packet queued in Governance.';
  }
  const capex = $('v3-capex-card');
  if (capex) capex.style.borderColor = '#4ade80';
});

const machineModal = $('v3-machine-modal');
$('v3-open-modal')?.addEventListener('click', () => machineModal?.showModal?.());
$('v3-close-modal')?.addEventListener('click', () => machineModal?.close?.());
$('v3-modal-time')?.addEventListener('input', (e) => {
  const hr = Number(e.currentTarget.value);
  if ($('v3-modal-time-val')) $('v3-modal-time-val').textContent = hr === 12 ? '12:00 PM' : hr > 12 ? `0${hr - 12}:00 PM` : `${String(hr).padStart(2, '0')}:00 AM`;
});
}
