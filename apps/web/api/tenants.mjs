/**
 * Track 3: Founder-only Multi-Tenant Registry & Onboarding API (/api/tenants).
 * Enforces GET/POST (405 otherwise), session auth (401), founder identity (403),
 * and tenant validation via platform/runtime/multi-tenant.mjs.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  MULTI_TENANT_SCHEMA,
  MAX_SUPPORTED_TENANTS_TARGET,
  createTenantPlatform,
} from '../../../platform/runtime/multi-tenant.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

async function syncTenantToSupabase(env, tenant, adminEmail) {
  const url = String(env?.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const key = String(env?.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const serverKey = String(env?.VAOS_SERVER_KEY || '').trim();
  if (!url || !key || !serverKey || url.includes('.invalid')) {
    return { persistedToSupabase: false, reason: 'SUPABASE_SERVER_RPC_NOT_CONFIGURED_IN_ISOLATE' };
  }
  try {
    const res = await fetch(`${url}/rest/v1/rpc/vaos_tenant_upsert`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_server_key: serverKey,
        p_tenant_id: tenant.tenantId,
        p_slug: tenant.slug,
        p_company_name: tenant.companyName,
        p_admin_email: adminEmail,
        p_config: { departments: tenant.departments, enabledEmployees: tenant.enabledEmployees },
        p_branding: tenant.branding,
      }),
    });
    return { persistedToSupabase: res.ok, httpStatus: res.status };
  } catch {
    return { persistedToSupabase: false, reason: 'SUPABASE_RPC_NETWORK_ERROR' };
  }
}

export function createTenantsHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  platform = createTenantPlatform(),
  persistTenant = syncTenantToSupabase,
} = {}) {
  // Seed canonical Vayu Shastr tenant record cleanly if empty.
  if (platform.listTenants().length === 0) {
    platform.registerTenant({
      tenantId: 'vaos-founder',
      slug: 'vayu-shastr',
      companyName: 'Vayu Shastr Composites',
      adminEmail: FOUNDER,
      branding: { primaryColor: '#80e7f5', surfaceColor: '#07111f', displayName: 'Vayu Shastr' },
    });
  }

  return async function tenantsHandler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (!['GET', 'POST'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET or POST required'));
    }

    let session = null;
    try { session = getSession(req); } catch {}
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    if (req.method === 'GET') {
      const tenants = platform.listTenants();
      return res.status(200).json({
        data: {
          schemaVersion: MULTI_TENANT_SCHEMA,
          targetTenants: MAX_SUPPORTED_TENANTS_TARGET,
          capacity: platform.assessInfrastructureCapacity({ activeTenants: tenants.length || 1 }),
          tenants,
          actionAuthorized: false,
        },
      });
    }

    let origin = '';
    try { origin = new URL(req.url).origin; } catch {}
    if (req.headers?.origin && (!origin || req.headers.origin !== origin)) {
      return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin POST required'));
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(422).json(apiError('TENANT_PAYLOAD_INVALID', 'JSON object required'));
    }

    try {
      const created = platform.registerTenant({
        tenantId: body.tenantId,
        slug: body.slug,
        companyName: body.companyName,
        adminEmail: body.adminEmail || FOUNDER,
        branding: body.branding,
      });
      const dbSync = await persistTenant(req.env, created, body.adminEmail || FOUNDER);
      return res.status(201).json({
        data: {
          tenant: created,
          dbSync,
          actionAuthorized: false,
        },
      });
    } catch (err) {
      const code = err?.code || 'TENANT_REGISTRATION_INVALID';
      const status = code === 'TENANT_ALREADY_EXISTS' ? 409 : 422;
      return res.status(status).json(apiError(code, err?.message || code));
    }
  };
}

export default createTenantsHandler();
