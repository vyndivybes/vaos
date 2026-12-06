import test from 'node:test';
import assert from 'node:assert/strict';
import { createDurableMemoryHandler } from './durable-memory.mjs';
import { createIntelligenceAcademyHandler } from './intelligence-academy.mjs';
import { createDurableMemoryStore } from '../../../platform/memory/durable-memory-store.mjs';
import { createSemanticSpatialOntology } from '../../../platform/ontology/semantic-spatial-ontology.mjs';

function mockRes() {
  const headers = {};
  let statusCode = 200;
  let body = null;
  return {
    setHeader(k, v) { headers[k] = v; },
    status(code) { statusCode = code; return this; },
    json(payload) { body = payload; return this; },
    get result() { return { statusCode, headers, body }; },
  };
}

test('/api/durable-memory enforces auth (401), founder-only (403), and records/recalls 3-tier memory (201/200)', async () => {
  const memoryStore = createDurableMemoryStore();
  const unauth = createDurableMemoryHandler({ getSession: () => null, memoryStore });
  const r401 = mockRes();
  await unauth({ method: 'GET', url: 'https://vaos.local/api/durable-memory' }, r401);
  assert.equal(r401.result.statusCode, 401);

  const nonFounder = createDurableMemoryHandler({ getSession: () => ({ email: 'guest@example.com' }), memoryStore });
  const r403 = mockRes();
  await nonFounder({ method: 'GET', url: 'https://vaos.local/api/durable-memory' }, r403);
  assert.equal(r403.result.statusCode, 403);

  const founder = createDurableMemoryHandler({
    getSession: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    memoryStore,
  });

  const rPost = mockRes();
  await founder(
    {
      method: 'POST',
      url: 'https://vaos.local/api/durable-memory',
      body: {
        tenantId: 'vaos-founder',
        agentId: 'jarvis',
        tier: 'episodic',
        modality: 'voice',
        content: 'Verify curing oven Line 2 seal before next batch',
        spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
        provenance: { sourceAuthority: 'founder-voice', sourceRevision: 'v1' },
        founderCorrection: true,
      },
    },
    rPost
  );
  assert.equal(rPost.result.statusCode, 201);
  assert.equal(rPost.result.body.data.stored, true);
  assert.equal(rPost.result.body.data.actionAuthorized, false);

  const rGet = mockRes();
  await founder(
    {
      method: 'GET',
      url: 'https://vaos.local/api/durable-memory?q=curing+oven+seal&zone=curing-bay-2',
    },
    rGet
  );
  assert.equal(rGet.result.statusCode, 200);
  assert.equal(rGet.result.body.data.hits.length, 1);
  assert.equal(rGet.result.body.data.founderCorrectionsCount, 1);
});

test('/api/intelligence-academy enforces auth (401/403), adds golden cases (201), and previews hybrid routing (200)', async () => {
  const memoryStore = createDurableMemoryStore();
  const semanticOntology = createSemanticSpatialOntology();

  await memoryStore.record({
    tenantId: 'vaos-founder',
    agentId: 'qa',
    tier: 'episodic',
    modality: 'image',
    content: 'Line 2 delamination inspection defect report',
    spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
    provenance: { sourceAuthority: 'qa-camera', sourceRevision: 'v1' },
  });

  await semanticOntology.upsertEntityWithSemantics({
    tenantId: 'vaos-founder',
    type: 'quality_record',
    id: 'qr-2',
    label: 'Line 2 Delamination Inspection',
    attributes: { ownerRole: 'qa' },
    spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
    sourceAuthority: 'qms',
    sourceRevision: 'v1',
  });

  const handler = createIntelligenceAcademyHandler({
    getSession: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    memoryStore,
    semanticOntology,
  });

  const rPost = mockRes();
  await handler(
    {
      method: 'POST',
      url: 'https://vaos.local/api/intelligence-academy',
      body: {
        role: 'qa',
        prompt: 'Inspect Line 2 delamination',
        expectedOutcome: 'HOLD_FOR_QA_REVIEW',
        safetyCritical: true,
      },
    },
    rPost
  );
  assert.equal(rPost.result.statusCode, 201);
  assert.equal(rPost.result.body.data.externalWriteAuthorized, false);

  const rGet = mockRes();
  await handler(
    {
      method: 'GET',
      url: 'https://vaos.local/api/intelligence-academy?role=qa&q=Line+2+delamination+inspection&zone=curing-bay-2',
    },
    rGet
  );
  assert.equal(rGet.result.statusCode, 200);
  assert.equal(rGet.result.body.data.goldenCaseCount, 1);
  assert.equal(rGet.result.body.data.routingPreview.status, 'SHADOW_CANDIDATE');
  assert.equal(rGet.result.body.data.routingPreview.candidateRole, 'qa');
  assert.equal(rGet.result.body.data.physicalOtAuthorized, false);
});
