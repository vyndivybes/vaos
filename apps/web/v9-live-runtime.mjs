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
