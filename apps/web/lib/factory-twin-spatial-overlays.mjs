/**
 * Factory Twin V5 Spatial Overlays:
 * 1. BMS-style Layered Visibility Stack (Layers | Utilities | Functions)
 * 2. DHCS-style Interactive Alluvial / Sankey Mass & Energy Flow
 * Zero-eval, zero-innerHTML DOM/SVG builders. Preserves SCENARIO / HOLD honesty.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export const BMS_LAYER_GROUPS = Object.freeze([
  {
    id: 'layers',
    label: 'Layers',
    items: [
      { id: 'flow', label: 'Material Flow', mode: 'flow', badge: 'SCENARIO' },
      { id: 'xray', label: 'X-Ray BIM (3D)', mode: 'xray', badge: 'BIM' },
      { id: 'cutaway', label: 'Cutaway Shell', mode: 'cutaway', badge: 'ARCH' },
    ],
  },
  {
    id: 'utilities',
    label: 'Utilities',
    items: [
      { id: 'bottleneck', label: 'Thermal & Bottleneck', mode: 'bottleneck', badge: 'HEAT' },
      { id: 'quality', label: 'Quality / NCR Hold', mode: 'quality', badge: 'HOLD' },
      { id: 'ehs', label: 'Cleanroom & EHS', mode: 'ehs', badge: 'EHS' },
    ],
  },
]);

export const SANKEY_FLOW_STRANDS = Object.freeze([
  { id: 'prepreg', source: 'T700S Prepreg', target: 'Autoclave Cure', value: 412, unit: 'frames/shift', color: '#38bdf8', status: 'SCENARIO' },
  { id: 'resin', source: 'Epoxy Resin System', target: 'Layup & Molding', value: 186, unit: 'kg/shift', color: '#818cf8', status: 'SCENARIO' },
  { id: 'steam', source: 'Thermal / Steam Loop', target: 'Autoclave Cure', value: 94, unit: 'kWh-eq', color: '#2dd4bf', status: 'SCENARIO' },
  { id: 'scrap', source: 'Trim & Offcut Hold', target: 'NCR Quarantine', value: 14, unit: 'units', color: '#f59e0b', status: 'HOLD' },
]);

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = String(text);
  return n;
}

function svgEl(tag, attrs = {}, text = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== null) n.textContent = String(text);
  return n;
}

export function mountBmsLayerStack(host, { initialMode = 'flow', onSelectMode } = {}) {
  if (!host) return { setActiveMode() {} };
  let activeTab = 'layers';
  let activeMode = initialMode;

  const render = () => {
    host.replaceChildren();
    const head = el('div', 'bms-stack-head');
    head.append(el('span', 'bms-stack-title', 'TWIN LAYERS'));
    const tabs = el('div', 'bms-stack-tabs');
    for (const grp of BMS_LAYER_GROUPS) {
      const btn = el('button', 'bms-tab-btn' + (grp.id === activeTab ? ' is-active' : ''), grp.label);
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(grp.id === activeTab));
      btn.addEventListener('click', () => {
        activeTab = grp.id;
        render();
      });
      tabs.append(btn);
    }
    head.append(tabs);

    const list = el('div', 'bms-stack-list');
    const current = BMS_LAYER_GROUPS.find((g) => g.id === activeTab) || BMS_LAYER_GROUPS[0];
    for (const item of current.items) {
      const btn = el('button', 'bms-layer-btn' + (item.mode === activeMode ? ' is-active' : ''), '');
      btn.type = 'button';
      btn.dataset.mode = item.mode;
      btn.setAttribute('aria-pressed', String(item.mode === activeMode));
      btn.append(el('span', 'bms-layer-label', item.label), el('span', 'bms-layer-badge', item.badge));
      btn.addEventListener('click', () => {
        activeMode = item.mode;
        render();
        onSelectMode?.(item.mode);
      });
      list.append(btn);
    }
    host.append(head, list);
  };

  render();
  return {
    setActiveMode(mode) {
      if (!mode) return;
      activeMode = mode;
      const owner = BMS_LAYER_GROUPS.find((g) => g.items.some((i) => i.mode === mode));
      if (owner) activeTab = owner.id;
      render();
    },
  };
}

export function mountSankeyFlow(host, { strands = SANKEY_FLOW_STRANDS, onSelectStrand } = {}) {
  if (!host) return { destroy() {} };
  let activeId = null;

  const render = () => {
    host.replaceChildren();
    const svg = svgEl('svg', {
      viewBox: '0 0 760 210',
      class: 'vaos-sankey-svg',
      role: 'img',
      'aria-label': 'Scenario mass and energy alluvial flow diagram',
    });

    const total = strands.reduce((acc, s) => acc + Number(s.value || 0), 0);
    // Central volumetric arch pill
    svg.append(
      svgEl('rect', { x: 325, y: 26, width: 110, height: 158, rx: 14, fill: 'rgba(15, 23, 42, 0.85)', stroke: 'rgba(56, 189, 248, 0.35)', 'stroke-width': 1.2 }),
      svgEl('text', { x: 380, y: 98, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 22, 'font-weight': 700 }, String(total)),
      svgEl('text', { x: 380, y: 118, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 10 }, 'SCENARIO FLOW'),
      svgEl('text', { x: 380, y: 134, 'text-anchor': 'middle', fill: '#38bdf8', 'font-size': 9 }, 'CLICK STRAND')
    );

    strands.forEach((s, idx) => {
      const yLeft = 36 + idx * 44;
      const yRight = 36 + idx * 44;
      const isSelected = activeId === s.id;
      const dimmed = activeId !== null && !isSelected;
      const strokeW = Math.max(4, Math.min(18, Math.round((s.value / Math.max(1, total)) * 34)));
      const opacity = dimmed ? 0.18 : isSelected ? 0.98 : 0.72;

      const g = svgEl('g', { class: 'vaos-sankey-strand', 'data-strand': s.id, tabindex: 0, role: 'button', 'aria-label': `${s.source} to ${s.target}: ${s.value} ${s.unit} (${s.status})` });
      const leftPath = `M 160 ${yLeft} C 240 ${yLeft}, 255 ${105}, 325 ${105}`;
      const rightPath = `M 435 ${105} C 505 ${105}, 520 ${yRight}, 600 ${yRight}`;

      g.append(
        svgEl('path', { d: leftPath, fill: 'none', stroke: s.color, 'stroke-width': strokeW + 6, 'stroke-opacity': opacity * 0.16, 'stroke-linecap': 'round' }),
        svgEl('path', { d: rightPath, fill: 'none', stroke: s.color, 'stroke-width': strokeW + 6, 'stroke-opacity': opacity * 0.16, 'stroke-linecap': 'round' }),
        svgEl('path', { d: leftPath, fill: 'none', stroke: s.color, 'stroke-width': strokeW, 'stroke-opacity': opacity, 'stroke-linecap': 'round' }),
        svgEl('path', { d: rightPath, fill: 'none', stroke: s.color, 'stroke-width': strokeW, 'stroke-opacity': opacity, 'stroke-linecap': 'round' }),
        svgEl('path', { d: leftPath, fill: 'none', stroke: '#ffffff', 'stroke-width': Math.max(2, strokeW * 0.25), 'stroke-opacity': dimmed ? 0.05 : 0.75, 'stroke-dasharray': '10 26', class: 'vaos-flow-pulse' }),
        svgEl('path', { d: rightPath, fill: 'none', stroke: '#ffffff', 'stroke-width': Math.max(2, strokeW * 0.25), 'stroke-opacity': dimmed ? 0.05 : 0.75, 'stroke-dasharray': '10 26', class: 'vaos-flow-pulse' }),
        svgEl('text', { x: 150, y: yLeft + 4, 'text-anchor': 'end', fill: dimmed ? '#64748b' : '#f1f5f9', 'font-size': 11, 'font-weight': isSelected ? 700 : 500 }, s.source),
        svgEl('text', { x: 610, y: yRight + 4, 'text-anchor': 'start', fill: dimmed ? '#64748b' : '#f1f5f9', 'font-size': 11, 'font-weight': isSelected ? 700 : 500 }, `${s.target} (${s.value})`)
      );

      const toggle = () => {
        activeId = activeId === s.id ? null : s.id;
        render();
        onSelectStrand?.(activeId ? s : null);
      };
      g.addEventListener('click', toggle);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });
      svg.append(g);
    });

    host.append(svg);
  };

  render();
  return {
    destroy() {
      host.replaceChildren();
    },
  };
}

export const EQUIPMENT_CATALOG = Object.freeze([
  { id: 'autoclave-2', label: 'Autoclave Unit B', zone: 'Curing Bay', deltaThroughput: '+48 units/shift', powerKw: 62, status: 'SCENARIO' },
  { id: 'cnc-trim-2', label: '5-Axis CNC Trimmer', zone: 'Finishing Wing', deltaThroughput: '+34 units/shift', powerKw: 28, status: 'SCENARIO' },
  { id: 'agv-rover-3', label: 'Robodog AGV #03', zone: 'Spine Corridor', deltaThroughput: '-6 min transfer', powerKw: 4, status: 'SCENARIO' },
]);

export const AGV_FLEET_UNITS = Object.freeze([
  { id: 'AGV-01', zone: 'Prepreg -> Layup', batteryPct: 86, state: 'ACTIVE', path: 'M 40 95 Q 150 35 280 80', alert: null },
  { id: 'AGV-02', zone: 'Layup -> Autoclave', batteryPct: 64, state: 'ACTIVE', path: 'M 280 80 Q 390 120 510 65', alert: null },
  { id: 'AGV-03', zone: 'Curing -> NCR Hold', batteryPct: 41, state: 'HOLD', path: 'M 510 65 Q 600 105 690 95', alert: 'PATH_HOLD_QUALITY_GATE' },
]);

export function mountAiHealthRail(host, { healthPct = 88, oeePct = 82, activeAlerts = 1 } = {}) {
  if (!host) return { destroy() {} };
  host.replaceChildren();
  const clamped = Math.max(0, Math.min(100, Number(healthPct) || 0));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped / 100);

  const head = el('div', 'bms-stack-head');
  head.append(el('span', 'bms-stack-title', 'JARVIS RI · PLANT HEALTH'));

  const gaugeWrap = el('div', 'ai-health-gauge-wrap');
  const svg = svgEl('svg', { viewBox: '0 0 88 88', class: 'ai-health-svg', role: 'img', 'aria-label': `Scenario Plant Health ${clamped} percent` });
  svg.append(
    svgEl('circle', { cx: 44, cy: 44, r, fill: 'none', stroke: 'rgba(148,163,184,0.18)', 'stroke-width': 7 }),
    svgEl('circle', {
      cx: 44, cy: 44, r, fill: 'none', stroke: '#38bdf8', 'stroke-width': 7,
      'stroke-dasharray': circ.toFixed(1), 'stroke-dashoffset': offset.toFixed(1),
      'stroke-linecap': 'round', transform: 'rotate(-90 44 44)',
    }),
    svgEl('text', { x: 44, y: 48, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 16, 'font-weight': 700 }, `${clamped}%`),
  );
  const metrics = el('div', 'ai-health-metrics');
  metrics.append(
    el('div', 'ai-health-row', `OEE (Scenario): ${oeePct}%`),
    el('div', 'ai-health-row is-hold', `Active Holds: ${activeAlerts}`),
    el('div', 'ai-health-note', 'JARVIS RI: Autoclave queue is the primary shift bottleneck; preview Unit B in Configurator.'),
  );
  gaugeWrap.append(svg, metrics);
  host.append(head, gaugeWrap);
  return { destroy() { host.replaceChildren(); } };
}

export function mountEquipmentConfigurator(host, { catalog = EQUIPMENT_CATALOG, onPreviewAsset } = {}) {
  if (!host) return { destroy() {} };
  let activeId = null;

  const render = () => {
    host.replaceChildren();
    const head = el('div', 'bms-stack-head');
    head.append(el('span', 'bms-stack-title', 'WHAT-IF CONFIGURATOR'));
    const list = el('div', 'bms-stack-list');
    for (const item of catalog) {
      const isSelected = activeId === item.id;
      const btn = el('button', 'bms-layer-btn' + (isSelected ? ' is-active' : ''), '');
      btn.type = 'button';
      btn.dataset.asset = item.id;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.append(
        el('span', 'bms-layer-label', item.label),
        el('span', 'bms-layer-badge', item.deltaThroughput),
      );
      btn.addEventListener('click', () => {
        activeId = isSelected ? null : item.id;
        render();
        onPreviewAsset?.(activeId ? item : null);
      });
      list.append(btn);
    }
    host.append(head, list);
  };

  render();
  return { destroy() { host.replaceChildren(); } };
}

export function mountAgvFleetMap(host, { units = AGV_FLEET_UNITS, onSelectUnit } = {}) {
  if (!host) return { destroy() {} };
  let selectedId = null;

  const render = () => {
    host.replaceChildren();
    const svg = svgEl('svg', {
      viewBox: '0 0 740 150',
      class: 'vaos-agv-svg',
      role: 'img',
      'aria-label': 'Robodog AGV production hall path splines and exception alerts',
    });

    svg.append(
      svgEl('rect', { x: 8, y: 8, width: 724, height: 134, rx: 12, fill: 'rgba(8, 17, 29, 0.72)', stroke: 'rgba(56, 189, 248, 0.2)' }),
    );

    for (const u of units) {
      const isHold = u.state === 'HOLD';
      const isSelected = selectedId === u.id;
      const g = svgEl('g', { class: 'vaos-agv-unit', 'data-agv': u.id, tabindex: 0, role: 'button', 'aria-label': `${u.id} ${u.zone} ${u.state}` });
      g.append(
        svgEl('path', {
          d: u.path,
          fill: 'none',
          stroke: isHold ? '#f59e0b' : '#38bdf8',
          'stroke-width': isSelected ? 9 : 6,
          'stroke-opacity': 0.16,
          'stroke-linecap': 'round',
        }),
        svgEl('path', {
          d: u.path,
          fill: 'none',
          stroke: isHold ? '#f59e0b' : '#38bdf8',
          'stroke-width': isSelected ? 3.5 : 2.2,
          'stroke-dasharray': isHold ? '6 4' : '12 18',
          'stroke-opacity': isSelected ? 1 : 0.88,
          class: isHold ? 'vaos-agv-hold-path' : 'vaos-flow-pulse',
        }),
      );
      const pts = u.path.match(/(\d+)\s+(\d+)$/);
      const ex = pts ? Number(pts[1]) : 120;
      const ey = pts ? Number(pts[2]) : 75;
      if (isHold) {
        g.append(
          svgEl('circle', { cx: ex, cy: ey, r: 16, fill: 'none', stroke: 'rgba(245,158,11,0.7)', 'stroke-width': 1.5, class: 'vaos-radar-ping' }),
          svgEl('circle', { cx: ex, cy: ey, r: 12, fill: 'none', stroke: 'rgba(245,158,11,0.55)', 'stroke-dasharray': '3 3', class: 'vaos-reticle-spin' }),
        );
      }
      g.append(
        svgEl('circle', { cx: ex, cy: ey, r: 7, fill: isHold ? '#f59e0b' : '#38d9c8', stroke: '#0f172a', 'stroke-width': 1.5 }),
        svgEl('text', { x: ex, y: ey - 12, 'text-anchor': 'middle', fill: isHold ? '#fde68a' : '#e2e8f0', 'font-size': 10, 'font-weight': 700 }, `${u.id} · ${u.batteryPct}%`),
      );
      const toggle = () => {
        selectedId = selectedId === u.id ? null : u.id;
        render();
        onSelectUnit?.(selectedId ? u : null);
      };
      g.addEventListener('click', toggle);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });
      svg.append(g);
    }

    host.append(svg);
  };

  render();
  return { destroy() { host.replaceChildren(); } };
}

export const HYPERFAB_TIME_SLOTS = Object.freeze(['10:00', '10:15', '10:30', '10:45', '11:00']);

export const HYPERFAB_MACHINES = Object.freeze([
  { id: 'R-F3', label: 'Prepreg Cutter', pct: 74, fault: false, left: '14%', top: '18%' },
  { id: 'Z-7X', label: 'Layup Cell A', pct: 77, fault: false, left: '44%', top: '12%' },
  { id: 'Z-8X', label: 'Autoclave Cure', pct: 28, fault: true, left: '52%', top: '48%' },
  { id: 'T-8R', label: '5-Axis CNC Trim', pct: 71, fault: false, left: '76%', top: '26%' },
]);

export function mountHyperfabHud(timelineHost, pillsHost, { onSelectMachine, onSelectTime } = {}) {
  let activeTime = '10:30';
  if (timelineHost) {
    const renderTime = () => {
      timelineHost.replaceChildren();
      for (const slot of HYPERFAB_TIME_SLOTS) {
        const btn = el('button', 'hyperfab-time-slot' + (slot === activeTime ? ' is-active' : ''), slot);
        btn.type = 'button';
        btn.setAttribute('aria-pressed', String(slot === activeTime));
        btn.addEventListener('click', () => {
          activeTime = slot;
          renderTime();
          onSelectTime?.(slot);
        });
        timelineHost.append(btn);
      }
    };
    renderTime();
  }

  if (pillsHost) {
    pillsHost.replaceChildren();
    for (const m of HYPERFAB_MACHINES) {
      const btn = el('button', 'hyperfab-machine-pill' + (m.fault ? ' is-fault' : ''), '');
      btn.type = 'button';
      btn.style.left = m.left;
      btn.style.top = m.top;
      btn.setAttribute('aria-label', `${m.id} ${m.label}: ${m.pct} percent${m.fault ? ' fault hold' : ''}`);
      const r = 8;
      const circ = 2 * Math.PI * r;
      const off = circ * (1 - m.pct / 100);
      const ring = svgEl('svg', { viewBox: '0 0 22 22', class: 'hyperfab-ring', 'aria-hidden': 'true' });
      ring.append(
        svgEl('circle', { cx: 11, cy: 11, r, fill: 'none', stroke: 'rgba(148,163,184,0.25)', 'stroke-width': 2.5 }),
        svgEl('circle', {
          cx: 11, cy: 11, r, fill: 'none', stroke: m.fault ? '#f97316' : '#4ade80', 'stroke-width': 2.5,
          'stroke-dasharray': circ.toFixed(1), 'stroke-dashoffset': off.toFixed(1),
          'stroke-linecap': 'round', transform: 'rotate(-90 11 11)',
        }),
      );
      btn.append(el('span', null, `${m.id} · ${m.pct}%`), ring);
      btn.addEventListener('click', () => onSelectMachine?.(m));
      pillsHost.append(btn);
    }
  }
}

export const PRODUCTION_LINE_STATIONS = Object.freeze([
  { id: 'st-prepreg', name: 'Prepreg Cutting', desc: 'Vision nesting & ply kit', pressure: '1.1 bar', temp: '22 °C', cycle: '4.2 min', maint: '14d', lineIds: ['LP-1', 'LP-2'] },
  { id: 'st-layup', name: 'Layup & Molding', desc: 'Carbon ply stack & bladder', pressure: '1.8 bar', temp: '26 °C', cycle: '11.5 min', maint: '9d', lineIds: ['LP-3', 'LP-4'] },
  { id: 'st-cure', name: 'Autoclave Curing', desc: 'Thermal & pressure cycle', pressure: '6.2 bar', temp: '132 °C', cycle: '42.0 min', maint: '3d', lineIds: ['LP-5', 'LP-6'] },
  { id: 'st-trim', name: '5-Axis CNC Trim', desc: 'Edge finishing & QA gate', pressure: '2.5 bar', temp: '38 °C', cycle: '6.8 min', maint: '11d', lineIds: ['LP-7', 'LP-8'] },
]);

export const PRODUCTION_LINE_GAUGES = Object.freeze([
  { id: 'LP-1', completed: 39, planned: 58, station: 'st-prepreg' },
  { id: 'LP-2', completed: 24, planned: 53, station: 'st-prepreg' },
  { id: 'LP-3', completed: 56, planned: 84, station: 'st-layup' },
  { id: 'LP-4', completed: 74, planned: 100, station: 'st-layup' },
  { id: 'LP-5', completed: 15, planned: 38, station: 'st-cure' },
  { id: 'LP-6', completed: 34, planned: 49, station: 'st-cure' },
  { id: 'LP-7', completed: 38, planned: 48, station: 'st-trim' },
  { id: 'LP-8', completed: 28, planned: 60, station: 'st-trim' },
]);

export function mountProductionLineProcess(host, { stations = PRODUCTION_LINE_STATIONS, gauges = PRODUCTION_LINE_GAUGES } = {}) {
  if (!host) return { destroy() {} };
  let activeStationId = stations[0]?.id || null;

  const render = () => {
    host.replaceChildren();
    const wrap = el('div', 'hyperfab-lp-layout');

    // Left Station Workflow Rail
    const rail = el('div', 'hyperfab-station-rail');
    for (const st of stations) {
      const isActive = st.id === activeStationId;
      const btn = el('button', 'hyperfab-station-card' + (isActive ? ' is-active' : ''), '');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(isActive));
      btn.append(
        el('strong', 'hyperfab-station-name', st.name),
        el('small', 'hyperfab-station-desc', st.desc),
        el('div', 'hyperfab-station-meta', `${st.pressure} · ${st.temp} · Cycle ${st.cycle}`),
      );
      btn.addEventListener('click', () => {
        activeStationId = activeStationId === st.id ? null : st.id;
        render();
      });
      rail.append(btn);
    }

    // Right LP-1..LP-8 Semicircular Arc Gauge Grid
    const grid = el('div', 'hyperfab-lp-grid');
    for (let i = 0; i < gauges.length; i++) {
      const g = gauges[i];
      const pct = Math.max(0, Math.min(100, Math.round((g.completed / Math.max(1, g.planned)) * 100)));
      const isHighlighted = !activeStationId || g.station === activeStationId;
      const card = el('article', 'hyperfab-lp-card vaos-kpi-fan' + (isHighlighted ? '' : ' is-dimmed'));
      card.style.setProperty('--fan-i', String(i));
      const r = 42;
      const semiCirc = Math.PI * r;
      const dashOffset = semiCirc * (1 - pct / 100);
      const svg = svgEl('svg', { viewBox: '0 0 110 68', class: 'hyperfab-semi-svg', role: 'img', 'aria-label': `${g.id}: ${g.completed} of ${g.planned} completed` });
      svg.append(
        svgEl('path', { d: 'M 13 58 A 42 42 0 0 1 97 58', fill: 'none', stroke: 'rgba(148,163,184,0.2)', 'stroke-width': 8, 'stroke-linecap': 'round' }),
        svgEl('path', {
          d: 'M 13 58 A 42 42 0 0 1 97 58',
          fill: 'none',
          stroke: pct < 45 ? '#f97316' : '#4ade80',
          'stroke-width': 8,
          'stroke-linecap': 'round',
          'stroke-dasharray': semiCirc.toFixed(1),
          'stroke-dashoffset': dashOffset.toFixed(1),
        }),
        svgEl('text', { x: 55, y: 50, 'text-anchor': 'middle', fill: '#f8fafc', 'font-size': 18, 'font-weight': 700 }, String(g.completed)),
        svgEl('text', { x: 55, y: 63, 'text-anchor': 'middle', fill: '#94a3b8', 'font-size': 9 }, `/ ${g.planned} PLANNED`),
      );
      card.append(el('div', 'hyperfab-lp-head', g.id), svg);
      grid.append(card);
    }

    wrap.append(rail, grid);
    host.append(wrap);
  };

  render();
  return { destroy() { host.replaceChildren(); } };
}
