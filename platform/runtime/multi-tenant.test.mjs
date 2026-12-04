import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createTenantPlatform } from './multi-tenant.mjs';

test('multi-tenant platform enforces onboarding, RBAC, branding isolation, quota limits, and honest free-tier bounds', () => {
  const platform = createTenantPlatform();
  const t1 = platform.registerTenant({
    tenantId: 'vayu-shastr',
    slug: 'vayu-shastr',
    companyName: 'Vāyú Shastr Pvt Ltd',
    adminEmail: 'founder@vayushastr.com',
    quotas: { dailyApiRequests: 2, dailyAiCalls: 2, maxEntities: 10 },
  });
  assert.equal(t1.tenantId, 'vayu-shastr');
  assert.equal(t1.enabledEmployees.length, 16);

  platform.registerTenant({
    tenantId: 'acme-cycles',
    slug: 'acme-cycles',
    companyName: 'Acme Cycles Ltd',
    adminEmail: 'ops@acme.example',
  });

  // Cross-tenant access fails closed
  assert.throws(() => platform.assertTenantAccess({
    actor: { email: 'founder@vayushastr.com', tenantId: 'vayu-shastr' },
    tenantId: 'acme-cycles',
    requiredPermission: 'reports.read',
  }), /TENANT_ISOLATION_DENIED/);

  const allowed = platform.assertTenantAccess({
    actor: { email: 'founder@vayushastr.com', tenantId: 'vayu-shastr' },
    tenantId: 'vayu-shastr',
    requiredPermission: 'tenant.configure',
  });
  assert.equal(allowed.allowed, true);

  platform.configureTenantBranding('vayu-shastr', { primaryColor: '#38d9c8' });
  assert.equal(platform.getTenant('vayu-shastr').branding.primaryColor, '#38d9c8');
  assert.equal(platform.getTenant('acme-cycles').branding.primaryColor, '#80e7f5');

  assert.equal(platform.recordUsage({ tenantId: 'vayu-shastr', category: 'aiCalls', units: 2 }).admitted, true);
  const over = platform.recordUsage({ tenantId: 'vayu-shastr', category: 'aiCalls', units: 1 });
  assert.equal(over.admitted, false);
  assert.equal(over.reason, 'TENANT_QUOTA_EXCEEDED');

  const cap = platform.assessInfrastructureCapacity({ activeTenants: 500, dailyRequestsPerTenant: 500, planTier: 'cloudflare-free' });
  assert.equal(cap.exceedsFreeTier, true);
  assert.equal(cap.paidUpgradeInitiated, false);
});

test('multi-tenant SQL migration enforces RLS, idempotency, server-key gating, and role isolation in PGlite', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());

  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema vaos_private;
    create function vaos_private.assert_server_key(text) returns void language plpgsql as $$
    begin
      if $1 is distinct from 'test-server-key' then raise exception 'VAOS_SERVER_KEY_INVALID'; end if;
    end;
    $$;
  `);

  const sql = await readFile(new URL('../../supabase/migrations/20261202190000_multi_tenant_enterprise_v1.sql', import.meta.url), 'utf8');
  const sqlList = await readFile(new URL('../../supabase/migrations/20261203004000_multi_tenant_list_rpc_v2.sql', import.meta.url), 'utf8');
  await db.exec(sql);
  await db.exec(sql); // Idempotent re-application
  await db.exec(sqlList);
  await db.exec(sqlList); // Idempotent re-application

  const privs = await db.query(`select
    has_table_privilege('anon', 'vaos_private.tenants', 'select') as anon_tenants,
    has_table_privilege('authenticated', 'vaos_private.tenant_usage_ledger', 'select') as auth_usage,
    has_function_privilege('anon', 'public.vaos_tenant_upsert(text,text,text,text,text,jsonb,jsonb)', 'execute') as anon_rpc,
    has_function_privilege('anon', 'public.vaos_tenant_list(text)', 'execute') as anon_list_rpc,
    has_function_privilege('service_role', 'public.vaos_tenant_upsert(text,text,text,text,text,jsonb,jsonb)', 'execute') as svc_rpc,
    has_function_privilege('service_role', 'public.vaos_tenant_list(text)', 'execute') as svc_list_rpc`);
  assert.deepEqual(privs.rows[0], { anon_tenants: false, auth_usage: false, anon_rpc: false, anon_list_rpc: false, svc_rpc: true, svc_list_rpc: true });

  await assert.rejects(
    db.query('select public.vaos_tenant_upsert($1,$2,$3,$4,$5)', ['bad-key', 'tenant-01', 'tenant-01', 'Test Co', 'a@b.com']),
    /VAOS_SERVER_KEY_INVALID/,
  );
  await assert.rejects(
    db.query('select public.vaos_tenant_list($1)', ['bad-key']),
    /VAOS_SERVER_KEY_INVALID/,
  );

  const up = await db.query('select public.vaos_tenant_upsert($1,$2,$3,$4,$5) as res', ['test-server-key', 'tenant-01', 'tenant-01', 'Test Co', 'a@b.com']);
  assert.equal(up.rows[0].res.tenantId, 'tenant-01');

  const listed = await db.query('select public.vaos_tenant_list($1) as res', ['test-server-key']);
  assert.ok(listed.rows[0].res.some((t) => t.tenantId === 'vaos-founder'));
  assert.ok(listed.rows[0].res.some((t) => t.tenantId === 'tenant-01'));

  const rec = await db.query('select public.vaos_tenant_usage_record($1,$2,$3,$4) as res', ['test-server-key', 'tenant-01', 'apiRequests', 5]);
  assert.equal(rec.rows[0].res.units, 5);
});
