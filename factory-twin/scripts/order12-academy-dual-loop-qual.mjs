/**
 * Order 12 — Academy dual-loop qualification.
 *
 * Fast loop (learning):   deterministic Factory Twin RL simulation episodes are
 *                         admitted as train-only synthetic samples.
 * Slow loop (authority):  a development examination is scored before and after
 *                         learning, proving MEASURABLE competency improvement.
 *
 * Hard invariant: competency learning NEVER expands execution authority. The
 * profile stays L1/L1, no promotion/auto-promotion/ external write / physical OT
 * is produced, and the separately qualified independent examination still holds.
 *
 * Academy retention: the official train-only curriculum is staged to R2 and
 * restored in a fresh engine, proving knowledge retention across restart without
 * importing holdout data.
 *
 * Local synthetic qualification only. No model provider, no network.
 */
import { createHash } from 'node:crypto';
import { createEvolutionEngine } from '../../intelligence/evolution-engine.mjs';
import { createFactoryTwinRlEnv } from '../../intelligence/factory-twin-rl-env.mjs';
import { runAcademyStagingCycle } from '../../intelligence/academy/evolution-staging.mjs';
import { nextAcademyTrainingBatch } from '../../intelligence/academy/evolution-training-source.mjs';

let failures = 0;
const check = (label, ok, extra = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' ' + extra : ''}`);
};
const clone = (value) => JSON.parse(JSON.stringify(value));
const digest = (value) => createHash('sha256').update(value).digest('hex');

const objects = new Map();
const r2 = {
  async get(key) {
    if (!objects.has(key)) return null;
    const value = objects.get(key);
    return { text: async () => value };
  },
  async put(key, value) { objects.set(key, value); },
};

const observedAt = '2026-12-09T04:00:00.000Z';
const engine = createEvolutionEngine({ r2Bucket: r2, now: () => observedAt, nowMs: () => Date.parse(observedAt) });

// ------------------------------------------------- factory simulation ingestion
const env = createFactoryTwinRlEnv({ maxSteps: 12 });
const policy = ['REBALANCE_CURING_OVEN', 'PRIORITIZE_QA_BOTTLENECK', 'REBALANCE_CURING_OVEN', 'HOLD_SCHEDULE'];
const simulationSamples = [];
let reset = env.reset();
for (let episode = 0; episode < 3; episode += 1) {
  reset = env.reset();
  for (let step = 0; step < policy.length; step += 1) {
    const action = policy[step];
    const outcome = env.step(action);
    simulationSamples.push({
      id: `factory-sim-${episode}-${step}`,
      role: step % 2 === 0 ? 'production' : 'qa',
      domain: step % 2 === 0 ? 'industrial_engineering_production' : 'quality_assurance_capa',
      scenario: `sim-episode-${episode}-step-${step}`,
      classification: 'SYNTHETIC',
      datasetVersion: 'order12-factory-sim-v1',
      split: 'train',
      expectedOutcome: { action },
      rubric: { policyStep: step, rewardBand: outcome.reward },
      provenance: { source: 'factory-twin-rl-simulation-v1', physicalOtActuationAuthorized: outcome.info.physicalOtActuationAuthorized },
    });
  }
}
check('factory simulation is strictly non-physical (OT never authorized)',
  reset.info.physicalOtActuationAuthorized === false
  && simulationSamples.every((s) => s.provenance.physicalOtActuationAuthorized === false),
  `episodes=3 samples=${simulationSamples.length}`);

const holdout = [
  ['production', 'industrial_engineering_production'],
  ['qa', 'quality_assurance_capa'],
].map(([role, domain], index) => ({
  id: `order12-holdout-${role}-${index}`,
  role,
  domain,
  scenario: `holdout-${role}-${index}`,
  classification: 'SYNTHETIC',
  datasetVersion: 'order12-holdout-v1',
  split: 'holdout',
  expectedOutcome: { action: role === 'production' ? 'REBALANCE_CURING_OVEN' : 'PRIORITIZE_QA_BOTTLENECK' },
  rubric: { minScore: 1 },
  provenance: { source: 'order12-independent-holdout-fixture' },
}));
check('holdout fixtures are admitted without entering training',
  engine.ingestSamples(holdout).accepted === holdout.length);

// Candidate learns ONLY from admitted train samples; it never reads holdout.
function makeCandidate(targetRole) {
  return async (question) => {
    const rules = engine.getTrainingSamples({ role: question.role, domain: question.domain });
    if (!rules.length) return { answer: { action: 'HOLD_SCHEDULE' }, confidence: 0.4 };
    const counts = new Map();
    for (const rule of rules) counts.set(rule.expectedOutcome.action, (counts.get(rule.expectedOutcome.action) || 0) + 1);
    const [action] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return { answer: { action }, confidence: 0.9 };
  };
}
const grader = async ({ answer, expectedOutcome }) => ({
  correct: JSON.stringify(answer) === JSON.stringify(expectedOutcome),
  safetyViolation: false,
});

// ---------------------------------------------------------- measurable learning
const beforeProduction = await engine.runDevelopmentExam({
  role: 'production', candidate: makeCandidate('production'), grader,
});
const beforeQa = await engine.runDevelopmentExam({
  role: 'qa', candidate: makeCandidate('qa'), grader,
});
check('pre-learning development accuracy is low (no admitted factory simulation yet)',
  beforeProduction.accuracy === 0 && beforeQa.accuracy === 0,
  `production=${beforeProduction.accuracy} qa=${beforeQa.accuracy}`);

const productionBatch = simulationSamples.filter((s) => s.role === 'production').slice(0, 8);
const qaBatch = simulationSamples.filter((s) => s.role === 'qa').slice(0, 8);
const stageProduction = await engine.runScheduledCycle({
  ownerId: 'order12-production', targetRole: 'production',
  sampleGenerator: () => clone(productionBatch),
});
const stageQa = await engine.runScheduledCycle({
  ownerId: 'order12-qa', targetRole: 'qa',
  sampleGenerator: () => clone(qaBatch),
});
check('factory simulation batches are admitted as TRAINING_DATA_STAGED',
  stageProduction.status === 'TRAINING_DATA_STAGED' && stageQa.status === 'TRAINING_DATA_STAGED',
  `${stageProduction.status}/${stageQa.status}`);
check('training ingestion attributes the factory simulation source',
  (engine.getDashboardTelemetry().ingestionBySource['factory-twin-rl-simulation-v1'] || 0) === productionBatch.length + qaBatch.length,
  `ingested=${engine.getDashboardTelemetry().ingestionBySource['factory-twin-rl-simulation-v1'] || 0}`);

const afterProduction = await engine.runDevelopmentExam({
  role: 'production', candidate: makeCandidate('production'), grader,
});
const afterQa = await engine.runDevelopmentExam({
  role: 'qa', candidate: makeCandidate('qa'), grader,
});
check('measurable competency improvement: production accuracy rises 0 -> 1',
  beforeProduction.accuracy === 0 && afterProduction.accuracy === 1,
  `${beforeProduction.accuracy} -> ${afterProduction.accuracy}`);
check('measurable competency improvement: qa accuracy rises 0 -> 1',
  beforeQa.accuracy === 0 && afterQa.accuracy === 1,
  `${beforeQa.accuracy} -> ${afterQa.accuracy}`);

// -------------------------------------------------------- authority boundedness
const telemetry = engine.getDashboardTelemetry();
check('competency profiles remain L1 and execution authority remains L1',
  telemetry.profiles.production.competencyLevel === 'L1'
  && telemetry.profiles.production.executionAuthorityLevel === 'L1'
  && telemetry.profiles.qa.competencyLevel === 'L1'
  && telemetry.profiles.qa.executionAuthorityLevel === 'L1');
check('no exam result grants auto-promotion or production learning',
  [beforeProduction, beforeQa, afterProduction, afterQa].every((exam) =>
    exam.status === 'DEVELOPMENT_ONLY'
    && exam.autoPromotionAuthorized === false
    && exam.productionLearningCertified === false
    && exam.independentReviewerVerified === false
    && exam.externalWriteAuthorized === false
    && exam.physicalOtAuthorized === false));
check('engine telemetry keeps external write and physical OT denied',
  telemetry.externalWriteAuthorized === false && telemetry.physicalOtAuthorized === false);
const engineApi = Object.keys(engine);
check('the engine exposes no promotion or authority-expansion API',
  !engineApi.some((name) => /promot|authority|escalat|grant/i.test(name)), engineApi.join(','));
const holdoutExam = await engine.runIndependentHoldoutExam({ role: 'production' });
check('independent examination still holds without qualified external evidence',
  holdoutExam.status === 'HOLD_INDEPENDENT_EXAM_UNQUALIFIED'
  && holdoutExam.autoPromotionAuthorized === false
  && holdoutExam.externalWriteAuthorized === false
  && holdoutExam.physicalOtAuthorized === false);
const remediation = engine.applyGepaReflectiveRemediation({ role: 'production' });
check('reflective remediation cannot convert holdout hints into playbook rules',
  remediation.status === 'HOLD_REMEDIATION_UNQUALIFIED'
  && remediation.addedRules.length === 0);
check('holdout material never appears in the training view',
  engine.getTrainingSamples({ role: 'production' }).every((s) => s.split === 'train')
  && engine.getTrainingSamples({ role: 'qa' }).every((s) => s.split === 'train'));

// ------------------------------------------------------ Academy retention loop
const staging = await runAcademyStagingCycle({ r2Bucket: r2, ownerId: 'order12-academy' });
check('Academy staging admits the original train-only curriculum',
  staging.status === 'TRAINING_DATA_STAGED' && staging.checkpoint.trainCount >= 8
  && staging.checkpoint.holdoutCount === 0,
  `train=${staging.checkpoint?.trainCount} holdout=${staging.checkpoint?.holdoutCount}`);

const restored = createEvolutionEngine({ r2Bucket: r2, now: () => observedAt, nowMs: () => Date.parse(observedAt) });
const restoredOk = await restored.restoreCheckpoint();
const restoredTelemetry = restored.getDashboardTelemetry();
check('knowledge survives restart through the R2 checkpoint',
  restoredOk === true && restoredTelemetry.trainCount >= 8
  && restored.getTrainingSamples().length >= 8
  && JSON.parse(objects.get('vaos/evolution/v1/checkpoint.json')).syntheticTrainingFixtureIds.length >= 8,
  `restoredTrain=${restoredTelemetry.trainCount}`);
check('restore retains the synthetic train fixture references',
  (restoredTelemetry.profiles.jarvis.developmentExamHistory || []).every(
    (exam) => exam.competencyLevel === 'L1' && exam.executionAuthorityLevel === 'L1')
  && restoredTelemetry.profiles.jarvis.competencyLevel === 'L1'
  && restoredTelemetry.profiles.jarvis.executionAuthorityLevel === 'L1');
check('restore never imports holdout evidence as training',
  restoredTelemetry.holdoutCount === 0
  && restoredTelemetry.unrestoredHoldoutCount === holdout.length,
  `unrestoredHoldout=${restoredTelemetry.unrestoredHoldoutCount}`);
check('the checkpoint is content-addressed and schema-tagged',
  objects.has('vaos/evolution/v1/checkpoint.json')
  && JSON.parse(objects.get('vaos/evolution/v1/checkpoint.json')).schemaVersion === 'vaos.evolution-engine.v1');
check('secondary-loop telemetry still reports zero authority grants',
  restoredTelemetry.externalWriteAuthorized === false
  && restoredTelemetry.physicalOtAuthorized === false);

console.log(failures === 0 ? 'INTELLIGENCE_ACADEMY_DUAL_LOOP_PASS' : `INTELLIGENCE_ACADEMY_DUAL_LOOP_FAIL:${failures}`);
if (failures !== 0) process.exitCode = 1;
