/**
 * Track 3: Client controller for /tenants.html.
 * Uses pure DOM creation (no innerHTML) and fail-closed /api/tenants reads/writes.
 */
const $ = (id) => document.getElementById(id);

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (cls) node.className = cls;
  return node;
}

function renderTenants(data) {
  const list = $('tenants-list');
  const badge = $('tenants-capacity-badge');
  const status = $('tenants-status');
  if (!list) return;
  const tenants = Array.isArray(data?.tenants) ? data.tenants : [];
  if (badge) {
    badge.textContent = `${tenants.length} / ${data?.targetTenants ?? 500} TARGET`;
  }
  if (status) {
    status.textContent = `Loaded ${tenants.length} tenant(s). Supabase RLS isolation & RBAC enforced server-side.`;
  }
  list.replaceChildren();
  for (const t of tenants) {
    const tile = el('article', undefined, 'vaos-gen-tile');
    const accent = t.branding?.primaryColor || '#80e7f5';
    tile.style.borderTop = `3px solid ${accent}`;
    tile.append(
      el('small', `${t.tenantId} · /${t.slug}`),
      el('strong', t.companyName || t.tenantId),
      el('span', `Roles enabled: ${t.enabledEmployees?.length ?? 16}/16 · Depts: ${t.departments?.length ?? 5}`, 'vaos-gen-note'),
      el('span', `Daily quotas · API: ${t.quotas?.dailyApiRequests ?? 1000} · AI: ${t.quotas?.dailyAiCalls ?? 200}`, 'vaos-gen-band'),
    );
    list.append(tile);
  }
}

async function loadTenants() {
  const status = $('tenants-status');
  try {
    const res = await fetch('/api/tenants', { credentials: 'same-origin', cache: 'no-store' });
    if (res.status === 401) {
      if (status) status.textContent = 'Sign in with your founder account to administer tenants.';
      return;
    }
    if (!res.ok) {
      if (status) status.textContent = `Tenant registry unavailable (HTTP ${res.status}).`;
      return;
    }
    const json = await res.json();
    renderTenants(json.data);
  } catch {
    if (status) status.textContent = 'Tenant registry offline (fail-closed).';
  }
}

$('tenant-onboard-form')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const status = $('tenants-status');
  const fd = new FormData(e.target);
  const payload = {
    tenantId: String(fd.get('tenantId') || '').trim(),
    slug: String(fd.get('slug') || '').trim(),
    companyName: String(fd.get('companyName') || '').trim(),
    adminEmail: String(fd.get('adminEmail') || '').trim(),
    branding: {
      primaryColor: String(fd.get('primaryColor') || '#80e7f5'),
      displayName: String(fd.get('companyName') || '').trim(),
    },
  };
  try {
    const res = await fetch('/api/tenants', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      if (status) status.textContent = `Onboarding rejected: ${json?.error?.code || res.status}`;
      return;
    }
    window?.vaosNotify?.(`Tenant ${payload.tenantId} registered.`, { level: 'success' });
    e.target.reset();
    await loadTenants();
  } catch {
    if (status) status.textContent = 'Tenant registration failed (network/auth check).';
  }
});

if (typeof document !== 'undefined') {
  void loadTenants();
}
