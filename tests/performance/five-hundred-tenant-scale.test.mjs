import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTenantPlatform, MAX_SUPPORTED_TENANTS_TARGET } from '../../platform/runtime/multi-tenant.mjs';
import { createEnterpriseOntology } from '../../platform/ontology/enterprise-ontology.mjs';
import { createSkillRegistry } from '../../packages/skill-registry/registry.mjs';
import { routeSkill } from '../../packages/skill-registry/router.mjs';

const productionSkills = JSON.parse(
  readFileSync(new URL('../../skills/production-skills.json', import.meta.url), 'utf8'),
);

test('controlled 500-tenant synthetic workload qualifies tenant isolation, skill routing, ontology queries, and quota accounting', () => {
  const start = performance.now();
  const platform = createTenantPlatform();
  const ontology = createEnterpriseOntology();
  const registry = createSkillRegistry({ skills: productionSkills });

  for (let i = 1; i <= MAX_SUPPORTED_TENANTS_TARGET; i++) {
    const tenantId = `tenant-${String(i).padStart(3, '0')}`;
    const adminEmail = `admin@${tenantId}.example`;
    platform.registerTenant({
      tenantId,
      slug: tenantId,
      companyName: `Enterprise ${i} Pvt Ltd`,
      adminEmail,
    });

    const route = routeSkill({
      registry,
      intent: 'observe stock inventory',
      role: 'inventory',
      tenantId,
      permissions: ['vyndi.inventory.read'],
    });
    assert.equal(route.status, 'ROUTED');

    ontology.upsertEntity({
      tenantId,
      type: 'company',
      id: `co-${i}`,
      label: `Enterprise ${i}`,
      attributes: { tier: 'synthetic', index: i },
      sourceAuthority: 'synthetic-scale-suite',
      sourceRevision: 'r1',
      observedAt: '2026-12-02T12:00:00Z',
    });

    const quota = platform.recordUsage({ tenantId, category: 'apiRequests', units: 1 });
    assert.equal(quota.admitted, true);
  }

  assert.equal(platform.tenantCount(), 500);

  // Verify zero cross-tenant leakage between tenant-001 and tenant-500
  const q1 = ontology.query({ tenantId: 'tenant-001' });
  const q500 = ontology.query({ tenantId: 'tenant-500' });
  assert.equal(q1.count, 1);
  assert.equal(q500.count, 1);
  assert.equal(q1.entities[0].id, 'co-1');
  assert.equal(q500.entities[0].id, 'co-500');

  assert.throws(() => platform.assertTenantAccess({
    actor: { email: 'admin@tenant-001.example', tenantId: 'tenant-001' },
    tenantId: 'tenant-500',
    requiredPermission: 'reports.read',
  }), /TENANT_ISOLATION_DENIED/);

  const elapsedMs = Math.round(performance.now() - start);
  assert.ok(elapsedMs < 10000, `500-tenant qualification took ${elapsedMs}ms`);
});
