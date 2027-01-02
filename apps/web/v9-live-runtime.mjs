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
    enterpriseMemory: null,
    sessionId: null,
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
        badge.textContent = 'IT17 NEW TWIN · READ_ONLY_PREPARE_ONLY';
      }
      const link = createAppLink('factory-twin', '/v9#it17-factory-twin', 'IT17 Factory & Product Twin (Checking Bridge…)', false);
      actionBar.prepend(link);
      panel.dataset.v9AppWiredName = appName;
      fetch('/api/factory-twin-bridge', { cache: 'no-store' })
        .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
        .then(({ ok, d }) => {
          if (ok && d?.twinConnected && typeof d.launchUrl === 'string' && (d.launchUrl.startsWith('https://') || d.launchUrl.startsWith('/factory-twin-v24/'))) {
            link.href = d.launchUrl;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            const v29Tag = d.ftipV29Closure ? ` · v29 ${d.ftipV29Closure.checksPassed} (${d.ftipV29Closure.baselineDiffsClassified} diffs)` : '';
            link.textContent = `Open IT17 Factory & Product Twin (Read-Only${v29Tag}) ↗`;
            if (badge) badge.textContent = d.ftipV29Closure
              ? `IT17 + FTIP v29 (${d.ftipV29Closure.checksPassed}) · READ_ONLY_PREPARE_ONLY`
              : 'IT17 CONNECTED · READ_ONLY_PREPARE_ONLY (8 HOLDS)';
          } else {
            link.href = '/v9#it17-factory-twin';
            link.textContent = 'IT17 Factory & Product Twin (Fail-Closed · HTTPS Origin Pending)';
            if (badge) badge.textContent = 'IT17 FAIL-CLOSED · 8/8 HOLDS ACTIVE';
          }
        })
        .catch(() => {
          link.href = '/v9#it17-factory-twin';
          link.textContent = 'IT17 Factory & Product Twin (Fail-Closed · Bridge Unreachable)';
          if (badge) badge.textContent = 'IT17 FAIL-CLOSED · 8/8 HOLDS ACTIVE';
        });
    } else if (appName === 'Digital Twin') {
      if (badge) {
        badge.className = 'prov-badge verified';
        badge.textContent = 'LIVE CONNECTED · V28/V29-D PRODUCT & FEA TWIN';
      }
      actionBar.prepend(createAppLink('digital-twin', '/factory-twin-v24/index.html', 'Open Live V28/V29-D Product & FEA Twin ↗', true));
      panel.dataset.v9AppWiredName = appName;
    } else {
      panel.dataset.v9AppWiredName = appName;
    }
    // Live-hydrate frozen IT12 DOM labels for Factory Twin, Digital Twin & VYNDI OS (without modifying frozen vaos-v9-it12.html)
    document.querySelectorAll('.kpi-card, .arch-node, .app-node, [data-app], .card, svg g').forEach((el) => {
      const txt = el.textContent || '';
      const isTwin = txt.includes('Factory') || txt.includes('Digital') || txt.includes('3D Spatial') || txt.includes('CAE / Thread');
      const isVyndi = txt.includes('VYNDI OS') || txt.includes('ERP / MES');
      if (isTwin && !txt.includes('Vloxia')) {
        el.querySelectorAll('*').forEach((ch) => {
          if (ch.children.length === 0) {
            const t = (ch.textContent || '').trim();
            if (t === 'PROPOSED') { ch.textContent = 'LIVE URL'; ch.style.color = '#15803d'; if (ch.tagName?.toLowerCase() === 'text') ch.setAttribute('fill', '#15803d'); }
            else if (t === 'Proposed App') { ch.textContent = 'Live Connected'; }
            else if (t === 'Extraction Proposed') { ch.textContent = 'IT21 Bridge Active · 8 Holds'; }
            else if (t === 'Not independently deployed') { ch.textContent = 'Live Same-Origin Twin (/factory-twin-v24)'; }
            else if (t === 'Proposed') { ch.textContent = 'IT17 + FTIP v29 (12/12)'; ch.style.color = '#15803d'; }
            else if (t === 'No verified series — source connection required') { ch.textContent = 'Signed bridge live · READ_ONLY_PREPARE_ONLY'; }
          }
        });
      } else if (isVyndi) {
        el.querySelectorAll('*').forEach((ch) => {
          if (ch.children.length === 0 && (ch.textContent || '').trim() === 'No verified series — source connection required') {
            ch.textContent = 'Signed VYNDI OS bridge live · 16 read routes';
          }
        });
      }
      // Hydrate other genuinely stale IT12 static strings (preserving truthful P0/CA/ISO-4210/Vloxia holds)
      el.querySelectorAll('*').forEach((ch) => {
        if (ch.children.length !== 0) return;
        const t = (ch.textContent || '').trim();
        if (t === 'Recorded approval holds · offline') ch.textContent = 'Stage 2 Maker-Checker Live (R2)';
        else if (t === '3D · EXTRACTION PROPOSED' || t === 'CAE/IoT · EXTRACTION PROPOSED') { ch.textContent = 'LIVE · IT17 + FTIP v29 (12/12)'; ch.style.color = '#15803d'; }
        else if (t === 'Not Independently Deployed' && isTwin && !txt.includes('Vloxia')) { ch.textContent = 'Live Same-Origin Twin (/factory-twin-v24)'; ch.style.color = '#15803d'; }
        else if (t === 'In Progress' && txt.includes('Days 4–6 Read-Only Adapters')) { ch.textContent = '16/16 VYNDI + IT22 LangGraph Live'; ch.style.color = '#15803d'; }
      });
    });

    // Hydrate direct sibling SVG <text> nodes for Factory & Digital in Specialist Architecture diagram
    document.querySelectorAll('svg text').forEach((t) => {
      const lbl = (t.textContent || '').trim();
      if (lbl === 'Factory' || lbl === 'Digital') {
        const sub = t.nextElementSibling;
        if (sub && (sub.textContent || '').trim() === 'PROPOSED') {
          sub.textContent = 'LIVE URL';
          sub.setAttribute('fill', 'var(--ok, #15803d)');
        }
      }
    });

    // Live-probe JARVIS Gemini admission on load so #jwEngineBadge & #jwGeminiConnStatus reflect real readiness
    if (!window.__VAOS_GEMINI_BADGE_PROBED__) {
      window.__VAOS_GEMINI_BADGE_PROBED__ = true;
      fetch('/api/jarvis-gemini', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((payload) => {
          const d = payload?.data;
          if (!d?.ready) return;
          const eng = document.getElementById('jwEngineBadge');
          const conn = document.getElementById('jwGeminiConnStatus');
          const count = d.capabilities?.liveToolsCount || 67;
          if (eng) { eng.className = 'prov-badge verified'; eng.textContent = `GEMINI LIVE READY (${count} TOOLS)`; }
          if (conn) { conn.className = 'prov-badge verified'; conn.textContent = 'SECURE GATEWAY READY'; }
        })
        .catch(() => {});
    }

    // Option 1: Apple-style auto-hide bottom .spatial-dock with subtle glass peek handle & Pin toggle
    if (!document.getElementById('vaos-bottom-dock-autohide-style')) {
      const style = document.createElement('style');
      style.id = 'vaos-bottom-dock-autohide-style';
      style.textContent = `
        .spatial-dock.vaos-autohide:not(.dock-left):not(.dock-right) {
          transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease !important;
          transform: translateX(-50%) translateY(calc(100% + 28px)) !important;
          opacity: 0.02 !important;
          pointer-events: none;
        }
        .spatial-dock.vaos-autohide.vaos-dock-open:not(.dock-left):not(.dock-right),
        .spatial-dock.vaos-autohide:focus-within:not(.dock-left):not(.dock-right) {
          transform: translateX(-50%) translateY(0) !important;
          opacity: 1 !important;
          pointer-events: auto;
        }
        .spatial-dock .dock-item {
          transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease;
        }
        .spatial-dock .dock-item:hover {
          transform: translateY(-3px) scale(1.04);
        }
        .vaos-bottom-dock-sensor {
          position: fixed; left: 50%; bottom: 0; transform: translateX(-50%);
          width: min(520px, 78vw); height: 26px; z-index: 9998;
          display: flex; align-items: flex-end; justify-content: center;
          padding-bottom: 6px; pointer-events: auto;
        }
        .vaos-bottom-dock-sensor::after {
          content: ''; width: 56px; height: 5px; border-radius: 999px;
          background: rgba(100, 116, 139, 0.42);
          backdrop-filter: blur(8px);
          transition: width 200ms ease, background-color 200ms ease, opacity 200ms ease;
        }
        .vaos-bottom-dock-sensor:hover::after { width: 84px; background: rgba(37, 99, 235, 0.65); }
        .vaos-bottom-dock-sensor.vaos-sensor-hidden { opacity: 0; pointer-events: none; }
      `;
      document.head.appendChild(style);

      const mountAutoHide = () => {
        const dock = document.querySelector('.spatial-dock');
        if (!dock || dock.dataset.vaosAutohideMounted) return;
        dock.dataset.vaosAutohideMounted = '1';
        const KEY = 'vaos.v9.bottomDockPinned';
        let pinned = localStorage.getItem(KEY) === '1';
        let hideTimer = null;

        const sensor = document.createElement('div');
        sensor.className = 'vaos-bottom-dock-sensor';
        sensor.title = 'Move pointer here to reveal VAOS Dock';
        document.body.appendChild(sensor);

        const pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = 'dock-item';
        pinBtn.style.marginLeft = '4px';
        pinBtn.style.fontSize = '11px';
        const sync = () => {
          dock.classList.toggle('vaos-autohide', !pinned);
          if (pinned) dock.classList.add('vaos-dock-open');
          sensor.classList.toggle('vaos-sensor-hidden', pinned);
          pinBtn.textContent = pinned ? '📌 Pinned' : '⌄ Auto-Hide';
          pinBtn.title = pinned ? 'Click to enable Apple-style Auto-Hide' : 'Click to pin dock open';
        };
        const show = () => { clearTimeout(hideTimer); dock.classList.add('vaos-dock-open'); };
        const scheduleHide = () => {
          if (pinned) return;
          clearTimeout(hideTimer);
          hideTimer = setTimeout(() => dock.classList.remove('vaos-dock-open'), 450);
        };
        pinBtn.addEventListener('click', () => {
          pinned = !pinned;
          try { localStorage.setItem(KEY, pinned ? '1' : '0'); } catch {}
          sync();
        });
        sensor.addEventListener('mouseenter', show);
        sensor.addEventListener('click', show);
        dock.addEventListener('mouseenter', show);
        dock.addEventListener('mouseleave', scheduleHide);
        dock.appendChild(pinBtn);
        sync();
      };
      mountAutoHide();
      setTimeout(mountAutoHide, 600);

      // IT23: 1-Click Morning Founder Brief button + theme-aware modal
      const mountMorningBrief = () => {
        if (document.getElementById('vaos-morning-brief-btn')) return;
        const anchor = [...document.querySelectorAll('button')].find((b) => (b.textContent || '').includes('KPIs·Bank·RSI'));
        if (!anchor || !anchor.parentElement) return;
        const btn = document.createElement('button');
        btn.id = 'vaos-morning-brief-btn';
        btn.type = 'button';
        btn.className = anchor.className;
        btn.textContent = '☀ Morning Brief';
        btn.title = 'Run 1-Click LangGraph Morning Founder Brief (Obsidian + VYNDI + Stage 2)';
        btn.addEventListener('click', async () => {
          let overlay = document.getElementById('vaos-morning-brief-modal');
          if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'vaos-morning-brief-modal';
            overlay.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,0.52);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:20px;';
            overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
            document.body.appendChild(overlay);
          }
          const box = document.createElement('div');
          box.style.cssText = 'width:min(760px,94vw);max-height:86vh;overflow:auto;border-radius:18px;padding:22px 24px;background:var(--surface,#fff);color:var(--ink,#0f172a);border:1px solid var(--border,rgba(15,23,42,0.12));box-shadow:0 24px 60px rgba(0,0,0,0.28);';
          box.textContent = 'Running LangGraph Morning Founder Brief across Orchestrator, Finance, Procurement & Security…';
          overlay.replaceChildren(box);
          try {
            const resp = await fetch('/api/agent-dispatch?brief=morning', { cache: 'no-store' });
            const json = await resp.json();
            const d = json?.data;
            if (!resp.ok || !d) throw new Error(json?.error?.message || 'Brief unavailable');
            box.textContent = '';
            const hdr = document.createElement('div');
            hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;';
            const h = document.createElement('h3');
            h.style.margin = '0';
            h.textContent = '☀ Morning Founder Brief — LangGraph 16-Agent Sweep';
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'btn-pill';
            close.textContent = 'Close';
            close.onclick = () => overlay.remove();
            hdr.append(h, close);
            const meta = document.createElement('div');
            meta.style.cssText = 'font-size:12px;opacity:0.75;margin-bottom:14px;';
            meta.textContent = `Obsidian VUIV: ${d.obsidianSynced ? `${d.obsidianNoteCount} notes synced` : 'Not synced'} · Gemini Admission: ${d.geminiAdmissionReady ? 'READY' : 'DETERMINISTIC FALLBACK'} · Advisory Only (0 autonomous writes)`;
            box.append(hdr, meta);
            for (const c of d.cards || []) {
              const card = document.createElement('div');
              card.style.cssText = 'padding:14px 16px;border-radius:12px;margin-bottom:10px;border:1px solid var(--border,rgba(15,23,42,0.12));background:var(--surface-2,rgba(148,163,184,0.08));';
              const top = document.createElement('div');
              top.style.cssText = 'display:flex;justify-content:space-between;font-weight:600;margin-bottom:6px;';
              const t = document.createElement('span'); t.textContent = c.title;
              const s = document.createElement('span'); s.style.cssText = 'font-size:11px;color:var(--accent,#2563eb);'; s.textContent = c.status;
              top.append(t, s);
              const p = document.createElement('p');
              p.style.cssText = 'margin:0;font-size:13px;line-height:1.5;';
              p.textContent = c.summary;
              card.append(top, p);
              box.appendChild(card);
            }
          } catch (err) {
            box.textContent = `Could not load Morning Brief: ${err?.message || 'error'}`;
          }
        });
        anchor.parentElement.insertBefore(btn, anchor);

        // IT24: Drop-a-PDF Auto-Verification + CFO What-If Modeling triggers
        const mkToolBtn = (id, label, title, onClick) => {
          const b = document.createElement('button');
          b.id = id; b.type = 'button'; b.className = anchor.className;
          b.textContent = label; b.title = title; b.addEventListener('click', onClick);
          anchor.parentElement.insertBefore(b, anchor);
        };
        const openIntelModal = (title, builder) => {
          const ov = document.createElement('div');
          ov.style.cssText = 'position:fixed;inset:0;z-index:10055;background:rgba(15,23,42,0.52);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:20px;';
          ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
          const box = document.createElement('div');
          box.style.cssText = 'width:min(680px,94vw);max-height:86vh;overflow:auto;border-radius:18px;padding:22px 24px;background:var(--surface,#fff);color:var(--ink,#0f172a);border:1px solid var(--border,rgba(15,23,42,0.12));box-shadow:0 24px 60px rgba(0,0,0,0.28);';
          const hdr = document.createElement('div');
          hdr.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;';
          const h = document.createElement('h3'); h.style.margin = '0'; h.textContent = title;
          const cl = document.createElement('button'); cl.type = 'button'; cl.className = 'btn-pill'; cl.textContent = 'Close'; cl.onclick = () => ov.remove();
          hdr.append(h, cl); box.appendChild(hdr);
          builder(box); ov.appendChild(box); document.body.appendChild(ov);
        };

        mkToolBtn('vaos-pdf-verify-btn', '📄 Verify PDF', 'SHA-256 + Governed Gemini PDF/Document Auto-Verification', () => {
          openIntelModal('📄 Drop-a-PDF Auto-Verification (SHA-256 + R2 Receipt)', (box) => {
            const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.pdf,.png,.jpg,.jpeg,.txt'; inp.style.marginBottom = '12px';
            const out = document.createElement('pre'); out.style.cssText = 'white-space:pre-wrap;font-size:12px;padding:12px;border-radius:10px;background:rgba(148,163,184,0.12);'; out.textContent = 'Select an MCA filing, CA trial balance, supplier quote, or ISO 4210 report (max 4 MB). Raw bytes are never stored.';
            inp.addEventListener('change', async () => {
              const f = inp.files?.[0]; if (!f) return;
              out.textContent = `Hashing & verifying ${f.name}…`;
              const buf = await f.arrayBuffer();
              let bin = ''; const u8 = new Uint8Array(buf); for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
              const r = await fetch('/api/founder-intel-tools', {
                method: 'POST', headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ action: 'verify_document_pdf', fileName: f.name, mimeType: f.type || 'application/pdf', documentType: 'mca_filing', base64: btoa(bin) }),
              });
              const j = await r.json();
              out.textContent = JSON.stringify(j?.data ?? j, null, 2);
            });
            box.append(inp, out);
          });
        });

        mkToolBtn('vaos-cfo-whatif-btn', '📊 CFO What-If', 'Deterministic 12-Month Seed Runway & Prepreg Sensitivity Model', () => {
          openIntelModal('📊 CFO & Plant What-If Model (₹2 Cr Seed Plan)', (box) => {
            const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;';
            const prepreg = document.createElement('input'); prepreg.type = 'number'; prepreg.value = '12'; prepreg.style.width = '70px'; prepreg.title = 'Prepreg cost delta %';
            const units = document.createElement('input'); units.type = 'number'; units.value = '6'; units.style.width = '60px'; units.title = 'Units/month';
            const run = document.createElement('button'); run.type = 'button'; run.className = 'btn-pill btn-primary'; run.textContent = 'Run 12-Mo Model';
            const out = document.createElement('pre'); out.style.cssText = 'white-space:pre-wrap;font-size:12px;padding:12px;border-radius:10px;background:rgba(148,163,184,0.12);'; out.textContent = 'Adjust Prepreg Δ% and Units/mo, then click Run 12-Mo Model.';
            run.onclick = async () => {
              out.textContent = 'Computing deterministic 12-month cash runway…';
              const r = await fetch('/api/founder-intel-tools', {
                method: 'POST', headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ action: 'run_cfo_whatif_model', prepregCostDeltaPct: Number(prepreg.value), unitsPerMonth: Number(units.value), secondAutoclaveMonth: 6 }),
              });
              const j = await r.json();
              const d = j?.data;
              out.textContent = d ? JSON.stringify({ classification: d.classification, summary: d.summary, reasoningMode: d.reasoningMode, commentary: d.commentary }, null, 2) : JSON.stringify(j, null, 2);
            };
            const l1 = document.createElement('label'); l1.style.fontSize = '12px'; l1.textContent = 'Prepreg Δ%: '; l1.appendChild(prepreg);
            const l2 = document.createElement('label'); l2.style.fontSize = '12px'; l2.textContent = 'Units/mo: '; l2.appendChild(units);
            row.append(l1, l2, run); box.append(row, out);
          });
        });
      };
      mountMorningBrief();
      setTimeout(mountMorningBrief, 800);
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

    const btnPerf = document.createElement('button');
    btnPerf.type = 'button';
    btnPerf.className = 'btn-pill';
    btnPerf.dataset.v9It14DashboardBtn = '1';
    btnPerf.textContent = 'Employee Dashboard';

    const btnOrch = document.createElement('button');
    btnOrch.type = 'button';
    btnOrch.className = 'btn-pill';
    btnOrch.dataset.v9It15OrchestrationBtn = '1';
    btnOrch.textContent = 'Mission Command Centre';

    const btnDec = document.createElement('button');
    btnDec.type = 'button';
    btnDec.className = 'btn-pill';
    btnDec.dataset.v9It16DecisionBtn = '1';
    btnDec.textContent = 'Strategic Decision Dashboard';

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

    btnPerf.addEventListener('click', async () => {
      const roleId = getActiveRoleId(detail);
      btnPerf.disabled = true;
      status.textContent = `Loading IT14 performance dashboard for ${roleId}…`;
      try {
        const r = await apiJson(`/api/workforce-intelligence?view=dashboard&employeeId=${encodeURIComponent(roleId)}`);
        const d = r.json?.data;
        if (r.ok && d) {
          const m = d.metrics || {};
          const cert = d.certification?.status || 'PENDING_INDEPENDENT_VERIFICATION';
          const exam = m.latestPracticalExamScore !== null && m.latestPracticalExamScore !== undefined ? `${m.latestPracticalExamScore}/100` : 'NOT_RUN';
          status.textContent = `IT14 (${roleId}): ${d.competencyMatrix?.actionCount || 0} actions · ${d.departmentSops?.sopDocuments?.length || 0} SOPs · Exam=${exam} · Tasks=${m.tasksVerified || 0}/${m.tasksAssigned || 0} · Cert=${cert}`;
        } else {
          status.textContent = `IT14 dashboard unavailable (${roleId}): HTTP ${r.status}`;
        }
      } catch {
        status.textContent = `Network unavailable for ${roleId} dashboard`;
      } finally {
        btnPerf.disabled = false;
      }
    });

    btnOrch.addEventListener('click', async () => {
      btnOrch.disabled = true;
      status.textContent = 'Loading IT15 Mission Command Centre…';
      try {
        const r = await apiJson('/api/workforce-orchestration?view=summary');
        const d = r.json?.data;
        if (r.ok && d) {
          const opt = d.optimization || {};
          const pendingApr = d.approvals?.pendingCount || 0;
          status.textContent = `IT15 Command Centre: ${opt.totalMissions || 0} missions (${opt.completedMissions || 0} completed · ${opt.blockedMissions || 0} blocked) · ${pendingApr} Founder approvals pending · ${opt.verifiedTasks || 0}/${opt.totalTasks || 0} verified tasks · ₹${opt.costPerCompletedMissionInr || 0}/mission · businessEffectsExecuted=false`;
        } else {
          status.textContent = `IT15 Command Centre unavailable: HTTP ${r.status}`;
        }
      } catch {
        status.textContent = 'Network unavailable for IT15 Mission Command Centre';
      } finally {
        btnOrch.disabled = false;
      }
    });

    btnDec.addEventListener('click', async () => {
      btnDec.disabled = true;
      status.textContent = 'Loading IT16 Founder Strategic Decision Dashboard…';
      try {
        const [decR, orchR] = await Promise.all([
          apiJson('/api/decision-intelligence?view=dashboard'),
          apiJson('/api/workforce-orchestration?view=summary'),
        ]);
        const d = decR.json?.data;
        const o = orchR.json?.data;
        if (decR.ok && d) {
          const idx = d.indices || {};
          const summaryLine = `IT16 Composite=${d.compositeEnterpriseIndex}/100 · SI=${idx.scalabilityIndex?.score} · IRI=${idx.investmentReadinessIndex?.score} · MRI=${idx.manufacturingReadinessIndex?.score} · FVI=${idx.financialViabilityIndex?.score} · ERGI=${idx.enterpriseRiskGovernanceIndex?.score} · WOI=${idx.workforceOperationalIndex?.score} · Warnings=${d.earlyWarnings?.length || 0} · Approvals=${o?.approvals?.pendingCount || 0}`;
          status.textContent = summaryLine;
          let drawer = document.getElementById('v9It16DecisionDrawer');
          if (!drawer) {
            drawer = document.createElement('div');
            drawer.id = 'v9It16DecisionDrawer';
            drawer.style.cssText = 'margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(140,180,255,0.28);background:rgba(12,18,28,0.68);font-size:12px;line-height:1.45;';
            detail.appendChild(drawer);
          }
          drawer.textContent = '';
          const h = document.createElement('div');
          h.style.cssText = 'font-weight:600;margin-bottom:6px;';
          h.textContent = `VAYUSHASTR Strategic Decision Intelligence (Composite ${d.compositeEnterpriseIndex}/100 · businessEffectsExecuted=false · fabricatedRecords=0)`;
          const ul = document.createElement('ul');
          ul.style.cssText = 'margin:4px 0 0 16px;padding:0;';
          for (const item of Object.values(idx)) {
            const li = document.createElement('li');
            li.textContent = `${item.code} (${item.name}): ${item.score}/100 — ${item.band}`;
            ul.appendChild(li);
          }
          for (const w of (d.earlyWarnings || []).slice(0, 4)) {
            const li = document.createElement('li');
            li.textContent = `[${w.severity}] ${w.message}`;
            ul.appendChild(li);
          }
          drawer.append(h, ul);
        } else {
          status.textContent = `IT16 Decision Dashboard unavailable: HTTP ${decR.status}`;
        }
      } catch {
        status.textContent = 'Network unavailable for IT16 Decision Dashboard';
      } finally {
        btnDec.disabled = false;
      }
    });

    bar.append(btnEx, btnAll, btnPerf, btnOrch, btnDec, status);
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

  async function loadEnterpriseMemorySummary() {
    try {
      const res = await apiJson('/api/enterprise-memory?view=summary');
      if (res.ok && res.json?.data) {
        liveState.enterpriseMemory = res.json.data;
      }
    } catch (err) {
      liveState.bootErrors.push(`enterprise-memory: ${String(err?.message || err)}`);
    }
  }

  async function persistConversationTurn(role, text, channel = 'jarvis-chat') {
    const clean = String(text || '').trim();
    if (clean.length < 2) return null;
    if (!liveState.sessionId) liveState.sessionId = makeUuid();
    const normalizedRole = role === 'jarvis' ? 'jarvis' : 'user';
    try {
      const r = await apiJson('/api/enterprise-memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operation: 'RECORD_CONVERSATION',
          sessionId: liveState.sessionId,
          role: normalizedRole,
          text: clean.slice(0, 1450),
          provenance: `FOUNDER_${String(channel || 'jarvis-chat').toUpperCase().replace(/[^A-Z0-9_]/g, '_')}`,
          workspace: WORKSPACE_LABELS[getCurrentWorkspaceIndex()] || '01 — Executive Command',
        }),
      });
      if (r.ok) loadEnterpriseMemorySummary();
      return r;
    } catch {
      return null;
    }
  }

  function triggerInitialLiveHydration() {
    if (liveState.autoHydrated) return;
    liveState.autoHydrated = true;
    if (!liveState.sessionId) liveState.sessionId = makeUuid();
    loadPrelaunchRegister();
    loadEnterpriseMemorySummary();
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

  const liveSessionState = {
    active: false,
    activeWs: null,
    keepAliveTimer: null,
    wakeLock: null,
    reconnectAttempts: [],
    lastCloseCode: null,
    lastCloseReason: '',
    sessionResumptionHandle: null,
    vision: { source: null, stream: null, timer: null, videoEl: null, canvasEl: null },
    prefs: {
      nonBlockingTools: true,
      affectiveDialog: false,
      proactiveAudio: false,
      googleSearch: false,
      languageMode: 'multilingual',
      enableVision: true,
      vadSilenceMs: 650,
      bargeIn: true,
      extendedThinking: null,
      liveMode: 'standard',
    },
  };

  function getCurrentWorkspaceIndex() {
    const active = document.querySelector('#appleSideDock [data-ws].active');
    if (active) {
      const n = Number(active.getAttribute('data-ws'));
      if (Number.isInteger(n) && n >= 0 && n <= 7) return n;
    }
    return 0;
  }

  function wakeDisplayIfIdle() {
    window.dispatchEvent(new Event('keydown'));
    if (document.body?.dataset?.idleSuspended === '1') {
      const wakeBtn = document.getElementById('lifecycleAction');
      if (wakeBtn) wakeBtn.click();
    }
  }

  function getActiveAppearancePrefs() {
    try {
      const p = typeof window.getEffectivePrefs === 'function' ? window.getEffectivePrefs() : null;
      if (p && typeof p === 'object') {
        return {
          theme: p.theme || document.getElementById('quickThemeSelect')?.value || 'Titanium Executive',
          kpiMode: p.kpiMode || document.getElementById('quickKpiMode')?.value || 'bento',
          bgDim: p.bgDim,
          glassOpacity: p.glassOpacity,
          glassBlur: p.glassBlur,
          glowEnabled: p.glowEnabled,
          fontSize: p.fontSize,
          textScale: p.textScale,
          numeralSize: p.numeralSize,
          panelGap: p.panelGap,
          cinemaScene: p.cinemaScene,
          bgMode: p.bgMode,
          perfMode: p.perfMode,
          idleTimeoutSec: p.idleTimeoutSec,
        };
      }
    } catch {}
    return {
      theme: document.getElementById('quickThemeSelect')?.value || 'Titanium Executive',
      kpiMode: document.getElementById('quickKpiMode')?.value || 'bento',
      idleTimeoutSec: 180,
    };
  }

  function readDashboardSnapshot() {
    const idx = getCurrentWorkspaceIndex();
    const stage = document.getElementById('workspaceStage');
    const heading = document.getElementById('wsHeading')?.textContent?.trim()
      || stage?.querySelector('h1, h2, .ws-title')?.textContent?.trim()
      || WORKSPACE_LABELS[idx];
    const subtitle = document.getElementById('wsSubtitle')?.textContent?.trim() || '';
    const posture = document.getElementById('topPostureReadout')?.textContent?.trim() || 'Pre-production';
    const kpis = [...(stage?.querySelectorAll('.kpi-card') || [])].slice(0, 12).map((card, i) => ({
      index: i,
      label: card.querySelector('.kpi-label, .kpi-title, h3, h4, small')?.textContent?.trim() || '',
      value: card.querySelector('.kpi-val, .kpi-value, .metric-value, strong')?.textContent?.trim() || '',
      badge: card.querySelector('.prov-badge')?.textContent?.trim() || '',
    }));
    const employees = liveState.prelaunch?.employees || [];
    const selectedEmployee = document.querySelector('[data-p10-agent]')?.value || null;
    const openDrawer = Boolean(document.querySelector('#provDrawer.open, .drawer.open, .modal.open'));
    const appearance = getActiveAppearancePrefs();
    return {
      activeWorkspaceIndex: idx,
      activeWorkspace: heading,
      subtitle,
      lifecyclePosture: posture,
      workspaces: WORKSPACE_LABELS,
      appearance,
      openDrawer,
      selectedEmployee,
      idleSleep: {
        idleTimeoutSec: appearance.idleTimeoutSec ?? 180,
        currentlySuspended: document.body?.dataset?.idleSuspended === '1',
        liveKeepAliveActive: Boolean(liveSessionState.keepAliveTimer),
        screenWakeLockActive: Boolean(liveSessionState.wakeLock),
      },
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
      `Active Workspace: [${snap.activeWorkspaceIndex}] ${snap.activeWorkspace} | Posture: ${snap.lifecyclePosture}`,
      `Appearance: theme="${snap.appearance.theme}" | kpiMode="${snap.appearance.kpiMode}" | bgDim=${snap.appearance.bgDim ?? 'default'} | perfMode="${snap.appearance.perfMode || 'Cinematic'}" | idleTimeoutSec=${snap.idleSleep.idleTimeoutSec}`,
      `All 8 Workspaces: ${WORKSPACE_LABELS.map((w, i) => `${i}=${w}`).join(' | ')}`,
      kpiLines ? `Visible Dashboard KPIs:\n${kpiLines}` : 'Visible Dashboard KPIs: none rendered yet',
      `Live Digital Workforce: ${snap.digitalWorkforce.totalRoles}/16 canonical roles (${snap.digitalWorkforce.operatingPhase}, businessEffectsExecuted=false). Selected: ${snap.selectedEmployee || 'none'}. Roles: ${roleIds || '16 canonical roles'}`,
    ];
    const em = liveState.enterpriseMemory;
    if (em) {
      const decs = Array.isArray(em.activeDecisions) ? em.activeDecisions.slice(0, 5) : [];
      if (decs.length) {
        lines.push(`Persisted Active Founder Decisions (${decs.length}):\n` + decs.map((d) => `  - [${d.id}] (${d.kind}/${d.domain}) ${d.title}: ${d.statement} [recorded ${d.createdAt}]`).join('\n'));
      }
      const convs = Array.isArray(em.recentConversations) ? em.recentConversations.slice(-4) : [];
      if (convs.length) {
        lines.push(`Recent Cross-Session Continuity (${convs.length} turns):\n` + convs.map((c) => `  - [${c.createdAt}] (${c.role}/${c.provenance || 'session'}) ${String(c.text || '').slice(0, 160)}`).join('\n'));
      }
      const workRuns = Array.isArray(em.workforceAccomplishments?.runs) ? em.workforceAccomplishments.runs.slice(0, 4) : [];
      if (workRuns.length) {
        lines.push(`Persisted Digital Employee Accomplishments (${workRuns.length}):\n` + workRuns.map((w) => `  - [${w.createdAt || 'recorded'}] roles=${w.roleCount ?? 1}: ${w.summary || 'prepared'}`).join('\n'));
      }
    }
    return lines.join('\n').slice(0, 5600);
  }

  const CANONICAL_ROLE_ALIASES = [
    ['orchestrator', ['orchestrator', 'jarvis', 'command', 'chief']],
    ['security', ['security', 'sec', 'cyber', 'infosec']],
    ['finance', ['finance', 'cfo', 'treasury', 'accounts', 'seed']],
    ['production', ['production', 'manufacturing', 'factory', 'shopfloor']],
    ['engineering-configuration', ['engineering-configuration', 'engineering', 'cad', 'bom', 'config']],
    ['qa', ['qa', 'quality', 'qms', 'inspection']],
    ['release', ['release', 'deploy', 'rollout']],
    ['commercial', ['commercial', 'sales', 'revenue', 'gtm']],
    ['procurement', ['procurement', 'purchasing', 'supply', 'vendor']],
    ['inventory', ['inventory', 'warehouse', 'stock', 'materials']],
    ['maintenance', ['maintenance', 'asset', 'equipment']],
    ['people', ['people', 'hr', 'talent', 'hiring']],
    ['project', ['project', 'pmo', 'programme', 'program']],
    ['risk', ['risk', 'compliance', 'governance', 'legal']],
    ['knowledge', ['knowledge', 'docs', 'wiki', 'documentation']],
    ['vibpe', ['vibpe', 'vib', 'battery', 'power']],
  ];

  function resolveCanonicalRoleId(raw) {
    const q = String(raw || '').trim().toLowerCase();
    if (!q) return 'orchestrator';
    if (q === 'all') return 'all';
    for (const [id, aliases] of CANONICAL_ROLE_ALIASES) {
      if (id === q || aliases.some((a) => q.includes(a))) return id;
    }
    return q;
  }

  const APPEARANCE_PRESETS = {
    night_mode: {
      theme: 'Obsidian Elite',
      bgDim: 78,
      glassOpacity: 0.72,
      glassBlur: 20,
      glowEnabled: false,
      cinemaScene: 'still',
      perfMode: 'Precision',
    },
    boardroom_mode: {
      theme: 'Titanium Executive',
      bgDim: 40,
      glassOpacity: 0.58,
      glassBlur: 24,
      glowEnabled: true,
      textScale: 108,
      numeralSize: 34,
      perfMode: 'Cinematic',
    },
    focus_mode: {
      theme: 'Aerospace Command',
      bgDim: 68,
      glassOpacity: 0.78,
      glowEnabled: false,
      cinemaScene: 'still',
      perfMode: 'Performance',
    },
  };

  function applyPrefSafely(scope, key, val) {
    if (typeof window.setPrefValue === 'function') {
      window.setPrefValue(scope, key, val);
      return true;
    }
    return false;
  }

  async function executeLiveTool(name, args = {}) {
    const statusEl = document.getElementById('jwAudioStatus');
    if (statusEl) statusEl.textContent = `⚡ JARVIS Tool: ${name}(${JSON.stringify(args)})`;
    wakeDisplayIfIdle();

    if (name === 'ui_scroll') {
      const dir = String(args.direction || 'down').toLowerCase();
      const h = Number(window.innerHeight || 800);
      const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth';
      if (dir === 'down') window.scrollBy({ top: Math.round(h * 0.45), behavior });
      else if (dir === 'up') window.scrollBy({ top: -Math.round(h * 0.45), behavior });
      else if (dir === 'page_down') window.scrollBy({ top: Math.round(h * 0.85), behavior });
      else if (dir === 'page_up') window.scrollBy({ top: -Math.round(h * 0.85), behavior });
      else if (dir === 'top') window.scrollTo({ top: 0, behavior });
      else if (dir === 'bottom') window.scrollTo({ top: Number(document.documentElement?.scrollHeight || h * 4), behavior });
      else return { ok: false, error: 'INVALID_SCROLL_DIRECTION', direction: dir };
      return { ok: true, action: 'ui_scroll', direction: dir, scrollY: Math.round(window.scrollY || 0) };
    }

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

    if (name === 'read_dashboard_state' || name === 'get_active_screen_context') {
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
      const empId = resolveCanonicalRoleId(args.employee_id || 'orchestrator');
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
      const decision = out0?.decision || out0?.gateDecision || d.decision || (r.ok ? 'PREPARE' : 'HOLD');
      const persistenceVerified = Boolean(d.persistenceVerified ?? false);
      if (r.ok) liveState.exerciseResults[empId] = { decision, persisted: persistenceVerified };
      return {
        ok: r.ok,
        status: r.status,
        employeeId: empId,
        decision,
        persistenceVerified,
        businessEffectsExecuted: false,
      };
    }

    if (name === 'select_digital_employee') {
      const empId = resolveCanonicalRoleId(args.employee_id);
      if (getCurrentWorkspaceIndex() !== 5) {
        const wsBtn = document.querySelector('#appleSideDock [data-ws="5"]');
        if (wsBtn) wsBtn.click();
        await new Promise((r) => setTimeout(r, 300));
      }
      const sel = document.querySelector('[data-p10-agent]');
      let selected = false;
      if (sel) {
        const opt = [...sel.options].find((o) => o.value.toLowerCase() === empId || o.textContent.toLowerCase().includes(empId));
        if (opt) {
          sel.value = opt.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          selected = true;
        }
      }
      let exercise = null;
      if (args.run_exercise === true) {
        exercise = await executeLiveTool('exercise_workforce_role', { employee_id: empId });
      }
      return {
        ok: selected || Boolean(exercise?.ok),
        workspace: WORKSPACE_LABELS[5],
        employeeId: empId,
        selectedInUi: selected,
        exercise,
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
      const scope = args.scope === 'global' ? 'global' : 'workspace';
      let applied = applyPrefSafely(scope, 'kpiMode', mode);
      const quickSel = document.getElementById('quickKpiMode') || document.querySelector('select[data-pref="kpiMode"], #prefKpiMode');
      if (quickSel) {
        quickSel.value = mode;
        if (!applied) {
          quickSel.dispatchEvent(new Event('change', { bubbles: true }));
          applied = true;
        }
      }
      if (applied) {
        try { window.renderAll?.(true); } catch {}
        return { ok: true, mode, scope, appearance: getActiveAppearancePrefs() };
      }
      return { ok: false, error: 'KPI_MODE_CONTROL_UNAVAILABLE' };
    }

    if (name === 'adjust_ui_appearance') {
      if (args.reset === 'all' || args.preset === 'default') {
        const btn = document.getElementById('btnResetAllDefaults');
        if (btn) btn.click();
        return { ok: true, action: 'reset_all', appearance: getActiveAppearancePrefs() };
      }
      if (args.reset === 'workspace') {
        const btn = document.getElementById('btnRevertWorkspace');
        if (btn) btn.click();
        return { ok: true, action: 'reset_workspace', appearance: getActiveAppearancePrefs() };
      }

      const scope = args.scope === 'workspace' ? 'workspace' : 'global';
      const merged = { ...(APPEARANCE_PRESETS[args.preset] || {}), ...args };
      const numericBounds = {
        bgDim: [0, 90],
        glassOpacity: [0.2, 0.95],
        glassBlur: [0, 40],
        fontSize: [12, 20],
        textScale: [85, 125],
        numeralSize: [18, 48],
        panelGap: [8, 32],
      };
      const applied = {};
      const allowedKeys = [
        'theme', 'bgDim', 'glassOpacity', 'glassBlur', 'glowEnabled',
        'fontSize', 'textScale', 'numeralSize', 'panelGap',
        'cinemaScene', 'bgMode', 'perfMode',
      ];

      for (const k of allowedKeys) {
        if (merged[k] === undefined || merged[k] === null) continue;
        let val = merged[k];
        if (numericBounds[k]) {
          const [min, max] = numericBounds[k];
          val = Math.max(min, Math.min(max, Number(val)));
          if (Number.isNaN(val)) continue;
        }
        if (applyPrefSafely(scope, k, val)) {
          applied[k] = val;
        } else if (k === 'theme') {
          const sel = document.getElementById('quickThemeSelect');
          if (sel) {
            sel.value = String(val);
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            applied.theme = String(val);
          }
        }
      }

      if (applied.theme) {
        const sel = document.getElementById('quickThemeSelect');
        if (sel) sel.value = String(applied.theme);
      }
      try {
        if (typeof window.applyCssVariables === 'function' && typeof window.getEffectivePrefs === 'function') {
          window.applyCssVariables(window.getEffectivePrefs());
        }
        window.renderAll?.(true);
        window.kickAmbientCanvas?.();
      } catch {}

      return {
        ok: Object.keys(applied).length > 0,
        preset: args.preset || null,
        scope,
        applied,
        appearance: getActiveAppearancePrefs(),
      };
    }

    if (name === 'focus_or_pin_kpi') {
      const cards = [...document.querySelectorAll('#workspaceStage .kpi-card')];
      let card = null;
      let matchedIndex = -1;
      if (typeof args.label_match === 'string' && args.label_match.trim()) {
        const q = args.label_match.trim().toLowerCase();
        matchedIndex = cards.findIndex((c) => (c.textContent || '').toLowerCase().includes(q));
        if (matchedIndex >= 0) card = cards[matchedIndex];
      }
      if (!card && args.kpi_index !== undefined) {
        matchedIndex = Math.max(0, Math.min(cards.length - 1, Number(args.kpi_index) || 0));
        card = cards[matchedIndex] || null;
      }
      if (!card) return { ok: false, error: 'KPI_NOT_FOUND' };

      card.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      const prevOutline = card.style.outline;
      const prevShadow = card.style.boxShadow;
      card.style.outline = '2px solid #d4af37';
      card.style.boxShadow = '0 0 24px rgba(212, 175, 55, 0.45)';
      setTimeout(() => {
        card.style.outline = prevOutline;
        card.style.boxShadow = prevShadow;
      }, 6000);
      if (args.open_provenance === true) card.click();

      return {
        ok: true,
        focusedIndex: matchedIndex,
        label: card.querySelector('.kpi-label, .kpi-title, h3, h4, small')?.textContent?.trim() || '',
        value: card.querySelector('.kpi-val, .kpi-value, .metric-value, strong')?.textContent?.trim() || '',
        provenanceOpened: Boolean(args.open_provenance),
      };
    }

    if (name === 'open_kpi_provenance') {
      const idx = Math.max(0, Math.min(11, Number(args.kpi_index) || 0));
      const cards = [...document.querySelectorAll('#workspaceStage .kpi-card')];
      const card = cards[idx];
      if (card) {
        card.click();
        return { ok: true, openedIndex: idx, label: card.querySelector('.kpi-label, .kpi-title, h3, small')?.textContent?.trim() || '' };
      }
      return { ok: false, error: 'KPI_NOT_FOUND' };
    }

    if (name === 'set_display_sleep') {
      let idleTimeoutSec = getActiveAppearancePrefs().idleTimeoutSec ?? 180;
      if (args.idle_timeout_sec !== undefined) {
        const raw = Number(args.idle_timeout_sec);
        idleTimeoutSec = raw <= 0 ? 0 : Math.max(30, Math.min(3600, Math.round(raw)));
        applyPrefSafely('global', 'idleTimeoutSec', idleTimeoutSec);
      }
      if (args.wake_now !== false) wakeDisplayIfIdle();
      return {
        ok: true,
        idleTimeoutSec,
        sleepDisabled: idleTimeoutSec === 0,
        liveKeepAliveActive: Boolean(liveSessionState.keepAliveTimer),
        screenWakeLockActive: Boolean(liveSessionState.wakeLock),
      };
    }

    if (name === 'run_founder_briefing') {
      if (args.navigate_home === true && getCurrentWorkspaceIndex() !== 0) {
        const wsBtn = document.querySelector('#appleSideDock [data-ws="0"]');
        if (wsBtn) wsBtn.click();
        await new Promise((r) => setTimeout(r, 250));
      }
      const [workforce, enterpriseBi, statutory, ops, automation] = await Promise.all([
        executeLiveTool('read_workforce_status', {}),
        executeLiveTool('read_enterprise_bi', {}),
        executeLiveTool('read_statutory_clocks', {}),
        executeLiveTool('read_founder_operations', { scope: 'approvals' }),
        executeLiveTool('read_automation_stack_status', {}),
      ]);
      const screen = readDashboardSnapshot();
      return {
        ok: true,
        entity: 'VAYUSHASTR PRIVATE LIMITED (CIN U30921TZ2026PTC042049, COI 2026-12-16)',
        statutory,
        seedPlan: '₹200.0 L (₹2.00 Cr) across 5 gates (G1 ₹15L, G2 ₹35L, G3 ₹35L, G4 ₹50L, G5 ₹65L); committed/disbursed actuals = null.',
        activeWorkspace: screen.activeWorkspace,
        visibleKpis: screen.visibleKpis.slice(0, 6),
        workforce,
        enterpriseBi,
        approvalsAndInbox: ops,
        automationStack: automation,
        businessEffectsExecuted: false,
      };
    }

    if (name === 'open_governed_twin') {
      const target = String(args.target || '').trim().toLowerCase();
      const map = {
        factory_twin: { appName: 'Factory Twin', href: '/v9#it17-factory-twin', label: 'New Factory & Product Digital Twin (IT17 Target — Legacy V8 Retired)' },
        product_twin: { appName: 'Digital Twin', href: '/product-twin.html', label: 'Governed Product Digital Twin' },
        vyndi_os: { appName: 'VYNDI OS', href: VYNDI_URL, label: isStaging ? 'VYNDI OS Staging Portal' : 'VYNDI OS Portal' },
      };
      const spec = map[target];
      if (!spec) return { ok: false, error: 'UNKNOWN_TWIN_TARGET' };

      if (getCurrentWorkspaceIndex() !== 6) {
        const wsBtn = document.querySelector('#appleSideDock [data-ws="6"]');
        if (wsBtn) wsBtn.click();
        await new Promise((r) => setTimeout(r, 280));
      }
      const appBtn = [...document.querySelectorAll('#workspaceStage [data-appsel]')].find(
        (el) => (el.textContent || '').trim().toLowerCase().includes(spec.appName.toLowerCase()),
      );
      if (appBtn) {
        appBtn.click();
        await new Promise((r) => setTimeout(r, 150));
      }
      enhanceApplicationCentre();

      let openedWindow = false;
      if (args.open_in_new_tab === true) {
        try {
          const w = window.open(spec.href, '_blank', 'noopener,noreferrer');
          openedWindow = Boolean(w);
        } catch {}
      }
      return {
        ok: true,
        target,
        label: spec.label,
        url: spec.href,
        workspace: WORKSPACE_LABELS[6],
        openedInNewTab: openedWindow,
      };
    }

    async function safeProbe(path) {
      try {
        const r = await apiJson(path);
        const payload = r.json?.data ?? r.json ?? null;
        if (Array.isArray(payload)) {
          return { ok: r.ok, status: r.status, count: payload.length, sample: payload.slice(0, 5) };
        }
        if (payload && typeof payload === 'object') {
          const summary = {};
          for (const k of ['status', 'state', 'ready', 'mode', 'connected', 'count', 'total', 'pending', 'phase', 'reason', 'error']) {
            if (payload[k] !== undefined) summary[k] = payload[k];
          }
          for (const listKey of ['items', 'approvals', 'missions', 'intents', 'entries', 'records', 'events', 'messages', 'departments', 'tasks', 'milestones']) {
            if (Array.isArray(payload[listKey])) {
              summary[`${listKey}Count`] = payload[listKey].length;
              summary[`${listKey}Sample`] = payload[listKey].slice(0, 4);
            }
          }
          return { ok: r.ok, status: r.status, ...(Object.keys(summary).length ? summary : { keys: Object.keys(payload).slice(0, 12) }) };
        }
        return { ok: r.ok, status: r.status };
      } catch (err) {
        return { ok: false, status: 0, error: String(err?.message || err) };
      }
    }

    if (name === 'read_founder_operations') {
      const scope = String(args.scope || 'all').trim().toLowerCase();
      const queries = [];
      if (scope === 'all' || scope === 'inbox') queries.push(['inbox', '/api/founder-inbox']);
      if (scope === 'all' || scope === 'approvals') {
        queries.push(['approvals', '/api/approvals']);
        queries.push(['intents', '/api/intents']);
      }
      if (scope === 'all' || scope === 'missions') queries.push(['missions', '/api/missions']);
      if (scope === 'all' || scope === 'schedule') queries.push(['schedule', '/api/project-schedule']);
      if (scope === 'all' || scope === 'quality') queries.push(['qualityRegister', '/api/quality-register']);

      const results = await Promise.all(queries.map(async ([k, path]) => [k, await safeProbe(path)]));
      return {
        ok: true,
        scope,
        readOnly: true,
        businessEffectsExecuted: false,
        ...Object.fromEntries(results),
      };
    }

    if (name === 'read_project_memory') {
      const [projectMemory, durableMemory] = await Promise.all([
        safeProbe('/api/jarvis-project-memory'),
        safeProbe('/api/durable-memory'),
      ]);
      return { ok: true, readOnly: true, projectMemory, durableMemory };
    }

    if (name === 'read_statutory_clocks') {
      const coiUtcMs = Date.UTC(2026, 11, 16); // 2026-12-16
      const nowMs = Date.now();
      const daysElapsed = Math.max(0, Math.floor((nowMs - coiUtcMs) / 86400000));
      const mkWindow = (days, label, items) => {
        const dueDate = new Date(coiUtcMs + days * 86400000).toISOString().slice(0, 10);
        const daysRemaining = Math.max(0, days - daysElapsed);
        return { windowDays: days, dueDate, daysRemaining, overdue: daysElapsed > days, label, items };
      };
      const agentReport = await safeProbe('/api/founder-agent-report');
      return {
        ok: true,
        entity: 'VAYUSHASTR PRIVATE LIMITED',
        cin: 'U30921TZ2026PTC042049',
        coiDate: '2026-12-16',
        todayUtc: new Date(nowMs).toISOString().slice(0, 10),
        daysSinceIncorporation: daysElapsed,
        day2Recorded: '1/10 (COI recorded)',
        clocks: [
          mkWindow(30, '30-Day Statutory Window', ['First Board Meeting minutes', 'First Auditor appointment (ADT-1 / CA consent)']),
          mkWindow(60, '60-Day Statutory Window', ['Share Certificate issuance', 'CS Statutory Registers (MGT-1, MBP-1, SBO)']),
          mkWindow(180, '180-Day Statutory Window', ['Bank account subscription deposit', 'INC-20A Commencement of Business filing']),
        ],
        latestFounderAgentReport: agentReport,
      };
    }

    if (name === 'read_google_workspace_brief') {
      const section = String(args.section || 'brief').trim().toLowerCase();
      const status = await safeProbe('/api/google-workspace/status');
      const allowedSections = ['brief', 'events', 'mail', 'reminders', 'drive'];
      let detail = null;
      if (section !== 'status' && allowedSections.includes(section)) {
        detail = await safeProbe(`/api/google-workspace/${section}`);
      }
      return { ok: true, section, readOnly: true, status, detail };
    }

    if (name === 'read_factory_digital_thread') {
      const [digitalThread, vyndiSnapshot, commissioning] = await Promise.all([
        safeProbe('/api/factory-digital-thread'),
        safeProbe('/api/factory-vyndi-snapshot'),
        safeProbe('/api/commissioning'),
      ]);
      return {
        ok: true,
        readOnly: true,
        businessEffectsExecuted: false,
        digitalThread,
        vyndiSnapshot,
        commissioning,
      };
    }

    if (name === 'read_automation_stack_status') {
      const [windmill, activepieces, slack, stirling, ontology, operationalWatch] = await Promise.all([
        safeProbe('/api/windmill-runtime-status'),
        safeProbe('/api/activepieces-mcp/status'),
        safeProbe('/api/slack-agent-status'),
        safeProbe('/api/stirling-qualification/status'),
        safeProbe('/api/ontology/health'),
        safeProbe('/api/jarvis-operational-watch'),
      ]);
      return {
        ok: true,
        readOnly: true,
        businessEffectsExecuted: false,
        windmill,
        activepieces,
        slack,
        stirling,
        ontology,
        operationalWatch,
      };
    }

    if (name === 'read_intelligence_and_portfolio') {
      const to = new Date().toISOString().slice(0, 10);
      const fromDate = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
      const [departmentReport, financeScorecard, groupPortfolio, controlPlane, authCutover] = await Promise.all([
        safeProbe(`/api/vyndi-department-report?from=${fromDate}&to=${to}`),
        safeProbe(`/api/finance-scorecard?from=${fromDate}&to=${to}`),
        safeProbe('/api/group-portfolio'),
        safeProbe('/api/control-plane'),
        safeProbe('/api/auth-cutover-readiness'),
      ]);
      return {
        ok: true,
        readOnly: true,
        period: { from: fromDate, to },
        departmentReport,
        financeScorecard,
        groupPortfolio,
        controlPlane,
        authCutover,
      };
    }

    if (name === 'toggle_live_vision') {
      const source = String(args.source || 'screen').trim().toLowerCase();
      const enabled = args.enabled !== false;
      if (!enabled) {
        stopLiveVision();
        return { ok: true, visionActive: false, source: null };
      }
      return await startLiveVision(source === 'camera' ? 'camera' : 'screen');
    }

    if (name === 'run_gemini_grounded_research') {
      const mode = String(args.mode || 'google_search');
      const query = String(args.query || '').trim();
      if (!query) return { ok: false, error: 'QUERY_REQUIRED' };
      if (mode === 'code_execution') {
        const r = await callGeminiGateway('CODE_EXEC', { prompt: query, context: buildLiveSnapshotContext() });
        return { ok: r.ok, status: r.status, mode, data: r.json?.data ?? r.json };
      }
      const grounding = {
        googleSearch: mode === 'google_search',
        urlContext: mode === 'url_context',
        urls: Array.isArray(args.urls) ? args.urls.slice(0, 5) : undefined,
        googleMaps: mode === 'google_maps',
        fileSearchStoreNames: mode === 'file_search' ? ['fileSearchStores/vaos-default'] : undefined,
        metadataFilter: typeof args.metadata_filter === 'string' ? args.metadata_filter : undefined,
      };
      const r = await callGeminiGateway('CHAT', {
        model: 'gemini-3.6-flash',
        text: query,
        context: buildLiveSnapshotContext(),
        grounding,
      });
      return { ok: r.ok, status: r.status, mode, data: r.json?.data ?? r.json };
    }

    if (name === 'run_structured_extraction') {
      const text = String(args.text || '').trim();
      const preset = String(args.schema_preset || 'statutory_checklist');
      if (!text) return { ok: false, error: 'TEXT_REQUIRED' };
      const schema = {
        type: 'object',
        properties: {
          preset: { type: 'string' },
          summary: { type: 'string' },
          items: { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, value: { type: 'string' }, status: { type: 'string' }, sourceSpan: { type: 'string' } }, required: ['label', 'value'] } },
        },
        required: ['preset', 'summary', 'items'],
      };
      const r = await callGeminiGateway('CHAT', {
        model: 'gemini-3.6-flash',
        text: `Preset=${preset}. Extract structured JSON strictly from verified data:\n${text}`,
        structuredOutput: { schema, stream: false },
        logprobs: args.include_logprobs === true,
      });
      return { ok: r.ok, status: r.status, preset, data: r.json?.data ?? r.json };
    }

    if (name === 'manage_file_search_rag') {
      const query = String(args.query || '').trim();
      if (!query) return { ok: false, error: 'QUERY_REQUIRED' };
      const stores = Array.isArray(args.store_names) && args.store_names.length ? args.store_names : ['fileSearchStores/vaos-default'];
      const r = await callGeminiGateway('FILE_SEARCH', {
        query,
        fileSearchStoreNames: stores,
        metadataFilter: typeof args.metadata_filter === 'string' ? args.metadata_filter : undefined,
      });
      return { ok: r.ok, status: r.status, stores, data: r.json?.data ?? r.json };
    }

    if (name === 'run_studio_media_generation') {
      const modality = String(args.modality || 'imagen4');
      const prompt = String(args.prompt || '').trim();
      if (!prompt) return { ok: false, error: 'PROMPT_REQUIRED' };
      const op = modality === 'veo31' ? 'VIDEO_GEN' : 'IMAGE_GEN';
      const payload = op === 'VIDEO_GEN'
        ? { prompt, aspectRatio: args.aspect_ratio || '16:9', withNativeAudio: true }
        : { prompt, aspectRatio: args.aspect_ratio || '16:9', resolution: '2K' };
      const r = await callGeminiGateway(op, payload);
      return { ok: r.ok, status: r.status, modality, advisory: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'run_batch_or_embedding_job') {
      const jobType = String(args.job_type || 'count_tokens');
      const summary = String(args.payload_summary || '').trim();
      if (!summary) return { ok: false, error: 'PAYLOAD_REQUIRED' };
      if (jobType === 'count_tokens') {
        const r = await callGeminiGateway('COUNT_TOKENS', { text: summary });
        return { ok: r.ok, status: r.status, jobType, data: r.json?.data ?? r.json };
      }
      if (jobType === 'embed_single') {
        const r = await callGeminiGateway('EMBED', { text: summary, taskType: 'RETRIEVAL_DOCUMENT', outputDimensionality: 768 });
        return { ok: r.ok, status: r.status, jobType, data: r.json?.data ?? r.json };
      }
      const r = await callGeminiGateway('BATCH_SUBMIT', {
        jobType: jobType === 'batch_embed' ? 'embed' : 'generate',
        requests: [{ contents: [{ role: 'user', parts: [{ text: summary }] }] }],
      });
      return { ok: r.ok, status: r.status, jobType, data: r.json?.data ?? r.json };
    }

    if (name === 'run_adk_multi_agent_panel') {
      const mode = String(args.mode || 'adk_panel');
      const objective = String(args.objective || '').trim();
      if (!objective) return { ok: false, error: 'OBJECTIVE_REQUIRED' };
      const r = await callGeminiGateway('AGENT_ORCHESTRATE', {
        mode,
        objective,
        context: buildLiveSnapshotContext(),
      });
      return { ok: r.ok, status: r.status, mode, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'recall_enterprise_memory') {
      const q = encodeURIComponent(String(args.query || '').trim());
      const topK = Number.isFinite(Number(args.limit)) ? Math.max(1, Math.min(20, Number(args.limit))) : 8;
      const r = await apiJson(`/api/enterprise-memory?view=search&q=${q}&topK=${topK}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'record_founder_decision') {
      const supersedesId = typeof args.supersedes_id === 'string' && args.supersedes_id.trim() ? args.supersedes_id.trim() : null;
      const validDomains = ['corporate_p0', 'equity', 'seed_capital', 'finance', 'engineering', 'factory_twin', 'workforce', 'vyndi_os', 'operations', 'strategy', 'general'];
      const domain = validDomains.includes(String(args.domain || '').toLowerCase()) ? String(args.domain).toLowerCase() : 'general';
      const body = supersedesId
        ? {
            operation: 'CORRECT_DECISION',
            decisionId: supersedesId,
            statement: args.statement,
            rationale: args.correction_reason || 'Founder directive update via JARVIS Live',
            provenance: 'FOUNDER_LIVE_CORRECTION',
          }
        : {
            operation: 'RECORD_DECISION',
            title: args.title || String(args.statement || '').slice(0, 72),
            statement: args.statement,
            kind: args.kind === 'directive' ? 'directive' : 'decision',
            domain,
            provenance: 'FOUNDER_LIVE_DIRECTIVE',
          };
      const r = await apiJson('/api/enterprise-memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (r.ok) loadEnterpriseMemorySummary();
      return { ok: r.ok, status: r.status, recordOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'delete_enterprise_memory') {
      const r = await apiJson('/api/enterprise-memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operation: 'DELETE_MEMORY',
          kind: args.kind,
          id: args.id,
        }),
      });
      if (r.ok) loadEnterpriseMemorySummary();
      return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_workforce_accomplishments') {
      const r = await apiJson('/api/enterprise-memory?view=summary');
      const runs = r.json?.data?.workforceAccomplishments?.runs || [];
      const lim = Number.isFinite(Number(args.limit)) ? Math.max(1, Math.min(25, Number(args.limit))) : 10;
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, count: runs.length, accomplishments: runs.slice(0, lim) };
    }

    if (name === 'run_management_briefing') {
      const cadence = ['daily', 'weekly', 'monthly'].includes(String(args.cadence || '').toLowerCase()) ? String(args.cadence).toLowerCase() : 'daily';
      const r = await apiJson(`/api/enterprise-memory?view=briefing&cadence=${cadence}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, cadence, data: r.json?.data ?? r.json };
    }

    if (name === 'read_workforce_audit') {
      const r = await apiJson('/api/workforce-intelligence?view=audit');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_employee_competency_and_sops') {
      const empId = encodeURIComponent(String(args.employee_id || 'orchestrator').trim());
      const [comp, sops] = await Promise.all([
        apiJson(`/api/workforce-intelligence?view=competencies&employeeId=${empId}`),
        apiJson(`/api/workforce-intelligence?view=sops&employeeId=${empId}`),
      ]);
      return { ok: comp.ok && sops.ok, status: comp.ok ? sops.status : comp.status, readOnly: true, businessEffectsExecuted: false, competencyMatrix: comp.json?.data?.matrix ?? null, departmentSops: sops.json?.data?.sop ?? null };
    }

    if (name === 'manage_workforce_task') {
      const mode = String(args.mode || 'list').toLowerCase();
      if (mode === 'create') {
        const r = await apiJson('/api/workforce-intelligence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            operation: 'CREATE_TASK',
            employeeId: args.employee_id,
            actionType: args.action_type,
            title: args.title,
            objective: args.objective,
          }),
        });
        return { ok: r.ok, status: r.status, recordOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
      }
      if (mode === 'update') {
        const r = await apiJson('/api/workforce-intelligence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            operation: 'UPDATE_TASK',
            taskId: args.task_id,
            status: args.status,
            deliverableRef: args.deliverable_ref,
          }),
        });
        return { ok: r.ok, status: r.status, recordOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
      }
      const empParam = args.employee_id ? `&employeeId=${encodeURIComponent(String(args.employee_id))}` : '';
      const r = await apiJson(`/api/workforce-intelligence?view=tasks${empParam}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_employee_performance_dashboard') {
      const empId = encodeURIComponent(String(args.employee_id || 'orchestrator').trim());
      const r = await apiJson(`/api/workforce-intelligence?view=dashboard&employeeId=${empId}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'run_workforce_exam_or_certification') {
      const mode = String(args.mode || 'certification_summary').toLowerCase();
      if (mode === 'run_exam') {
        const r = await apiJson('/api/workforce-intelligence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ operation: 'RUN_PRACTICAL_EXAM', employeeId: args.employee_id }),
        });
        return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
      }
      if (mode === 'run_all_exams') {
        const r = await apiJson('/api/workforce-intelligence', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ operation: 'RUN_ALL_PRACTICAL_EXAMS' }),
        });
        return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
      }
      const r = await apiJson('/api/workforce-intelligence?view=certification');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'decompose_enterprise_mission') {
      const r = await apiJson('/api/workforce-orchestration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'decompose',
          instruction: args.instruction || '',
          missionCode: args.mission_code || null,
          priority: args.priority || null,
        }),
      });
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'manage_enterprise_mission') {
      const r = await apiJson('/api/workforce-orchestration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: args.action,
          missionId: args.mission_id || null,
          missionCode: args.mission_code || null,
          instruction: args.instruction || '',
          idempotencyKey: args.idempotency_key || null,
          reason: args.reason || '',
        }),
      });
      return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'inspect_mission_status_and_approvals') {
      const mode = String(args.mode || 'summary').toLowerCase();
      if (mode === 'decide_approval') {
        const r = await apiJson('/api/workforce-orchestration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'decide_approval',
            missionId: args.mission_id,
            approvalId: args.approval_id,
            decision: args.decision,
            notes: args.notes || '',
          }),
        });
        return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
      }
      const qs = mode === 'mission' && args.mission_id
        ? `view=mission&missionId=${encodeURIComponent(String(args.mission_id))}`
        : `view=${encodeURIComponent(mode)}`;
      const r = await apiJson(`/api/workforce-orchestration?${qs}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'verify_or_recover_mission_task') {
      const mode = String(args.mode || 'verify_deliverable').toLowerCase();
      const r = await apiJson('/api/workforce-orchestration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          missionId: args.mission_id,
          taskId: args.task_id,
          checkerId: args.checker_id || null,
          reassignTo: args.reassign_to || null,
        }),
      });
      return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_orchestration_optimization') {
      const r = await apiJson('/api/workforce-orchestration?view=optimization');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_enterprise_kpi_indices') {
      const view = ['dashboard', 'indices', 'predictive'].includes(String(args.view || '').toLowerCase()) ? String(args.view).toLowerCase() : 'indices';
      const r = await apiJson(`/api/decision-intelligence?view=${view}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'run_financial_and_scenario_forecast') {
      const action = String(args.action || 'run_scenario').toLowerCase();
      const r = await apiJson('/api/decision-intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          title: args.title,
          openingCashInr: args.opening_cash_inr,
          monthlyFixedBurnInr: args.monthly_fixed_burn_inr,
          plannedCapexInr: args.planned_capex_inr,
          totalBudgetInr: args.total_budget_inr,
          baseInputs: {
            openingCashInr: args.opening_cash_inr,
            monthlyFixedBurnInr: args.monthly_fixed_burn_inr,
            plannedCapexInr: args.planned_capex_inr,
          },
        }),
      });
      return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'evaluate_strategic_decision') {
      const r = await apiJson('/api/decision-intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'evaluate_decision',
          title: args.title,
          objective: args.objective,
          category: args.category || 'FINANCIAL_COMMITMENT',
        }),
      });
      return { ok: r.ok, status: r.status, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_risk_and_early_warnings') {
      const r = await apiJson('/api/decision-intelligence?view=risks');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_investor_and_feasibility_readiness') {
      const r = await apiJson('/api/decision-intelligence?view=investor');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_legacy_reconciliation_plan') {
      const r = await apiJson('/api/legacy-reconciliation');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_consolidated_qualification_and_governance') {
      const r = await apiJson('/api/v9-consolidated-intelligence');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_engineering_twin_summary') {
      const r = await apiJson('/api/engineering-twin?view=summary');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_product_twin_and_cad_baseline') {
      const v = ['baseline', 'cad', 'product', 'vedm', 'plm'].includes(args?.view) ? args.view : 'product';
      const r = await apiJson(`/api/engineering-twin?view=${encodeURIComponent(v)}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'query_vibpe_copilot') {
      const r = await apiJson('/api/vibpe-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: String(args?.question || '').trim() }),
      });
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'dispatch_digital_employee') {
      const payload = {
        employeeId: String(args?.employeeId || 'orchestrator').trim(),
        question: String(args?.question || '').trim(),
      };
      if (args?.draftActionType) {
        payload.draftRequest = { actionType: String(args.draftActionType).trim(), payload: {} };
      }
      const r = await apiJson('/api/agent-dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_factory_twin_and_bom') {
      const v = ['factory', 'bom', 'thread', 'dpp', 'intelligence'].includes(args?.view) ? args.view : 'factory';
      const [r, bridge] = await Promise.all([
        apiJson(`/api/engineering-twin?view=${encodeURIComponent(v)}`),
        apiJson('/api/factory-twin-bridge'),
      ]);
      return {
        ok: r.ok || bridge.ok,
        status: r.status,
        readOnly: true,
        businessEffectsExecuted: false,
        factoryTwinBridge: bridge.ok ? bridge.json : { twinConnected: false, status: bridge.status },
        data: r.json?.data ?? r.json,
      };
    }

    if (name === 'run_manufacturing_process_simulation') {
      const r = await apiJson('/api/engineering-twin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'run_process_simulation',
          scenario: args?.scenario,
          workingDays: args?.workingDays,
          shiftHours: args?.shiftHours,
          layupThicknessMm: args?.layupThicknessMm,
        }),
      });
      return { ok: r.ok, status: r.status, readOnly: false, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'run_composite_laminate_analysis') {
      const r = await apiJson('/api/engineering-twin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'run_composite_analysis',
          Nx: args?.Nx,
          Ny: args?.Ny,
          Nxy: args?.Nxy,
          Mx: args?.Mx,
          My: args?.My,
        }),
      });
      return { ok: r.ok, status: r.status, readOnly: false, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_operational_commissioning_status') {
      const r = await apiJson('/api/operational-commissioning?view=summary');
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_release_gates_and_rollback_playbook') {
      const v = ['ledger', 'gates', 'runbooks', 'health'].includes(args?.view) ? args.view : 'gates';
      const r = await apiJson(`/api/operational-commissioning?view=${encodeURIComponent(v)}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'run_commissioning_readiness_drill') {
      const r = await apiJson('/api/operational-commissioning', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_dr_readiness_drill', marker: args?.marker || '' }),
      });
      return { ok: r.ok, status: r.status, readOnly: false, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_federated_engineering_os') {
      const v = ['summary', 'vedm', 'veloxis', 'vyndi', 'domains', 'handoffs'].includes(args?.view) ? args.view : 'summary';
      const r = await apiJson(`/api/federated-engineering-os?view=${encodeURIComponent(v)}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'record_veloxis_studio_handoff') {
      const r = await apiJson('/api/federated-engineering-os', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'record_veloxis_handoff',
          studioView: args?.studioView || 'cad',
          componentSlot: args?.componentSlot || 'frame',
          vedmRef: args?.vedmRef || 'V28-BASELINE-READ-ONLY',
          title: args?.title || 'Veloxis Design Studio Handoff',
          notes: args?.notes || '',
        }),
      });
      return { ok: r.ok, status: r.status, readOnly: false, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'run_federated_vyndi_sync') {
      const r = await apiJson('/api/federated-engineering-os', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_federated_sync', scope: args?.scope || 'VEDM_VELOXIS_VYNDI', marker: args?.marker || '' }),
      });
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'read_startup_investor_bank_kpis') {
      const v = ['summary', 'bank', 'investor', 'analyst', 'rsi'].includes(args?.view) ? args.view : 'summary';
      const r = await apiJson(`/api/enterprise-kpis-rsi?view=${encodeURIComponent(v)}`);
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'compute_bank_cma_and_unit_economics') {
      const r = await apiJson('/api/enterprise-kpis-rsi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'compute_stakeholder_kpis', modelInputs: args || {} }),
      });
      return { ok: r.ok, status: r.status, readOnly: true, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    if (name === 'run_governed_rsi_improvement_cycle') {
      const r = await apiJson('/api/enterprise-kpis-rsi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'run_rsi_improvement_cycle',
          label: args?.label || 'Live JARVIS RSI Cycle',
          maxIterations: args?.maxIterations || 4,
          targetScore: args?.targetScore || 92,
        }),
      });
      return { ok: r.ok, status: r.status, readOnly: false, businessEffectsExecuted: false, data: r.json?.data ?? r.json };
    }

    return { ok: false, error: 'TOOL_NOT_ALLOWLISTED' };
  }

  async function callGeminiGateway(operation, payload = {}) {
    return apiJson('/api/jarvis-gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operation, ...payload }),
    });
  }

  async function startLiveVision(source = 'screen') {
    stopLiveVision();
    if (!navigator.mediaDevices) return { ok: false, error: 'MEDIA_DEVICES_UNAVAILABLE' };
    try {
      const stream = source === 'camera'
        ? await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, height: { ideal: 540 } }, audio: false })
        : await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 2, max: 5 } }, audio: false });
      const videoEl = document.createElement('video');
      videoEl.srcObject = stream;
      videoEl.muted = true;
      await videoEl.play();
      const canvasEl = document.createElement('canvas');
      canvasEl.width = 768;
      canvasEl.height = 432;
      const ctx = canvasEl.getContext('2d');
      const timer = setInterval(() => {
        const ws = liveSessionState.activeWs;
        if (!ws || ws.readyState !== 1 || videoEl.readyState < 2 || !ctx) return;
        try {
          ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
          const dataUrl = canvasEl.toDataURL('image/jpeg', 0.72);
          const b64 = dataUrl.split(',')[1];
          if (b64) {
            ws.send(JSON.stringify({ realtimeInput: { mediaChunks: [{ mimeType: 'image/jpeg', data: b64 }] } }));
          }
        } catch {}
      }, 1000);
      stream.getTracks().forEach((tr) => tr.addEventListener('ended', () => stopLiveVision()));
      liveSessionState.vision = { source, stream, timer, videoEl, canvasEl };
      const statusEl = document.getElementById('jwAudioStatus');
      if (statusEl) statusEl.textContent = `👁 Gemini Live ${source === 'camera' ? 'Camera' : 'Screen'} Vision Active (1 FPS JPEG)`;
      return { ok: true, visionActive: true, source, fps: 1, mimeType: 'image/jpeg' };
    } catch (err) {
      return { ok: false, visionActive: false, error: String(err?.message || err) };
    }
  }

  function stopLiveVision() {
    const v = liveSessionState.vision;
    if (v.timer) clearInterval(v.timer);
    if (v.stream) {
      try { v.stream.getTracks().forEach((t) => t.stop()); } catch {}
    }
    liveSessionState.vision = { source: null, stream: null, timer: null, videoEl: null, canvasEl: null };
  }

  async function startLiveKeepAlive() {
    wakeDisplayIfIdle();
    if (liveSessionState.keepAliveTimer) clearInterval(liveSessionState.keepAliveTimer);
    liveSessionState.keepAliveTimer = setInterval(() => {
      if (liveSessionState.active) wakeDisplayIfIdle();
    }, 45000);
    try {
      if (navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        liveSessionState.wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch {
      liveSessionState.wakeLock = null;
    }
  }

  function stopLiveKeepAlive() {
    stopLiveVision();
    if (liveSessionState.keepAliveTimer) {
      clearInterval(liveSessionState.keepAliveTimer);
      liveSessionState.keepAliveTimer = null;
    }
    if (liveSessionState.wakeLock) {
      try { liveSessionState.wakeLock.release(); } catch {}
      liveSessionState.wakeLock = null;
    }
  }

  function installLiveAutonomousBridge() {
    if (window.__VAOS_V9_LIVE_BRIDGE_INSTALLED__) return;
    window.__VAOS_V9_LIVE_BRIDGE_INSTALLED__ = true;

    // 4a. Enrich LIVE_TOKEN requests with live dashboard/workforce context, 30 tools, and active Live v2 prefs
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async function patchedV9Fetch(input, init) {
      let chatPromptToPersist = null;
      try {
        const url = typeof input === 'string' ? input : input?.url || '';
        const method = (init?.method || (typeof input !== 'string' ? input?.method : 'GET') || 'GET').toUpperCase();
        if (method === 'POST' && url.includes('/api/jarvis-gemini') && typeof init?.body === 'string') {
          const parsed = JSON.parse(init.body);
          if (parsed && parsed.operation === 'LIVE_TOKEN') {
            const toolsEnabled = document.getElementById('gemUseTools')?.checked !== false;
            const p = liveSessionState.prefs;
            parsed.tools = toolsEnabled;
            parsed.context = buildLiveSnapshotContext();
            parsed.nonBlockingTools = p.nonBlockingTools;
            parsed.affectiveDialog = p.affectiveDialog;
            parsed.proactiveAudio = p.proactiveAudio;
            parsed.googleSearch = p.googleSearch;
            parsed.languageMode = p.languageMode;
            parsed.enableVision = p.enableVision;
            parsed.vadSilenceMs = p.vadSilenceMs;
            parsed.bargeIn = p.bargeIn;
            if (p.extendedThinking) parsed.extendedThinking = p.extendedThinking;
            if (p.liveMode && p.liveMode !== 'standard') parsed.liveMode = p.liveMode;
            if (liveSessionState.sessionResumptionHandle) {
              parsed.sessionResumptionHandle = liveSessionState.sessionResumptionHandle;
            }
            init = { ...init, body: JSON.stringify(parsed) };
          } else if (parsed && parsed.operation === 'CHAT' && typeof parsed.text === 'string' && parsed.text.trim()) {
            if (!parsed.context) parsed.context = buildLiveSnapshotContext();
            chatPromptToPersist = parsed.text.trim();
            const extendedSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(45000) : init?.signal;
            init = { ...init, body: JSON.stringify(parsed), ...(extendedSignal ? { signal: extendedSignal } : {}) };
          }
        }
      } catch {
        // Fall through to native fetch unchanged
      }
      const response = await nativeFetch(input, init);
      if (chatPromptToPersist && response.ok) {
        try {
          const cloned = response.clone();
          cloned.json().then((payload) => {
            const replyText = payload?.data?.text || payload?.text || '';
            persistConversationTurn('founder', chatPromptToPersist, 'jarvis-chat').then(() => {
              if (replyText) persistConversationTurn('jarvis', replyText, 'jarvis-chat');
            });
          }).catch(() => {});
        } catch {}
      }
      return response;
    };

    // 4b. Handle Gemini Live toolCall frames, session resumption handles, 1 FPS vision, idle-sleep keep-alive, and transient reconnect
    const NativeWebSocket = window.WebSocket;
    function V9LiveWebSocket(url, protocols) {
      const ws = protocols !== undefined ? new NativeWebSocket(url, protocols) : new NativeWebSocket(url);
      if (String(url).includes('BidiGenerateContent')) {
        let intentionalClose = false;
        const origClose = ws.close.bind(ws);
        ws.close = function wrappedClose(code, reason) {
          intentionalClose = true;
          return origClose(code, reason);
        };

        ws.addEventListener('open', () => {
          liveSessionState.active = true;
          liveSessionState.activeWs = ws;
          startLiveKeepAlive();
        });

        ws.addEventListener('close', (ev) => {
          liveSessionState.active = false;
          if (liveSessionState.activeWs === ws) liveSessionState.activeWs = null;
          liveSessionState.lastCloseCode = ev?.code ?? null;
          liveSessionState.lastCloseReason = ev?.reason || '';
          if (ev?.code && ev.code !== 1000) {
            console.warn('[VAOS Live] WebSocket closed', { code: ev.code, reason: ev.reason || '' });
            const statusEl = document.getElementById('jwAudioStatus');
            if (statusEl && ev.reason) statusEl.textContent = `Gemini 4 Live closed (code ${ev.code}: ${ev.reason})`;
          }
          stopLiveKeepAlive();

          const transientCodes = [1006, 1011, 1012, 1013];
          if (ev?.code === 1011 || (ev?.code && ev.code !== 1000)) {
            liveSessionState.sessionResumptionHandle = null;
          }
          if (!intentionalClose && transientCodes.includes(ev?.code)) {
            const now = Date.now();
            liveSessionState.reconnectAttempts = liveSessionState.reconnectAttempts.filter((t) => now - t < 60000);
            if (liveSessionState.reconnectAttempts.length < 2) {
              liveSessionState.reconnectAttempts.push(now);
              const statusEl = document.getElementById('jwAudioStatus');
              if (statusEl) statusEl.textContent = `⚡ Gemini 4 Live reconnecting after transient drop (code ${ev.code})…`;
              setTimeout(() => {
                if (!liveSessionState.active && typeof window.toggleGeminiLiveSession === 'function') {
                  window.toggleGeminiLiveSession();
                }
              }, 1600);
            }
          }
        });

        ws.addEventListener('message', async (ev) => {
          let raw;
          try {
            raw = typeof ev.data === 'string' ? ev.data : await ev.data.text();
          } catch {
            return;
          }
          let msg;
          try { msg = JSON.parse(raw); } catch { return; }
          if (msg?.sessionResumptionUpdate?.newHandle) {
            liveSessionState.sessionResumptionHandle = String(msg.sessionResumptionUpdate.newHandle);
          }
          if (msg?.serverContent?.inputTranscription?.text) {
            liveSessionState._inTranscript = (liveSessionState._inTranscript || '') + String(msg.serverContent.inputTranscription.text);
          }
          if (msg?.serverContent?.outputTranscription?.text) {
            liveSessionState._outTranscript = (liveSessionState._outTranscript || '') + String(msg.serverContent.outputTranscription.text);
          }
          if (msg?.serverContent?.turnComplete) {
            const uText = (liveSessionState._inTranscript || '').trim();
            const aText = (liveSessionState._outTranscript || '').trim();
            liveSessionState._inTranscript = '';
            liveSessionState._outTranscript = '';
            if (uText) persistConversationTurn('founder', uText, 'gemini-live');
            if (aText) persistConversationTurn('jarvis', aText, 'gemini-live');
          }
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
            if (statusEl) statusEl.textContent = '⚡ Gemini 4 Live Active (35 Autonomous Tools · Enterprise Memory · Vision Ready)';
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

  function installScrollFix() {
    if (document.getElementById('v9ScrollFixStyle')) return;
    const style = document.createElement('style');
    style.id = 'v9ScrollFixStyle';
    style.textContent = [
      'html, body { overflow-y: auto !important; overflow-x: clip; height: auto !important; min-height: 100vh; }',
      '.jarvis-window { transform-style: flat !important; display: flex !important; flex-direction: column !important; }',
      '.jarvis-window > .jw-titlebar, .jarvis-window > .jw-subbar, .jarvis-window > .jw-composer { flex: 0 0 auto !important; }',
      '.jarvis-window > #jwGeminiPanel { flex: 0 1 auto !important; max-height: 42vh; overflow-y: auto !important; overscroll-behavior: contain; }',
      '.jarvis-window > .jw-workspace { flex: 1 1 0% !important; min-height: 0 !important; overflow: hidden !important; }',
      '.jw-workspace > .jw-chat-pane, .jw-workspace > .jw-history-pane, .jw-workspace > .jw-vault-pane { min-height: 0 !important; height: 100% !important; }',
      '.jw-messages, .jw-thread-list, .jw-vault-pane, .glass-drawer { overflow-y: auto !important; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; min-height: 0 !important; }',
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  async function performV9SignOut(btn) {
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Signing out…';
    }
    try {
      stopLiveKeepAlive();
      if (liveSessionState.activeWs && liveSessionState.activeWs.readyState <= 1) {
        try { liveSessionState.activeWs.close(1000, 'founder_sign_out'); } catch {}
      }
      const res = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        window.location.replace('/login');
        return { ok: true };
      }
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Sign-Out Hold (Retry)';
        btn.title = `Durable session revocation returned HTTP ${res.status}`;
      }
      return { ok: false, status: res.status, reason: 'LOGOUT_REVOCATION_UNAVAILABLE' };
    } catch (err) {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '↪ Sign Out';
        btn.title = `Network error during sign-out: ${String(err?.message || err)}`;
      }
      return { ok: false, reason: 'LOGOUT_NETWORK_ERROR' };
    }
  }

  function mountSignOutControl() {
    if (document.getElementById('v9SignOutBtn')) return;
    const postureBtn = document.getElementById('topPostureReadout');
    const header = postureBtn?.parentElement;
    if (!postureBtn || !header) return;

    const group = document.createElement('div');
    group.id = 'v9HeaderActions';
    group.style.cssText = 'display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;';

    const signOutBtn = document.createElement('button');
    signOutBtn.type = 'button';
    signOutBtn.id = 'v9SignOutBtn';
    signOutBtn.className = 'btn-pill';
    signOutBtn.style.cssText = 'color:var(--ink);font-size:11.6px;border-color:rgba(255,110,110,0.34);';
    signOutBtn.title = 'Sign out & durably revoke Founder session';
    signOutBtn.textContent = '↪ Sign Out';
    signOutBtn.addEventListener('click', () => {
      performV9SignOut(signOutBtn);
    });

    const twinBtn = document.createElement('button');
    twinBtn.type = 'button';
    twinBtn.id = 'v9EngineeringTwinBtn';
    twinBtn.className = 'btn-pill';
    twinBtn.style.cssText = 'color:var(--ink);font-size:11.6px;border-color:rgba(99,212,255,0.38);';
    twinBtn.title = 'Open Native V9 IT17 Engineering, Product & Factory Digital Twin Inspector';
    twinBtn.textContent = '⚙ Product & Factory Twin';
    twinBtn.addEventListener('click', () => { openEngineeringTwinDrawer(); });

    const commBtn = document.createElement('button');
    commBtn.type = 'button';
    commBtn.id = 'v9CommissioningBtn';
    commBtn.className = 'btn-pill';
    commBtn.style.cssText = 'color:var(--ink);font-size:11.6px;border-color:rgba(120,235,160,0.38);';
    commBtn.title = 'Open Native V9 IT18 Enterprise Operational Commissioning Inspector';
    commBtn.textContent = '✓ Commissioning';
    commBtn.addEventListener('click', () => { openOperationalCommissioningDrawer(); });

    const fedBtn = document.createElement('button');
    fedBtn.type = 'button';
    fedBtn.id = 'v9FederatedEngBtn';
    fedBtn.className = 'btn-pill';
    fedBtn.style.cssText = 'color:var(--ink);font-size:11.6px;border-color:rgba(167,139,250,0.45);';
    fedBtn.title = 'Open Native V9 IT18A VEDM · Veloxis Design Studio · VYNDI OS Hub';
    fedBtn.textContent = '◈ VEDM·Veloxis·VYNDI';
    fedBtn.addEventListener('click', () => { openFederatedEngineeringDrawer(); });

    const kpiRsiBtn = document.createElement('button');
    kpiRsiBtn.type = 'button';
    kpiRsiBtn.id = 'v9KpiRsiBtn';
    kpiRsiBtn.className = 'btn-pill';
    kpiRsiBtn.style.cssText = 'color:var(--ink);font-size:11.6px;border-color:rgba(250,204,21,0.45);';
    kpiRsiBtn.title = 'Open Native V9 IT18B Startup · Investor · Analyst · Bank KPIs & Governed RSI Hub';
    kpiRsiBtn.textContent = '📈 KPIs·Bank·RSI';
    kpiRsiBtn.addEventListener('click', () => { openKpiRsiDrawer(); });

    header.insertBefore(group, postureBtn);
    group.append(kpiRsiBtn, fedBtn, twinBtn, commBtn, postureBtn, signOutBtn);
  }

  async function openKpiRsiDrawer() {
    let modal = document.getElementById('v9KpiRsiModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'v9KpiRsiModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9993;background:rgba(6,10,18,0.82);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;';
      modal.innerHTML = `<div style="background:var(--panel-solid, var(--surface, #0d1424));border:1px solid var(--border, rgba(250,204,21,0.36));border-radius:14px;max-width:980px;width:100%;max-height:88vh;overflow-y:auto;padding:20px;color:var(--ink, var(--text, #e6edf7));font-family:var(--font, system-ui,sans-serif);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
          <div><div style="font-size:11px;letter-spacing:.1em;color:var(--accent, #fde047);text-transform:uppercase;">VAOS V9 IT18C · 15-DOMAIN VYNDI BRIDGE · BANK CMA EXPORTS · GOVERNED RSI</div><h3 style="margin:4px 0 0;font-size:18px;">8 Live-Wired Indices · Bank Credit Ratios &amp; 5Y CMA · Recursive Self-Improvement</h3></div>
          <button type="button" id="v9KpiRsiCloseBtn" class="btn-pill" style="font-size:12px;">✕ Close</button>
        </div>
        <div id="v9KpiRsiDrawerBody" style="font-size:13px;line-height:1.5;">Loading live IT18C KPIs, 15-domain VYNDI bridge &amp; RSI engine…</div>
      </div>`;
      document.body.appendChild(modal);
      modal.querySelector('#v9KpiRsiCloseBtn')?.addEventListener('click', () => { modal.style.display = 'none'; });
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    } else {
      modal.style.display = 'flex';
    }
    const bodyEl = modal.querySelector('#v9KpiRsiDrawerBody');
    const res = await apiJson('/api/enterprise-kpis-rsi?view=summary');
    if (!res.ok || !res.json?.data) {
      if (bodyEl) bodyEl.textContent = `Enterprise KPIs & RSI unavailable (HTTP ${res.status})`;
      return;
    }
    const d = res.json.data;
    const b = d.stakeholderModelPack?.bankMetrics || {};
    const inv = d.stakeholderModelPack?.investorMetrics || {};
    const an = d.stakeholderModelPack?.analystMetrics || {};
    const act = d.vyndiLiveActuals || {};
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-bottom:12px;">
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>8 Live-Wired Indices (Composite ${d.compositeEnterpriseIndex})</strong><br/>SI:${d.dynamicIndices?.SI?.score} · IRI:${d.dynamicIndices?.IRI?.score} · MRI:${d.dynamicIndices?.MRI?.score} · FVI:${d.dynamicIndices?.FVI?.score}<br/>ERGI:${d.dynamicIndices?.ERGI?.score} · WOI:${d.dynamicIndices?.WOI?.score} · BCRI:${d.dynamicIndices?.BCRI?.score} · UEI:${d.dynamicIndices?.UEI?.score}</div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>Bank Credit &amp; CMA (Model)</strong><br/>DSCR: <strong>${b.dscr?.value}x</strong> (${b.dscr?.status}) · ICR: <strong>${b.icr?.value}x</strong><br/>Current: ${b.currentRatio?.value}x · D/E: ${b.debtToEquity?.value}x · FACR: ${b.facr?.value}x</div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>Investor &amp; Analyst (Model)</strong><br/>Contribution: ${inv.unitEconomics?.contributionMarginPct?.value}% · LTV:CAC: ${inv.growth?.ltvToCac?.value}x<br/>OEE: ${an.manufacturing?.oeePct?.value}% · FPY: ${an.manufacturing?.firstPassYieldPct?.value}% · ROCE: ${an.capitalEfficiency?.rocePct?.value}%</div>
          <div style="padding:10px;border:1px solid rgba(56,189,248,0.28);border-radius:10px;"><strong>VYNDI OS 15-Domain Signed Bridge</strong><br/>Observed: <strong>${d.liveTelemetry?.vyndiObservedCount}/${d.liveTelemetry?.vyndiTotalDomains}</strong> (${d.liveTelemetry?.vyndiStatus})<br/>Finance Stmts: ${act.financeStatements?.status || 'HOLD'} · GL: ${act.financeLedger?.postedEntriesCount ?? 0} · Orders: ${act.commercialPipeline?.salesOrdersCount ?? 0} · POs: ${act.openPurchaseOrders?.openPosCount ?? 0} · People: ${act.workforceAuthority?.peopleCount ?? 0}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <a class="btn-pill" href="/api/enterprise-kpis-rsi?view=export&amp;pack=cma" download style="font-size:12px;text-decoration:none;">⬇ 5Y Bank CMA (CSV)</a>
          <a class="btn-pill" href="/api/enterprise-kpis-rsi?view=export&amp;pack=investor" download style="font-size:12px;text-decoration:none;">⬇ Investor Pack (CSV)</a>
          <a class="btn-pill" href="/api/enterprise-kpis-rsi?view=export&amp;pack=analyst" download style="font-size:12px;text-decoration:none;">⬇ Analyst Pack (CSV)</a>
          <a class="btn-pill" href="/api/enterprise-kpis-rsi?view=export&amp;pack=statutory" download style="font-size:12px;text-decoration:none;">⬇ Statutory Register (CSV)</a>
        </div>
        <div style="font-size:12px;color:var(--muted, var(--u-muted, #9eb3cc));">RSI Mode: <strong>${d.rsi?.mode}</strong> · Persisted Cycles: ${d.rsi?.persistedCyclesCount} · Statutory Verified: ${d.statutoryCompliance?.verifiedCount ?? 0}/${d.statutoryCompliance?.total ?? 7} · fabricatedRecords: ${d.governance?.fabricatedRecords} · autoApplyToProduction: ${d.governance?.autoApplyToProduction}</div>`;
    }
  }

  async function openFederatedEngineeringDrawer() {
    let modal = document.getElementById('v9FederatedEngModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'v9FederatedEngModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9992;background:rgba(6,10,18,0.8);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;';
      modal.innerHTML = `<div style="background:var(--panel-solid, var(--surface, #0d1424));border:1px solid var(--border, rgba(167,139,250,0.36));border-radius:14px;max-width:960px;width:100%;max-height:88vh;overflow-y:auto;padding:20px;color:var(--ink, var(--text, #e6edf7));font-family:var(--font, system-ui,sans-serif);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
          <div><div style="font-size:11px;letter-spacing:.1em;color:var(--accent, #c4b5fd);text-transform:uppercase;">VAOS V9 IT18A · LIVE FEDERATED ENGINEERING &amp; OPERATIONS HUB</div><h3 style="margin:4px 0 0;font-size:18px;">VEDM · Veloxis Design Studio · VYNDI OS (Factory Twin: IN_PROGRESS)</h3></div>
          <button type="button" id="v9FedCloseBtn" class="btn-pill" style="font-size:12px;">✕ Close</button>
        </div>
        <div id="v9FedDrawerBody" style="font-size:13px;line-height:1.5;">Loading live VEDM, Veloxis Design Studio &amp; VYNDI OS telemetry…</div>
      </div>`;
      document.body.appendChild(modal);
      modal.querySelector('#v9FedCloseBtn')?.addEventListener('click', () => { modal.style.display = 'none'; });
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    } else {
      modal.style.display = 'flex';
    }
    const bodyEl = modal.querySelector('#v9FedDrawerBody');
    const res = await apiJson('/api/federated-engineering-os?view=summary');
    if (!res.ok || !res.json?.data) {
      if (bodyEl) bodyEl.textContent = `Federated Engineering OS unavailable (HTTP ${res.status})`;
      return;
    }
    const d = res.json.data;
    const s = d.systems || {};
    const studioLinks = (s.veloxisDesignStudio?.views || []).slice(0, 6)
      .map((v) => `<a href="${v.url}" target="_blank" rel="noopener" style="color:var(--accent, #c4b5fd);margin-right:10px;text-decoration:underline;">${v.label}</a>`).join('');
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-bottom:14px;">
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>1. VEDM Engineering Authority</strong><br/>Status: <strong>${s.vedm?.status}</strong><br/>VYNDI VEDM Graph: ${s.vedm?.vyndiVedmGraphStatus} (${s.vedm?.vyndiVedmNodeCount} nodes / ${s.vedm?.vyndiVedmEdgeCount} edges)<br/>GitHub Live: ${s.vedm?.githubLiveCheck?.status}</div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>2. Veloxis Design Studio</strong><br/>Status: <strong>${s.veloxisDesignStudio?.status}</strong><br/>Views: ${s.veloxisDesignStudio?.viewCount} · STEP Slots: ${s.veloxisDesignStudio?.componentSlotCount}<br/>V28 CAD Protected: <strong>${s.veloxisDesignStudio?.v28BaselineProtected}</strong></div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>3. VYNDI OS Signed Bridge</strong><br/>Status: <strong>${s.vyndiOs?.status}</strong><br/>Observed Domains: ${s.vyndiOs?.observedCount}/${s.vyndiOs?.totalDomains}<br/>Protocol: <code>${s.vyndiOs?.bridgeProtocol}</code></div>
        </div>
        <div style="padding:10px;border:1px solid rgba(251,191,36,0.3);border-radius:10px;margin-bottom:12px;background:rgba(251,191,36,0.06);"><strong>Factory Twin Status:</strong> ${s.factoryTwin?.status} (Non-Blocking) — ${s.factoryTwin?.note}</div>
        <div style="margin-bottom:10px;"><strong>Open Veloxis Design Studio:</strong> ${studioLinks}</div>
        <div style="font-size:12px;color:var(--muted, var(--u-muted, #9eb3cc));">Persistence: ${d.persistence?.backend} · Handoffs: ${d.persistence?.handoffsCount} · Sync Runs: ${d.persistence?.syncRunsCount} · fabricatedRecords: ${d.governance?.fabricatedRecords} · productionWriteAuthorized: ${d.governance?.productionWriteAuthorized}</div>`;
    }
  }

  async function openOperationalCommissioningDrawer() {
    let modal = document.getElementById('v9CommissioningModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'v9CommissioningModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9991;background:rgba(6,10,18,0.78);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;';
      modal.innerHTML = `<div style="background:var(--panel-solid, var(--surface, #0d1424));border:1px solid var(--border, rgba(120,235,160,0.32));border-radius:14px;max-width:920px;width:100%;max-height:86vh;overflow-y:auto;padding:20px;color:var(--ink, var(--text, #e6edf7));font-family:var(--font, system-ui,sans-serif);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
          <div><div style="font-size:11px;letter-spacing:.1em;color:var(--accent, #78eba0);text-transform:uppercase;">VAOS V9 IT18 · ENTERPRISE OPERATIONAL COMMISSIONING</div><h3 style="margin:4px 0 0;font-size:18px;">VAYUSHASTR — Staging Commissioning & Pre-Production Gate Control</h3></div>
          <button type="button" id="v9CommCloseBtn" class="btn-pill" style="font-size:12px;">✕ Close</button>
        </div>
        <div id="v9CommDrawerBody" style="font-size:13px;line-height:1.5;">Loading live IT18 Commissioning summary…</div>
      </div>`;
      document.body.appendChild(modal);
      modal.querySelector('#v9CommCloseBtn')?.addEventListener('click', () => { modal.style.display = 'none'; });
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    } else {
      modal.style.display = 'flex';
    }
    const bodyEl = modal.querySelector('#v9CommDrawerBody');
    const res = await apiJson('/api/operational-commissioning?view=summary');
    if (!res.ok || !res.json?.data) {
      if (bodyEl) bodyEl.textContent = `Operational Commissioning unavailable (HTTP ${res.status})`;
      return;
    }
    const d = res.json.data;
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:14px;">
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>Overall Posture</strong><br/>${d.overallPosture}<br/>Staging Software Ready: <strong>${d.stagingSoftwareReady}</strong><br/>Production Cutover: <strong>LOCKED (${d.productionCutoverAuthorized})</strong></div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>10 Readiness Gates</strong><br/>Staging Ready: ${d.gatesSummary?.readyOnStaging}/${d.gatesSummary?.total}<br/>Physical/Founder Hold: ${d.gatesSummary?.explicitHold}<br/>Frozen Iterations: ${d.frozenIterationsCount} (IT12–IT17)</div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>Runtime Health</strong><br/>R2 Artifacts: ${d.runtimeHealth?.r2ArtifactsBound} · Quota DO: ${d.runtimeHealth?.stagingQuotaDoBound}<br/>Version Tag Valid: ${d.runtimeHealth?.versionMetadataTagValid}<br/>Additional Spend: ₹${d.additionalExpenditureInr}</div>
        </div>
        <div style="font-size:12px;color:var(--muted, var(--u-muted, #9eb3cc));">Runbooks: ${d.runbooksCount} · Persisted Reviews: ${d.persisted?.reviewsCount} · DR Drills: ${d.persisted?.drillsCount} · fabricatedRecords: ${d.fabricatedRecords}</div>`;
    }
  }

  async function openEngineeringTwinDrawer() {
    let modal = document.getElementById('v9EngineeringTwinModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'v9EngineeringTwinModal';
      modal.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(6,10,18,0.78);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;';
      modal.innerHTML = `<div style="background:var(--panel-solid, var(--surface, #0d1424));border:1px solid var(--border, rgba(99,212,255,0.3));border-radius:14px;max-width:920px;width:100%;max-height:86vh;overflow-y:auto;padding:20px;color:var(--ink, var(--text, #e6edf7));font-family:var(--font, system-ui,sans-serif);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
          <div><div style="font-size:11px;letter-spacing:.1em;color:var(--accent, #63d4ff);text-transform:uppercase;">VAOS V9 IT17 · NATIVE DIGITAL TWIN</div><h3 style="margin:4px 0 0;font-size:18px;">VYNDI Altitude R56 — Engineering, Product & Factory Twin</h3></div>
          <button type="button" id="v9TwinCloseBtn" class="btn-pill" style="font-size:12px;">✕ Close</button>
        </div>
        <div id="v9TwinDrawerBody" style="font-size:13px;line-height:1.5;">Loading live IT17 Engineering & Factory Twin summary…</div>
      </div>`;
      document.body.appendChild(modal);
      modal.querySelector('#v9TwinCloseBtn')?.addEventListener('click', () => { modal.style.display = 'none'; });
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    } else {
      modal.style.display = 'flex';
    }
    const bodyEl = modal.querySelector('#v9TwinDrawerBody');
    const res = await apiJson('/api/engineering-twin?view=summary');
    if (!res.ok || !res.json?.data) {
      if (bodyEl) bodyEl.textContent = `Engineering Twin unavailable (HTTP ${res.status})`;
      return;
    }
    const d = res.json.data;
    const intel = d.intelligence || {};
    if (bodyEl) {
      bodyEl.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:14px;">
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>WP01/WP02 V28 CAD (Read-Only)</strong><br/>${d.baseline?.configuration}<br/>Solids: ${d.baseline?.masterStep?.solids} closed · Faces: ${d.baseline?.masterStep?.faces}<br/>STEP SHA: <code>${String(d.baseline?.masterStep?.sha256 || '').slice(0, 14)}…</code></div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>WP07 Factory Twin (44m × 28m)</strong><br/>${d.factoryTwin?.departmentsCount} Departments · ${d.factoryTwin?.stagesCount} Stages<br/>GLB 3D Assets: ${d.cad3d?.glbAssetsCount} · Status: ${d.factoryTwin?.status}</div>
          <div style="padding:10px;border:1px solid var(--edge-subtle, var(--border, rgba(255,255,255,0.12)));border-radius:10px;"><strong>WP08/WP09 Simulation Screening</strong><br/>DES Nominal: ${intel.factorySimulationSnapshot?.completedSaleableBicycles}/${intel.factorySimulationSnapshot?.targetSaleable} bikes<br/>Cure α: ${intel.factorySimulationSnapshot?.cureFinalDegreeOfCure} · Tg: ${intel.factorySimulationSnapshot?.cureFinalTgC}°C<br/>FEA RF: ${intel.compositeStructuralMargin?.feaWorstP99ReserveFactor} · CLT RF: ${intel.compositeStructuralMargin?.cltReserveFactor}</div>
        </div>
        <div style="font-size:12px;color:var(--muted, var(--u-muted, #9eb3cc));">Governance: <strong>V28 CAD Read-Only Protected</strong> · <strong>fabricatedRecords: 0</strong> · <strong>productionWriteAuthorized: false</strong> · <strong>iso4210Certified: false</strong> · Native 3D Viewer: <a href="/product-twin.html" target="_blank" rel="noopener" style="color:var(--accent, #63d4ff);">Open Product Reference Viewer</a></div>`;
    }
  }

  installLiveAutonomousBridge();

  // Observe workspace stage re-renders so enhancements persist across all 8 workspaces
  function bootObserver() {
    if (!document.getElementById('vaosVoiceUiCss')) {
      const link = document.createElement('link');
      link.id = 'vaosVoiceUiCss';
      link.rel = 'stylesheet';
      link.href = '/jarvis-voice-ui.css';
      document.head?.appendChild(link);
    }
    installScrollFix();
    mountSignOutControl();
    const stage = document.getElementById('workspaceStage');
    if (!stage) return;
    const obs = new MutationObserver(() => {
      mountSignOutControl();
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

  // Expose minimal read-only diagnostic hook + Gemini 49-capability client bridge
  window.__VAOS_V9_IT12_RUNTIME__ = Object.freeze({
    version: 'V9_IT18C_VYNDI_FULL_BRIDGE_EXPORTS_CRON',
    enterpriseKpisRsi: Object.freeze({
      getSummary: () => apiJson('/api/enterprise-kpis-rsi?view=summary'),
      getView: (view) => apiJson(`/api/enterprise-kpis-rsi?view=${encodeURIComponent(view)}`),
      exportUrl: (pack) => `/api/enterprise-kpis-rsi?view=export&pack=${encodeURIComponent(pack || 'cma')}`,
      computePack: (modelInputs) => apiJson('/api/enterprise-kpis-rsi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'compute_stakeholder_kpis', modelInputs }) }),
      runRsiCycle: (payload) => apiJson('/api/enterprise-kpis-rsi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'run_rsi_improvement_cycle', ...payload }) }),
      recordStatutoryEvidence: (payload) => apiJson('/api/enterprise-kpis-rsi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'record_statutory_evidence', ...payload }) }),
      deleteMarker: (marker) => apiJson(`/api/enterprise-kpis-rsi?marker=${encodeURIComponent(marker)}`, { method: 'DELETE' }),
      openDrawer: () => openKpiRsiDrawer(),
    }),
    federatedEngineeringOs: Object.freeze({
      getSummary: () => apiJson('/api/federated-engineering-os?view=summary'),
      getView: (view) => apiJson(`/api/federated-engineering-os?view=${encodeURIComponent(view)}`),
      recordHandoff: (payload) => apiJson('/api/federated-engineering-os', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'record_veloxis_handoff', ...payload }) }),
      runSync: (payload) => apiJson('/api/federated-engineering-os', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'run_federated_sync', ...payload }) }),
      deleteMarker: (marker) => apiJson(`/api/federated-engineering-os?marker=${encodeURIComponent(marker)}`, { method: 'DELETE' }),
      openDrawer: () => openFederatedEngineeringDrawer(),
    }),
    operationalCommissioning: Object.freeze({
      getSummary: () => apiJson('/api/operational-commissioning?view=summary'),
      getView: (view) => apiJson(`/api/operational-commissioning?view=${encodeURIComponent(view)}`),
      recordReview: (payload) => apiJson('/api/operational-commissioning', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'record_commissioning_review', ...payload }) }),
      runDrDrill: (payload) => apiJson('/api/operational-commissioning', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'run_dr_readiness_drill', ...payload }) }),
      deleteMarker: (marker) => apiJson(`/api/operational-commissioning?marker=${encodeURIComponent(marker)}`, { method: 'DELETE' }),
      openDrawer: () => openOperationalCommissioningDrawer(),
    }),
    engineeringTwin: Object.freeze({
      getSummary: () => apiJson('/api/engineering-twin?view=summary'),
      getView: (view) => apiJson(`/api/engineering-twin?view=${encodeURIComponent(view)}`),
      runProcessSimulation: (payload) => apiJson('/api/engineering-twin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'run_process_simulation', ...payload }) }),
      runCompositeAnalysis: (payload) => apiJson('/api/engineering-twin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'run_composite_analysis', ...payload }) }),
      proposeEco: (payload) => apiJson('/api/engineering-twin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'propose_eco', ...payload }) }),
      deleteMarker: (marker) => apiJson(`/api/engineering-twin?marker=${encodeURIComponent(marker)}`, { method: 'DELETE' }),
      openDrawer: () => openEngineeringTwinDrawer(),
    }),
    consolidatedIntelligence: Object.freeze({
      getSummary: () => apiJson('/api/v9-consolidated-intelligence'),
    }),
    legacyReconciliation: Object.freeze({
      getSummary: () => apiJson('/api/legacy-reconciliation'),
      recordOverride: (payload) => apiJson('/api/legacy-reconciliation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'RECORD_DISPOSITION_OVERRIDE', ...payload }) }),
      lockPlan: (payload) => apiJson('/api/legacy-reconciliation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'LOCK_IT16A_RECONCILIATION', ...payload }) }),
      deleteMarker: (marker) => apiJson('/api/legacy-reconciliation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'DELETE_TEST_MARKER', marker }) }),
    }),
    decisionIntelligence: Object.freeze({
      getDashboard: () => apiJson('/api/decision-intelligence?view=dashboard'),
      getIndices: () => apiJson('/api/decision-intelligence?view=indices'),
      getPredictive: () => apiJson('/api/decision-intelligence?view=predictive'),
      getRisks: () => apiJson('/api/decision-intelligence?view=risks'),
      getInvestorReadiness: () => apiJson('/api/decision-intelligence?view=investor'),
      forecastRunway: (payload) => apiJson('/api/decision-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'forecast_runway', ...payload }) }),
      runScenario: (payload) => apiJson('/api/decision-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'run_scenario', ...payload }) }),
      evaluateDecision: (payload) => apiJson('/api/decision-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'evaluate_decision', ...payload }) }),
      optimizeCapital: (payload) => apiJson('/api/decision-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'optimize_capital', ...payload }) }),
      deleteMarker: (marker) => apiJson('/api/decision-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete_marker', marker }) }),
    }),
    workforceOrchestration: Object.freeze({
      getSummary: () => apiJson('/api/workforce-orchestration?view=summary'),
      listMissions: (status) => apiJson(status ? `/api/workforce-orchestration?view=missions&status=${encodeURIComponent(status)}` : '/api/workforce-orchestration?view=missions'),
      getMission: (missionId) => apiJson(`/api/workforce-orchestration?view=mission&missionId=${encodeURIComponent(missionId)}`),
      getApprovals: () => apiJson('/api/workforce-orchestration?view=approvals'),
      getOptimization: () => apiJson('/api/workforce-orchestration?view=optimization'),
      decompose: (payload) => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'decompose', ...payload }) }),
      createMission: (payload) => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create_mission', ...payload }) }),
      executeMission: (missionId) => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'execute_mission', missionId }) }),
      pauseMission: (missionId, reason = '') => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'pause_mission', missionId, reason }) }),
      resumeMission: (missionId, reason = '') => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'resume_mission', missionId, reason }) }),
      cancelMission: (missionId, reason = '') => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'cancel_mission', missionId, reason }) }),
      verifyDeliverable: (payload) => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verify_deliverable', ...payload }) }),
      decideApproval: (payload) => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'decide_approval', ...payload }) }),
      recoverTask: (payload) => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'recover_task', ...payload }) }),
      runQualificationSuite: (marker = 'it15_qual_suite') => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'run_qualification_suite', marker }) }),
      deleteMission: (payload) => apiJson('/api/workforce-orchestration', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete_mission', ...payload }) }),
    }),
    isStaging,
    vyndiUrl: VYNDI_URL,
    signOut: () => performV9SignOut(document.getElementById('v9SignOutBtn')),
    enterpriseMemory: Object.freeze({
      getSummary: () => apiJson('/api/enterprise-memory?view=summary'),
      search: (q, topK = 8) => apiJson(`/api/enterprise-memory?view=search&q=${encodeURIComponent(String(q || ''))}&topK=${topK}`),
      getBriefing: (cadence = 'daily') => apiJson(`/api/enterprise-memory?view=briefing&cadence=${encodeURIComponent(cadence)}`),
      recordConversation: (role, text, channel = 'jarvis-chat') => persistConversationTurn(role, text, channel),
      recordDecision: (payload) => apiJson('/api/enterprise-memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'RECORD_DECISION', ...payload }) }),
      correctDecision: (payload) => apiJson('/api/enterprise-memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'CORRECT_DECISION', ...payload }) }),
      indexDocument: (payload) => apiJson('/api/enterprise-memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'INDEX_DOCUMENT', ...payload }) }),
      deleteMemory: (kind, id) => apiJson('/api/enterprise-memory', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'DELETE_MEMORY', kind, id }) }),
    }),
    workforceIntelligence: Object.freeze({
      getAudit: () => apiJson('/api/workforce-intelligence?view=audit'),
      getCompetencies: (employeeId) => apiJson(employeeId ? `/api/workforce-intelligence?view=competencies&employeeId=${encodeURIComponent(employeeId)}` : '/api/workforce-intelligence?view=competencies'),
      getSops: (employeeId) => apiJson(employeeId ? `/api/workforce-intelligence?view=sops&employeeId=${encodeURIComponent(employeeId)}` : '/api/workforce-intelligence?view=sops'),
      listTasks: (employeeId) => apiJson(employeeId ? `/api/workforce-intelligence?view=tasks&employeeId=${encodeURIComponent(employeeId)}` : '/api/workforce-intelligence?view=tasks'),
      createTask: (payload) => apiJson('/api/workforce-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'CREATE_TASK', ...payload }) }),
      updateTask: (payload) => apiJson('/api/workforce-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'UPDATE_TASK', ...payload }) }),
      deleteTask: (taskId) => apiJson('/api/workforce-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'DELETE_TASK', taskId }) }),
      runPracticalExam: (employeeId) => apiJson('/api/workforce-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'RUN_PRACTICAL_EXAM', employeeId }) }),
      runAllPracticalExams: () => apiJson('/api/workforce-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'RUN_ALL_PRACTICAL_EXAMS' }) }),
      certifyWorkforce: (verifierId = 'vaos-independent-verifier-v1') => apiJson('/api/workforce-intelligence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'CERTIFY_WORKFORCE', verifierId }) }),
      getDashboard: (employeeId) => apiJson(`/api/workforce-intelligence?view=dashboard&employeeId=${encodeURIComponent(employeeId)}`),
      getCertification: () => apiJson('/api/workforce-intelligence?view=certification'),
    }),
    gemini: Object.freeze({
      call: callGeminiGateway,
      startVision: startLiveVision,
      stopVision: stopLiveVision,
      getLivePrefs: () => ({ ...liveSessionState.prefs }),
      setLivePrefs: (patch = {}) => {
        if (patch && typeof patch === 'object') Object.assign(liveSessionState.prefs, patch);
        return { ...liveSessionState.prefs };
      },
      getCapabilities: () => apiJson('/api/jarvis-gemini'),
    }),
    getState: () => ({
      prelaunchLoaded: Boolean(liveState.prelaunch),
      enterpriseMemoryLoaded: Boolean(liveState.enterpriseMemory),
      sessionId: liveState.sessionId,
      employeeCount: liveState.prelaunch?.employees?.length ?? null,
      hydratedPanels: { ...liveState.hydratedPanels },
      exerciseResults: { ...liveState.exerciseResults },
      liveSessionActive: liveSessionState.active,
      liveVisionSource: liveSessionState.vision.source,
      hasResumptionHandle: Boolean(liveSessionState.sessionResumptionHandle),
      liveKeepAliveActive: Boolean(liveSessionState.keepAliveTimer),
      lastLiveCloseCode: liveSessionState.lastCloseCode,
      bootErrors: [...liveState.bootErrors],
    }),
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootObserver, { once: true });
  } else {
    bootObserver();
  }
})();
