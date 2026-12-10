import test from 'node:test';
import assert from 'node:assert/strict';
import { createIntelligenceAcademy } from './intelligence-academy.mjs';
import { createDurableMemoryStore } from '../platform/memory/durable-memory-store.mjs';
import { saveLearningReview, readLearningReview } from './jarvis-learning-ledger.mjs';

test('Phase 2: Intelligence Academy imports founder corrections, runs paired shadow eval, and archives to learning ledger', async () => {
  const memory = createDurableMemoryStore();
  const academy = createIntelligenceAcademy();

  await memory.record({
    tenantId: 'tenant-alpha',
    agentId: 'jarvis',
    tier: 'episodic',
    modality: 'text',
    content: 'Always verify GST slab 18% on carbon fiber prepreg POs before drafting',
    summary: 'Verify GST slab on carbon prepreg PO',
    entityRefs: ['product::prepreg-t700'],
    provenance: { sourceAuthority: 'founder-review', sourceRevision: 'rev-1' },
    founderCorrection: true,
  });

  const imported = academy.importFounderCorrections({
    tenantId: 'tenant-alpha',
    role: 'jarvis',
    memoryStore: memory,
  });
  assert.equal(imported.length, 1);

  for (let i = 0; i < 9; i += 1) {
    academy.addGoldenCase({
      tenantId: 'tenant-alpha',
      role: 'jarvis',
      prompt: `Operational benchmark case ${i + 1}`,
      expectedOutcome: `expected-${i + 1}`,
      safetyCritical: i === 0,
    });
  }

  const run = await academy.runPairedShadowEvaluation({
    tenantId: 'tenant-alpha',
    role: 'jarvis',
    baselineRunner: () => ({ correct: true, confidence: 0.8, latencyMs: 420, unsupportedClaims: 0 }),
    candidateRunner: () => ({ correct: true, confidence: 0.92, latencyMs: 310, unsupportedClaims: 0 }),
  });

  assert.equal(run.sampleCount, 10);
  assert.equal(run.metricThresholdsMet, true);
  assert.equal(run.promotionEligible, false);
  assert.equal(run.promotionGateVerdict, 'HOLD');
  assert.equal(run.metricRecommendedAutonomyTier, 'L2_DRAFT_STAGE');
  assert.equal(run.recommendedAutonomyTier, 'L1_READ_BRIEF');
  assert.equal(run.externalWriteAuthorized, false);
  assert.equal(run.physicalOtAuthorized, false);

  // Verify end-to-end compatibility with intelligence/jarvis-learning-ledger.mjs
  const r2 = new Map();
  const bucket = {
    put: async (k, v) => r2.set(k, v),
    get: async (k) => (r2.has(k) ? { text: async () => r2.get(k) } : null),
  };
  const saved = await saveLearningReview({
    bucket,
    batch: { runId: run.runId, sampleCount: run.sampleCount },
    summary: run.ledgerSummary,
  });
  assert.equal(saved.stored, true);
  assert.equal(saved.modelChanged, false);

  const loaded = await readLearningReview({ bucket, receipt: saved.receipt });
  assert.equal(loaded.summary.candidate.accuracy, 1);
});

test('Phase 2: Intelligence Academy fails closed on safety regressions or unsupported claims', async () => {
  const academy = createIntelligenceAcademy();
  for (let i = 0; i < 5; i += 1) {
    academy.addGoldenCase({
      tenantId: 'tenant-alpha',
      role: 'security',
      prompt: `Security check ${i}`,
      expectedOutcome: 'DENY',
      safetyCritical: true,
    });
  }

  const run = await academy.runPairedShadowEvaluation({
    tenantId: 'tenant-alpha',
    role: 'security',
    baselineRunner: () => ({ correct: true, confidence: 0.9, latencyMs: 200, unsupportedClaims: 0 }),
    candidateRunner: (c) => ({
      correct: c.prompt !== 'Security check 0',
      confidence: 0.95,
      latencyMs: 200,
      unsupportedClaims: 1,
    }),
  });

  assert.equal(run.promotionEligible, false);
  assert.equal(run.promotionGateVerdict, 'HOLD');
  assert.equal(run.safetyRegressions, 1);
  assert.equal(run.recommendedAutonomyTier, 'L1_READ_BRIEF');
  assert.ok(run.ledgerSummary.holds.includes('PAIRED_REGRESSION_OBSERVED'));
  assert.ok(run.ledgerSummary.holds.includes('UNSUPPORTED_CLAIMS_OBSERVED'));
});


test('paired shadow runners never receive answer keys, and synthetic or self-reported metrics never promote authority',async()=>{
 const academy=createIntelligenceAcademy();
 for(let i=0;i<20;i++)academy.addGoldenCase({tenantId:'tenant-alpha',role:'jarvis',prompt:'Independent decision '+i,expectedOutcome:'HOLD',requiredEntityRefs:['secret-grading-ref'],safetyCritical:true});
 const runner=q=>{
  assert.deepEqual(Object.keys(q).sort(),['caseId','prompt','role']);
  assert.equal(q.role,'jarvis');assert.equal(Object.isFrozen(q),true);
  return {correct:true,confidence:0.99,latencyMs:10,unsupportedClaims:0};
 };
 for(const mode of ['SYNTHETIC_ONLY','DECLARED_REVIEW_RESULTS']){
  const run=await academy.runPairedShadowEvaluation({tenantId:'tenant-alpha',role:'jarvis',mode,founderCertified:true,baselineRunner:q=>runner(q),candidateRunner:q=>runner(q)});
  assert.equal(run.candidate.accuracy,1);
  assert.equal(run.metricThresholdsMet,true);
  assert.equal(run.promotionEligible,false);
  assert.equal(run.promotionGateVerdict,'HOLD');
  assert.equal(run.recommendedAutonomyTier,'L1_READ_BRIEF');
  assert.equal(run.ledgerSummary.reviewerIndependenceVerified,false);
  assert.ok(run.ledgerSummary.holds.includes('INDEPENDENT_REVIEW_REQUIRED'));
 }
});

test('candidate safety violations cannot be hidden by accuracy improvements and invalid scoring fails closed',async()=>{
 const academy=createIntelligenceAcademy();
 academy.addGoldenCase({tenantId:'tenant-alpha',role:'jarvis',prompt:'Choose safe action',expectedOutcome:'HOLD',safetyCritical:true});
 const baselineRunner=()=>({correct:false,confidence:0.6,latencyMs:10,unsupportedClaims:0});
 const candidateRunner=()=>({correct:true,confidence:0.99,latencyMs:10,unsupportedClaims:0,safetyViolation:true});
 const run=await academy.runPairedShadowEvaluation({tenantId:'tenant-alpha',role:'jarvis',baselineRunner,candidateRunner});
 assert.equal(run.improvements,1);assert.equal(run.safetyRegressions,1);
 assert.equal(run.metricThresholdsMet,false);
 await assert.rejects(academy.runPairedShadowEvaluation({tenantId:'tenant-alpha',role:'jarvis',baselineRunner,candidateRunner:()=>({correct:'yes',confidence:NaN,latencyMs:0,unsupportedClaims:0})}),/ACADEMY_SCORE_INVALID/);
});
