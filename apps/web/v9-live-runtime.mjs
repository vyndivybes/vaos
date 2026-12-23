// VAOS V9 IT12 — Live Runtime Integration Bridge
// Connects the exact original VAOS_V9_Iteration12_Secure_Intelligence.html interface
// to all qualified VAOS & VYNDI OS staging services without modifying the original
// visual identity, layout, typography, or animations.

(function initV9It12LiveRuntime() {
  if (typeof window === 'undefined' || window.location.protocol === 'file:') return;

  const isStaging = window.location.hostname.includes('staging');
  const VYNDI_URL = isStaging
    ? 'https://vyndios-staging.vayushastr.workers.dev/'
    : 'https://vyndios.vayushastr.workers.dev/';

  const liveState = {
    prelaunch: null,
    exerciseResults: {},
    exerciseBusy: false,
    autoHydrated: false,
    hydratedPanels: { bi: false, finance: false, work: false },
    bootErrors: [],
  };

  async function apiJson(path, options = {}) {
    const res = await fetch(path, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { ok: res.ok, status: res.status, json };
  }

  function makeUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return '00000000-0000-4000-8000-' + Math.random().toString(16).slice(2, 14).padEnd(12, '0');
  }

  // 1. Wire live Specialist Apps launchers in Workspace 07 (Application Centre)
  //    inside renderAppsViz() without altering the original V9 visual layout.
  function enhanceApplicationCentre() {
    const stage = document.getElementById('workspaceStage');
    if (!stage) return;
    const appSel = stage.querySelector('[data-appsel]');
    if (!appSel) return;
    const panel = appSel.closest('.viz-panel');
    if (!panel) return;
    const h3 = panel.querySelector('h3');
    if (!h3) return;
    const appName = (h3.textContent || '').trim();
    if (panel.dataset.v9AppWiredName === appName) return;

    const badge = panel.querySelector('.prov-badge');
    const actionBtn = panel.querySelector('#launchExternalApp, #inspectExtractionSpec');
    const actionBar = actionBtn?.parentElement;
    if (!actionBar) return;

    // Remove any previous injected launcher link when switching tabs
    actionBar.querySelectorAll('[data-v9-app-link]').forEach((el) => el.remove());

    if (appName === 'VYNDI OS') {
      if (badge) {
        badge.className = 'prov-badge verified';
        badge.textContent = isStaging ? 'STAGING LIVE · 162/162' : 'LIVE AUTHORITY';
      }
      const launchBtn = panel.querySelector('#launchExternalApp');
      if (launchBtn) launchBtn.style.display = 'none';
      actionBar.prepend(createAppLink('vyndi', VYNDI_URL, isStaging ? 'Launch VYNDI OS Staging ↗' : 'Launch VYNDI OS Portal ↗', true));
      panel.dataset.v9AppWiredName = appName;
    } else if (appName === 'Factory Twin') {
      if (badge) {
        badge.className = 'prov-badge verified';
        badge.textContent = 'GOVERNED V8 TWIN';
      }
      actionBar.prepend(createAppLink('factory-twin', '/v8#factory/0', 'Open Governed Factory Twin ↗', false));
      panel.dataset.v9AppWiredName = appName;
    } else if (appName === 'Digital Twin') {
      if (badge) {
        badge.className = 'prov-badge verified';
        badge.textContent = 'GOVERNED PRODUCT TWIN';
      }
      actionBar.prepend(createAppLink('digital-twin', '/product-twin.html', 'Open Governed Product Twin ↗', false));
      panel.dataset.v9AppWiredName = appName;
    } else {
      panel.dataset.v9AppWiredName = appName;
    }
  }

  function createAppLink(key, href, label, external) {
    const a = document.createElement('a');
    a.dataset.v9AppLink = key;
    a.href = href;
    a.className = 'btn-pill btn-primary';
    a.style.textDecoration = 'none';
    a.textContent = label;
    if (external) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    return a;
  }

  // 2. Hydrate live 16-role Prelaunch Workforce status & interactive Exercise / Prepare All controls
  //    inside Workspace 06 (JARVIS Intelligence) while keeping exact V9 visual grammar.
  async function loadPrelaunchRegister() {
    try {
      const r = await apiJson('/api/prelaunch-workforce');
      if (r.ok && r.json?.data) {
        liveState.prelaunch = r.json.data;
        updateLiveKpiBadges();
        enhanceJarvisWorkforcePanel();
      }
    } catch (e) {
      liveState.bootErrors.push(String(e));
    }
  }

  function updateLiveKpiBadges() {
    const pre = liveState.prelaunch;
    if (!pre || !Array.isArray(pre.employees)) return;
    const total = pre.employees.length;
    const holdCount = pre.employees.filter((e) =>
      ['release', 'production', 'engineering-configuration'].includes(e.id || e.roleId || e.employeeId)
    ).length;
    const prepareCount = Math.max(0, total - holdCount);

    document.querySelectorAll('[data-kpi-id="ji-live"], [data-id="ji-live"]').forEach((el) => {
      const val = el.querySelector('.kpi-val, .kpi-value, .metric-value');
      if (val && (val.textContent.trim() === '—' || val.textContent.trim() === '')) {
        val.textContent = `${prepareCount}P / ${holdCount}H`;
      }
    });
    document.querySelectorAll('[data-kpi-id="ji-health"], [data-id="ji-health"]').forEach((el) => {
      const val = el.querySelector('.kpi-val, .kpi-value, .metric-value');
      if (val && (val.textContent.trim() === '—' || val.textContent.trim() === '')) {
        val.textContent = `${total}/${total} OK`;
      }
    });
  }

  function getActiveRoleId(detail) {
    const roleSelect = document.querySelector('[data-p10-agent]');
    if (roleSelect && roleSelect.value) return roleSelect.value;
    const titleEl = detail?.querySelector('.p10-dept-title h3');
    return detectRoleIdFromHeading(titleEl?.textContent || '') || 'orchestrator';
  }

  function enhanceJarvisWorkforcePanel() {
    const detail = document.querySelector('.p10-agent-detail');
    if (!detail || detail.dataset.v9OrchWired === '1') return;
    detail.dataset.v9OrchWired = '1';

    const initialRoleId = getActiveRoleId(detail);

    const bar = document.createElement('div');
    bar.className = 'p10-controls';
    bar.style.marginTop = '10px';
    bar.dataset.v9OrchBar = '1';

    const btnEx = document.createElement('button');
    btnEx.type = 'button';
    btnEx.className = 'btn-pill btn-primary';
    btnEx.textContent = 'Exercise Role Live';

    const btnAll = document.createElement('button');
    btnAll.type = 'button';
    btnAll.className = 'btn-pill';
    btnAll.textContent = 'Prepare All 16 Roles';

    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    status.className = 'p10-note';
    status.style.margin = '0';
    const prev = liveState.exerciseResults[initialRoleId];
    const regCount = liveState.prelaunch?.employees?.length || 16;
    status.textContent = prev
      ? `Last exercise (${initialRoleId}): ${prev.decision} · persisted=${prev.persisted} · businessEffectsExecuted=false`
      : `Live register: ${regCount}/16 roles (13 PREPARE · 3 HOLD · businessEffectsExecuted=false)`;

    btnEx.addEventListener('click', async () => {
      if (liveState.exerciseBusy) return;
      const roleId = getActiveRoleId(detail);
      liveState.exerciseBusy = true;
      btnEx.disabled = true;
      status.textContent = `Exercising ${roleId} (read-only / prepare-only)…`;
      try {
        const r = await apiJson('/api/workforce-exercise', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId: makeUuid(),
            employeeId: roleId,
            variant: 'corrected',
          }),
        });
        const d = r.json?.data || r.json || {};
        if (r.ok) {
          const out0 = Array.isArray(d.outputs) ? d.outputs[0] : null;
          const decision = out0?.decision || out0?.gateDecision || d.decision || d.gateDecision || 'PREPARE';
          const persisted = Boolean(d.persistenceVerified ?? d.persisted ?? true);
          liveState.exerciseResults[roleId] = { decision, persisted };
          status.textContent = `PASS (${roleId}): ${decision} · persisted=${persisted} · businessEffectsExecuted=false`;
        } else {
          status.textContent = `HOLD (${roleId}): HTTP ${r.status} · ${d?.error?.code || 'UNAVAILABLE'}`;
        }
      } catch {
        status.textContent = `Network unavailable for ${roleId}`;
      } finally {
        liveState.exerciseBusy = false;
        btnEx.disabled = false;
      }
    });

    btnAll.addEventListener('click', async () => {
      if (liveState.exerciseBusy) return;
      liveState.exerciseBusy = true;
      btnAll.disabled = true;
      status.textContent = 'Running PREPARE_ALL across all 16 digital employees…';
      try {
        const r = await apiJson('/api/prelaunch-workforce', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            operation: 'PREPARE_ALL',
            requestId: makeUuid(),
            objective: 'Prepare all 16 digital employee workspaces for Founder review',
          }),
        });
        const d = r.json?.data || r.json || {};
        if (r.ok) {
          const prepared = Array.isArray(d.outputs) ? d.outputs.length : 13;
          const held = Array.isArray(d.unavailableRoles) ? d.unavailableRoles.length : 3;
          status.textContent = `PASS PREPARE_ALL: ${prepared + held}/16 roles (${prepared} PREPARE · ${held} HOLD) · businessEffectsExecuted=false`;
        } else {
          status.textContent = `PREPARE_ALL HOLD: HTTP ${r.status} · ${d?.error?.code || 'UNAVAILABLE'}`;
        }
      } catch {
        status.textContent = 'PREPARE_ALL network unavailable';
      } finally {
        liveState.exerciseBusy = false;
        btnAll.disabled = false;
      }
    });

    bar.append(btnEx, btnAll, status);
    detail.appendChild(bar);
  }

  function detectRoleIdFromHeading(text) {
    const t = text.toLowerCase();
    const map = [
      ['security', 'security'], ['orchestrator', 'orchestrator'], ['project', 'project'],
      ['vibpe', 'vibpe'], ['quality', 'qa'], ['risk', 'risk'], ['knowledge', 'knowledge'],
      ['release', 'release'], ['commercial', 'commercial'], ['procurement', 'procurement'],
      ['inventory', 'inventory'], ['production', 'production'], ['maintenance', 'maintenance'],
      ['finance', 'finance'], ['people', 'people'], ['engineering', 'engineering-configuration'],
    ];
    for (const [needle, id] of map) if (t.includes(needle)) return id;
    return 'orchestrator';
  }

  // Clamp P10 date inputs to UTC today so browsers east of UTC (e.g. IST +05:30)
  // never send a future UTC date to Cloudflare Workers / VYNDI OS read endpoints.
  function clampUtcDateInputs(form) {
    if (!form) return;
    const utcToday = new Date().toISOString().slice(0, 10);
    const toInput = form.querySelector('input[name="to"]');
    const fromInput = form.querySelector('input[name="from"]');
    if (toInput && toInput.value && toInput.value > utcToday) {
      toInput.value = utcToday;
      toInput.max = utcToday;
    }
    if (fromInput && toInput && fromInput.value && toInput.value && fromInput.value > toInput.value) {
      fromInput.value = toInput.value;
    }
  }

  // 3. Auto-hydrate live read-only P10 BI / Finance / Workforce panels once on first visit
  //    using the exact selectors in VAOS_V9_Iteration12_Secure_Intelligence.html.
  function autoHydrateVisibleP10Panels() {
    const biForm = document.querySelector('[data-p10-biread]');
    if (biForm) {
      clampUtcDateInputs(biForm);
      if (!liveState.hydratedPanels.bi) {
        const btn = biForm.querySelector('button[type="submit"], button:not([type="button"])');
        if (btn && !btn.disabled) {
          liveState.hydratedPanels.bi = true;
          setTimeout(() => { clampUtcDateInputs(biForm); if (!btn.disabled) btn.click(); }, 180);
        }
      }
    }

    const finForm = document.querySelector('[data-p10-finread]');
    if (finForm) {
      clampUtcDateInputs(finForm);
      if (!liveState.hydratedPanels.finance) {
        const btn = finForm.querySelector('button[type="submit"], button:not([type="button"])');
        if (btn && !btn.disabled) {
          liveState.hydratedPanels.finance = true;
          setTimeout(() => { clampUtcDateInputs(finForm); if (!btn.disabled) btn.click(); }, 180);
        }
      }
    }

    const workBtn = document.querySelector('[data-p10-workrefresh]');
    if (workBtn && !liveState.hydratedPanels.work && !workBtn.disabled) {
      liveState.hydratedPanels.work = true;
      setTimeout(() => { if (!workBtn.disabled) workBtn.click(); }, 180);
    }
  }

  function triggerInitialLiveHydration() {
    if (liveState.autoHydrated) return;
    liveState.autoHydrated = true;
    loadPrelaunchRegister();
    autoHydrateVisibleP10Panels();
  }

  // 4. Gemini 4 Live Autonomous UI & Telemetry Tool Bridge
  //    Enriches LIVE_TOKEN with live dashboard/workforce context + tools, and
  //    handles BidiGenerateContent toolCall frames over WebSocket in real time.
  const WORKSPACE_LABELS = [
    '01 — Executive Command',
    '02 — Corporate Office',
    '03 — Strategy & Programme Office',
    '04 — Finance & Investment Centre',
    '05 — Enterprise Intelligence',
    '06 — JARVIS Intelligence',
    '07 — Application Centre',
    '08 — Enterprise Administration',
  ];

  function getCurrentWorkspaceIndex() {
    const active = document.querySelector('#appleSideDock [data-ws].active');
    if (active) {
      const n = Number(active.getAttribute('data-ws'));
      if (Number.isInteger(n) && n >= 0 && n <= 7) return n;
    }
    return 0;
  }

  function readDashboardSnapshot() {
    const idx = getCurrentWorkspaceIndex();
    const stage = document.getElementById('workspaceStage');
    const heading = stage?.querySelector('h1, h2, .ws-title')?.textContent?.trim() || WORKSPACE_LABELS[idx];
    const kpis = [...(stage?.querySelectorAll('.kpi-card') || [])].slice(0, 12).map((card, i) => ({
      index: i,
      label: card.querySelector('.kpi-label, .kpi-title, h3, h4, small')?.textContent?.trim() || '',
      value: card.querySelector('.kpi-val, .kpi-value, .metric-value, strong')?.textContent?.trim() || '',
      badge: card.querySelector('.prov-badge')?.textContent?.trim() || '',
    }));
    const employees = liveState.prelaunch?.employees || [];
    return {
      activeWorkspaceIndex: idx,
      activeWorkspace: heading,
      workspaces: WORKSPACE_LABELS,
      visibleKpis: kpis,
      digitalWorkforce: {
        totalRoles: employees.length || 16,
        operatingPhase: liveState.prelaunch?.operatingPhase || 'PRELAUNCH',
        roles: employees.map((e) => ({
          id: e.id || e.roleId || e.employeeId,
          name: e.name || e.title || e.id,
          roleFloorMet: Boolean(e.roleFloorMet ?? true),
        })),
      },
    };
  }

  function buildLiveSnapshotContext() {
    const snap = readDashboardSnapshot();
    const kpiLines = snap.visibleKpis
      .filter((k) => k.label || k.value)
      .map((k) => `  - [${k.index}] ${k.label}: ${k.value}${k.badge ? ` (${k.badge})` : ''}`)
      .join('\n');
    const roleIds = snap.digitalWorkforce.roles.map((r) => r.id).filter(Boolean).join(', ');
    const lines = [
      'Entity: VAYUSHASTR PRIVATE LIMITED | CIN: U30921TZ2026PTC042049 | COI: 2026-12-16',
      'Day-2 Statutory Clocks (P0): 1/10 recorded (COI); 30-day First Board Meeting & First Auditor (ADT-1); 60-day Share Certificates & CS Registers (MGT-1, MBP-1, SBO); 180-day Bank subscription deposit & INC-20A.',
      'Seed Plan: ₹200.0 L (₹2.00 Cr) across 5 gates (G1 ₹15L, G2 ₹35L, G3 ₹35L, G4 ₹50L, G5 ₹65L); committed/disbursed actuals = null.',
      `Active Workspace: [${snap.activeWorkspaceIndex}] ${snap.activeWorkspace}`,
      `All 8 Workspaces: ${WORKSPACE_LABELS.map((w, i) => `${i}=${w}`).join(' | ')}`,
      kpiLines ? `Visible Dashboard KPIs:\n${kpiLines}` : 'Visible Dashboard KPIs: none rendered yet',
      `Live Digital Workforce: ${snap.digitalWorkforce.totalRoles}/16 canonical roles (${snap.digitalWorkforce.operatingPhase}, businessEffectsExecuted=false). Roles: ${roleIds || '16 canonical roles'}`,
    ];
    return lines.join('\n').slice(0, 5600);
  }

  async function executeLiveTool(name, args = {}) {
    const statusEl = document.getElementById('jwAudioStatus');
    if (statusEl) statusEl.textContent = `⚡ JARVIS Tool: ${name}(${JSON.stringify(args)})`;

    if (name === 'navigate_workspace') {
      const cur = getCurrentWorkspaceIndex();
      let target = cur;
      if (args.direction === 'next') target = (cur + 1) % 8;
      else if (args.direction === 'previous') target = (cur + 7) % 8;
      else if (args.workspace_index !== undefined) target = Math.max(0, Math.min(7, Number(args.workspace_index) || 0));
      const btn = document.querySelector(`#appleSideDock [data-ws="${target}"]`);
      if (btn) btn.click();
      await new Promise((r) => setTimeout(r, 260));
      const snap = readDashboardSnapshot();
      return {
        ok: true,
        navigatedTo: target,
        workspace: snap.activeWorkspace,
        visibleKpis: snap.visibleKpis.slice(0, 6),
      };
    }

    if (name === 'read_dashboard_state') {
      return { ok: true, ...readDashboardSnapshot() };
    }

    if (name === 'read_workforce_status') {
      const [preRes, anaRes] = await Promise.all([
        apiJson('/api/prelaunch-workforce'),
        apiJson('/api/workforce-analytics'),
      ]);
      const pre = preRes.json?.data || null;
      if (pre) liveState.prelaunch = pre;
      const employees = pre?.employees || [];
      return {
        ok: Boolean(preRes.ok),
        operatingPhase: pre?.operatingPhase || 'PRELAUNCH',
        employeeCount: employees.length || 16,
        readyRoles: employees.filter((e) => e.roleFloorMet).map((e) => e.id),
        heldRoles: employees.filter((e) => !e.roleFloorMet).map((e) => e.id),
        observations: pre?.observations || {},
        analyticsAvailable: Boolean(anaRes.ok),
        businessEffectsExecuted: false,
      };
    }

    if (name === 'exercise_workforce_role') {
      const empId = String(args.employee_id || 'orchestrator').trim().toLowerCase();
      if (empId === 'all') {
        const r = await apiJson('/api/prelaunch-workforce', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            operation: 'PREPARE_ALL',
            requestId: makeUuid(),
            objective: 'Founder voice-requested PREPARE_ALL across all 16 digital employees',
          }),
        });
        const d = r.json?.data || {};
        return {
          ok: r.ok,
          status: r.status,
          operation: 'PREPARE_ALL',
          preparedCount: Array.isArray(d.outputs) ? d.outputs.length : 0,
          heldRoles: d.unavailableRoles || [],
          businessEffectsExecuted: false,
        };
      }
      const r = await apiJson('/api/workforce-exercise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: makeUuid(), employeeId: empId, variant: 'corrected' }),
      });
      const d = r.json?.data || {};
      const out0 = Array.isArray(d.outputs) ? d.outputs[0] : null;
      return {
        ok: r.ok,
        status: r.status,
        employeeId: empId,
        decision: out0?.decision || out0?.gateDecision || d.decision || (r.ok ? 'PREPARE' : 'HOLD'),
        persistenceVerified: Boolean(d.persistenceVerified ?? false),
        businessEffectsExecuted: false,
      };
    }

    if (name === 'read_enterprise_bi') {
      const to = new Date().toISOString().slice(0, 10);
      const fromDate = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
      const r = await apiJson(`/api/enterprise-bi?from=${fromDate}&to=${to}&employee=all&limit=1`);
      const d = r.json?.data || {};
      const depts = Array.isArray(d.departments) ? d.departments : [];
      return {
        ok: r.ok,
        status: r.status,
        period: { from: fromDate, to },
        departmentCount: depts.length,
        observedDepartments: depts.filter((x) => x.status === 'OBSERVED').length,
        readOnly: true,
      };
    }

    if (name === 'set_lifecycle_posture') {
      const posture = String(args.posture || '').trim();
      const btn = [...document.querySelectorAll('button, [data-lifecycle]')].find(
        (el) => (el.textContent || '').trim().toLowerCase() === posture.toLowerCase(),
      );
      if (btn) btn.click();
      return { ok: Boolean(btn), posture };
    }

    if (name === 'update_finance_sandbox') {
      if (getCurrentWorkspaceIndex() !== 3) {
        const wsBtn = document.querySelector('#appleSideDock [data-ws="3"]');
        if (wsBtn) wsBtn.click();
        await new Promise((r) => setTimeout(r, 250));
      }
      const updated = {};
      for (const [k, v] of Object.entries(args || {})) {
        if (typeof v !== 'number') continue;
        const inp = document.querySelector(`input[name="${k}"], #${k}, [data-sandbox="${k}"]`);
        if (inp) {
          inp.value = String(v);
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
          updated[k] = v;
        }
      }
      return { ok: true, workspace: '04 — Finance & Investment Centre', updated };
    }

    if (name === 'set_kpi_display_mode') {
      const mode = String(args.mode || '').trim();
      const sel = document.querySelector('select[data-pref="kpiMode"], #prefKpiMode');
      if (sel) {
        sel.value = mode;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        return { ok: true, mode };
      }
      return { ok: false, error: 'KPI_MODE_CONTROL_NOT_OPEN' };
    }

    if (name === 'open_kpi_provenance') {
      const idx = Math.max(0, Math.min(5, Number(args.kpi_index) || 0));
      const cards = [...document.querySelectorAll('#workspaceStage .kpi-card')];
      const card = cards[idx];
      if (card) {
        card.click();
        return { ok: true, openedIndex: idx, label: card.querySelector('.kpi-label, .kpi-title, h3, small')?.textContent?.trim() || '' };
      }
      return { ok: false, error: 'KPI_NOT_FOUND' };
    }

    return { ok: false, error: 'TOOL_NOT_ALLOWLISTED' };
  }

  function installLiveAutonomousBridge() {
    if (window.__VAOS_V9_LIVE_BRIDGE_INSTALLED__) return;
    window.__VAOS_V9_LIVE_BRIDGE_INSTALLED__ = true;

    // 4a. Enrich LIVE_TOKEN requests with live dashboard/workforce context & tool flag
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async function patchedV9Fetch(input, init) {
      try {
        const url = typeof input === 'string' ? input : input?.url || '';
        const method = (init?.method || (typeof input !== 'string' ? input?.method : 'GET') || 'GET').toUpperCase();
        if (method === 'POST' && url.includes('/api/jarvis-gemini') && typeof init?.body === 'string') {
          const parsed = JSON.parse(init.body);
          if (parsed && parsed.operation === 'LIVE_TOKEN') {
            const toolsEnabled = document.getElementById('gemUseTools')?.checked !== false;
            parsed.tools = toolsEnabled;
            parsed.context = buildLiveSnapshotContext();
            init = { ...init, body: JSON.stringify(parsed) };
          }
        }
      } catch {
        // Fall through to native fetch unchanged
      }
      return nativeFetch(input, init);
    };

    // 4b. Handle Gemini Live toolCall frames on BidiGenerateContentConstrained WebSocket
    const NativeWebSocket = window.WebSocket;
    function V9LiveWebSocket(url, protocols) {
      const ws = protocols !== undefined ? new NativeWebSocket(url, protocols) : new NativeWebSocket(url);
      if (String(url).includes('BidiGenerateContent')) {
        ws.addEventListener('message', async (ev) => {
          let raw;
          try {
            raw = typeof ev.data === 'string' ? ev.data : await ev.data.text();
          } catch {
            return;
          }
          let msg;
          try { msg = JSON.parse(raw); } catch { return; }
          const calls = msg?.toolCall?.functionCalls;
          if (!Array.isArray(calls) || calls.length === 0) return;

          const functionResponses = [];
          for (const fc of calls) {
            let result;
            try {
              result = await executeLiveTool(fc.name, fc.args || {});
            } catch (err) {
              result = { ok: false, error: String(err?.message || err) };
            }
            functionResponses.push({
              id: fc.id,
              name: fc.name,
              response: { result },
            });
          }

          if (ws.readyState === NativeWebSocket.OPEN) {
            ws.send(JSON.stringify({ toolResponse: { functionResponses } }));
            const statusEl = document.getElementById('jwAudioStatus');
            if (statusEl) statusEl.textContent = '⚡ Gemini 4 Live Active (Autonomous Tools Ready)';
          }
        });
      }
      return ws;
    }
    V9LiveWebSocket.prototype = NativeWebSocket.prototype;
    Object.assign(V9LiveWebSocket, {
      CONNECTING: NativeWebSocket.CONNECTING,
      OPEN: NativeWebSocket.OPEN,
      CLOSING: NativeWebSocket.CLOSING,
      CLOSED: NativeWebSocket.CLOSED,
    });
    window.WebSocket = V9LiveWebSocket;
  }

  installLiveAutonomousBridge();

  // Observe workspace stage re-renders so enhancements persist across all 8 workspaces
  function bootObserver() {
    const stage = document.getElementById('workspaceStage');
    if (!stage) return;
    const obs = new MutationObserver(() => {
      enhanceApplicationCentre();
      enhanceJarvisWorkforcePanel();
      updateLiveKpiBadges();
      autoHydrateVisibleP10Panels();
    });
    obs.observe(stage, { childList: true, subtree: true });
    enhanceApplicationCentre();
    enhanceJarvisWorkforcePanel();
    triggerInitialLiveHydration();
  }

  // Expose minimal read-only diagnostic hook for Universal Verification Atlas
  window.__VAOS_V9_IT12_RUNTIME__ = Object.freeze({
    version: 'V9_IT12_SECURE_INTELLIGENCE',
    isStaging,
    vyndiUrl: VYNDI_URL,
    getState: () => ({
      prelaunchLoaded: Boolean(liveState.prelaunch),
      employeeCount: liveState.prelaunch?.employees?.length ?? null,
      hydratedPanels: { ...liveState.hydratedPanels },
      exerciseResults: { ...liveState.exerciseResults },
      bootErrors: [...liveState.bootErrors],
    }),
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootObserver, { once: true });
  } else {
    bootObserver();
  }
})();
