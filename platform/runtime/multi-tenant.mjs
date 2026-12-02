/**
 * B11: Multi-Tenant Enterprise Productization Platform (500-Company Target).
 * Provides self-service tenant registration, fail-closed tenant isolation & RBAC,
 * configurable departments/employees/skills/workflows/branding, usage accounting,
 * and honest Cloudflare free-tier capacity boundary assessment.
 */

import { VAOS_WORKFORCE_AGENT_IDS } from './vaos-eight-operating-model.mjs';

export const MULTI_TENANT_SCHEMA = 'vaos.multi-tenant.v1';
export const MAX_SUPPORTED_TENANTS_TARGET = 500;

const TENANT_ID_RE = /^[a-z0-9][a-z0-9-]{2,63}$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{2,48}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const VALID_ROLES = new Set(['owner', 'admin', 'operator', 'reviewer', 'viewer']);
const ROLE_PERMISSIONS = Object.freeze({
  owner: Object.freeze(['*']),
  admin: Object.freeze(['tenant.configure', 'workforce.manage', 'skills.route', 'ontology.read', 'ontology.write', 'reports.read']),
  operator: Object.freeze(['skills.route', 'ontology.read', 'reports.read', 'drafts.prepare']),
  reviewer: Object.freeze(['ontology.read', 'reports.read', 'approvals.verify']),
  viewer: Object.freeze(['reports.read', 'ontology.read']),
});

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

export function createTenantPlatform({
  now = () => new Date().toISOString(),
  defaultQuotas = { dailyApiRequests: 1000, dailyAiCalls: 200, maxEntities: 5000 },
} = {}) {
  const tenants = new Map();
  const slugIndex = new Map();
  const usage = new Map(); // tenantId -> { apiRequests, aiCalls, entities }

  function registerTenant({
    tenantId,
    slug,
    companyName,
    adminEmail,
    departments = ['commercial', 'procurement', 'inventory', 'production', 'finance'],
    enabledEmployees = [...VAOS_WORKFORCE_AGENT_IDS],
    entitledSkills = [],
    branding = { primaryColor: '#80e7f5', surfaceColor: '#07111f', displayName: companyName },
    quotas = defaultQuotas,
  } = {}) {
    if (typeof tenantId !== 'string' || !TENANT_ID_RE.test(tenantId)) throw fail('TENANT_ID_INVALID', String(tenantId));
    if (typeof slug !== 'string' || !SLUG_RE.test(slug)) throw fail('TENANT_SLUG_INVALID', String(slug));
    if (typeof companyName !== 'string' || companyName.trim().length < 2 || companyName.length > 140) {
      throw fail('TENANT_COMPANY_NAME_INVALID');
    }
    if (typeof adminEmail !== 'string' || !EMAIL_RE.test(adminEmail)) throw fail('TENANT_ADMIN_EMAIL_INVALID');
    if (tenants.has(tenantId) || slugIndex.has(slug)) throw fail('TENANT_ALREADY_EXISTS', tenantId);

    const employees = [...new Set(enabledEmployees)].filter((id) => VAOS_WORKFORCE_AGENT_IDS.includes(id));
    if (employees.length === 0) throw fail('TENANT_WORKFORCE_REQUIRED');

    const safeColor = HEX_COLOR_RE.test(branding?.primaryColor || '') ? branding.primaryColor : '#80e7f5';
    const safeSurface = HEX_COLOR_RE.test(branding?.surfaceColor || '') ? branding.surfaceColor : '#07111f';

    const record = {
      schemaVersion: MULTI_TENANT_SCHEMA,
      tenantId,
      slug,
      companyName: companyName.trim(),
      status: 'ACTIVE',
      createdAt: now(),
      departments: Object.freeze([...new Set(departments)]),
      enabledEmployees: Object.freeze(employees),
      entitledSkills: Object.freeze([...new Set(entitledSkills)]),
      workflows: Object.freeze(['daily-watch', 'internal-drafts']),
      branding: Object.freeze({
        displayName: String(branding?.displayName || companyName).trim().slice(0, 100),
        primaryColor: safeColor,
        surfaceColor: safeSurface,
      }),
      quotas: Object.freeze({
        dailyApiRequests: Number.isInteger(quotas?.dailyApiRequests) ? quotas.dailyApiRequests : defaultQuotas.dailyApiRequests,
        dailyAiCalls: Number.isInteger(quotas?.dailyAiCalls) ? quotas.dailyAiCalls : defaultQuotas.dailyAiCalls,
        maxEntities: Number.isInteger(quotas?.maxEntities) ? quotas.maxEntities : defaultQuotas.maxEntities,
      }),
      members: new Map([[adminEmail.toLowerCase(), 'owner']]),
    };

    tenants.set(tenantId, record);
    slugIndex.set(slug, tenantId);
    usage.set(tenantId, { apiRequests: 0, aiCalls: 0, entities: 0 });
    return getTenant(tenantId);
  }

  function assignMember({ tenantId, email, role } = {}) {
    const t = tenants.get(tenantId);
    if (!t) throw fail('TENANT_NOT_FOUND', tenantId);
    if (typeof email !== 'string' || !EMAIL_RE.test(email)) throw fail('TENANT_MEMBER_EMAIL_INVALID');
    if (!VALID_ROLES.has(role)) throw fail('TENANT_ROLE_INVALID', String(role));
    t.members.set(email.toLowerCase(), role);
    return Object.freeze({ tenantId, email: email.toLowerCase(), role });
  }

  function assertTenantAccess({ actor, tenantId, requiredPermission = null } = {}) {
    const t = tenants.get(tenantId);
    if (!t) throw fail('TENANT_ISOLATION_DENIED', 'unknown_tenant');
    if (!actor || typeof actor.email !== 'string') throw fail('TENANT_ISOLATION_DENIED', 'unauthenticated');
    if (actor.tenantId && actor.tenantId !== tenantId) {
      throw fail('TENANT_ISOLATION_DENIED', 'cross_tenant_actor');
    }
    const role = t.members.get(actor.email.toLowerCase());
    if (!role) throw fail('TENANT_ISOLATION_DENIED', 'not_a_member');
    const perms = ROLE_PERMISSIONS[role] || [];
    if (requiredPermission && !perms.includes('*') && !perms.includes(requiredPermission)) {
      throw fail('TENANT_PERMISSION_DENIED', requiredPermission);
    }
    return Object.freeze({ tenantId, email: actor.email.toLowerCase(), role, allowed: true });
  }

  function configureTenantBranding(tenantId, branding = {}) {
    const t = tenants.get(tenantId);
    if (!t) throw fail('TENANT_NOT_FOUND', tenantId);
    t.branding = Object.freeze({
      displayName: String(branding.displayName || t.branding.displayName).trim().slice(0, 100),
      primaryColor: HEX_COLOR_RE.test(branding.primaryColor || '') ? branding.primaryColor : t.branding.primaryColor,
      surfaceColor: HEX_COLOR_RE.test(branding.surfaceColor || '') ? branding.surfaceColor : t.branding.surfaceColor,
    });
    return t.branding;
  }

  function configureTenantWorkflows(tenantId, workflows = []) {
    const t = tenants.get(tenantId);
    if (!t) throw fail('TENANT_NOT_FOUND', tenantId);
    if (!Array.isArray(workflows)) throw fail('TENANT_WORKFLOWS_INVALID');
    t.workflows = Object.freeze([...new Set(workflows.map((w) => String(w).trim()).filter(Boolean))]);
    return t.workflows;
  }

  function recordUsage({ tenantId, category = 'apiRequests', units = 1 } = {}) {
    const t = tenants.get(tenantId);
    const u = usage.get(tenantId);
    if (!t || !u) throw fail('TENANT_NOT_FOUND', tenantId);
    if (!Number.isInteger(units) || units < 1) throw fail('TENANT_USAGE_UNITS_INVALID');
    const limitMap = {
      apiRequests: t.quotas.dailyApiRequests,
      aiCalls: t.quotas.dailyAiCalls,
      entities: t.quotas.maxEntities,
    };
    if (!Object.hasOwn(limitMap, category)) throw fail('TENANT_USAGE_CATEGORY_INVALID', category);
    if (u[category] + units > limitMap[category]) {
      return Object.freeze({
        admitted: false,
        reason: 'TENANT_QUOTA_EXCEEDED',
        category,
        used: u[category],
        limit: limitMap[category],
      });
    }
    u[category] += units;
    return Object.freeze({
      admitted: true,
      category,
      used: u[category],
      remaining: limitMap[category] - u[category],
    });
  }

  function getTenant(tenantId) {
    const t = tenants.get(tenantId);
    if (!t) return null;
    const u = usage.get(tenantId);
    return Object.freeze({
      schemaVersion: t.schemaVersion,
      tenantId: t.tenantId,
      slug: t.slug,
      companyName: t.companyName,
      status: t.status,
      createdAt: t.createdAt,
      departments: t.departments,
      enabledEmployees: t.enabledEmployees,
      entitledSkills: t.entitledSkills,
      workflows: t.workflows,
      branding: t.branding,
      quotas: t.quotas,
      memberCount: t.members.size,
      usage: Object.freeze({ ...u }),
    });
  }

  function getTenantHealthReport(tenantId) {
    const t = getTenant(tenantId);
    if (!t) throw fail('TENANT_NOT_FOUND', tenantId);
    return Object.freeze({
      tenantId: t.tenantId,
      status: t.status,
      apiUtilizationPct: Math.round((t.usage.apiRequests / t.quotas.dailyApiRequests) * 1000) / 10,
      aiUtilizationPct: Math.round((t.usage.aiCalls / t.quotas.dailyAiCalls) * 1000) / 10,
      entityUtilizationPct: Math.round((t.usage.entities / t.quotas.maxEntities) * 1000) / 10,
      enabledEmployees: t.enabledEmployees.length,
    });
  }

  function assessInfrastructureCapacity({
    activeTenants = tenants.size,
    dailyRequestsPerTenant = 500,
    planTier = 'cloudflare-free',
  } = {}) {
    const totalDailyRequests = activeTenants * dailyRequestsPerTenant;
    const freeTierWorkerDailyCap = 100_000;
    const exceedsFreeTier = planTier === 'cloudflare-free' && totalDailyRequests > freeTierWorkerDailyCap;
    return Object.freeze({
      activeTenants,
      dailyRequestsPerTenant,
      projectedDailyRequests: totalDailyRequests,
      planTier,
      freeTierWorkerDailyCap,
      exceedsFreeTier,
      paidUpgradeInitiated: false,
      recommendation: exceedsFreeTier
        ? 'MIGRATION_READY_PLAN_REQUIRED_UPON_FOUNDER_APPROVAL'
        : 'WITHIN_FREE_TIER_ENVELOPE',
    });
  }

  return Object.freeze({
    registerTenant,
    assignMember,
    assertTenantAccess,
    configureTenantBranding,
    configureTenantWorkflows,
    recordUsage,
    getTenant,
    listTenants: () => Object.freeze([...tenants.keys()].map((id) => getTenant(id))),
    getTenantHealthReport,
    assessInfrastructureCapacity,
    tenantCount: () => tenants.size,
  });
}
