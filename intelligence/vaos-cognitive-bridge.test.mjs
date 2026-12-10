import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ingestMultimodalCapture,
  syncTwinAssetToOntology,
  buildValidatedTwinViewportCommand,
  createGovernedL2Proposal,
} from './vaos-cognitive-bridge.mjs';
import { createDurableMemoryStore } from '../platform/memory/durable-memory-store.mjs';
import { createSemanticSpatialOntology } from '../platform/ontology/semantic-spatial-ontology.mjs';
import { createIntelligenceAcademy } from './intelligence-academy.mjs';

test('M3: multimodal capture writes to both durable memory and semantic-spatial ontology with twin sync', async () => {
  const memoryStore = createDurableMemoryStore();
  const semanticOntology = createSemanticSpatialOntology();

  await syncTwinAssetToOntology({
    tenantId: 'vaos-founder',
    assetId: 'oven-line-2',
    label: 'Autoclave Curing Oven Line 2',
    zone: 'curing-bay-2',
    x: 10,
    y: 20,
    z: 0,
    semanticOntology,
  });

  const ingested = await ingestMultimodalCapture({
    tenantId: 'vaos-founder',
    agentId: 'qa',
    modality: 'image',
    transcriptOrSummary: 'Thermal image shows seal hotspot on oven-line-2',
    entityRefs: [{ type: 'factory_asset', id: 'oven-line-2' }],
    spatial: { zone: 'curing-bay-2', x: 10, y: 20, z: 0 },
    sourceAuthority: 'u01-camera-capture',
    memoryStore,
    semanticOntology,
  });

  assert.equal(ingested.linkedEdgeCount, 1);
  assert.equal(ingested.actionAuthorized, false);

  const cmd = buildValidatedTwinViewportCommand({
    action: 'HIGHLIGHT_ASSETS',
    zone: 'curing-bay-2',
    assetIds: ['oven-line-2'],
    reason: 'Thermal hotspot observed',
  });
  assert.equal(cmd.readOnly, true);
  assert.equal(cmd.physicalOtActuationAuthorized, false);

  assert.throws(
    () => buildValidatedTwinViewportCommand({ action: 'ACTUATE_VALVE' }),
    /TWIN_VIEWPORT_ACTION_DENIED/
  );
});

test('M4: L2 proposal rejects synthetic scores and only stages a separately qualified cited proposal', async () => {
  const academy = createIntelligenceAcademy();

  const unqualified = createGovernedL2Proposal({
    tenantId: 'vaos-founder',
    role: 'qa',
    title: 'Stage QA Hold Memo',
    summary: 'Hold batch B-42',
    citations: [{ sourceRef: 'factory_asset::oven-line-2' }],
    academy,
  });
  assert.equal(unqualified.status, 'HOLD_ROLE_NOT_QUALIFIED_FOR_L2');

  for (let i = 0; i < 10; i += 1) {
    academy.addGoldenCase({
      tenantId: 'vaos-founder',
      role: 'qa',
      prompt: `QA case ${i}`,
      expectedOutcome: 'PASS',
    });
  }
  await academy.runPairedShadowEvaluation({
    tenantId: 'vaos-founder',
    role: 'qa',
    baselineRunner: () => ({ correct: true, confidence: 0.85, latencyMs: 200, unsupportedClaims: 0 }),
    candidateRunner: () => ({ correct: true, confidence: 0.92, latencyMs: 180, unsupportedClaims: 0 }),
  });

  const uncited = createGovernedL2Proposal({
    tenantId: 'vaos-founder',
    role: 'qa',
    title: 'Stage QA Hold Memo',
    summary: 'Hold batch B-42',
    citations: [],
    academy,
  });
  assert.equal(uncited.status, 'HOLD_ROLE_NOT_QUALIFIED_FOR_L2');
  const synthetic=academy.getRoleQualification({tenantId:'vaos-founder',role:'qa'});
  const forged={getRoleQualification:()=>({...synthetic,promotionEligible:true,recommendedAutonomyTier:'L2_DRAFT_STAGE'})};
  assert.equal(createGovernedL2Proposal({tenantId:'vaos-founder',role:'qa',title:'Test',citations:[{sourceRef:'fixture'}],academy:forged}).status,'HOLD_ROLE_NOT_QUALIFIED_FOR_L2');
  // Test the card's downstream contract with an isolated qualified-receipt fixture.
  // This is not evidence that any real role has passed an independent exam.
  const qualifiedFixture={getRoleQualification:()=>({promotionEligible:true,recommendedAutonomyTier:'L2_DRAFT_STAGE',ledgerSummary:{reviewerIndependenceVerified:true,productionAccuracyCertified:true}})};
  assert.equal(createGovernedL2Proposal({tenantId:'vaos-founder',role:'qa',citations:[],academy:qualifiedFixture}).status,'HOLD_UNGROUNDED_PROPOSAL');

  const staged = createGovernedL2Proposal({
    tenantId: 'vaos-founder',
    role: 'qa',
    title: 'Stage QA Hold Memo',
    summary: 'Hold batch B-42 pending seal inspection',
    citations: [{ sourceRef: 'factory_asset::oven-line-2', revision: 'v1' }],
    academy:qualifiedFixture,
  });
  assert.equal(staged.status, 'STAGED_FOR_FOUNDER_APPROVAL');
  assert.equal(staged.approvalRequired, true);
  assert.equal(staged.executed, false);
  assert.equal(staged.externalWriteAuthorized, false);
});
