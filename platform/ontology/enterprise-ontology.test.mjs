import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ONTOLOGY_SCHEMA_VERSION,
  ENTERPRISE_ENTITY_TYPES,
  createEnterpriseOntology,
} from './enterprise-ontology.mjs';
import { createEnterpriseOntologyHandler } from '../../apps/web/api/enterprise-ontology.mjs';
import { createSessionToken, SESSION_COOKIE } from '../../apps/web/lib/auth.mjs';

test('enterprise ontology supports all 17 canonical entity types, provenance retention, and lineage tracing', () => {
  assert.equal(ENTERPRISE_ENTITY_TYPES.length, 17);
  const onto = createEnterpriseOntology();

  for (const type of ENTERPRISE_ENTITY_TYPES) {
    const res = onto.upsertEntity({
      tenantId: 'vaos-founder',
      type,
      id: `${type}-001`,
      label: `Sample ${type}`,
      attributes: { department: 'production' },
      sourceAuthority: 'vyndi-canonical',
      sourceRevision: 'rev-1',
      observedAt: '2026-12-01T10:00:00Z',
    });
    assert.equal(res.status, 'CREATED');
  }

  const edge = onto.linkEntities({
    tenantId: 'vaos-founder',
    fromKey: 'product::product-001',
    toKey: 'engineering_document::engineering_document-001',
    relation: 'GOVERNED_BY',
    sourceAuthority: 'vyndi-vedm',
  });
  assert.equal(edge.relation, 'GOVERNED_BY');

  const queryAll = onto.query({ tenantId: 'vaos-founder', asOf: '2026-12-02T00:00:00Z' });
  assert.equal(queryAll.count, 17);
  assert.equal(queryAll.actionAuthorized, false);

  const trace = onto.traceLineage({ tenantId: 'vaos-founder', rootKey: 'product::product-001', maxDepth: 2 });
  assert.equal(trace.nodes.length, 2);
  assert.equal(trace.edges.length, 1);
});

test('enterprise ontology detects cross-source contradictions and enforces strict tenant isolation', () => {
  const onto = createEnterpriseOntology();
  onto.upsertEntity({
    tenantId: 'tenant-alpha',
    type: 'inventory',
    id: 'T700S-LOT-01',
    label: 'Toray T700S Lot 01',
    attributes: { qtyKg: 120 },
    sourceAuthority: 'vyndi-inventory',
    sourceRevision: 'inv-r1',
    observedAt: '2026-12-02T08:00:00Z',
  });

  const conflict = onto.upsertEntity({
    tenantId: 'tenant-alpha',
    type: 'inventory',
    id: 'T700S-LOT-01',
    label: 'Toray T700S Lot 01',
    attributes: { qtyKg: 85 },
    sourceAuthority: 'manual-spreadsheet',
    sourceRevision: 'sheet-r2',
    observedAt: '2026-12-02T09:00:00Z',
  });
  assert.equal(conflict.status, 'CONTRADICTION_HOLD');
  assert.equal(onto.detectContradictions({ tenantId: 'tenant-alpha' }).length, 1);

  // Tenant beta cannot see tenant alpha entities or link across tenants
  assert.equal(onto.query({ tenantId: 'tenant-beta' }).count, 0);
  onto.upsertEntity({
    tenantId: 'tenant-beta',
    type: 'company',
    id: 'beta-corp',
    label: 'Beta Corp',
    sourceAuthority: 'beta-erp',
    sourceRevision: 'r1',
  });
  assert.throws(() => onto.linkEntities({
    tenantId: 'tenant-beta',
    fromKey: 'company::beta-corp',
    toKey: 'inventory::T700S-LOT-01',
    relation: 'OWNED_BY',
    sourceAuthority: 'beta-erp',
  }), /TENANT_ISOLATION_VIOLATION/);
});

test('/api/enterprise-ontology enforces founder session auth (401/403) and returns 17-entity schema', async () => {
  const handler = createEnterpriseOntologyHandler();
  const makeRes = () => ({
    code: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; },
  });

  const r401 = makeRes();
  await handler({ method: 'GET', url: 'https://vaos.example/api/enterprise-ontology', headers: {} }, r401);
  assert.equal(r401.code, 401);

  const checkerToken = createSessionToken('kaaviyam1519@gmail.com');
  const r403 = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/enterprise-ontology',
    headers: { cookie: `${SESSION_COOKIE}=${checkerToken}` },
  }, r403);
  assert.equal(r403.code, 403);

  const token = createSessionToken('shyamsundhar1982@gmail.com');
  const r200 = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/enterprise-ontology',
    headers: { cookie: `${SESSION_COOKIE}=${token}` },
  }, r200);
  assert.equal(r200.code, 200);
  assert.equal(r200.body.data.schemaVersion, ONTOLOGY_SCHEMA_VERSION);
  assert.equal(r200.body.data.entityTypes.length, 17);
  assert.equal(r200.body.data.actionAuthorized, false);
});
