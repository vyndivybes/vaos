import { buildIntegratedFactorySnapshot } from './lib/factory-twin-ops-view.mjs';
import { mountCommandScene } from './factory-command-v5-babylon.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function groupWorkbenchAssets(zones, machines, query = '') {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return zones.map(zone => ({
    id: zone.id,
    machines: machines.filter(machine => machine.zoneId === zone.id
      && terms.every(term => `${zone.id} ${machine.id} ${machine.name} ${machine.assetId} ${machine.stage ?? ''}`.toLowerCase().includes(term))),
  })).filter(group => group.machines.length);
}

function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  }
  return n;
}

function fmtSimTime(minute) {
  const m = Math.max(0, Math.floor(minute));
  const day = Math.floor(m / 1440) + 1;
  const rem = m % 1440;
  const hh = String(Math.floor(rem / 60)).padStart(2, '0');
  const mm = String(rem % 60).padStart(2, '0');
  return `Day ${day} · ${hh}:${mm}`;
}

export function mountIntegratedOpsPanel(host, { onSelectWorkcell } = {}) {
  if (!host) return () => {};
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const state = {
    starts: 316,
    staff: 16,
    simMinute: 600,
    playing: false,
    selectedMachineId: 'AUTOCLAVE-1',
    trackedKitId: 'KIT-001',
    zoom: 1,
    planTarget: null,
    layers: { equipment: true, flow: true, utilities: false, safety: true },
  };
  let timer = null;
  let kitOptionsScenario = null;

  host.innerHTML = `
    <section class="ops-v2-panel" aria-labelledby="command-integrated-ops-title">
    <link rel="stylesheet" href="/factory-command-v5-ops.css">
    <div class="ops-v2-head">
      <div>
        <p class="ops-v2-kicker">INTEGRATED OPERATIONS FLOOR · 44 × 28 m CONCEPTUAL LAYOUT</p>
        <h2 id="command-integrated-ops-title">Factory Operations Control Room</h2>
      </div>
      <div class="ops-v2-status-badges" id="ops-v2-badges"></div>
    </div>

    <div class="ops-v2-toolbar" role="region" aria-label="Scenario, playback, and floor layers">
      <div class="ops-v2-group" role="group" aria-label="Staffing and capacity scenario">
        <span class="ops-v2-label">Scenario</span>
        <button type="button" class="ops-v2-btn" data-scenario="316-16" aria-pressed="true">316 / 16 op</button>
        <button type="button" class="ops-v2-btn" data-scenario="316-15" aria-pressed="false">316 / 15 op</button>
        <button type="button" class="ops-v2-btn" data-scenario="316-14" aria-pressed="false">316 / 14 op</button>
        <button type="button" class="ops-v2-btn" data-scenario="330-16" aria-pressed="false">330 / 16 op</button>
      </div>
      <div class="ops-v2-group" role="group" aria-label="Simulation clock controls">
        <button type="button" id="ops-v2-play" class="ops-v2-btn" aria-pressed="false">Play</button>
        <button type="button" id="ops-v2-reset" class="ops-v2-btn">Reset</button>
        <label class="ops-v2-scrub-label">
          <span id="ops-v2-clock">Day 1 · 10:00</span>
          <input id="ops-v2-scrubber" type="range" min="480" max="31680" step="15" value="600" aria-label="Simulation time scrubber">
        </label>
      </div>
      <div class="ops-v2-group" role="group" aria-label="Kit trace and floor layers">
        <label class="ops-v2-select-label">Trace kit
          <select id="ops-v2-kit">
            ${Array.from({ length: state.starts }, (_, i) => {
              const id = `KIT-${String(i + 1).padStart(3, '0')}`;
              return `<option value="${id}">${id}</option>`;
            }).join('')}
          </select>
        </label>
        <button type="button" class="ops-v2-btn" data-layer="equipment" aria-pressed="true">Equipment (41)</button>
        <button type="button" class="ops-v2-btn" data-layer="flow" aria-pressed="true">Flow &amp; WIP</button>
        <button type="button" class="ops-v2-btn" data-layer="utilities" aria-pressed="false">Utilities</button>
        <button type="button" class="ops-v2-btn" data-layer="safety" aria-pressed="true">Safety</button>
        <button type="button" id="ops-v2-fit" class="ops-v2-btn">Fit 44×28m</button>
        <button type="button" id="ops-v2-zoom-in" class="ops-v2-btn" aria-label="Zoom in floor plan">+</button>
        <button type="button" id="ops-v2-zoom-out" class="ops-v2-btn" aria-label="Zoom out floor plan">−</button>
      </div>
    </div>

    <div class="ops-v2-kpis" id="ops-v2-kpis" aria-label="Modeled scenario KPIs"></div>

    <div class="ops-v2-grid">
      <nav class="ops-v2-hierarchy" aria-label="Factory asset hierarchy">
        <h3>Factory assets</h3>
        <label for="ops-v2-search">Search by asset, zone or process</label>
        <input id="ops-v2-search" type="search" placeholder="e.g. autoclave">
        <p id="ops-v2-results" class="ops-v2-note" role="status"></p>
        <div id="ops-v2-asset-list"></div>
      </nav>
      <div class="ops-v2-floor-card">
        <div class="ops-v2-floor-head">
          <strong>Spatial view · conceptual 44 × 28 m hall</strong>
          <button type="button" id="ops-v2-locate" class="ops-v2-btn">Locate selected asset on plan</button>
          <span id="ops-v2-kit-status"></span>
        </div>
        <div class="ops-v2-3d-wrap">
          <div id="ops-v2-3d-host" class="ops-v2-3d-host" aria-label="3D factory model with reference geometry"></div>
          <p id="ops-v2-camera-focus" class="ops-v2-note"></p>
          <p id="ops-v2-3d-fallback" class="ops-v2-note">Loading 3D Babylon factory machinery…</p>
          <p id="ops-v2-3d-diag" class="ops-v2-note"></p>
        </div>
        <div class="ops-v2-svg-wrap">
          <svg id="ops-v2-svg" class="ops-v2-svg" viewBox="-23 -15 46 30" role="group" aria-label="Interactive conceptual factory floor plan"></svg>
        </div>
        <div class="ops-v2-legend" aria-label="Floor plan legend">
          <span><i style="background:#34d399"></i> Simulated running</span>
          <span><i style="background:#38bdf8"></i> Simulated idle</span>
          <span><i style="background:#f59e0b"></i> Bottleneck stage</span>
          <span><i style="background:#f43f5e"></i> Tracked kit (modeled)</span>
          <span><i style="background:#94a3b8"></i> Support / envelope</span>
        </div>
      </div>

      <aside class="ops-v2-inspector" id="ops-v2-inspector" aria-label="Selected machine detail and V28 engineering drill-down"></aside>
    </div>

    <div class="ops-v2-bottom-grid">
      <section class="ops-v2-card" aria-labelledby="ops-v2-bench-title">
        <h3 id="ops-v2-bench-title">VAOS DES vs. Independent OFacT Benchmark (Modeled Scenarios)</h3>
        <p class="ops-v2-note">Modeled 22-working-day horizon (1 shift × 9 h, 48 h out-time limit). Not measured plant production.</p>
        <div class="ops-v2-table-wrap"><table class="ops-v2-table" id="ops-v2-bench-table"></table></div>
      </section>
      <section class="ops-v2-card" aria-labelledby="ops-v2-energy-title">
        <h3 id="ops-v2-energy-title">Modeled Energy &amp; Utility Demand + Telemetry Provenance</h3>
        <div id="ops-v2-energy-body"></div>
      </section>
    </div>
    </section>
  `;

  const svg = host.querySelector('#ops-v2-svg');
  const host3d = host.querySelector('#ops-v2-3d-host');
  const fallback3d = host.querySelector('#ops-v2-3d-fallback');
  const diag3d = host.querySelector('#ops-v2-3d-diag');
  const search = host.querySelector('#ops-v2-search');
  const assetList = host.querySelector('#ops-v2-asset-list');
  const resultStatus = host.querySelector('#ops-v2-results');
  let scene3d = null;
  let disposed = false;
  let snapshot;
  const assetButtons = new Map();
  const openZones = new Set();

  function selectMachine(id, fromScene = false) {
    const machine = snapshot?.machines.find(item => item.id === id);
    if (!machine || (fromScene && state.selectedMachineId === id)) return;
    state.selectedMachineId = id;
    if (state.planTarget) state.planTarget = machine;
    render();
    const selectedAsset = assetButtons.get(id);
    if (selectedAsset) selectedAsset.closest('details').open = true;
    if (!fromScene) syncSceneSelection();
    onSelectWorkcell?.(snapshot.selectedMachine);
  }

  function syncSceneSelection() {
    const machine = snapshot?.selectedMachine;
    if (machine && !disposed) scene3d?.select?.(machine.zoneId, { equipmentId: machine.id, departmentName: machine.name });
  }

  function renderHierarchy() {
    for (const group of assetList.querySelectorAll('details')) {
      if (!search.dataset.filtered) {
        if (group.open) openZones.add(group.dataset.zone);
        else openZones.delete(group.dataset.zone);
      }
    }
    const filtered = Boolean(search.value.trim());
    search.dataset.filtered = filtered ? 'true' : '';
    const groups = groupWorkbenchAssets(snapshot.zones, snapshot.machines, search.value);
    assetButtons.clear();
    assetList.replaceChildren(...groups.map(group => {
      const section = document.createElement('details');
      section.dataset.zone = group.id;
      section.open = filtered || openZones.has(group.id)
        || group.id === snapshot.selectedMachine.zoneId;
      const heading = document.createElement('summary');
      heading.textContent = `${group.id} · ${group.machines.length}`;
      const list = document.createElement('ul');
      for (const machine of group.machines) {
        const row = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `${machine.id} · ${machine.name}`;
        button.setAttribute('aria-controls', 'ops-v2-inspector');
        button.setAttribute('aria-pressed', String(machine.id === state.selectedMachineId));
        button.addEventListener('click', () => selectMachine(machine.id));
        assetButtons.set(machine.id, button);
        row.append(button);
        list.append(row);
      }
      section.append(heading, list);
      return section;
    }));
    const count = assetButtons.size;
    resultStatus.textContent = count ? `${count} assets in ${groups.length} zones` : 'No assets match your search.';
  }
  if (host3d) {
    mountCommandScene({
      host: host3d,
      fallback: fallback3d,
      diagnostic: diag3d,
      focus: host.querySelector('#ops-v2-camera-focus'),
      reducedMotion,
      enableXR: false,
      onInspect: (_id, hit) => selectMachine(hit?.equipmentId, true),
      onControlInspect: (_id, hit) => selectMachine(hit?.equipmentId, true),
    }).then((s) => {
      if (disposed) { s?.dispose?.(); return; }
      scene3d = s;
      syncSceneSelection();
    }).catch((err) => {
      if (disposed) return;
      host3d.hidden = true;
      if (fallback3d) {
        fallback3d.hidden = false;
        fallback3d.textContent = `3D unavailable (${err?.message || 'WebGL unavailable'}). Use the 2D floor plan below.`;
      }
    });
  }
  const kpisEl = host.querySelector('#ops-v2-kpis');
  const badgesEl = host.querySelector('#ops-v2-badges');
  const inspectorEl = host.querySelector('#ops-v2-inspector');
  const kitStatusEl = host.querySelector('#ops-v2-kit-status');
  const benchTable = host.querySelector('#ops-v2-bench-table');
  const energyBody = host.querySelector('#ops-v2-energy-body');
  const clockEl = host.querySelector('#ops-v2-clock');
  const scrubber = host.querySelector('#ops-v2-scrubber');
  const playBtn = host.querySelector('#ops-v2-play');

  function render() {
    const snap = snapshot = buildIntegratedFactorySnapshot({
      requestedGrossStarts: state.starts,
      shiftLaborHeadcount: state.staff,
      simMinute: state.simMinute,
      selectedMachineId: state.selectedMachineId,
      trackedKitId: state.trackedKitId,
    });
    for (const [id, button] of assetButtons) {
      button.setAttribute('aria-pressed', String(id === state.selectedMachineId));
    }

    const scenarioKey = `${state.starts}-${state.staff}`;
    if (kitOptionsScenario !== scenarioKey) {
      const kitSelect = host.querySelector('#ops-v2-kit');
      const availableKitIds = new Set(snap.scheduledKitIds);
      if (!availableKitIds.has(state.trackedKitId)) state.trackedKitId = snap.scheduledKitIds[0] || 'KIT-001';
      kitSelect.replaceChildren(...snap.scheduledKitIds.map(id => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = id;
        return option;
      }));
      kitSelect.value = state.trackedKitId;
      kitOptionsScenario = scenarioKey;
    }

    scrubber.max = String(snap.maxSimMinute);
    scrubber.value = String(snap.simMinute);
    clockEl.textContent = fmtSimTime(snap.simMinute);

    badgesEl.innerHTML = `
      <span class="ops-v2-pill is-sim">SIMULATED SCENARIO</span>
      <span class="ops-v2-pill is-offline">${snap.telemetry.label}</span>
    `;

    const prod = snap.scenario.production;
    const en = snap.scenario.energy;
    kpisEl.innerHTML = `
      <article class="ops-v2-kpi"><span>Modeled saleable / target</span><strong>${prod.projectedSaleableFrames} / ${prod.monthlySaleableTarget}</strong><small>${prod.scheduledGrossStarts} gross starts · ${state.staff} op (scenario)</small></article>
      <article class="ops-v2-kpi"><span>Active machines now</span><strong>${snap.scenario.activeOperationsCount} / ${snap.machines.length}</strong><small>${fmtSimTime(snap.simMinute)} · DES clock</small></article>
      <article class="ops-v2-kpi"><span>Modeled bottleneck</span><strong>${snap.scenario.bottleneckStage || '—'}</strong><small>${snap.scenario.bottleneckUtilizationPct ?? '—'}% modeled utilization</small></article>
      <article class="ops-v2-kpi"><span>Modeled electricity</span><strong>${Math.round(en.totalElectricalKwh).toLocaleString()} kWh</strong><small>Peak ${en.peakElectricalKw.toFixed(1)} kW · not metered</small></article>
      <article class="ops-v2-kpi"><span>OFacT independent check</span><strong>${snap.ofactComparison ? `${snap.ofactComparison.ofactSaleable} saleable` : '—'}</strong><small>${snap.ofactComparison ? `0 violations · peak ${snap.ofactComparison.ofactPeakStaff} op` : 'Offline benchmark'}</small></article>
    `;

    kitStatusEl.textContent = `${snap.kitTrace.kitId}: ${snap.kitTrace.status} (${snap.kitTrace.completedSteps}/${snap.kitTrace.totalScheduledSteps} stages)`;

    // Render 44x28m interactive SVG floor plan
    const vw = 46 / state.zoom;
    const vh = 30 / state.zoom;
    const planarViewBox = [
      (state.planTarget?.x ?? 0) - vw / 2,
      (state.planTarget?.z ?? 0) - vh / 2,
      vw,
      vh,
    ];
    svg.setAttribute('viewBox', planarViewBox.map(value => value.toFixed(2)).join(' '));
    const focusedMachineId = svg.contains(document.activeElement) ? document.activeElement.dataset.machineId : null;
    let focusedMachine;

    const nodes = [];
    // Hall slab
    nodes.push(svgEl('rect', { x: -22, y: -14, width: 44, height: 28, rx: 0.4, fill: '#071320', stroke: '#1e4259', 'stroke-width': 0.18 }));
    // Main cross-aisle hint
    nodes.push(svgEl('line', { x1: -22, y1: 0, x2: 22, y2: 0, stroke: '#123144', 'stroke-width': 0.12, 'stroke-dasharray': '0.5 0.5' }));

    // 17 canonical department zones
    for (const z of snap.zones) {
      const r = z.usableRect;
      const g = svgEl('g');
      g.append(svgEl('rect', {
        x: r.xMinM, y: r.zMinM, width: r.widthM, height: r.depthM, rx: 0.25,
        fill: z.wing === 'composite' ? 'rgba(16,185,129,0.07)' : 'rgba(56,189,248,0.07)',
        stroke: 'rgba(148,163,184,0.28)', 'stroke-width': 0.08,
      }));
      const lbl = svgEl('text', {
        x: r.xMinM + 0.3, y: r.zMinM + 0.85, fill: '#94a3b8', 'font-size': 0.65, 'font-family': 'system-ui, sans-serif',
      });
      lbl.textContent = z.id;
      g.append(lbl);
      nodes.push(g);
    }

    // Optional Utilities overlay
    if (state.layers.utilities) {
      nodes.push(svgEl('path', {
        d: 'M -20 0 H 20 M -12 -12 V 12 M 4 -12 V 12 M 14 -12 V 12',
        fill: 'none', stroke: '#eab308', 'stroke-width': 0.14, 'stroke-dasharray': '0.4 0.35', opacity: 0.75,
      }));
    }

    // Optional Flow & WIP paths
    if (state.layers.flow) {
      for (const path of snap.flowPaths) {
        const pts = (path.points || []).map(p => `${p[0]},${p[1]}`).join(' ');
        if (pts) {
          nodes.push(svgEl('polyline', {
            points: pts, fill: 'none', stroke: '#38bdf8', 'stroke-width': 0.12, 'stroke-dasharray': '0.35 0.25', opacity: 0.6,
          }));
        }
      }
    }

    // 41 Canonical Machines
    if (state.layers.equipment) {
      for (const [index, m] of snap.machines.entries()) {
        const [w, , d] = m.size;
        const isSel = m.id === snap.selectedMachine.id;
        const fill = m.state === 'SIMULATED_RUNNING' ? '#34d399'
          : (m.isBottleneck ? '#f59e0b' : (m.state === 'SIMULATED_IDLE' ? '#38bdf8' : '#64748b'));

        const g = svgEl('g', {
          transform: `translate(${m.x} ${m.z}) rotate(${m.headingDeg})`,
          class: `ops-v2-machine${isSel ? ' is-selected' : ''}`,
          'data-machine-id': m.id,
          tabindex: (focusedMachineId ? focusedMachineId === m.id : isSel) ? '0' : '-1',
          role: 'button',
          'aria-label': `${m.id} (${m.name}) · ${m.state}`,
          'aria-pressed': String(isSel),
        });
        if (m.id === focusedMachineId) focusedMachine = g;
        if (state.layers.safety) {
          g.append(svgEl('rect', {
            x: -(w / 2 + 0.22), y: -(d / 2 + 0.22), width: w + 0.44, height: d + 0.44, rx: 0.12,
            fill: 'none', stroke: '#f59e0b', 'stroke-width': 0.05, 'stroke-dasharray': '0.18 0.14', opacity: 0.55,
          }));
        }
        g.append(svgEl('rect', {
          x: -w / 2, y: -d / 2, width: w, height: d, rx: 0.1,
          fill, 'fill-opacity': isSel ? 0.92 : 0.65,
          stroke: isSel ? '#ffffff' : '#0b1929', 'stroke-width': isSel ? 0.16 : 0.07,
        }));
        const title = svgEl('title');
        title.textContent = `${m.id} · ${m.name} (${m.state})`;
        g.append(title);
        const selectThis = () => selectMachine(m.id);
        g.addEventListener('click', selectThis);
        g.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectThis();
          }
          const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
          if (!step) return;
          e.preventDefault();
          const next = snap.machines[(index + step + snap.machines.length) % snap.machines.length];
          const target = svg.querySelector(`[data-machine-id="${next.id}"]`);
          g.setAttribute('tabindex', '-1');
          target?.setAttribute('tabindex', '0');
          target?.focus({ preventScroll: true });
        });
        nodes.push(g);
      }
    }

    // Tracked kit marker (ONLY when scheduled operations support its position)
    if (state.layers.flow && snap.kitTrace.position) {
      const kp = snap.kitTrace.position;
      const kg = svgEl('g');
      kg.append(svgEl('circle', { cx: kp.x, cy: kp.z, r: 0.55, fill: '#f43f5e', stroke: '#fff', 'stroke-width': 0.14 }));
      const kt = svgEl('text', { x: kp.x + 0.75, y: kp.z + 0.25, fill: '#fecdd3', 'font-size': 0.75, 'font-weight': '700', 'font-family': 'system-ui, sans-serif' });
      kt.textContent = snap.kitTrace.kitId;
      kg.append(kt);
      nodes.push(kg);
    }

    svg.replaceChildren(...nodes);
    focusedMachine?.focus({ preventScroll: true });

    // Machine Detail & V28 Engineering Drill-Down
    const sel = snap.selectedMachine;
    const engHtml = sel.engineeringEvidence.length
      ? sel.engineeringEvidence.map(ev => `
          <div class="ops-v2-ev-card">
            <strong>${ev.label}</strong>
            <p>${ev.frameSummary || ev.solids || ev.summary || ''}</p>
            ${ev.forkSummary ? `<p>${ev.forkSummary}</p>` : ''}
            <small>${ev.validationLevel || ev.status} · ${ev.receiptPath || ev.manifestPath || ev.scriptPath}</small>
          </div>`).join('')
      : `<p class="ops-v2-note">No direct V28 CAD/FEA mapping claimed for this support workcell.</p>`;

    inspectorEl.innerHTML = `
      <p class="ops-v2-kicker">SELECTED WORKCELL · ${sel.zoneId}</p>
      <h3>${sel.id}</h3>
      <p class="ops-v2-sub">${sel.name} · <code>${sel.assetId}</code></p>
      <dl class="ops-v2-dl">
        <div><dt>Simulated status</dt><dd>${sel.state}</dd></div>
        <div><dt>Geometry provenance</dt><dd>Conceptual placement · reference geometry · survey unverified</dd></div>
        <div><dt>Telemetry</dt><dd>${snap.telemetry.connectionState} (${snap.telemetry.freshness})</dd></div>
        <div><dt>Process stage</dt><dd>${sel.stage || 'Support / staging'}</dd></div>
        <div><dt>Upstream → Downstream</dt><dd>${sel.upstream.join(', ') || 'Entry'} → ${sel.downstream.join(', ') || 'Exit'}</dd></div>
        <div><dt>Modeled cycle / batch</dt><dd>${sel.modeledCycleMin ? `${sel.modeledCycleMin} min · batch ${sel.modeledBatchSize}` : 'N/A'}</dd></div>
        <div><dt>Stage queue / done</dt><dd>${sel.stageQueueKits} queued · ${sel.stageCompletedKits} done</dd></div>
        <div><dt>Active kit now</dt><dd>${sel.activeOp ? `${sel.activeOp.kitIds.join(', ')} (${Math.round(sel.activeOp.progress * 100)}%)` : 'Idle at this tick'}</dd></div>
        <div><dt>Layout coords (m)</dt><dd>X=${sel.x}, Z=${sel.z}, yaw=${sel.headingDeg}° (conceptual)</dd></div>
      </dl>
      <div class="ops-v2-eng-block">
        <h4>Referenced V28 engineering evidence</h4>
        <p class="ops-v2-note">Development evidence · physical qualification and release unverified.</p>
        ${engHtml}
        <div class="ops-v2-links">
          <a href="/product-twin.html">Open Product Twin 3D</a>
          <a href="/vaea-workbench/index.html" target="_blank" rel="noopener">Open VAEA Workbench</a>
        </div>
      </div>
    `;

    // OFacT vs VAOS benchmark table
    benchTable.innerHTML = `
      <thead><tr><th>Scenario</th><th>VAOS Saleable</th><th>OFacT Saleable</th><th>OFacT Peak Staff</th><th>Violations</th></tr></thead>
      <tbody>
        ${snap.ofactBenchmarkTable.map(row => `
          <tr class="${row.key === `${state.starts}-${state.staff}` ? 'is-active' : ''}">
            <td>${row.starts} starts / ${row.operators} op</td>
            <td>${row.vaosSaleable}</td>
            <td>${row.ofactSaleable}</td>
            <td>${row.ofactPeakStaff} / ${row.operators}</td>
            <td>${row.ofactViolations}</td>
          </tr>`).join('')}
      </tbody>
    `;

    energyBody.innerHTML = `
      <dl class="ops-v2-dl">
        <div><dt>Modeled total electricity</dt><dd>${en.totalElectricalKwh.toFixed(1)} kWh (22-day scenario)</dd></div>
        <div><dt>Modeled peak demand</dt><dd>${en.peakElectricalKw.toFixed(1)} kW (not metered)</dd></div>
        <div><dt>Energy intensity</dt><dd>${en.kwhPerSaleableFrame.toFixed(1)} kWh / saleable frame</dd></div>
        <div><dt>Gateway status</dt><dd>${snap.telemetry.label}</dd></div>
        <div><dt>Data source</dt><dd>${snap.telemetry.source}</dd></div>
        <div><dt>Plant observations</dt><dd>No authenticated feed connected</dd></div>
      </dl>
    `;
  }

  function stopClock() {
    if (timer) { clearInterval(timer); timer = null; }
    state.playing = false;
    playBtn.textContent = 'Play';
    playBtn.setAttribute('aria-pressed', 'false');
  }

  host.querySelectorAll('[data-scenario]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [s, op] = btn.dataset.scenario.split('-').map(Number);
      state.starts = s; state.staff = op;
      if (Number(state.trackedKitId.slice(4)) > s) state.trackedKitId = 'KIT-001';
      host.querySelectorAll('[data-scenario]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      render();
    });
  });

  host.querySelectorAll('[data-layer]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.layer;
      state.layers[k] = !state.layers[k];
      btn.setAttribute('aria-pressed', String(state.layers[k]));
      render();
    });
  });

  playBtn.addEventListener('click', () => {
    if (state.playing) { stopClock(); return; }
    state.playing = true;
    playBtn.textContent = 'Pause';
    playBtn.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => {
      state.simMinute += reducedMotion ? 120 : 30;
      if (state.simMinute > Number(scrubber.max)) state.simMinute = 480;
      render();
    }, reducedMotion ? 900 : 350);
  });

  host.querySelector('#ops-v2-reset').addEventListener('click', () => { stopClock(); state.simMinute = 480; render(); });
  scrubber.addEventListener('input', () => { state.simMinute = Number(scrubber.value); render(); });
  host.querySelector('#ops-v2-kit').addEventListener('change', e => { state.trackedKitId = e.target.value; render(); });
  host.querySelector('#ops-v2-fit').addEventListener('click', () => {
    state.zoom = 1;
    state.planTarget = null;
    scene3d?.reset?.();
    render();
  });
  host.querySelector('#ops-v2-locate').addEventListener('click', () => {
    state.planTarget = snapshot.selectedMachine;
    state.zoom = 2;
    state.layers.equipment = true;
    host.querySelector('[data-layer="equipment"]').setAttribute('aria-pressed', 'true');
    render();
    svg.scrollIntoView?.({ block: 'nearest' });
  });
  host.querySelector('#ops-v2-zoom-in').addEventListener('click', () => { state.zoom = Math.min(2.5, +(state.zoom * 1.25).toFixed(2)); render(); });
  host.querySelector('#ops-v2-zoom-out').addEventListener('click', () => { state.zoom = Math.max(0.75, +(state.zoom / 1.25).toFixed(2)); render(); });

  render();
  renderHierarchy();
  search.addEventListener('input', renderHierarchy);
  return () => {
    disposed = true;
    stopClock();
    search.removeEventListener('input', renderHierarchy);
    scene3d?.dispose?.();
  };
}
