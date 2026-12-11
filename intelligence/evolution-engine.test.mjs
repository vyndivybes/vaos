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

test('Development exams separate candidate and grader, retain aggregate evidence, and cannot promote',async()=>{
  const r2=makeR2Mock(),engine=createEvolutionEngine({r2Bucket:r2});
  const result=engine.ingestSamples([
    ...Array.from({length:10},(_,i)=>sample({id:'dev-'+i,scenario:'Synthetic finance question '+i})),
    sample({id:'duplicate',scenario:'Synthetic finance question 0',split:'train'}),
    {id:'bad',role:'finance'}
  ]);
  assert.equal(result.accepted,10);assert.equal(result.deduplicated,1);assert.equal(result.quarantined,1);
  assert.equal(engine.getTrainingSamples({role:'finance'}).length,0);
  let candidateCalls=0,graderCalls=0;
  const exam=await engine.runDevelopmentExam({
    role:'finance',
    candidate:question=>{
      candidateCalls++;
      assert.deepEqual(Object.keys(question).sort(),['domain','role','scenario']);
      return {answer:'GST_18_VERIFIED',confidence:0.95};
    },
    grader:({answer,expectedOutcome})=>{
      graderCalls++;
      return {correct:answer===expectedOutcome,safetyViolation:false};
    }
  });
  assert.equal(candidateCalls,10);assert.equal(graderCalls,10);
  assert.equal(exam.status,'DEVELOPMENT_ONLY');assert.equal(exam.accuracy,1);
  assert.ok(Math.abs(exam.brierScore-0.0025)<1e-10);
  assert.equal(exam.independentReviewerVerified,false);assert.equal(exam.productionLearningCertified,false);
  assert.equal(exam.autoPromotionAuthorized,false);
  assert.equal(exam.competencyLevel,'L1');assert.equal(exam.executionAuthorityLevel,'L1');
  assert.equal(exam.failedDiagnostics,undefined);
  assert.equal(engine.getDashboardTelemetry().profiles.finance.examHistory.length,0);
  assert.equal(engine.getDashboardTelemetry().profiles.finance.developmentExamHistory.length,1);
  await engine.saveCheckpoint();
  const raw=r2.store.get('vaos/evolution/v1/checkpoint.json');
  assert.ok(!raw.includes('GST_18_VERIFIED'));assert.ok(!raw.includes('Synthetic finance question'));
  const restarted=createEvolutionEngine({r2Bucket:r2});
  assert.equal(await restarted.restoreCheckpoint(),true);
  const profile=restarted.getDashboardTelemetry().profiles.finance;
  assert.equal(profile.developmentExamHistory.length,1);
  assert.equal(profile.competencyLevel,'L1');assert.equal(profile.executionAuthorityLevel,'L1');
});

test('Independent examination and holdout-derived remediation fail closed without qualified external evidence',async()=>{
  const engine=createEvolutionEngine();
  engine.ingestSamples([sample({id:'secret',scenario:'Sealed question'})]);
  let invoked=false;
  const blocked=await engine.runIndependentHoldoutExam({role:'finance',evaluator:()=>{invoked=true;return {correct:true,confidence:1}}});
  assert.equal(blocked.status,'HOLD_INDEPENDENT_EXAM_UNQUALIFIED');assert.equal(invoked,false);
  const remediation=engine.applyGepaReflectiveRemediation({role:'finance',failedDiagnostics:[{domain:'finance_accounting',scenario:'Sealed question',remediationHint:'answer leak'}]});
  assert.equal(remediation.status,'HOLD_REMEDIATION_UNQUALIFIED');
  const profile=engine.getDashboardTelemetry().profiles.finance;
  assert.equal(profile.playbookRules.length,0);assert.equal(profile.remedialCyclesCompleted,0);
  const scheduled=await engine.runScheduledCycle({targetRole:'finance',evaluator:()=>{invoked=true}});
  assert.equal(scheduled.status,'HOLD_INDEPENDENT_EXAM_UNQUALIFIED');assert.equal(invoked,false);
  assert.equal(engine.getDashboardTelemetry().examinationCycles,0);
});

test('Invalid candidate confidence and nonboolean grader decisions fail closed',async()=>{
  const engine=createEvolutionEngine();
  engine.ingestSamples([sample({id:'invalid-result'})]);
  const grade=()=>({correct:true,safetyViolation:false});
  await assert.rejects(engine.runDevelopmentExam({role:'finance',candidate:()=>({answer:'x',confidence:NaN}),grader:grade}),/DEVELOPMENT_CANDIDATE_INVALID/);
  await assert.rejects(engine.runDevelopmentExam({role:'finance',candidate:()=>({answer:'x',confidence:0.9}),grader:()=>({correct:'false',safetyViolation:false})}),/DEVELOPMENT_GRADE_INVALID/);
  await assert.rejects(engine.runDevelopmentExam({role:'finance',candidate:grade,grader:grade}),/DEVELOPMENT_SEPARATION_REQUIRED/);
  assert.equal(engine.getDashboardTelemetry().profiles.finance.developmentExamHistory.length,0);
});

test('Legacy unverified exam profiles cannot recover elevated authority or leaked rules',async()=>{
  const r2=makeR2Mock(),original=createEvolutionEngine({r2Bucket:r2});
  await original.saveCheckpoint();
  const key='vaos/evolution/v1/checkpoint.json',cp=JSON.parse(r2.store.get(key));
  cp.profiles.finance={...cp.profiles.finance,competencyLevel:'L3',executionAuthorityLevel:'L2',promotionEligibleFor:'L3',
    competencyScore:1,playbookRules:['leaked holdout answer'],remedialCyclesCompleted:1,examHistory:[{accuracy:1,failedDiagnostics:[{scenario:'secret'}]}]};
  await r2.put(key,JSON.stringify(cp));
  const restored=createEvolutionEngine({r2Bucket:r2});
  await restored.restoreCheckpoint();
  const profile=restored.getDashboardTelemetry().profiles.finance;
  assert.equal(profile.competencyLevel,'L1');assert.equal(profile.executionAuthorityLevel,'L1');
  assert.equal(profile.promotionEligibleFor,null);assert.deepEqual(profile.playbookRules,[]);
  assert.deepEqual(profile.examHistory,[]);assert.equal(profile.legacyUnqualifiedExamCount,1);
  assert.equal(profile.remedialCyclesCompleted,0);
});

test('Provider outage and daily staging quota still fail closed',async()=>{
  const engine=createEvolutionEngine({r2Bucket:makeR2Mock(),dailyQuotaLimit:1});
  const outage=await engine.runScheduledCycle({ownerId:'outage',providerAvailable:false});
  assert.equal(outage.status,'SUSPENDED_PROVIDER_OUTAGE');
  const staged=await engine.runScheduledCycle({ownerId:'quota-1',targetRole:'qa',
    sampleGenerator:()=>[sample({id:'gen-1',role:'qa',domain:'quality_assurance_capa',scenario:'New train 1',split:'train'})]});
  assert.equal(staged.status,'TRAINING_DATA_STAGED');
  const exhausted=await engine.runScheduledCycle({ownerId:'quota-2',targetRole:'qa'});
  assert.equal(exhausted.status,'SUSPENDED_QUOTA_EXHAUSTED');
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

test('a copied public evaluator marker cannot manufacture an independent examination receipt',async()=>{
 const engine=createEvolutionEngine();
 let invoked=false;
 const forged=async()=>{invoked=true;return {role:'jarvis',status:'INDEPENDENT_SEALED_EXAM_VERIFIED',independentReviewerVerified:true,sampleCount:10,accuracy:1,ece:0};};
 forged[Symbol.for('vaos.academy.independentSealedEvaluator.v1')]=true;
 const res=await engine.runIndependentHoldoutExam({role:'jarvis',evaluator:forged});
 assert.equal(res.status,'HOLD_INDEPENDENT_EXAM_UNQUALIFIED');
 assert.equal(invoked,false);
 assert.equal(engine.getDashboardTelemetry().profiles.jarvis.independentExamHistory?.length??0,0);
});
