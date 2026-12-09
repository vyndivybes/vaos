import {mountV3PlyThread} from './v3-ply-thread-ui.mjs';
/**
 * VAOS 3.0 — Spatial AI Business & Industrial OS (/v3)
 * Commissioning candidate; operational claims require qualified evidence:
 * - Mandatory from/to dates on /api/enterprise-bi
 * - Zero hardcoded financial claims; honest OBSERVED / SCENARIO / HOLD badges
 * - Draft handoff to the canonical governed JARVIS workspace
 * - Canonical 16 Digital Employees + JARVIS
 * - Validated response-body hydration for Knowledge, Academy, Market, and Workforce
 * - Separated Business Approvals vs. Simulation Scenario Approvals
 * - Approved 300 saleable bicycles/month design benchmark
 */

import {V3_FACTORY_WAYPOINTS,projectV3FactoryScenario} from './v3-spatial-evidence.mjs';
import {COMMAND_FACILITIES} from './factory-command-v5-facilities.mjs';
import {mountV3ExecutiveScenario} from './v3-executive-scenario-ui.mjs';

import { saveV3JarvisDraft } from './v3-jarvis-handoff.mjs';
import { summarizeV3EnterpriseBi, summarizeV3AgentExchange, summarizeV3Academy } from './v3-evidence.mjs';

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

// 1. Source-linked scenario calculation; unknown inputs and output stay unknown.
const scenarioMoney=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
function renderExecutiveResult(result=null){
 const summary=$('v3-executive-summary'),svg=$('v3-forecast-svg'),review=$('v3-capex-review');
 const last=result?.months?.at(-1);
 if(summary)summary.textContent=last?result.months.length+' months · '+result.simulationRuns+' DES runs · local scenario':'No scenario calculated.';
 if($('v3-kpi-mar'))$('v3-kpi-mar').textContent=last?scenarioMoney.format(last.cashDelta):'Not run';
 if($('v3-val-cap-mirror'))$('v3-val-cap-mirror').textContent=last?last.variant.sold+' / '+last.demand+' units (last month)':'Not run';
 if(review)review.textContent=last?'Local review · Unit B initial cost '+scenarioMoney.format(result.economics.unitBCapexInr)+' · final cash difference '+scenarioMoney.format(last.cashDelta)+' · not submitted or approved.':'No calculated scenario. Any investment remains unapproved.';
 if(!svg)return;
 svg.replaceChildren();
 if(!last){svg.append(sEl('text',{x:350,y:100,'text-anchor':'middle',fill:'#94a3b8','font-size':14},'Run a scenario to calculate cash paths'));return}
 const values=result.months.flatMap(m=>[m.baseline.closingCash,m.variant.closingCash]);
 const lo=Math.min(0,...values),hi=Math.max(0,...values),span=hi-lo||1;
 const px=i=>48+i*600/Math.max(1,result.months.length-1),py=v=>160-(v-lo)*126/span;
 svg.append(sEl('line',{x1:48,y1:py(0),x2:648,y2:py(0),stroke:'#94a3b8','stroke-dasharray':'4 4'}));
 for(const [key,color] of [['baseline','#38bdf8'],['variant','#4ade80']]){
  const d=result.months.map((m,i)=>(i?'L':'M')+px(i)+' '+py(m[key].closingCash)).join(' ');
  svg.append(sEl('path',{d,fill:'none',stroke:color,'stroke-width':3}));
  if(result.months.length===1)svg.append(sEl('circle',{cx:px(0),cy:py(last[key].closingCash),r:4,fill:color}));
 }
 svg.append(sEl('text',{x:48,y:15,fill:'#38bdf8','font-size':12},'Baseline'),sEl('text',{x:150,y:15,fill:'#4ade80','font-size':12},'Unit B + prepreg change'),sEl('text',{x:48,y:188,fill:'#94a3b8','font-size':11},result.months[0].month),sEl('text',{x:648,y:188,'text-anchor':'end',fill:'#94a3b8','font-size':11},last.month),sEl('text',{x:42,y:34,'text-anchor':'end',fill:'#94a3b8','font-size':9},(hi/100000).toFixed(1)+'L'),sEl('text',{x:42,y:160,'text-anchor':'end',fill:'#94a3b8','font-size':9},(lo/100000).toFixed(1)+'L'));
}
const executiveScenario=mountV3ExecutiveScenario({dialog:$('v3-executive-dialog'),form:$('v3-executive-form'),status:$('v3-executive-status'),output:$('v3-executive-output'),onResult:renderExecutiveResult,onInvalidate:()=>renderExecutiveResult()});
renderExecutiveResult();
for(const id of ['v3-open-scenario','v3-run-whatif','v3-sim-approve-btn'])$(id)?.addEventListener('click',()=>executiveScenario?.open());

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
document.querySelectorAll('[data-part]').forEach(b=>b.addEventListener('click',()=>{
 activePart=b.dataset.part;drawTwin();
 const labels={frame:'Main frame',fork:'Carbon fork',rear:'Rear stay',full:'Full bicycle'};
 const note=$('v3-bike-spec');if(note)note.textContent='Selected: '+(labels[activePart]??'Component')+' · schematic only; engineering mass and release unverified';
 for(const node of document.querySelectorAll('[data-part]')){const on=node.dataset.part===activePart;node.classList.toggle('is-selected',on);node.setAttribute('aria-pressed',String(on))}
 const zone=b.dataset.equipmentZone;if(zone)selectSpatialZone(zone);
}));
drawTwin();

const host3d=$('v3-3d-host');
let spatialScene=null;
let pendingZone='overview',pendingMode='flow';
function selectSpatialZone(zone){
 if(zone!=='overview'&&!COMMAND_FACILITIES.some(r=>r.id===zone))return;
 pendingZone=zone;
 if(spatialScene){if(zone==='overview')spatialScene.reset();else spatialScene.select(zone);}
 const fallback=$('v3-scene-fallback');
 for(const node of fallback?.querySelectorAll('[data-room]')??[])node.classList.toggle('is-selected',node.dataset.room===zone);
}
function applySpatialMode(mode){
 if(!['flow','blueprint','ehs'].includes(mode))return;
 pendingMode=mode;
 spatialScene?.setOverlayMode(mode);
 if(mode==='blueprint')spatialScene?.showPlan();
 else selectSpatialZone(pendingZone);
 for(const btn of document.querySelectorAll('.twin-mode-btn')) {
  const active=btn.dataset.mode===mode;btn.classList.toggle('is-active',active);btn.setAttribute('aria-pressed',String(active));
 }
}
if(host3d){
 const fb=$('v3-scene-fallback'),diag=$('v3-scene-diagnostic'),focus=$('v3-scene-focus');
 if(fb&&diag&&focus){
  const reducedMotion=Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  fb.classList.add('ft-screen-fallback');
  for(const room of COMMAND_FACILITIES){
   const g=sEl('g',{'data-room':room.id});
   g.append(sEl('rect',{x:room.x-room.w/2,y:room.z-room.d/2,width:room.w,height:room.d,rx:.25}));
   g.append(sEl('text',{x:room.x,y:room.z,'text-anchor':'middle'},room.label??room.name));
   fb.append(g);
  }
  import('./factory-command-v5-babylon.mjs').then(({mountCommandScene})=>mountCommandScene({
   host:host3d,fallback:fb,diagnostic:diag,focus,reducedMotion
  })).then(api=>{
   spatialScene=api;
   api.setLightingMode('night');
   selectSpatialZone(pendingZone);applySpatialMode(pendingMode);
   window.addEventListener('pagehide',()=>{spatialScene?.dispose();spatialScene=null},{once:true});
  }).catch(()=>{
   diag.textContent='WebGL unavailable · canonical concept floor plan shown';
   diag.dataset.render='FALLBACK';fb.classList.add('ft-screen-fallback');
  });
 }
}
document.querySelectorAll('[data-focus-zone]').forEach(btn=>btn.addEventListener('click',()=>{
 const zone=V3_FACTORY_WAYPOINTS[btn.dataset.focusZone];if(zone)selectSpatialZone(zone);
}));
document.querySelectorAll('.twin-mode-btn').forEach(btn=>btn.addEventListener('click',()=>applySpatialMode(btn.dataset.mode)));
const scenarioHost=$('v3-scenario-evidence');
if(scenarioHost){
 const evidence=projectV3FactoryScenario();
 scenarioHost.replaceChildren();
 const heading=document.createElement('p');heading.textContent='Committed DES scenario · 200 replications per case · target '+evidence.target+' saleable bicycles/month';scenarioHost.append(heading);
 for(const row of evidence.rows){
  const label=document.createElement('p');label.textContent=row.label+' · P10 / P50 / P90: '+row.low+' / '+row.median+' / '+row.high+' · '+row.hits+'/'+row.runs+' meeting target';
  const meter=document.createElement('meter');meter.min=0;meter.max=Math.max(330,row.high);meter.value=row.median;meter.setAttribute('aria-label',row.label+' median modeled saleable output');
  scenarioHost.append(label,meter);
 }
 const note=document.createElement('p');note.textContent='Simulation only. Physical output, station utilization and OEE remain unverified.';scenarioHost.append(note);
}

// 4. Quick navigation or a founder-only unsent draft for the canonical composer.
let v3FounderAuthenticated = false;
const QUICK_JUMPS = { '/command': 'command', '/agents': 'agents', '/twin': 'twin', '/bi': 'finance', '/finance': 'finance', '/academy': 'knowledge', '/knowledge': 'knowledge', '/market': 'market', '/spark': 'gov', '/gov': 'gov' };
$('v3-omni-input')?.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  const text = e.currentTarget.value.trim();
  if (!text) return;
  const replyEl = $('v3-omni-reply');
  const cmd = text.toLowerCase();
  if (QUICK_JUMPS[cmd]) {
    switchView(QUICK_JUMPS[cmd]);
    e.currentTarget.value = '';
    if (replyEl) replyEl.textContent = 'Jumped → ' + QUICK_JUMPS[cmd].toUpperCase();
    return;
  }
  if (!v3FounderAuthenticated) {
    if (replyEl) replyEl.textContent = 'Founder sign-in required. Open the authenticated workspace.';
    return;

  }
  let saved = false;
  try { saved = saveV3JarvisDraft(window.sessionStorage, text); } catch {}
  if (!saved) {
    if (replyEl) replyEl.textContent = 'Draft not transferred. Enter 5–300 characters or use the workspace directly.';
    return;
  }
  if (replyEl) replyEl.textContent = 'Opening governed JARVIS. Review and press Send; no question has been sent.';
  window.location.assign('/workspace');
});

$('v3-sim-approve-btn')?.addEventListener('click', (e) => {
  e.currentTarget.textContent = 'Preview noted (this page only; not saved or approved)';
  e.currentTarget.disabled = true;

});

// 5. Validated Response-Body Hydration (Never HTTP 200 Alone)
async function fetchValidatedJson(url) {
  try {
    const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) return { ok: false, status: res.status, data: null };
    const data = await res.json().catch(() => null);
    return { ok: Boolean(data && typeof data === 'object' && !Array.isArray(data)), status: res.status, data };
  } catch { return { ok: false, status: 0, data: null }; }
}

if (typeof window !== 'undefined' && typeof fetch === 'function') {
  (async () => {
    const stamp = new Date().toLocaleTimeString();
    const sess = await fetchValidatedJson('/api/session');
    const authed = Boolean(sess.ok && (sess.data?.authenticated || sess.data?.data?.authenticated));
    const email = sess.data?.email ?? sess.data?.data?.email;
    v3FounderAuthenticated = authed && typeof email === 'string' && email.toLowerCase() === 'shyamsundhar1982@gmail.com';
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

    // Signed departmental aggregates; no revenue field is defined by this contract.
    const biUrl = buildEnterpriseBiUrl();
    const query = new URLSearchParams(biUrl.split('?')[1]);
    const period = {from:query.get('from'),to:query.get('to')};
    const bi = await fetchValidatedJson(biUrl);
    const summary = bi.ok ? summarizeV3EnterpriseBi(bi.data,period,CANONICAL_DIGITAL_EMPLOYEES) : null;
    if ($('v3-kpi-rev')) $('v3-kpi-rev').textContent = summary ? summary.observed + '/16' : 'Not observed';
    if ($('v3-rev-badge')) {
      $('v3-rev-badge').textContent = summary?.observed===16 ? 'OBSERVED' : 'HOLD / PARTIAL';
      $('v3-rev-badge').className = 'v3-badge ' + (summary?.observed===16 ? 'v3-badge-ok' : 'v3-badge-hold');
    }
    if ($('v3-rev-sub')) $('v3-rev-sub').textContent = summary ? 'Responding primary source ledgers' : 'Authoritative response unavailable';
    if ($('v3-rev-detail')) $('v3-rev-detail').textContent = summary ? summary.unavailable + ' sources unavailable or uncommissioned. Not revenue, profit or AI execution.' : 'No financial actuals inferred.';
    if ($('v3-bi-status')) $('v3-bi-status').textContent = summary ? 'Source period ' + period.from + ' to ' + period.to : 'HOLD · BI source contract unavailable (HTTP ' + bi.status + ')';
    if ($('v3-bi-body')) $('v3-bi-body').textContent = summary ? summary.observed + '/16 observed primary ledgers. ' +
      (summary.planActual ? summary.planActual.month + ' approved demand: ' + summary.planActual.planUnits + ' units; closed sales: ' + summary.planActual.closedSalesUnits + ' units; variance: ' + summary.planActual.varianceUnits + '.' : 'Comparable approved demand and closed sales unavailable.') +
      ' No revenue or forecast inferred.' : 'No authoritative source projection. Open Enterprise BI for detailed evidence.';

    executiveScenario?.setSource(v3FounderAuthenticated?summary:null);

    const planHost=$('v3-approved-plan');
    const planBadge=$('v3-plan-badge');
    if(planBadge){
      planBadge.textContent=summary?.plan?'APPROVED REV '+summary.planRevision:'HOLD';
      planBadge.className='v3-badge '+(summary?.plan?'v3-badge-ok':'v3-badge-hold');
    }
    if(planHost){
      planHost.replaceChildren();
      const note=document.createElement('p');
      note.textContent=summary?.plan?'Approved demand revision '+summary.planRevision+' · source observed '+summary.observedAt+'. Closed sales are not physical factory output; unknown is not zero.':'HOLD · approved 36-month plan unavailable or stale.';
      planHost.append(note);
      if(summary?.plan){
        const table=document.createElement('table');
        table.className='v3-approved-plan-table';
        const head=document.createElement('thead'),header=document.createElement('tr');
        for(const name of ['Month','Approved demand','Closed sales','Variance']){
          const th=document.createElement('th');th.scope='col';th.textContent=name;header.append(th);
        }
        head.append(header);table.append(head);
        const body=document.createElement('tbody');
        for(const row of summary.plan){
          const tr=document.createElement('tr');
          for(const value of [row.month,row.planUnits,row.closedSalesUnits,row.closedSalesUnits===null?null:row.closedSalesUnits-row.planUnits]){
            const td=document.createElement('td');td.textContent=value===null?'—':String(value);tr.append(td);
          }
          body.append(tr);
        }
        table.append(body);planHost.append(table);
      }
    }
    if ($('v3-conn-vyndi')) $('v3-conn-vyndi').textContent = summary ? 'VYNDI OS BI · ' + summary.observed + '/16 primary ledgers observed' : 'VYNDI OS BI Bridge · HOLD';

    // The default endpoint returns the daily archive, not live agent execution.
    const ag = await fetchValidatedJson('/api/agent-exchange');
    const exchange = ag.ok ? summarizeV3AgentExchange(ag.data,CANONICAL_DIGITAL_EMPLOYEES) : null;
    if (exchange) {
      const byId = new Map(exchange.agents.map(item=>[item.id.toUpperCase(),item]));
      fleetNodes = fleetNodes.map(node=>{
        const item=byId.get(node.id);
        return item ? {...node,status:item.status,receipt:item.receipt} : node;
      });
      drawAgents();
      if ($('v3-agent-status')) $('v3-agent-status').textContent = exchange.kind + ' observation · ' + exchange.observed + '/16 sources observed · generated ' + (exchange.generatedAt||'time unavailable') + ' · not agent execution';
    } else if ($('v3-agent-status')) {
      $('v3-agent-status').textContent = 'HOLD · workforce evidence invalid or unavailable (HTTP ' + ag.status + ')';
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
    // Endpoint availability is not independent integration qualification.
    const received = result => result.ok ? 'RESPONSE RECEIVED · qualification not verified' : 'HOLD (HTTP ' + result.status + ')';
    if ($('v3-conn-mem')) $('v3-conn-mem').textContent = 'R2 / Supabase memory · ' + received(mem);
    if ($('v3-conn-gws')) $('v3-conn-gws').textContent = 'Google Workspace: ' + received(gws) + ' · Slack: ' + received(slack);
    if ($('v3-knw-status')) $('v3-knw-status').textContent = received(knw);
    if ($('v3-conn-knw')) $('v3-conn-knw').textContent = 'Neural Knowledge · ' + received(knw);
    const academy = acad.ok ? summarizeV3Academy(acad.data) : null;
    if ($('v3-acad-status')) $('v3-acad-status').textContent = academy ? 'Recorded telemetry · last cycle ' + (academy.lastRunAt || 'not recorded') : 'HOLD · telemetry invalid or unavailable (HTTP ' + acad.status + ')';
    if ($('v3-acad-body')) $('v3-acad-body').textContent = academy ?
      academy.cycles + ' recorded cycles · ' + academy.generated + ' generated / ' + academy.accepted + ' accepted samples · ' +
      academy.trainCount + ' train / ' + academy.holdoutCount + ' holdout cases · ' + academy.exams + ' recorded Jarvis exams · ' +
      academy.remediation + ' remediations · competency ' + academy.competency + ' / authority ' + academy.authority + '. ' +
      (academy.learningStatus==='NO_LEARNING_EVIDENCE' ? 'No examination or remediation evidence; scheduler cycles do not prove learning.' : 'Evaluation/remediation recorded; independent improvement not established.')
      : 'No Academy telemetry verified.';
    if ($('v3-conn-acad')) $('v3-conn-acad').textContent = academy ? 'Academy · ' + academy.learningStatus : 'Academy · HOLD';
    if ($('v3-mkt-status')) $('v3-mkt-status').textContent = received(mkt);
    if ($('v3-wf-status')) $('v3-wf-status').textContent = received(wf);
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


// Source-bound thread workbench; no canned cure, void or margin claims.
mountV3PlyThread({host:$('v3-ply-thread'),allowed:()=>v3FounderAuthenticated});
$('v3-open-modal')?.addEventListener('click',()=>{selectSpatialZone('curing');switchView('command')});
$('v3-open-scenario')?.addEventListener('click', () => {
  const card = $('v3-gen-card');
  const body = $('v3-gen-body');
  if (card && body) {
    body.textContent = 'Illustrative scenario controls only. No AI analysis, simulation run, or governance submission has occurred.';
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

// Local illustrative slider preview — not an ERP/DES execution.
$('v3-run-whatif')?.addEventListener('click', () => {
  if ($('v3-sl-cap')) $('v3-sl-cap').value = '460';
  if ($('v3-sl-mar')) $('v3-sl-mar').value = '37';
  drawForecast();
  const body = $('v3-gen-body');
  if (body) {
    body.textContent = 'Illustrative slider values: 460 units/month and 37% margin. Not a qualified DES result, forecast, business approval, or governance submission.';
  }
});

const machineModal = $('v3-machine-modal');
$('v3-open-modal')?.addEventListener('click', () => machineModal?.showModal?.());
$('v3-close-modal')?.addEventListener('click', () => machineModal?.close?.());
$('v3-modal-time')?.addEventListener('input', (e) => {
  const hr = Number(e.currentTarget.value);
  if ($('v3-modal-time-val')) $('v3-modal-time-val').textContent = hr === 12 ? '12:00 PM' : hr > 12 ? `0${hr - 12}:00 PM` : `${String(hr).padStart(2, '0')}:00 AM`;
});

}
