/**
 * VAOS 3.0 — Spatial AI Business & Industrial OS (/v3)
 * Zero-eval, zero-innerHTML, CSP-compliant ESM controller.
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

let switching = false;
const switchView = (id) => {
  const target = document.getElementById(`view-${id}`);
  const current = document.querySelector('.v3-view.is-active');
  if (!target || target === current || switching) return;

  document.querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('is-active', b.dataset.nav === id));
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
  }, 290);
};

document.querySelectorAll('[data-nav]').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.nav));
});

// 1. Live Interactive Forecaster
function drawForecast() {
  const cap = Number($('v3-sl-cap')?.value || 412);
  const mar = Number($('v3-sl-mar')?.value || 38);
  if ($('v3-val-cap')) $('v3-val-cap').textContent = String(cap);
  if ($('v3-val-cap-mirror')) $('v3-val-cap-mirror').textContent = `${cap} frames`;
  if ($('v3-val-mar')) $('v3-val-mar').textContent = `${mar}%`;
  if ($('v3-kpi-mar')) $('v3-kpi-mar').textContent = `${mar.toFixed(1)}%`;
  if ($('v3-kpi-oee')) $('v3-kpi-oee').textContent = `${Math.min(98, (cap / 485) * 100).toFixed(1)}%`;
  const rev = (cap * 0.0432).toFixed(1);
  const ebitda = (Number(rev) * (mar / 100)).toFixed(2);
  if ($('v3-proj-rev')) $('v3-proj-rev').textContent = `₹${rev} Cr`;
  if ($('v3-proj-ebitda')) $('v3-proj-ebitda').textContent = `₹${ebitda} Cr`;
  // Synchronize 36-Month Finance ARR card live with Command Forecaster
  const finArr = document.querySelector('#view-finance .v3-kpi-val');
  if (finArr) finArr.textContent = `₹${(Number(rev) * 3.6).toFixed(1)} Cr`;

  const svg = $('v3-forecast-svg');
  if (!svg) return;
  svg.replaceChildren();
  const pts = [];
  for (let i = 0; i <= 11; i++) {
    const x = 30 + i * 58;
    const y = 175 - ((cap - 300) / 280) * (30 + i * 10) - (mar - 25) * 1.4;
    pts.push([x, Math.max(18, Math.min(180, y))]);
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1].toFixed(1)}`).join(' ');
  svg.append(
    sEl('path', { d: `${d} L 668 188 L 30 188 Z`, fill: 'rgba(74, 222, 128, 0.14)' }),
    sEl('path', { d, fill: 'none', stroke: '#4ade80', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    sEl('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-dasharray': '10 26', class: 'v3-flow' }),
  );
  pts.forEach(([x, y], i) => {
    if (i % 2 === 0 || i === 11) {
      svg.append(sEl('circle', { cx: x, cy: y, r: 4, fill: '#38bdf8', stroke: '#05080b', 'stroke-width': 1.5 }));
    }
  });
}
$('v3-sl-cap')?.addEventListener('input', drawForecast);
$('v3-sl-mar')?.addEventListener('input', drawForecast);
drawForecast();

// 2. Agent Constellation
const defaultAgents = [
  { id: 'JARVIS-CORE', x: 360, y: 180, r: 16, status: 'OBSERVED', receipt: 'rcpt_99a1c' },
  { id: 'VYNDI-BI', x: 180, y: 95, r: 11, status: 'OBSERVED', receipt: 'rcpt_42b8e' },
  { id: 'TWIN-DES', x: 540, y: 100, r: 11, status: 'OBSERVED', receipt: 'rcpt_71f0a' },
  { id: 'FIN-PLAN', x: 190, y: 265, r: 11, status: 'OBSERVED', receipt: 'rcpt_18d3c' },
  { id: 'OT-GATEWAY', x: 545, y: 265, r: 12, status: 'HOLD', receipt: 'HOLD_NO_PLC' },
  { id: 'DPP-SIGNER', x: 360, y: 55, r: 12, status: 'HOLD', receipt: 'HOLD_P256_KEY' },
];
let heldOnly = false;
function drawAgents() {
  const svg = $('v3-agent-svg');
  if (!svg) return;
  svg.replaceChildren();
  svg.append(
    sEl('circle', { cx: 360, cy: 180, r: 120, fill: 'none', stroke: 'rgba(74,222,128,0.16)', 'stroke-dasharray': '4 6' }),
    sEl('circle', { cx: 360, cy: 180, r: 175, fill: 'none', stroke: 'rgba(56,189,248,0.12)', 'stroke-dasharray': '4 8' }),
  );
  const vis = heldOnly ? defaultAgents.filter((a) => a.status === 'HOLD' || a.id === 'JARVIS-CORE') : defaultAgents;
  const core = defaultAgents[0];
  vis.forEach((a) => {
    if (a.id !== core.id) {
      const mx = (core.x + a.x) / 2;
      const d = `M ${core.x} ${core.y} C ${mx} ${core.y}, ${mx} ${a.y}, ${a.x} ${a.y}`;
      svg.append(
        sEl('path', { d, fill: 'none', stroke: a.status === 'HOLD' ? 'rgba(249,115,22,0.55)' : 'rgba(74,222,128,0.42)', 'stroke-width': 2 }),
        sEl('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 1, 'stroke-dasharray': '8 24', class: 'v3-flow' }),
      );
    }
  });
  vis.forEach((a) => {
    const g = sEl('g', { style: 'cursor:pointer', tabindex: '0', role: 'button', 'aria-label': `${a.id} ${a.status}` });
    if (a.status === 'HOLD') g.append(sEl('circle', { cx: a.x, cy: a.y, r: a.r + 8, fill: 'none', stroke: '#f97316', 'stroke-width': 1.4, class: 'v3-ping' }));
    g.append(
      sEl('circle', { cx: a.x, cy: a.y, r: a.r, fill: a.status === 'HOLD' ? '#f97316' : a.id === 'JARVIS-CORE' ? '#38bdf8' : '#4ade80', stroke: '#05080b', 'stroke-width': 2 }),
      sEl('text', { x: a.x, y: a.y + a.r + 16, 'text-anchor': 'middle', fill: '#e2e8f0', 'font-size': 11, 'font-weight': 600 }, a.id),
    );
    g.addEventListener('click', () => {
      const drawer = $('v3-agent-drawer');
      if (drawer) drawer.textContent = `${a.id} · Status: ${a.status} · Receipt: ${a.receipt}`;
    });
    svg.append(g);
  });
}
$('v3-held-btn')?.addEventListener('click', (e) => {
  heldOnly = !heldOnly;
  e.currentTarget.textContent = heldOnly ? 'Filter: Held Only' : 'Filter: All Agents';
  drawAgents();
});
drawAgents();

// 3. Perspective Carbon Bicycle Ghosted X-Ray Core + 90-deg Circuit Traces
let twinMode = 'flow';
let activePart = 'frame';
const PART_SPECS = {
  frame: 'Selected: Main Frame (T800S · 14-Ply · 790g · Cure 132°C @ 6.2 bar · ISO 4210-6 SCENARIO)',
  fork: 'Selected: Carbon Aero Fork (T800S Steerer · 345g · Rake 45mm · ISO 4210-6 Fatigue SCENARIO)',
  rear: 'Selected: BB Shell & Rear Triangle (T700S · Z-8X Autoclave Queue 18m · HOLD)',
  full: 'Selected: Full Carbon Bicycle Assembly (6.8 kg · Aero Disc · Vāyú Shastr V1 SCENARIO)',
};

function drawTwin() {
  const svg = $('v3-twin-svg');
  if (!svg) return;
  svg.replaceChildren();
  const isSolid = (p) => activePart === 'full' || activePart === p;
  const ghostStroke = twinMode === 'xray' ? 'rgba(56,189,248,0.45)' : 'rgba(148,163,184,0.28)';

  // 90-degree glowing circuit-trace floor lines feeding the bicycle core
  const traces = [
    'M 40 290 L 180 290 L 210 250',
    'M 720 290 L 580 290 L 540 250',
    'M 380 330 L 380 275',
  ];
  traces.forEach((d) => {
    svg.append(
      sEl('path', { d, fill: 'none', stroke: 'rgba(74,222,128,0.28)', 'stroke-width': 3 }),
      sEl('path', { d, fill: 'none', stroke: '#4ade80', 'stroke-width': 1.5, 'stroke-dasharray': '10 24', class: 'v3-flow' }),
    );
  });

  // Perspective Holographic Floor Dome under Bicycle
  svg.append(
    sEl('ellipse', { cx: 380, cy: 252, rx: 245, ry: 54, fill: 'rgba(56,189,248,0.06)', stroke: 'rgba(56,189,248,0.3)', 'stroke-dasharray': '5 5' }),
  );

  // Rear & Front Wheels (3/4 perspective ellipses)
  svg.append(
    sEl('ellipse', { cx: 215, cy: 215, rx: 72, ry: 72, fill: 'none', stroke: isSolid('full') ? '#38bdf8' : ghostStroke, 'stroke-width': isSolid('full') ? 5 : 2.5 }),
    sEl('ellipse', { cx: 545, cy: 215, rx: 72, ry: 72, fill: 'none', stroke: isSolid('full') ? '#38bdf8' : ghostStroke, 'stroke-width': isSolid('full') ? 5 : 2.5 }),
  );

  // Rear Triangle & BB Shell
  const rearCol = isSolid('rear') ? '#f97316' : ghostStroke;
  svg.append(
    sEl('path', { d: 'M 215 215 L 355 218 L 315 128 Z', fill: isSolid('rear') ? 'rgba(249,115,22,0.16)' : 'none', stroke: rearCol, 'stroke-width': isSolid('rear') ? 6 : 2.5, 'stroke-linejoin': 'round' }),
    sEl('circle', { cx: 355, cy: 218, r: 11, fill: isSolid('rear') ? '#f97316' : '#0f172a', stroke: rearCol, 'stroke-width': 2 }),
  );

  // Main Carbon Frame Triangle (Aero Top Tube, Down Tube, Seat Tube, Headtube)
  const frameCol = isSolid('frame') ? '#f8fafc' : ghostStroke;
  svg.append(
    sEl('path', { d: 'M 315 128 L 485 112 L 495 142 L 355 218 Z', fill: isSolid('frame') ? 'rgba(248,250,252,0.12)' : 'none', stroke: frameCol, 'stroke-width': isSolid('frame') ? 7 : 2.5, 'stroke-linejoin': 'round' }),
  );

  // Carbon Aero Fork + Cockpit
  const forkCol = isSolid('fork') ? '#4ade80' : ghostStroke;
  svg.append(
    sEl('path', { d: 'M 485 112 L 545 215', fill: 'none', stroke: forkCol, 'stroke-width': isSolid('fork') ? 7 : 3, 'stroke-linecap': 'round' }),
    sEl('path', { d: 'M 485 112 L 478 88 L 522 88', fill: 'none', stroke: forkCol, 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
    sEl('path', { d: 'M 315 128 L 302 96 L 278 96', fill: 'none', stroke: frameCol, 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
  );

  // Leader-Line Callout for Active Part
  const calloutMap = {
    frame: { x: 405, y: 155, label: 'MAIN FRAME · T800S 14-PLY' },
    fork: { x: 518, y: 162, label: 'CARBON FORK · 345g AERO' },
    rear: { x: 285, y: 210, label: 'Z-8X CURE HOLD · 18m QUEUE' },
    full: { x: 380, y: 80, label: 'VĀYÚ SHASTR V1 · 6.8 KG' },
  };
  const co = calloutMap[activePart] || calloutMap.frame;
  svg.append(
    sEl('circle', { cx: co.x, cy: co.y, r: 10, fill: 'none', stroke: activePart === 'rear' ? '#f97316' : '#4ade80', 'stroke-width': 1.5, class: 'v3-ping' }),
    sEl('line', { x1: co.x, y1: co.y, x2: co.x + 36, y2: co.y - 34, stroke: '#94a3b8', 'stroke-width': 1 }),
    sEl('text', { x: co.x + 42, y: co.y - 36, fill: '#f8fafc', 'font-size': 11, 'font-weight': 700 }, co.label),
  );
  if ($('v3-bike-spec')) $('v3-bike-spec').textContent = PART_SPECS[activePart] || PART_SPECS.frame;
}

document.querySelectorAll('[data-part]').forEach((b) => {
  b.addEventListener('click', () => {
    activePart = b.dataset.part;
    document.querySelectorAll('.v3-line-card').forEach((c) => c.classList.toggle('is-selected', c.dataset.part === activePart));
    drawTwin();
  });
});
document.querySelectorAll('.twin-mode-btn').forEach((b) => {
  b.addEventListener('click', () => {
    twinMode = b.dataset.mode;
    document.querySelectorAll('.twin-mode-btn').forEach((x) => x.classList.toggle('is-active', x === b));
    drawTwin();
    window.__vaosV3Scene?.setOverlayMode?.(twinMode, { bottleneckStage: 'autoclave', heldStages: ['quality'] });
  });
});
drawTwin();

// Mount Live Three.js 3D Factory Twin directly into the full-bleed /v3 backdrop
const host3d = $('v3-3d-host');
if (host3d) {
  const hiddenFallback = document.createElementNS(SVG_NS, 'svg');
  hiddenFallback.style.display = 'none';
  const hiddenDiag = document.createElement('div');
  hiddenDiag.style.display = 'none';
  host3d.append(hiddenFallback, hiddenDiag);

  mountCommandScene({
    host: host3d,
    fallback: hiddenFallback,
    diagnostic: hiddenDiag,
    focus: $('v3-omni-reply'),
    onSelect: (zoneId) => {
      const reply = $('v3-omni-reply');
      if (reply) reply.textContent = `3D Focus: ${zoneId}`;
    },
  }).then((sceneApi) => {
    window.__vaosV3Scene = sceneApi;
    sceneApi?.setLightingMode?.('night');
  }).catch(() => {
    // Graceful fallback to obsidian spatial grid if WebGL is unavailable
  });
}

document.querySelectorAll('[data-focus-zone]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const z = btn.dataset.focusZone;
    if (z === 'overview') window.__vaosV3Scene?.reset?.();
    else window.__vaosV3Scene?.focus?.(z);
    const reply = $('v3-omni-reply');
    if (reply) reply.textContent = `3D Camera → ${z.toUpperCase()}`;
  });
});

// 4. Omnibar & Approval
$('v3-approve-btn')?.addEventListener('click', (e) => {
  e.currentTarget.textContent = '✓ Founder Approval Recorded (SCENARIO)';
  e.currentTarget.disabled = true;
});
$('v3-omni-input')?.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const q = e.currentTarget.value.trim().toLowerCase();
  const reply = $('v3-omni-reply');
  if (q.includes('twin') || q.includes('autoclave')) { switchView('twin'); if (reply) reply.textContent = 'Opened Hyperfab Twin → Z-8X Hold'; }
  else if (q.includes('agent') || q.includes('held')) { switchView('agents'); if (reply) reply.textContent = 'Opened Agent Constellation'; }
  else if (q.includes('fin') || q.includes('plan')) { switchView('finance'); if (reply) reply.textContent = 'Opened 36-Month Finance Plan'; }
  else if (q.includes('gov')) { switchView('gov'); if (reply) reply.textContent = 'Opened Governance & DPP'; }
  else if (reply) { reply.textContent = 'JARVIS RI: 412 frames/shift · 2 active holds'; }
  e.currentTarget.value = '';
});

// 5. Live VAOS Session, Enterprise BI & Agent Exchange Hydration (Non-blocking, Fail-closed)
(async () => {
  try {
    const res = await fetch('/api/session', { credentials: 'include' });
    const badge = $('v3-session-badge');
    if (res.ok && badge) {
      const data = await res.json();
      const authed = Boolean(data?.authenticated || data?.data?.authenticated);
      badge.textContent = authed ? 'SESSION · AUTHENTICATED' : 'SESSION · SIGN IN';
    }
  } catch {
    if ($('v3-session-badge')) $('v3-session-badge').textContent = 'SESSION · OFFLINE';
  }

  // Hydrate live VYNDI OS Enterprise BI actuals
  try {
    const biRes = await fetch('/api/enterprise-bi', { credentials: 'include' });
    if (biRes.ok) {
      const bi = await biRes.json();
      const payload = bi?.data || bi;
      if (payload?.revenueRunRate && $('v3-kpi-rev')) $('v3-kpi-rev').textContent = String(payload.revenueRunRate);
      if (payload?.grossMarginPct && $('v3-kpi-mar')) $('v3-kpi-mar').textContent = `${Number(payload.grossMarginPct).toFixed(1)}%`;
      if ($('v3-bi-status')) $('v3-bi-status').textContent = `Connected to live /api/enterprise-bi · Source: ${payload?.source || 'VYNDI OS'} · Updated ${new Date().toLocaleTimeString()}`;
    } else if ($('v3-bi-status')) {
      $('v3-bi-status').textContent = 'Sign in at /login to hydrate live VYNDI OS actuals from /api/enterprise-bi.';
    }
  } catch {
    if ($('v3-bi-status')) $('v3-bi-status').textContent = 'Offline · Showing scenario baseline.';
  }

  // Hydrate live Agent Exchange constellation
  try {
    const agRes = await fetch('/api/agent-exchange', { credentials: 'include' });
    if (agRes.ok) {
      const agData = await agRes.json();
      const list = Array.isArray(agData?.agents) ? agData.agents : Array.isArray(agData?.data?.agents) ? agData.data.agents : [];
      if (list.length > 0) {
        const cx = 360;
        const cy = 180;
        defaultAgents.length = 1; // keep JARVIS-CORE hub
        list.slice(0, 8).forEach((item, idx) => {
          const ang = (idx / Math.min(8, list.length)) * Math.PI * 2 - Math.PI / 2;
          defaultAgents.push({
            id: String(item.id || `AGENT-${idx + 1}`).slice(0, 14),
            x: Math.round(cx + Math.cos(ang) * 155),
            y: Math.round(cy + Math.sin(ang) * 115),
            r: String(item.status || 'HOLD').toUpperCase() === 'OBSERVED' ? 11 : 12,
            status: String(item.status || 'HOLD').toUpperCase(),
            receipt: String(item.jarvisReceipt || item.provenance || 'LIVE_API'),
          });
        });
        drawAgents();
      }
    }
  } catch {
    // Keep scenario constellation if unauthenticated
  }
})();

// 6. Click-to-Morph KPI Cards (Accordion Expand with Glowing Aura)
document.querySelectorAll('[data-kpi-card]').forEach((card) => {
  const toggle = () => {
    const wasExpanded = card.classList.contains('is-expanded');
    document.querySelectorAll('[data-kpi-card]').forEach((c) => {
      c.classList.remove('is-expanded');
      c.setAttribute('aria-expanded', 'false');
    });
    if (!wasExpanded) {
      card.classList.add('is-expanded');
      card.setAttribute('aria-expanded', 'true');
    }
  };
  card.addEventListener('click', toggle);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  });
});

// 7. 3D Machine Turntable Inspection Modal
const machineModal = $('v3-machine-modal');
$('v3-open-modal')?.addEventListener('click', () => machineModal?.showModal?.());
$('v3-close-modal')?.addEventListener('click', () => machineModal?.close?.());
$('v3-modal-time')?.addEventListener('input', (e) => {
  const hr = Number(e.currentTarget.value);
  const label = hr === 12 ? '12:00 PM' : hr > 12 ? `0${hr - 12}:00 PM` : `${String(hr).padStart(2, '0')}:00 AM`;
  if ($('v3-modal-time-val')) $('v3-modal-time-val').textContent = label;
});

// 8. Cursor-Tracking Specular Glass Tilt + Rolling Counter + JARVIS Generative Card
document.querySelectorAll('.v3-card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    card.style.setProperty('--mx', `${px.toFixed(1)}%`);
    card.style.setProperty('--my', `${py.toFixed(1)}%`);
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
    body.textContent = `JARVIS Cognitive Synthesis for "${q}": Autoclave Z-8X cure queue (18m) is the primary constraint; Scenario B adds +48 frames/shift and lifts 12M EBITDA to ₹6.76 Cr.`;
    card.hidden = false;
  }
});

// Remove boot splash from DOM after 1.3s
setTimeout(() => $('v3-boot-splash')?.remove(), 1350);

// 9. Ply-to-P&L Semantic Digital Thread & Closed-Loop Executive What-If Twin
const DPP_STAGES = {
  roll: 'Stage 1 · T800S Prepreg Roll #LOT-04 · Toray spec · Resin 34% · Freezer temp -18°C · Cost ₹18,400/frame.',
  layup: 'Stage 2 · 14-Ply 0°/±45°/90° Orientation · Out-time 6.2h / 24h limit · Vision ply-check: VERIFIED (SCENARIO).',
  cure: 'Stage 3 · Multimodal Cure Copilot: 132°C @ 6.2 bar · Thermal + Vacuum fusion predicts 0.4% void (LOW RISK).',
  ndt: 'Stage 4 · Ultrasonic NDT + ISO 4210-6 Fatigue: PASS · Zero delamination · Receipt #nd_8841c (SCENARIO).',
  pnl: 'Stage 5 · Frame Unit Cost ₹39,800 · Gross Margin 38.2% · Cryptographic DPP #FRAME-V1-004 (HOLD: P-256 Key).',
};
document.querySelectorAll('[data-dpp]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const detail = $('v3-dpp-detail');
    if (detail) detail.textContent = DPP_STAGES[btn.dataset.dpp] || '';
  });
});

$('v3-run-whatif')?.addEventListener('click', () => {
  if ($('v3-sl-cap')) $('v3-sl-cap').value = '460';
  if ($('v3-sl-mar')) $('v3-sl-mar').value = '37';
  drawForecast();
  const body = $('v3-gen-body');
  if (body) {
    body.textContent = 'Closed-Loop What-If Executed (ERP ↔ DES ↔ 3D): +12% T800S prepreg offset by Autoclave Unit B (+48 frames/shift). 12M Revenue → ₹19.9 Cr · Net Margin 37.0% · CapEx packet queued in Governance.';
  }
  const capex = $('v3-capex-card');
  if (capex) capex.style.borderColor = '#4ade80';
});

// 10. All VAOS Operational Modules Launcher
const modulesModal = $('v3-modules-modal');
$('v3-modules-toggle')?.addEventListener('click', () => modulesModal?.showModal?.());
$('v3-modules-close')?.addEventListener('click', () => modulesModal?.close?.());

// Seamless in-shell module embedding with 3D window-fold transitions
document.querySelectorAll('[data-embed]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const url = btn.dataset.embed;
    const title = btn.dataset.title || url;
    if ($('v3-mod-title')) $('v3-mod-title').textContent = title;
    if ($('v3-mod-url')) $('v3-mod-url').textContent = url;
    if ($('v3-mod-popout')) $('v3-mod-popout').href = url;
    if ($('v3-mod-frame')) $('v3-mod-frame').src = url;
    modulesModal?.close?.();
    switchView('module');
  });
});

// 11. Live Native Hydration for Knowledge, Market Intelligence & Workforce Analytics
(async () => {
  const probe = async (url, id, okText, fallbackText) => {
    try {
      const r = await fetch(url, { credentials: 'include' });
      if ($(id)) $(id).textContent = r.ok ? okText : fallbackText;
    } catch {
      if ($(id)) $(id).textContent = fallbackText;
    }
  };
  await Promise.all([
    probe('/api/neural-knowledge', 'v3-knw-status', 'Live /api/neural-knowledge connected · Graphify & Atlas synced.', 'Sign in at /login to hydrate live Neural Knowledge Graph.'),
    probe('/api/market-public-intelligence', 'v3-mkt-status', 'Live /api/market-public-intelligence connected · Daily signals active.', 'Sign in at /login to hydrate live Market Intelligence.'),
    probe('/api/workforce-analytics', 'v3-wf-status', 'Live /api/workforce-analytics connected · 8-Agent model active.', 'Sign in at /login to hydrate live Workforce Analytics.'),
  ]);
})();
