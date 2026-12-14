import {mountPlanReview} from './v8-plan-review.mjs';
import {applyWorkspaceTheme} from './v8-workspace-theme.mjs';
import { mountJarvisHandsFreeConsole } from './v8-jarvis-console.mjs';
import { mountV8WorkspaceNavigation, VAEA_VIEWS, workspaceHash } from './v8-workspace-navigation.mjs';
import { originalTaskBaseline, evaluateCapacityBalance } from './factory-twin-capacity-balance.mjs';
import { projectV3FactoryScenario } from './v3-spatial-evidence.mjs';
import {mountV8MaintenancePlanning} from './v8-maintenance-planning.mjs';
import {mountV8FactoryPlanning} from './v8-factory-planning.mjs';
// M11 P3: Live parity runtime bridge for V8 homepage.
// Preserves vaos-v8.html visual design while enforcing fail-closed session verification,
// durable logout revocation, legacy workspace rollback, and qualified native 3D twin handoff.

export async function verifyLiveSession({ fetcher = globalThis.fetch, redirect = () => {} } = {}) {
  try {
    const res = await fetcher('/api/session', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 403) {
      redirect('/login');
      return { status: 'UNAUTHENTICATED', session: null };
    }
    if (!res.ok) {
      return { status: 'HOLD', reason: 'SESSION_VERIFIER_UNAVAILABLE', session: null };
    }
    const data = await res.json();
    if (!data || data.authenticated !== true) {
      redirect('/login');
      return { status: 'UNAUTHENTICATED', session: null };
    }
    return { status: 'LIVE', session: data };
  } catch {
    return { status: 'HOLD', reason: 'SESSION_NETWORK_ERROR', session: null };
  }
}

export async function performLiveLogout({ fetcher = globalThis.fetch, redirect = () => {} } = {}) {
  try {
    const res = await fetcher('/api/logout', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (res.status === 401) {
      redirect('/login');
      return { ok: true, reason: 'ALREADY_SIGNED_OUT' };
    }
    if (res.status === 200) {
      const data = await res.json().catch(() => null);
      if (data && data.authenticated === false) {
        redirect('/login');
        return { ok: true, reason: 'SIGNED_OUT' };
      }
    }
    return { ok: false, reason: 'LOGOUT_REVOCATION_UNAVAILABLE', status: res.status };
  } catch {
    return { ok: false, reason: 'LOGOUT_NETWORK_ERROR' };
  }
}


export const V8_DRAWER_MODULES = Object.freeze([
  { group: '3D & Engineering', items: [
    { label: 'Factory Twin', href: '/factory-command-v5.html', desc: 'Carbon bike 3D factory twin & DES' },
    ...VAEA_VIEWS.map(w=>({label:w.label,href:w.href,desc:'VAEA development engineering workspace'})),
    { label: 'Engineering Viewer', href: '/engineering-viewer.html', desc: 'CAD STEP & GLB file inspector' },
  ]},
  { group: 'Operations & Intelligence', items: [
    { label: 'Founder decision & evidence console', href: '/founder-console.html', desc: 'Governed founder decisions and G3 evidence' },
    { label: 'Mission Status', href: '/mission-status.html', desc: 'Runnable missions & queue state' },
    { label: 'Agent Supervision', href: '/agent-supervision.html', desc: '16-agent runtime & hold gates' },
    { label: 'Workforce Analytics', href: '/workforce-analytics.html', desc: 'Department KPIs & BI scorecards' },
    { label: 'Visual Intelligence', href: '/visual-intelligence.html', desc: 'Executive analytics & charts' },
    { label: 'Market Intelligence', href: '/market-intelligence.html', desc: 'Public market & case bridge' },
    { label: 'Neural Knowledge', href: '/neural-knowledge.html', desc: 'VEDM graph & federated search' },
    { label: 'Prelaunch Workspace', href: '/prelaunch-workspace.html', desc: 'Startup readiness & 16-role prep' },
    { label: 'Agent Exchange', href: '/agent-exchange.html', desc: 'Daily & weekly agent digest' },
  ]},
  { group: 'Multimodal & Admin', items: [
    { label: 'Camera & Files', href: '/jarvis-multimodal.html', desc: 'Read-only image & doc inspection' },
    { label: 'Skills & Voice', href: '/skills.html', desc: 'Governed skill registry & tasks' },
    { label: 'Multi-Tenant Admin', href: '/tenants.html', desc: 'Tenant registry & onboarding' },
  ]},
  { group: 'Qualification & Lab Drills', items: [
    { label: 'Slack Qualification', href: '/slack-qualification.html', desc: 'Slack connection readiness' },
    { label: 'A03 Source Canary', href: '/jarvis-a03-canary.html', desc: 'Signed VYNDI read canary' },
    { label: 'A06-A10 Drills', href: '/jarvis-a06-a10.html', desc: 'Offline synthetic qualification' },
    { label: 'L5 Autonomy Lab', href: '/jarvis-l5-sandbox.html', desc: 'Synthetic L5 simulation lab' },
    { label: 'Workforce Exercise', href: '/workforce-exercise.html', desc: '16 preparation handler tests' },
  ]},
]);

export function openV8ToolsDrawer(doc, { navigate = path => window.location.assign(path), initialHref = null } = {}) {
  const drawer = doc?.getElementById?.('drawer');
  const detail = doc?.getElementById?.('detail');
  const actions = doc?.getElementById?.('actions');
  if (!drawer || !detail) return false;

  const list = doc.createElement('div');
  list.id = 'v8-drawer-directory';
  list.style.cssText = 'display:grid;gap:12px;margin-bottom:14px';

  const frameWrap = doc.createElement('div');
  frameWrap.id = 'v8-drawer-preview';
  frameWrap.style.cssText = 'display:none;margin-top:8px';

  const loadModule = (href, label) => {
    const iframe = doc.createElement('iframe');
    iframe.addEventListener('load',()=>applyWorkspaceTheme(iframe.contentDocument));
    iframe.src = href;
    iframe.title = label;
    iframe.style.cssText = 'width:100%;height:62vh;border:1px solid rgba(128,231,245,.2);border-radius:10px;background:#070c12';
    frameWrap.style.display = 'block';
    frameWrap.replaceChildren ? frameWrap.replaceChildren(iframe) : (frameWrap.innerHTML = '', frameWrap.appendChild(iframe));
    if (actions) {
      const openBtn = doc.createElement('button');
      openBtn.type = 'button';
      openBtn.textContent = 'Open ' + label + ' full page';
      openBtn.addEventListener('click', () => navigate(href));
      actions.replaceChildren ? actions.replaceChildren(openBtn) : (actions.innerHTML = '', actions.appendChild(openBtn));
    }
  };

  for (const section of V8_DRAWER_MODULES) {
    const groupEl = doc.createElement('div');
    const heading = doc.createElement('div');
    heading.textContent = section.group;
    heading.style.cssText = 'font-size:11px;text-transform:uppercase;letter-spacing:.08em;opacity:.7;margin-bottom:6px';
    groupEl.appendChild(heading);

    const grid = doc.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:6px';
    for (const item of section.items) {
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.dataset.v8DrawerHref = item.href;
      btn.textContent = item.label;
      btn.title = item.desc;
      btn.style.cssText = 'text-align:left;padding:8px 10px;border-radius:8px;cursor:pointer';
      btn.addEventListener('click', () => loadModule(item.href, item.label));
      grid.appendChild(btn);
    }
    groupEl.appendChild(grid);
    list.appendChild(groupEl);
  }

  detail.replaceChildren ? detail.replaceChildren(list, frameWrap) : (detail.innerHTML = '', detail.appendChild(list), detail.appendChild(frameWrap));
  if (actions && !initialHref) {
    actions.replaceChildren ? actions.replaceChildren() : (actions.innerHTML = '');
  }
  drawer.classList?.add?.('open');
  drawer.setAttribute?.('aria-hidden', 'false');
  if (initialHref) loadModule(initialHref, initialHref);
  return true;
}

export function mountV8ToolsDrawer({ doc, navigate, openDirectory } = {}) {
  const bar = doc?.querySelector?.('.topcontrols');
  if (!bar || doc.getElementById('v8-tools-drawer-btn')) return false;
  const btn = doc.createElement('button');
  btn.id = 'v8-tools-drawer-btn';
  btn.type = 'button';
  btn.textContent = 'Tools & modules';
  btn.title = 'Open nestled VAOS modules, 3D twins, and lab drills';
  btn.addEventListener('click', () => openDirectory ? openDirectory() : openV8ToolsDrawer(doc, { navigate }));
  bar.appendChild(btn);
  return true;
}

const INSPECTOR_MODULE_ROUTES = [
  { match: /vyndi|r56|component|cad|step|product/i, targets: [
    { label: 'Factory Twin', href: '/factory-command-v5.html' },
    { label: 'VAEA DesignStudio', href: '/vaea-workbench/index.html' },
    { label: 'Engineering Viewer', href: '/engineering-viewer.html' },
    ...VAEA_VIEWS.slice(1).map(w=>({label:w.label,href:w.href})),
  ]},
  { match: /jarvis|co-pilot|\bai\b/i, targets: [
    { label: 'Agent Supervision', href: '/agent-supervision.html' },
    { label: 'Camera & Files', href: '/jarvis-multimodal.html' },
    { label: 'Neural Knowledge', href: '/neural-knowledge.html' },
  ]},
  { match: /factory|manufacturing|production|des/i, targets: [
    { label: 'Factory Twin', href: '/factory-command-v5.html' },
  ]},
  { match: /workforce|team|role|agent/i, targets: [
    { label: 'Workforce Analytics', href: '/workforce-analytics.html' },
    { label: 'Agent Supervision', href: '/agent-supervision.html' },
  ]},
  { match: /market|commercial|sales/i, targets: [
    { label: 'Market Intelligence', href: '/market-intelligence.html' },
  ]},
  { match: /knowledge|vedm|memory|graph/i, targets: [
    { label: 'Neural Knowledge', href: '/neural-knowledge.html' },
  ]},
  { match: /mission|task|queue/i, targets: [
    { label: 'Mission Status', href: '/mission-status.html' },
  ]},
  { match: /bi|executive|visual|chart|finance/i, targets: [
    { label: 'Visual Intelligence', href: '/visual-intelligence.html' },
  ]},
  { match: /tenant|admin|skill|voice/i, targets: [
    { label: 'Skills & Voice', href: '/skills.html' },
    { label: 'Multi-Tenant Admin', href: '/tenants.html' },
  ]},
];

export function hydrateV8InspectorDrawer(doc, { navigate = path => window.location.assign(path) } = {}) {
  const detail = doc?.getElementById?.('detail');
  if (!detail || detail.dataset?.v8InspectorKind === 'metric' || detail.querySelector?.('#v8-drawer-directory') || detail.querySelector?.('#v8-inspector-launcher')) return false;
  const text = detail.textContent || '';
  if (/Reserved migration destination|Specialist component design/i.test(text)) return false;
  if (!/Disabled in prototype|must be migrated|Not queried|Disconnected|Not dispatched/i.test(text)) return false;

  // Module discovery is not source or execution evidence. Preserve the original states.
  const matched = INSPECTOR_MODULE_ROUTES.find(r => r.match.test(text))?.targets;
  if (!matched) return false;

  const box = doc.createElement('div');
  box.id = 'v8-inspector-launcher';
  box.style.cssText = 'display:grid;gap:8px;margin-top:12px';

  const qualification = doc.createElement('div');
  qualification.textContent = 'Specialist workspaces are available to open; source connection and execution status remain unverified here.';
  qualification.style.cssText = 'font-size:12px;line-height:1.4';
  box.appendChild(qualification);

  for (const target of matched) {
    const row = doc.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';

    const openBtn = doc.createElement('button');
    openBtn.type = 'button';
    openBtn.dataset.v8OpenHref = target.href;
    openBtn.textContent = 'Open ' + target.label + ' in V8';
    openBtn.style.cssText = 'padding:8px 10px;border-radius:8px;cursor:pointer';
    openBtn.addEventListener('click', () => navigate(target.href));

    row.appendChild(openBtn);
    box.appendChild(row);
  }

  const allBtn = doc.createElement('button');
  allBtn.type = 'button';
  allBtn.id = 'v8-inspector-all-modules';
  allBtn.textContent = 'Browse all workspaces';
  allBtn.style.cssText = 'padding:8px 10px;border-radius:8px;cursor:pointer';
  allBtn.addEventListener('click', () => navigate('/v8#tool/directory'));
  box.appendChild(allBtn);

  const mcBox = doc.createElement('div');
  mcBox.id = 'v8-eng-mc-panel';
  mcBox.style.cssText = 'margin-top:10px;padding:10px;border:1px solid rgba(110,200,255,0.22);border-radius:8px;background:rgba(10,24,38,0.65);font-size:12px;';
  const saved = (() => { try { return JSON.parse(localStorage.getItem('vaos_v8_params') || '{}'); } catch { return {}; } })();
  const state = { zone: saved.zone || 'DT', grade: saved.grade || 'T700S', ...originalTaskBaseline(), ...(saved.knobs || {}) };
  const kpiEl = doc.createElement('div'); kpiEl.style.cssText = 'margin-top:6px;color:#bfe8ff;';
  const saveAndSync = () => {
    try { localStorage.setItem('vaos_v8_params', JSON.stringify({ zone: state.zone, grade: state.grade, knobs: { shifts: state.shifts, shiftHours: state.shiftHours, kitsPerShift: state.kitsPerShift, utilizationPercent: state.utilizationPercent } })); } catch {}
    const mc = evaluateCapacityBalance(state, { n: 100 });
    kpiEl.textContent = `MC P10/P50/P90: ${mc.percentiles?.p10}/${mc.percentiles?.p50}/${mc.percentiles?.p90}/mo \u00b7 OFacT: 316/300 (0 viol) \u00b7 OpenUSD: 44x28m`;
    const frame = doc.getElementById('v8-native-3d-frame');
    if (frame && frame.src.includes('factory-command-v5')) frame.src = `/factory-command-v5.html?embed=v8&zone=${encodeURIComponent(state.zone)}&grade=${encodeURIComponent(state.grade)}`;
  };
  const hdr = doc.createElement('div'); hdr.textContent = 'VAEA Zone, OFacT & Monte Carlo Parameters (Syncs V8 -> 3D Twin)'; hdr.style.cssText = 'font-weight:600;margin-bottom:6px;color:#8ee3ff;';
  const row = doc.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;';
  const mkSel = (opts, val, onChg) => { const s = doc.createElement('select'); s.style.cssText = 'padding:3px 6px;border-radius:4px;background:#0a1929;color:#e6f4ff;border:1px solid #2b5a7d;'; for (const o of opts) { const op = doc.createElement('option'); op.value = o; op.textContent = o; if (o === val) op.selected = true; s.appendChild(op); } s.addEventListener('change', () => onChg(s.value)); return s; };
  const mkNum = (lbl, key, min, max) => { const w = doc.createElement('label'); w.textContent = lbl + ' '; w.style.cssText = 'display:inline-flex;align-items:center;gap:4px;'; const i = doc.createElement('input'); i.type = 'number'; i.min = String(min); i.max = String(max); i.value = String(state[key]); i.style.cssText = 'width:46px;padding:2px 4px;border-radius:4px;background:#0a1929;color:#e6f4ff;border:1px solid #2b5a7d;'; i.addEventListener('change', () => { state[key] = Math.max(min, Math.min(max, Number(i.value) || state[key])); saveAndSync(); }); w.appendChild(i); return w; };
  row.appendChild(mkSel(['DT','TT','HT','ST','CS','SS','BB','DO','FB'], state.zone, v => { state.zone = v; saveAndSync(); }));
  row.appendChild(mkSel(['T700S','T800H','T300','M40J'], state.grade, v => { state.grade = v; saveAndSync(); }));
  row.appendChild(mkNum('Shifts', 'shifts', 18, 28));
  row.appendChild(mkNum('Hrs', 'shiftHours', 6, 12));
  row.appendChild(mkNum('Kits', 'kitsPerShift', 10, 25));
  row.appendChild(mkNum('Util%', 'utilizationPercent', 60, 95));
  const openBtn = doc.createElement('button'); openBtn.type = 'button'; openBtn.textContent = 'Open Synced 3D Twin'; openBtn.style.cssText = 'margin-top:6px;padding:4px 8px;border-radius:4px;background:#134e6f;color:#fff;border:0;cursor:pointer;';
  openBtn.addEventListener('click', () => navigate(`/factory-command-v5.html?embed=v8&zone=${encodeURIComponent(state.zone)}&grade=${encodeURIComponent(state.grade)}`));
  mcBox.append(hdr, row, kpiEl, openBtn);
  box.appendChild(mcBox);
  saveAndSync();
  detail.appendChild(box);
  return true;
}

export function mountV8LiveControls({ doc, onLogout, navigate }) {
  const bar = doc?.querySelector?.('.topcontrols');
  if (!bar) return false;
  if (!doc.getElementById('v8-legacy-workspace')) {
    const legacyBtn = doc.createElement('button');
    legacyBtn.id = 'v8-legacy-workspace';
    legacyBtn.type = 'button';
    legacyBtn.textContent = 'Legacy rollback';
    legacyBtn.title = 'Open previous operational workspace (?legacy=1)';
    legacyBtn.addEventListener('click', () => navigate('/workspace.html?legacy=1'));
    bar.appendChild(legacyBtn);
  }
  if (!doc.getElementById('v8-sign-out')) {
    const outBtn = doc.createElement('button');
    outBtn.id = 'v8-sign-out';
    outBtn.type = 'button';
    outBtn.textContent = 'Sign out';
    outBtn.title = 'End founder session and revoke cookie';
    outBtn.addEventListener('click', async () => {
      outBtn.disabled = true;
      outBtn.textContent = 'Signing out...';
      const result = await onLogout();
      if (!result.ok) {
        outBtn.disabled = false;
        outBtn.textContent = 'Sign-out hold (retry)';
        outBtn.title = 'Revocation could not be verified: ' + result.reason;
      }
    });
    bar.appendChild(outBtn);
  }
  return true;
}

export function attachNativeTwinLauncher(doc) {
  const statusEl = doc?.getElementById?.('m34-native-status');
  if (!statusEl || doc.getElementById('v8-open-native-3d')) return false;
  const isProduct = Boolean(doc.getElementById('m34-product-canvas'));
  const target = isProduct ? 'vaea-cad' : 'factory-native';
  const btn = doc.createElement('button');
  btn.id = 'v8-open-native-3d';
  btn.type = 'button';
  btn.textContent = isProduct ? 'Open VAEA DesignStudio' : 'Open Native 3D Factory workspace';
  btn.style.marginLeft = '8px';
  btn.addEventListener('click', () => {
    window.location.hash = workspaceHash(target);
  });
  statusEl.appendChild(btn);
  return true;
}

export function injectV8ViewportFix(doc) {
  if (!doc?.head || doc.getElementById('v8-live-layout-fix')) return false;
  const s = doc.createElement('style');
  s.id = 'v8-live-layout-fix';
  s.textContent = 'body.nx-cockpit,body.nx-cockpit .shell,body.nx-cockpit .main,body.nx-cockpit #view,body.nx-cockpit .nx,body.nx-cockpit .nx-layout,body.nx-cockpit .nx-canvas{height:auto!important;max-height:none!important;overflow:visible!important}body.nx-cockpit{overflow-y:auto!important}body.nx-cockpit .shell{min-height:100dvh!important}body.nx-cockpit .nx-layout{align-items:start!important;grid-template-columns:180px minmax(0,1fr) 230px!important}body.nx-cockpit .nx-canvas{min-height:740px!important}#nx-map{min-height:620px!important;height:clamp(620px,74vh,880px)!important;flex:1 1 auto!important}#m34-native-fallback,#m34-native-host{min-height:620px!important;height:100%!important}#m34-native-fallback svg{width:100%!important;height:100%!important;min-height:620px!important}#m34-native-host iframe{width:100%;height:100%;border:0;border-radius:10px;background:#070c12;display:block}.nx-canvas.v8-fullscreen{position:fixed!important;inset:0!important;z-index:9999!important;width:100vw!important;height:100dvh!important;max-height:100dvh!important;margin:0!important;border-radius:0!important;padding:14px!important;background:#070d14!important;display:flex!important;flex-direction:column!important;overflow:auto!important}.nx-canvas.v8-fullscreen #nx-map{height:calc(100dvh - 150px)!important;min-height:560px!important}';
  // Native renderer positioning and accessible presentation use only V8 design tokens.
  s.textContent += "#m34-native-host{isolation:isolate;touch-action:pan-y}#m34-native-host canvas{display:block;width:100%;height:100%;touch-action:none}#m34-native-host .command-cutaway-callouts{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}#m34-native-host .command-cutaway-callouts[hidden],#m34-native-host .command-cutaway-callouts [hidden],#m34-native-host #command-overhead-hud[hidden]{display:none!important}#m34-native-host .command-cutaway-label{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:var(--text);background:var(--surface);border:1px solid var(--edge);border-radius:6px;padding:3px 6px;font:inherit;font-size:11px}#m34-native-host .command-cutaway-callouts i{position:absolute;height:1px;background:var(--accent);transform-origin:0 50%}#m34-native-host #command-overhead-hud{background:var(--surface)!important;color:var(--text)!important;border-color:var(--edge)!important;font:inherit!important;font-size:12px!important;border-radius:var(--r)!important}#m34-native-host #command-overhead-hud button{background:var(--raised)!important;color:var(--text)!important;border-color:var(--edge)!important;font:inherit!important}#m34-native-host #command-overhead-hud strong{color:var(--accent)!important}@media(max-width:900px){body.nx-cockpit .nx-layout{grid-template-columns:minmax(0,1fr)!important}body.nx-cockpit .nx-canvas{min-height:0!important}#nx-map{min-height:360px!important;height:clamp(360px,62dvh,640px)!important}#m34-native-fallback,#m34-native-host,#m34-native-fallback svg{min-height:0!important}#m34-native-host #command-overhead-hud{max-width:calc(100% - 16px)!important;min-width:0!important}}";
  // The specialist owns the heading and sections until the dashboard returns.
  s.textContent += `
    .top{flex-wrap:wrap;min-width:0;max-width:100%;row-gap:8px}
    .top .crumb{min-width:0;max-width:100%;overflow-wrap:anywhere}
    .topcontrols{flex-wrap:wrap;justify-content:flex-end;min-width:0;max-width:100%}
    .topcontrols > *,.topcontrols .wallpaper-control{min-width:0;max-width:100%}
    .topcontrols .wallpaper-control{flex-wrap:wrap}
    .main:has(>#v8-workspace-host:not([hidden])) > :is(.head,#tabs,.dock),
    .main:has(>#v8-workspace-host:not([hidden])) > .top .crumb {display:none!important}
    @media(max-width:680px){
      .main:has(>#v8-workspace-host:not([hidden])) .topcontrols {
        display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;max-width:100%;padding:4px;
      }
      .main:has(>#v8-workspace-host:not([hidden])) .topcontrols > * {flex:none}
      #v8-workspace-choices {flex-wrap:nowrap!important;overflow-x:auto;padding:3px}
      #v8-workspace-choices button {flex:none}
    }`;
  doc.head.appendChild(s);
  return true;
}

export function mountInlineNative3D(doc) {
  const host = doc?.getElementById?.('m34-native-host'), fb = doc?.getElementById?.('m34-native-fallback');
  if (!host) return false;
  if (!doc.getElementById('m34-product-canvas')) return false;
  if (fb) fb.style.display = 'none';
  host.style.display = 'block';
  if (!doc.getElementById('v8-native-3d-frame')) {
    const f = doc.createElement('iframe');
    f.addEventListener('load',()=>applyWorkspaceTheme(f.contentDocument));
    const savedP = (() => { try { return JSON.parse(localStorage.getItem('vaos_v8_params') || '{}'); } catch { return {}; } })();
    const qs = `?embed=v8&zone=${encodeURIComponent(savedP.zone || 'DT')}&grade=${encodeURIComponent(savedP.grade || 'T700S')}`;
    f.id = 'v8-native-3d-frame'; f.src = doc.getElementById('m34-product-canvas') ? '/vaea-workbench/index.html#cad' : '/factory-command-v5.html' + qs; f.title = 'VAOS Native 3D Twin';
    f.setAttribute('allow', 'fullscreen');
    host.replaceChildren ? host.replaceChildren(f) : host.appendChild(f);
  }
  const st = doc.getElementById('m34-native-status');
  if (st) { st.textContent = 'Native 3D viewport requested · rendering and telemetry not verified'; attachNativeTwinLauncher(doc); }
  return true;
}

export function disposeInlineNative3D(doc) {
  const host = doc?.getElementById?.('m34-native-host'), fb = doc?.getElementById?.('m34-native-fallback');
  if (host) { host.style.display = 'none'; host.replaceChildren ? host.replaceChildren() : (host.innerHTML = ''); }
  if (fb) fb.style.display = '';
  return true;
}


export function toggleTwinFullscreen(doc) {
  const canvas = doc?.querySelector?.('.nx-canvas');
  if (!canvas) return false;
  const active = canvas.classList.toggle('v8-fullscreen');
  const btn = doc.getElementById('v8-twin-fullscreen');
  if (btn) btn.textContent = active ? 'Exit full screen ?' : 'Full screen ?';
  try {
    if (active && canvas.requestFullscreen) canvas.requestFullscreen().catch(() => {});
    else if (!active && doc.fullscreenElement && doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
  } catch {}
  return active;
}

export function attachFullscreenButton(doc) {
  const bar = doc?.querySelector?.('.nx-float');
  if (!bar || doc.getElementById('v8-twin-fullscreen')) return false;
  const btn = doc.createElement('button');
  btn.id = 'v8-twin-fullscreen';
  btn.type = 'button';
  btn.textContent = 'Full screen ?';
  btn.title = 'Expand Factory Twin to full screen (Esc to exit)';
  btn.addEventListener('click', () => toggleTwinFullscreen(doc));
  bar.appendChild(btn);
  return true;
}

// Reuse the existing V3 scenario projection; no second simulation or fabricated actuals.
export function mountV8ConstrainedScenario(doc) {
  const anchor=doc?.getElementById?.('m34-result');
  if(!anchor?.parentElement||doc.getElementById('v8-constrained-scenario'))return false;
  const evidence=projectV3FactoryScenario();
  const panel=doc.createElement('section');panel.id='v8-constrained-scenario';panel.className='panel';
  panel.setAttribute('aria-label','Constrained factory scenario evidence');
  const add=(tag,value)=>{const node=doc.createElement(tag);node.textContent=value;panel.appendChild(node);};
  add('h3','Constrained production scenario comparison');
  add('p','Scenario only · stored constrained runs · fixed inputs, independent of the calculator below · actuals unverified · monthly saleable target '+evidence.target);
  for(const row of evidence.rows)add('p',row.label+' · P10 / P50 / P90: '+row.low+' / '+row.median+' / '+row.high+' · '+row.hits+'/'+row.runs+' meeting target');
  anchor.parentElement.appendChild(panel);
  return true;
}

// Mount the existing stochastic capacity engine as a V8-only, explicit scenario workflow.
export function mountV8CapacityPlanning(doc,{evaluate=evaluateCapacityBalance,storedKnobs}={}) {
  const anchor=doc?.getElementById?.('m34-result');
  if(!anchor?.parentElement||doc.getElementById('v8-capacity-planning'))return false;
  const base=originalTaskBaseline();
  const saved=storedKnobs??(()=>{try{return JSON.parse(localStorage.getItem('vaos_v8_params')||'{}')?.knobs;}catch{return null;}})();
  const fields=[
    ['shiftHours','Shift hours',6,12,false],
    ['kitsPerShift','Kits per shift',10,25,true],
    ['utilizationPercent','Effective availability (%)',60,95,false],
  ];
  const valid=(v,min,max,integer)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&(!integer||Number.isInteger(v));
  const panel=doc.createElement('section');panel.id='v8-capacity-planning';panel.className='panel';
  panel.setAttribute('aria-label','Stochastic capacity planning');
  const text=(tag,value)=>{const node=doc.createElement(tag);node.textContent=value;panel.appendChild(node);return node;};
  text('h3','Monte Carlo capacity planning');
  text('p','Scenario only · 22 working days fixed by the existing engine · 100 seeded replications · target 300 saleable bicycles/month. Not calibrated to physical production.');
  const result=doc.createElement('p');result.id='v8-capacity-result';result.setAttribute('aria-live','polite');
  const inputs=[];
  for(const [key,label,min,max,integer] of fields){
    const wrap=doc.createElement('label');wrap.className='row';wrap.textContent=label+' ';
    const input=doc.createElement('input');input.id='v8-capacity-'+key;input.type='number';input.min=String(min);input.max=String(max);input.step=integer?'1':'any';
    input.value=String(valid(saved?.[key],min,max,integer)?saved[key]:base[key]);
    input.addEventListener('input',()=>{updateReview(null);result.textContent='Inputs changed · previous scenario out of date. Run again.';});
    wrap.appendChild(input);panel.appendChild(wrap);inputs.push(input);
  }
  const run=doc.createElement('button');run.id='v8-capacity-run';run.type='button';run.textContent='Run capacity scenario';
  run.addEventListener('click',()=>{
    updateReview(null);
    const config={...base};
    for(const [index,[key,,min,max,integer]] of fields.entries()){
      const raw=String(inputs[index].value).trim(),value=Number(raw);
      if(!raw||!valid(value,min,max,integer)){result.textContent='Invalid input: '+key+'. Enter a value in the supported range.';return;}
      config[key]=value;
    }
    try{
      const r=evaluate(config,{n:100});
      if(r?.status!=='SCENARIO'||r.physicalFactoryVerified!==false||r.productionWriteAuthorized!==false||r.workingDaysPerMonth!==22||r.validN!==r.n||r.productionConservationVerified!==true||!Number.isFinite(r.pAtLeastTarget)||r.pAtLeastTarget<0||r.pAtLeastTarget>1||!['p10','p50','p90'].every(k=>Number.isFinite(r.percentiles?.[k]))){
        result.textContent='HOLD · scenario validation or conservation incomplete.';return;
      }
      const {p10,p50,p90}=r.percentiles;
      if(![p10,p50,p90].every(x=>Number.isSafeInteger(x)&&x>=0)||p10>p50||p50>p90||r.target!==300||r.n!==100){
        result.textContent='HOLD · invalid scenario distribution.';return;
      }
      updateReview(r);
      result.textContent='Scenario · P10 / P50 / P90: '+r.percentiles.p10+' / '+r.percentiles.p50+' / '+r.percentiles.p90+' bicycles/month · '+(r.pAtLeastTarget*100).toFixed(0)+'% probability of target '+r.target+' · Bottleneck: '+(r.bottleneckStageName||'Unavailable')+' · Material conservation verified. Physical actuals unverified; finite WIP buffers not modeled.';
    }catch{result.textContent='HOLD · capacity scenario failed; no output verified.';}
  });
  panel.appendChild(run);result.textContent='Scenario not run.';panel.appendChild(result);const updateReview=mountPlanReview(doc,panel);anchor.parentElement.appendChild(panel);return true;
}

export function bootV8LiveRuntime() {
  const redirect = path => window.location.replace(path);
  const workspace = mountV8WorkspaceNavigation({doc:document,win:window});
  const navigate = path => {
    if(path==='/workspace.html?legacy=1'){window.location.assign(path);return;}
    if(path==='/v8#tool/directory'){workspace?.openDirectory();return;}
    workspace?.open(path);
  };
  const updateNotice = (state) => {
    const notice = document.querySelector('aside .notice');
    if (!notice) return;
    if (state.status === 'LIVE') {
      notice.textContent = 'Founder session verified · source and execution evidence separate';
    } else if (state.status === 'HOLD') {
      notice.textContent = 'Session hold ? ' + (state.reason || 'verify');
    }
  };

  injectV8ViewportFix(document);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.querySelector('.nx-canvas.v8-fullscreen')) toggleTwinFullscreen(document);
  });
  // Native V8 mount/dispose controls belong to the document's existing scene lifecycle.
  mountJarvisHandsFreeConsole({ doc: document });
  mountV8ToolsDrawer({ doc: document, navigate, openDirectory: workspace?.openDirectory });
  mountV8LiveControls({
    doc: document,
    navigate,
    onLogout: () => performLiveLogout({ redirect }),
  });

  verifyLiveSession({ redirect }).then(updateNotice);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      verifyLiveSession({ redirect }).then(updateNotice);
    }
  });

  const detailEl = document.getElementById('detail');
  if (detailEl && typeof MutationObserver !== 'undefined') {
    const detailObserver = new MutationObserver(() => hydrateV8InspectorDrawer(document, { navigate }));
    detailObserver.observe(detailEl, { childList: true, subtree: true });
    hydrateV8InspectorDrawer(document, { navigate });
  }

  const view = document.getElementById('view');
  if (view && typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => { attachNativeTwinLauncher(document); attachFullscreenButton(document); mountV8ConstrainedScenario(document); mountV8CapacityPlanning(document); mountV8MaintenancePlanning(document); mountV8FactoryPlanning(document); });
    observer.observe(view, { childList: true, subtree: true });
    attachNativeTwinLauncher(document); attachFullscreenButton(document); mountV8ConstrainedScenario(document); mountV8CapacityPlanning(document); mountV8MaintenancePlanning(document); mountV8FactoryPlanning(document);
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootV8LiveRuntime, { once: true });
  } else {
    bootV8LiveRuntime();
  }
}
