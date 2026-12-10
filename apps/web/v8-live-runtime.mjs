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

export function mountV8LiveControls({ doc, onLogout, navigate }) {
  const bar = doc?.querySelector?.('.topcontrols');
  if (!bar) return false;
  if (!doc.getElementById('v8-legacy-workspace')) {
    const legacyBtn = doc.createElement('button');
    legacyBtn.id = 'v8-legacy-workspace';
    legacyBtn.type = 'button';
    legacyBtn.textContent = 'Legacy workspace';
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
  const target = isProduct ? '/product-twin.html' : '/factory-twin.html';
  const btn = doc.createElement('button');
  btn.id = 'v8-open-native-3d';
  btn.type = 'button';
  btn.textContent = isProduct ? 'Open 3D Product Twin' : 'Open Native 3D Factory Twin';
  btn.style.marginLeft = '8px';
  btn.addEventListener('click', () => {
    window.location.assign(target);
  });
  statusEl.appendChild(btn);
  return true;
}

export function injectV8ViewportFix(doc) {
  if (!doc?.head || doc.getElementById('v8-live-layout-fix')) return false;
  const s = doc.createElement('style');
  s.id = 'v8-live-layout-fix';
  s.textContent = 'body.nx-cockpit{overflow-y:auto!important}body.nx-cockpit .shell,body.nx-cockpit .side{height:auto!important;min-height:100dvh}#nx-map{min-height:440px!important;height:clamp(440px,56vh,680px)!important}#m34-native-fallback,#m34-native-host{min-height:440px!important;height:100%!important}#m34-native-fallback svg{width:100%!important;height:100%!important;min-height:440px!important}#m34-native-host iframe{width:100%;height:100%;border:0;border-radius:10px;background:#070c12;display:block}';
  doc.head.appendChild(s);
  return true;
}

export function mountInlineNative3D(doc) {
  const host = doc?.getElementById?.('m34-native-host'), fb = doc?.getElementById?.('m34-native-fallback');
  if (!host) return false;
  const target = doc.getElementById('m34-product-canvas') ? '/product-twin' : '/factory-twin';
  if (fb) fb.style.display = 'none';
  host.style.display = 'block';
  if (!doc.getElementById('v8-native-3d-frame')) {
    const f = doc.createElement('iframe');
    f.id = 'v8-native-3d-frame'; f.src = target; f.title = 'VAOS Native 3D Twin';
    f.setAttribute('allow', 'fullscreen');
    host.replaceChildren ? host.replaceChildren(f) : host.appendChild(f);
  }
  const st = doc.getElementById('m34-native-status');
  if (st) { st.textContent = 'Native 3D viewport ? live WebGL'; attachNativeTwinLauncher(doc); }
  return true;
}

export function disposeInlineNative3D(doc) {
  const host = doc?.getElementById?.('m34-native-host'), fb = doc?.getElementById?.('m34-native-fallback');
  if (host) { host.style.display = 'none'; host.replaceChildren ? host.replaceChildren() : (host.innerHTML = ''); }
  if (fb) fb.style.display = '';
  return true;
}

export function bootV8LiveRuntime() {
  const redirect = path => window.location.replace(path);
  const navigate = path => window.location.assign(path);
  const updateNotice = (state) => {
    const notice = document.querySelector('aside .notice');
    if (!notice) return;
    if (state.status === 'LIVE') {
      notice.textContent = 'Live parity ? ' + (state.session?.email || 'founder');
    } else if (state.status === 'HOLD') {
      notice.textContent = 'Session hold ? ' + (state.reason || 'verify');
    }
  };

  injectV8ViewportFix(document);
  document.addEventListener('click', e => {
    const b = e.target?.closest?.('button');
    if (!b) return;
    if (b.dataset?.m34Native === '1') { e.preventDefault(); e.stopImmediatePropagation(); mountInlineNative3D(document); }
    else if (b.dataset?.m34Dispose === '1' || b.hasAttribute('data-nx-flat')) disposeInlineNative3D(document);
  }, true);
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

  const view = document.getElementById('view');
  if (view && typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => attachNativeTwinLauncher(document));
    observer.observe(view, { childList: true, subtree: true });
    attachNativeTwinLauncher(document);
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootV8LiveRuntime, { once: true });
  } else {
    bootV8LiveRuntime();
  }
}
