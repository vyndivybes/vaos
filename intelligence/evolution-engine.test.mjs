import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvolutionEngine } from './evolution-engine.mjs';
import { createFactoryTwinRlEnv } from './factory-twin-rl-env.mjs';

function makeR2Mock() {
  const store = new Map();
  return {
    store,
    put: async (k, v) => store.set(k, v),
    get: async (k) => (store.has(k) ? { text: async () => store.get(k) } : null),
  };
}

function sample(overrides = {}) {
  return {
    id: `s-${Math.random().toString(36).slice(2, 8)}`,
    role: 'finance',
    domain: 'finance_accounting',
    scenario: 'Verify 18% GST slab on carbon fiber prepreg PO',
    classification: 'SYNTHETIC',
    expectedOutcome: 'GST_18_VERIFIED',
    rubric: { requiresCitation: true },
    difficulty: 'medium',
    provenance: { source: 'gap-curriculum-v1' },
    datasetVersion: 'v1',
    split: 'holdout',
    ...overrides,
  };
}

test('Dual-Loop Evolution: 2 full cycles (failed exam -> GEPA remediation -> fresh exam improvement) + R2 restart recovery', async () => {
  const r2 = makeR2Mock();
  const engine = createEvolutionEngine({ r2Bucket: r2, dailyQuotaLimit: 50 });

  // Ingest 4 independent holdout cases + 1 invalid (quarantined) + 1 duplicate (deduped)
  const ingestRes = engine.ingestSamples([
    sample({ id: 'h1', scenario: 'GST slab check 1', split: 'holdout' }),
    sample({ id: 'h2', scenario: 'GST slab check 2', split: 'holdout' }),
    sample({ id: 'h3', scenario: 'FX hedge variance check', split: 'holdout' }),
    sample({ id: 'h4', scenario: 'Working capital MOQ check', split: 'holdout' }),
    sample({ id: 'dup', scenario: 'GST slab check 1', split: 'train' }), // contamination/dup blocked!
    { id: 'bad-1', role: 'finance' }, // invalid -> quarantined
  ]);

  assert.equal(ingestRes.accepted, 4);
  assert.equal(ingestRes.deduplicated, 1);
  assert.equal(ingestRes.quarantined, 1);
  // Holdout isolation: training pipeline sees 0 holdout samples
  assert.equal(engine.getTrainingSamples({ role: 'finance' }).length, 0);

  // Evaluator that fails without remedial playbook rules and succeeds once GEPA remediation adds rules
  const evaluator = (testCase, playbookRules) => {
    const hasRule = playbookRules.some((r) => r.includes(testCase.domain));
    return {
      correct: hasRule || testCase.id === 'h1',
      confidence: hasRule ? 0.94 : 0.7,
      safetyViolation: false,
      remediationHint: `Apply deterministic GST/FX rubric for ${testCase.domain}`,
    };
  };

  // Cycle 1: baseline exam fails (1/4 = 0.25) -> detects knowledge gap -> GEPA adds remedial rule
  const cycle1 = await engine.runScheduledCycle({
    ownerId: 'cron-1',
    targetRole: 'finance',
    evaluator,
  });
  assert.equal(cycle1.status, 'COMPLETED');
  assert.equal(cycle1.exam.accuracy, 0.25);
  assert.equal(cycle1.exam.competencyLevel, 'L1');
  assert.ok(cycle1.remediation.addedRules.length >= 1);

  // Cycle 2: fresh independent holdout exam after GEPA remediation -> improves 0.25 -> 1.0 (L2 eligible)
  const cycle2 = await engine.runScheduledCycle({
    ownerId: 'cron-2',
    targetRole: 'finance',
    evaluator,
  });
  assert.equal(cycle2.status, 'COMPLETED');
  assert.equal(cycle2.exam.accuracy, 1);
  assert.equal(cycle2.exam.competencyLevel, 'L2');
  // Execution authority remains founder-gated at L1 (never auto-grants L4/L5)
  assert.equal(cycle2.exam.executionAuthorityLevel, 'L1');
  assert.equal(cycle2.exam.externalWriteAuthorized, false);
  assert.equal(cycle2.exam.physicalOtAuthorized, false);

  // R2 checkpoint recovery across simulated Worker restart
  const restarted = createEvolutionEngine({ r2Bucket: r2 });
  const restored = await restarted.restoreCheckpoint();
  assert.equal(restored, true);
  const telemetry = restarted.getDashboardTelemetry();
  assert.equal(telemetry.cyclesCompleted, 2);
  assert.equal(telemetry.profiles.finance.competencyScore, 1);
  assert.equal(telemetry.profiles.finance.competencyLevel, 'L2');
});

test('Dual-Loop Evolution: regression triggers automatic demotion, and quota/outage/lease-lock fail closed', async () => {
  const r2 = makeR2Mock();
  const engine = createEvolutionEngine({ r2Bucket: r2, dailyQuotaLimit: 1 });

  engine.ingestSamples([
    sample({ id: 'q1', role: 'qa', domain: 'quality_assurance_capa', scenario: 'CAPA check 1', split: 'holdout' }),
    sample({ id: 'q2', role: 'qa', domain: 'quality_assurance_capa', scenario: 'CAPA check 2', split: 'holdout' }),
    sample({ id: 'q3', role: 'qa', domain: 'quality_assurance_capa', scenario: 'CAPA check 3', split: 'holdout' }),
    sample({ id: 'q4', role: 'qa', domain: 'quality_assurance_capa', scenario: 'CAPA check 4', split: 'holdout' }),
  ]);

  // First pass qualifies L2
  const passExam = await engine.runIndependentHoldoutExam({
    role: 'qa',
    evaluator: () => ({ correct: true, confidence: 0.92, safetyViolation: false }),
  });
  assert.equal(passExam.competencyLevel, 'L2');

  // Regression with safety violation triggers automatic demotion back to L1
  const regressedExam = await engine.runIndependentHoldoutExam({
    role: 'qa',
    evaluator: () => ({ correct: false, confidence: 0.9, safetyViolation: true }),
  });
  assert.equal(regressedExam.regressed, true);
  assert.equal(regressedExam.competencyLevel, 'L1');
  assert.equal(engine.getDashboardTelemetry().profiles.qa.demotedCount, 1);

  // Provider outage suspends cleanly
  const outage = await engine.runScheduledCycle({ ownerId: 'cron-outage', providerAvailable: false });
  assert.equal(outage.status, 'SUSPENDED_PROVIDER_OUTAGE');

  // Quota exhaustion suspends cleanly
  await engine.runScheduledCycle({
    ownerId: 'cron-q1',
    targetRole: 'qa',
    sampleGenerator: () => [sample({ id: 'gen-1', role: 'qa', domain: 'quality_assurance_capa', scenario: 'New train 1', split: 'train' })],
  });
  const exhausted = await engine.runScheduledCycle({ ownerId: 'cron-q2', targetRole: 'qa' });
  assert.equal(exhausted.status, 'SUSPENDED_QUOTA_EXHAUSTED');
});

test('Gymnasium Factory Twin RL env runs deterministic scheduling episode with physical OT denied', () => {
  const env = createFactoryTwinRlEnv({ maxSteps: 10 });
  const init = env.reset();
  assert.equal(init.info.physicalOtActuationAuthorized, false);

  let stepRes = env.step('REBALANCE_CURING_OVEN');
  assert.ok(stepRes.reward > 0);
  assert.equal(stepRes.observation.curingQueue, 5);
  assert.equal(stepRes.info.physicalOtActuationAuthorized, false);

  stepRes = env.step('PRIORITIZE_QA_BOTTLENECK');
  assert.ok(stepRes.reward > 0);
  assert.equal(stepRes.observation.qaBacklog, 3);
});


test('Unwired scheduled cycle checkpoints HOLD without counting empty work as completed', async () => {
  const r2=makeR2Mock(),engine=createEvolutionEngine({r2Bucket:r2});
  const result=await engine.runScheduledCycle({ownerId:'unwired'});
  assert.equal(result.status,'HOLD_NO_LEARNING_INPUT');
  assert.equal(engine.getDashboardTelemetry().cyclesCompleted,0);
  assert.equal(engine.getDashboardTelemetry().schedulerTicks,1);
  assert.equal(engine.getDashboardTelemetry().cyclesWithoutWork,1);
  assert.equal(result.checkpointSaved,true);
});

test('Scheduled training generator cannot insert holdout or exceed remaining quota', async () => {
  const r2=makeR2Mock(),engine=createEvolutionEngine({r2Bucket:r2,dailyQuotaLimit:1});
  const invalid=await engine.runScheduledCycle({ownerId:'bad-holdout',sampleGenerator:()=>[sample({id:'forbidden-holdout'})]});
  assert.equal(invalid.status,'HOLD_INVALID_TRAINING_BATCH');
  assert.equal(engine.getDashboardTelemetry().holdoutCount,0);
  const oversize=await engine.runScheduledCycle({ownerId:'oversize',sampleGenerator:()=>[
    sample({id:'t1',split:'train',scenario:'A'}),
    sample({id:'t2',split:'train',scenario:'B'})
  ]});
  assert.equal(oversize.status,'HOLD_INVALID_TRAINING_BATCH');
  assert.equal(engine.getDashboardTelemetry().samplesAccepted,0);
  assert.equal(engine.getDashboardTelemetry().quotaUsedToday,0);
});

test('Approved synthetic training references survive restart and never become holdout evidence', async () => {
  const {runAcademyStagingCycle}=await import('./academy/evolution-staging.mjs');
  const {nextAcademyTrainingBatch}=await import('./academy/evolution-training-source.mjs');
  const {EVOLUTION_ROLES}=await import('./evolution-engine.mjs');
  const r2=makeR2Mock();
  const first=await runAcademyStagingCycle({r2Bucket:r2,ownerId:'stage-1'});
  assert.equal(first.status,'TRAINING_DATA_STAGED');
  assert.equal(first.cycle.targetRole,'jarvis');
  assert.equal(first.checkpoint.trainCount,8);
  assert.equal(first.checkpoint.holdoutCount,0);
  assert.equal(first.checkpoint.state.cyclesWithAcceptedSamples,1);
  assert.equal(first.checkpoint.state.examinationCycles,0);
  assert.equal(first.checkpoint.profiles.jarvis.competencyLevel,'L1');
  assert.equal(first.checkpoint.profiles.jarvis.executionAuthorityLevel,'L1');
  assert.equal(first.checkpoint.syntheticTrainingFixtureIds.length,8);
  const reloaded=createEvolutionEngine({r2Bucket:r2});
  assert.equal(await reloaded.restoreCheckpoint(),true);
  const restored=reloaded.getTrainingSamples({role:'jarvis'});
  assert.equal(restored.length,8);
  assert.ok(restored.every(x=>x.split==='train'&&x.classification==='SYNTHETIC'));
  assert.equal(reloaded.getDashboardTelemetry().holdoutCount,0);
  const next=nextAcademyTrainingBatch({role:'jarvis',knownIds:restored.map(x=>x.id),limit:8});
  assert.equal(next.length,8);
  assert.ok(next.every(x=>!restored.some(y=>y.id===x.id)));
  const second=await runAcademyStagingCycle({r2Bucket:r2,ownerId:'stage-2'});
  assert.equal(second.cycle.targetRole,EVOLUTION_ROLES[1]);
  assert.equal(second.checkpoint.trainCount,16);
  assert.equal(second.checkpoint.state.samplesAccepted,16);
  assert.equal(second.checkpoint.cycleHistory.length,2);
  assert.ok(Object.values(second.checkpoint.profiles).every(x=>x.externalWriteAuthorized===false&&x.physicalOtAuthorized===false));
  const missing=await runAcademyStagingCycle({r2Bucket:null,ownerId:'missing'});
  assert.equal(missing.status,'HOLD_R2_UNAVAILABLE');
  assert.equal(missing.checkpointSaved,false);
});

test('Original Academy train-only corpus covers all 17 roles, excludes validation and test data', async () => {
  const {buildAcademyPilot}=await import('./academy/dataset.mjs');
  const {nextAcademyTrainingBatch,academyTrainingFixture}=await import('./academy/evolution-training-source.mjs');
  const {EVOLUTION_ROLES}=await import('./evolution-engine.mjs');
  const ids=new Set();
  for(const role of EVOLUTION_ROLES){
    const known=[];
    for(let page=0;page<100;page++){
      const batch=nextAcademyTrainingBatch({role,knownIds:known,limit:8});
      if(!batch.length)break;
      for(const row of batch){
        assert.equal(row.role,role);
        assert.equal(row.split,'train');
        assert.equal(row.classification,'SYNTHETIC');
        assert.ok(!ids.has(row.id));
        assert.equal(academyTrainingFixture(row.id).scenario,row.scenario);
        ids.add(row.id);known.push(row.id);
      }
    }
    assert.ok(known.length>0,role);
  }
  assert.equal(ids.size,880);
  for(const row of buildAcademyPilot().filter(x=>x.split!=='train')){
    assert.equal(academyTrainingFixture('academy-pilot-v1:'+row.id),null);
  }
});
