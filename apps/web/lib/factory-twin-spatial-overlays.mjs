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
        svgEl('path', { d: leftPath, fill: 'none', stroke: s.color, 'stroke-width': strokeW, 'stroke-opacity': opacity, 'stroke-linecap': 'round' }),
        svgEl('path', { d: rightPath, fill: 'none', stroke: s.color, 'stroke-width': strokeW, 'stroke-opacity': opacity, 'stroke-linecap': 'round' }),
        svgEl('text', { x: 150, y: yLeft + 4, 'text-anchor': 'end', fill: dimmed ? '#64748b' : '#e2e8f0', 'font-size': 11, 'font-weight': isSelected ? 700 : 500 }, s.source),
        svgEl('text', { x: 610, y: yRight + 4, 'text-anchor': 'start', fill: dimmed ? '#64748b' : '#e2e8f0', 'font-size': 11, 'font-weight': isSelected ? 700 : 500 }, `${s.target} (${s.value})`)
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
