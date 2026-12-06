import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fuseCalibratedRoleRankings,
  routeHybridRequestV2,
  createUnifiedAcademyRouter,
} from './hybrid-retrieval-v2.mjs';
import { createDurableMemoryStore } from '../../platform/memory/durable-memory-store.mjs';
import { createSemanticSpatialOntology } from '../../platform/ontology/semantic-spatial-ontology.mjs';

test('PR #758 upgrade: score-calibrated RRF abstains cleanly on low-confidence out-of-domain queries', () => {
  const res = routeHybridRequestV2({
    rankings: [
      {
        name: 'minilm-dense',
        weight: 1,
        matches: [
          { id: 'ood-1', role: 'finance', score: 0.22 },
          { id: 'ood-2', role: 'security', score: 0.19 },
        ],
      },
      {
        name: 'lexical',
        weight: 1,
        matches: [{ id: 'ood-3', role: 'finance', score: 0.15 }],
      },
    ],
  });

  assert.equal(res.status, 'ABSTAIN_OUT_OF_DOMAIN');
  assert.equal(res.candidateRole, null);
  assert.equal(res.actionAuthorized, false);
});

test('PR #758 upgrade: multi-source consensus lifts true role above noisy single-source dense hit', () => {
  const fused = fuseCalibratedRoleRankings([
    {
      name: 'minilm-dense',
      weight: 1,
      matches: [
        { id: 'd-1', role: 'project', score: 0.65 },
        { id: 'd-2', role: 'security', score: 0.62 },
      ],
    },
    {
      name: 'lexical',
      weight: 1,
      matches: [{ id: 'l-1', role: 'security', score: 0.78 }],
    },
    {
      name: 'ontology-graph',
      weight: 1,
      matches: [{ id: 'g-1', role: 'security', score: 0.85 }],
    },
  ]);

  assert.equal(fused.rankedRoles[0].role, 'security');
  assert.equal(fused.rankedRoles[0].sourceCount, 3);

  const routed = routeHybridRequestV2({
    rankings: [
      {
        name: 'minilm-dense',
        weight: 1,
        matches: [
          { id: 'd-1', role: 'project', score: 0.65 },
          { id: 'd-2', role: 'security', score: 0.62 },
        ],
      },
      {
        name: 'lexical',
        weight: 1,
        matches: [{ id: 'l-1', role: 'security', score: 0.78 }],
      },
    ],
  });
  assert.equal(routed.status, 'SHADOW_CANDIDATE');
  assert.equal(routed.candidateRole, 'security');
  assert.equal(routed.readOnly, true);
});

test('Unified Academy Router fuses Phase 1 durable memory + semantic-spatial ontology into role routing', async () => {
  const memoryStore = createDurableMemoryStore();
  const semanticOntology = createSemanticSpatialOntology();

  await memoryStore.record({
    tenantId: 'tenant-alpha',
    agentId: 'qa',
    tier: 'episodic',
    modality: 'image',
    content: 'Autoclave curing oven Line 2 delamination defect inspection',
    tags: ['curing', 'delamination', 'qa'],
    spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
    provenance: { sourceAuthority: 'qa-camera', sourceRevision: 'v1' },
  });

  await semanticOntology.upsertEntityWithSemantics({
    tenantId: 'tenant-alpha',
    type: 'quality_record',
    id: 'qr-line-2',
    label: 'Curing Oven Line 2 Delamination Inspection',
    attributes: { ownerRole: 'qa', severity: 'HIGH' },
    spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
    sourceAuthority: 'qms',
    sourceRevision: 'v1',
  });

  const router = createUnifiedAcademyRouter({ memoryStore, semanticOntology });
  const result = await router.routeWithMemoryAndOntology({
    tenantId: 'tenant-alpha',
    query: 'curing oven line 2 delamination defect inspection',
    zone: 'curing-bay-2',
  });

  assert.equal(result.status, 'SHADOW_CANDIDATE');
  assert.equal(result.candidateRole, 'qa');
  assert.equal(result.sourceCount, 2);
  assert.equal(result.actionAuthorized, false);
});
