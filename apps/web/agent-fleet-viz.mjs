/**
 * A05: VAOS Agent Fleet Management Visualizer (Cloud, Graph, Bipartite, Rings, Burst).
 * Zero-eval, zero-innerHTML SVG renderer consuming VAOS_AGENT_EXCHANGE_V1 reports.
 * Preserves HOLD / OBSERVED honesty: held agents are never styled healthy.
 */

export const FLEET_VIEWS = Object.freeze(['cloud', 'graph', 'bipartite', 'rings', 'burst']);

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== null) node.textContent = String(text);
  return node;
}

export function normalizeFleetAgents(agents = []) {
  if (!Array.isArray(agents)) return [];
  return agents.map((a, idx) => {
    const status = String(a?.status || 'HOLD').toUpperCase();
    const isHeld = status !== 'OBSERVED';
    return {
      index: idx,
      id: String(a?.id || `agent-${idx + 1}`),
      system: String(a?.system || 'VAOS'),
      status,
      isHeld,
      shortcoming: String(a?.shortcoming || (isHeld ? 'SOURCE_NOT_QUALIFIED' : 'NONE')),
      provenance: String(a?.provenance || 'UNVERIFIED'),
      receipt: String(a?.jarvisReceipt || 'NOT_RECORDED'),
    };
  });
}

export function computeFleetLayout(agents, view = 'cloud', { heldOnly = false, width = 860, height = 340 } = {}) {
  const mode = FLEET_VIEWS.includes(view) ? view : 'cloud';
  const normalized = normalizeFleetAgents(agents);
  const visible = heldOnly ? normalized.filter((a) => a.isHeld) : normalized;
  const cx = width / 2;
  const cy = height / 2;
  const nodes = [];
  const edges = [];

  if (!visible.length) return { mode, nodes, edges, heldCount: normalized.filter((a) => a.isHeld).length, totalCount: normalized.length };

  if (mode === 'cloud') {
    const systems = [...new Set(visible.map((a) => a.system))];
    visible.forEach((a, i) => {
      const sIdx = systems.indexOf(a.system);
      const clusterX = systems.length > 1 ? (width * (sIdx + 1)) / (systems.length + 1) : cx;
      const angle = i * 2.3999632297;
      const rad = 28 + Math.sqrt(i + 1) * 26;
      const x = Math.max(46, Math.min(width - 46, clusterX + Math.cos(angle) * rad));
      const y = Math.max(42, Math.min(height - 42, cy + Math.sin(angle) * (rad * 0.62)));
      nodes.push({ ...a, x, y, r: a.isHeld ? 11 : 9 });
      if (i > 0 && visible[i - 1].system === a.system) {
        edges.push({ from: nodes[i - 1], to: nodes[i], broken: a.isHeld });
      }
    });
  } else if (mode === 'graph') {
    const hub = { id: 'JARVIS_CORE', system: 'VAOS', status: 'OBSERVED', isHeld: false, x: cx, y: cy, r: 18, isHub: true };
    nodes.push(hub);
    visible.forEach((a, i) => {
      const angle = (i / visible.length) * Math.PI * 2 - Math.PI / 2;
      const rad = a.isHeld ? 128 : 102;
      const x = cx + Math.cos(angle) * rad * 1.55;
      const y = cy + Math.sin(angle) * rad * 0.88;
      const n = { ...a, x, y, r: a.isHeld ? 10 : 8 };
      nodes.push(n);
      edges.push({ from: hub, to: n, broken: a.isHeld });
    });
  } else if (mode === 'bipartite') {
    const resources = [...new Set(visible.map((a) => a.system))];
    const resNodes = resources.map((sys, idx) => ({
      id: sys,
      system: sys,
      status: 'OBSERVED',
      isHeld: false,
      x: width * 0.78,
      y: ((idx + 1) / (resources.length + 1)) * height,
      r: 14,
      isHub: true,
    }));
    nodes.push(...resNodes);
    const resMap = new Map(resNodes.map((r) => [r.id, r]));
    visible.forEach((a, i) => {
      const y = ((i + 1) / (visible.length + 1)) * (height - 40) + 20;
      const n = { ...a, x: width * 0.22, y, r: 9 };
      nodes.push(n);
      edges.push({ from: n, to: resMap.get(a.system), broken: a.isHeld });
    });
  } else if (mode === 'rings') {
    const inner = visible.filter((a) => !a.isHeld);
    const outer = visible.filter((a) => a.isHeld);
    inner.forEach((a, i) => {
      const angle = (i / Math.max(1, inner.length)) * Math.PI * 2;
      nodes.push({ ...a, x: cx + Math.cos(angle) * 78, y: cy + Math.sin(angle) * 78, r: 8, ring: 0 });
    });
    outer.forEach((a, i) => {
      const angle = (i / Math.max(1, outer.length)) * Math.PI * 2;
      nodes.push({ ...a, x: cx + Math.cos(angle) * 134, y: cy + Math.sin(angle) * 134, r: 10, ring: 1 });
    });
  } else if (mode === 'burst') {
    const hub = { id: 'FLEET_BURST', system: 'VAOS', status: 'OBSERVED', isHeld: false, x: cx, y: cy, r: 14, isHub: true };
    nodes.push(hub);
    visible.forEach((a, i) => {
      const angle = (i / visible.length) * Math.PI * 2;
      const spike = a.isHeld ? 142 : 84 + ((i * 19) % 38);
      const n = { ...a, x: cx + Math.cos(angle) * spike * 1.45, y: cy + Math.sin(angle) * spike * 0.82, r: a.isHeld ? 9 : 7 };
      nodes.push(n);
      edges.push({ from: hub, to: n, broken: a.isHeld });
    });
  }

  return {
    mode,
    nodes,
    edges,
    heldCount: normalized.filter((a) => a.isHeld).length,
    totalCount: normalized.length,
  };
}

export function renderAgentFleetStage(host, agents, { view = 'cloud', heldOnly = false, onSelect = null } = {}) {
  if (!host) return;
  host.replaceChildren();
  const width = 860;
  const height = 340;
  const layout = computeFleetLayout(agents, view, { heldOnly, width, height });

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': `Agent fleet ${layout.mode} view: ${layout.totalCount} total, ${layout.heldCount} held`,
    class: 'jix-fleet-svg',
    style: 'width:100%;height:auto;display:block;border-radius:14px;background:radial-gradient(ellipse at 50% 42%,rgba(56,217,200,0.09),rgba(6,14,20,0.94));',
  });

  if (layout.mode === 'rings') {
    svg.append(
      svgEl('circle', { cx: width / 2, cy: height / 2, r: 78, fill: 'none', stroke: 'rgba(56,217,200,0.28)', 'stroke-dasharray': '4 4' }),
      svgEl('circle', { cx: width / 2, cy: height / 2, r: 134, fill: 'none', stroke: 'rgba(240,184,87,0.34)', 'stroke-dasharray': '4 4' }),
    );
  }

  for (const edge of layout.edges) {
    const mx = ((edge.from.x + edge.to.x) / 2).toFixed(1);
    const d = `M ${edge.from.x.toFixed(1)} ${edge.from.y.toFixed(1)} C ${mx} ${edge.from.y.toFixed(1)}, ${mx} ${edge.to.y.toFixed(1)}, ${edge.to.x.toFixed(1)} ${edge.to.y.toFixed(1)}`;
    svg.append(
      svgEl('path', {
        d,
        fill: 'none',
        stroke: edge.broken ? 'rgba(224,92,114,0.68)' : 'rgba(56,217,200,0.42)',
        'stroke-width': edge.broken ? '1.8' : '1.3',
        'stroke-dasharray': edge.broken ? '5 4' : 'none',
      }),
    );
  }

  for (const node of layout.nodes) {
    const g = svgEl('g', {
      tabindex: node.isHub ? '-1' : '0',
      role: node.isHub ? 'presentation' : 'button',
      'aria-label': `${node.id} · ${node.status}`,
      style: node.isHub ? '' : 'cursor:pointer;',
    });
    const fill = node.isHub ? '#f0b857' : node.isHeld ? '#e05c72' : '#38d9c8';
    if (node.isHeld || node.isHub) {
      g.append(
        svgEl('circle', {
          cx: node.x.toFixed(1),
          cy: node.y.toFixed(1),
          r: node.r + 6,
          fill: 'none',
          stroke: node.isHub ? 'rgba(240,184,87,0.45)' : 'rgba(224,92,114,0.52)',
          'stroke-width': '1',
          'stroke-dasharray': '3 3',
        }),
      );
    }
    g.append(
      svgEl('circle', {
        cx: node.x.toFixed(1),
        cy: node.y.toFixed(1),
        r: node.r,
        fill,
        stroke: node.isHeld ? '#f0ce98' : 'rgba(237,246,252,0.45)',
        'stroke-width': '1.4',
      }),
      svgEl('text', {
        x: node.x.toFixed(1),
        y: (node.y + node.r + 13).toFixed(1),
        'text-anchor': 'middle',
        fill: '#edf6fc',
        'font-size': node.isHub ? '11' : '10',
        'font-family': 'Manrope, system-ui, sans-serif',
      }, node.id.slice(0, 18)),
    );
    if (!node.isHub && typeof onSelect === 'function') {
      g.addEventListener('click', () => onSelect(node));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(node);
        }
      });
    }
    svg.append(g);
  }

  if (!layout.nodes.length) {
    svg.append(
      svgEl('text', {
        x: width / 2,
        y: height / 2,
        'text-anchor': 'middle',
        fill: '#9eb6c7',
        'font-size': '13',
      }, heldOnly ? 'No held agents in this snapshot.' : 'No verified agent records loaded.'),
    );
  }

  host.append(svg);
}
