/**
 * Track 3: Founder-only Multi-Tenant Registry & Onboarding API (/api/tenants).
 * Routes durable reads/writes through Supabase vaos-control Edge Function
 * authenticated with VAOS_DB_RPC_SECRET when configured, and falls back
 * transparently to in-isolate storage when unconfigured (tests/local dev).
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { resolveDurableControlConfig } from '../lib/durable-control-provider.mjs';
import {
  MULTI_TENANT_SCHEMA,
  MAX_SUPPORTED_TENANTS_TARGET,
  createTenantPlatform,
} from '../../../platform/runtime/multi-tenant.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

async function defaultCallControl(env, operation, payload = {}, fetchImpl = fetch) {
  const { url, serverSecret } = resolveDurableControlConfig(env);
  const baseUrl = String(url || '').trim().replace(/\/$/, '');
  const secret = String(serverSecret || '').trim();
  if (!baseUrl || !secret || baseUrl.includes('.invalid')) {
    return { ok: false, reason: 'VAOS_CONTROL_NOT_CONFIGURED', data: null };
  }
  try {
    const res = await fetchImpl(`${baseUrl}/functions/v1/vaos-control`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-vaos-server-key': secret,
      },
      body: JSON.stringify({ operation, payload }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, httpStatus: res.status, reason: body?.error?.code || `HTTP_${res.status}`, data: null };
    }
    return { ok: true, httpStatus: res.status, data: body };
  } catch {
    return { ok: false, reason: 'VAOS_CONTROL_NETWORK_ERROR', data: null };
  }
}

export function createTenantsHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  platform = createTenantPlatform(),
  callControl = (req, operation, payload) => defaultCallControl(req?.env, operation, payload),
} = {}) {
  if (platform.listTenants().length === 0) {
    platform.registerTenant({
      tenantId: 'vaos-founder',
      slug: 'vayu-shastr',
      companyName: 'VAYUSHASTR PRIVATE LIMITED',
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
      const durable = await callControl(req, 'tenantList', {});
      const usingDurable = durable.ok && Array.isArray(durable.data);
      const tenants = usingDurable ? durable.data : platform.listTenants();
      return res.status(200).json({
        data: {
          schemaVersion: MULTI_TENANT_SCHEMA,
          targetTenants: MAX_SUPPORTED_TENANTS_TARGET,
          source: usingDurable ? 'SUPABASE_DURABLE' : 'ISOLATE_MEMORY',
          persistedToSupabase: usingDurable,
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
      const durable = await callControl(req, 'tenantUpsert', {
        tenantId: created.tenantId,
        slug: created.slug,
        companyName: created.companyName,
        adminEmail: body.adminEmail || FOUNDER,
        config: { departments: created.departments, enabledEmployees: created.enabledEmployees },
        branding: created.branding,
      });
      if (!durable.ok && durable.reason !== 'VAOS_CONTROL_NOT_CONFIGURED') {
        return res.status(503).json(apiError('TENANT_DURABLE_WRITE_FAILED', durable.reason || 'Durable tenant write failed'));
      }
      return res.status(201).json({
        data: {
          tenant: created,
          dbSync: {
            persistedToSupabase: durable.ok,
            httpStatus: durable.httpStatus ?? null,
            reason: durable.ok ? null : (durable.reason || 'VAOS_CONTROL_UNAVAILABLE'),
          },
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
