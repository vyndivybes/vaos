/**
 * VAOS Dual-Loop Autonomous Intelligence Evolution Engine.
 *
 * Fast Loop (hourly Worker cron, cloud-native, R2-checkpointed):
 *   DISCOVER GAP -> BOUNDED BATCH -> VALIDATE / DEDUP / QUARANTINE ->
 *   GEPA/DSPy REFLECTIVE PLAYBOOK MUTATION -> CHECKPOINT TO R2.
 *
 * Slow Loop (Independent Blind Holdout Examination):
 *   Proposed independent qualification (HOLD until authenticated evidence) -> CALIBRATED SCORE ->
 *   REGRESSION CHECK & AUTO-DEMOTION -> L1-L5 ELIGIBILITY PROFILE.
 *
 * Governance invariants:
 * - Zero additional expenditure (₹0).
 * - Separate competency profile vs. execution-authority profile.
 * - Never auto-grants L4/L5 external writes or physical OT actuation.
 * - Strictly isolates holdout datasets from training/remedial ingestion.
 */

import { VAOS_WORKFORCE_AGENT_IDS } from '../platform/runtime/vaos-eight-operating-model.mjs';
import { academyTrainingFixture, isAcademyTrainingFixture } from './academy/evolution-training-source.mjs';
import { createHash } from 'node:crypto';

export const EVOLUTION_ENGINE_VERSION = 'vaos.evolution-engine.v1';

export const EVOLUTION_ROLES = Object.freeze(['jarvis', ...VAOS_WORKFORCE_AGENT_IDS]);

export const EVOLUTION_DOMAINS = Object.freeze([
  'finance_accounting',
  'procurement_supply_chain',
  'carbon_composites_engineering',
  'industrial_engineering_production',
  'quality_assurance_capa',
  'factory_twin_spatial',
  'maintenance_reliability',
  'corporate_governance',
  'multimodal_intelligence',
  'cross_department_decision',
]);

export const AUTONOMY_LEVELS = Object.freeze(['L1', 'L2', 'L3', 'L4', 'L5']);

const ROLE_SET = new Set(EVOLUTION_ROLES);
const DOMAIN_SET = new Set(EVOLUTION_DOMAINS);
const CHECKPOINT_KEY = 'vaos/evolution/v1/checkpoint.json';
const LEASE_KEY = 'vaos/evolution/v1/lease.json';

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

function sampleHash(sample) {
  return createHash('sha256').update(JSON.stringify([sample.role,sample.domain,sample.scenario])).digest('hex');
}

function validateSample(sample) {
  if (!sample || typeof sample !== 'object') return { ok: false, reason: 'SAMPLE_NOT_OBJECT' };
  const requiredStrings = ['id', 'role', 'domain', 'scenario', 'classification', 'datasetVersion', 'split'];
  for (const field of requiredStrings) {
    if (typeof sample[field] !== 'string' || !sample[field].trim()) {
      return { ok: false, reason: `MISSING_${field.toUpperCase()}` };
    }
  }
  if (!ROLE_SET.has(sample.role)) return { ok: false, reason: 'UNKNOWN_ROLE' };
  if (!DOMAIN_SET.has(sample.domain)) return { ok: false, reason: 'UNKNOWN_DOMAIN' };
  if (!['VERIFIED_SOURCE', 'SYNTHETIC'].includes(sample.classification)) {
    return { ok: false, reason: 'INVALID_CLASSIFICATION' };
  }
  if (!['train', 'holdout'].includes(sample.split)) return { ok: false, reason: 'INVALID_SPLIT' };
  if (sample.expectedOutcome === undefined || sample.expectedOutcome === null) {
    return { ok: false, reason: 'MISSING_EXPECTED_OUTCOME' };
  }
  if (!sample.rubric || typeof sample.rubric !== 'object') return { ok: false, reason: 'MISSING_RUBRIC' };
  if (!sample.provenance || typeof sample.provenance.source !== 'string' || !sample.provenance.source.trim()) {
    return { ok: false, reason: 'MISSING_PROVENANCE' };
  }
  return { ok: true };
}

function defaultRoleProfile(role) {
  return {
    role,
    competencyScore: 0,
    calibrationError: null,
    examHistory: [], // Reserved for separately verified independent evidence.
    developmentExamHistory: [],
    legacyUnqualifiedExamCount: 0,
    knowledgeGaps: [],
    remedialCyclesCompleted: 0,
    playbookVersion: 1,
    playbookRules: [],
    competencyLevel: 'L1',
    executionAuthorityLevel: 'L1', // Separate from competency; never auto-elevated to L4/L5
    promotionEligibleFor: null,
    demotedCount: 0,
    externalWriteAuthorized: false,
    physicalOtAuthorized: false,
  };
}

export function createEvolutionEngine({
  r2Bucket = null,
  now = () => new Date().toISOString(),
  nowMs = () => Date.now(),
  leaseTtlMs = 12 * 60 * 1000, // 12 min lease for 15-min cron
  dailyQuotaLimit = 200,
} = {}) {
  const profiles = new Map(EVOLUTION_ROLES.map((r) => [r, defaultRoleProfile(r)]));
  const trainDataset = new Map(); // id -> sample
  const holdoutDataset = new Map(); // id -> sample (strictly isolated from train)
  const seenHashes = new Set();
  const seenIds = new Set();
  const quarantine = [];
  const ingestionBySource = Object.create(null);
  let unrestoredTrainingCount = 0;
  let unrestoredHoldoutCount = 0;
  const cycleHistory = [];

  let state = {
    engineStatus: 'IDLE',
    lastRunAt: null,
    nextRunAt: null,
    quotaUsedToday: 0,
    quotaDay: now().slice(0, 10),
    suspendedReason: null,
    samplesGenerated: 0,
    samplesAccepted: 0,
    samplesQuarantined: 0,
    samplesDeduplicated: 0,
    cyclesCompleted: 0,
    schedulerTicks: 0,
    cyclesWithAcceptedSamples: 0,
    examinationCycles: 0,
    cyclesWithoutWork: 0,
    lastCycleOutcome: null,
  };

  let activeLease = null; // { ownerId, expiresAtMs }

  function resetQuotaIfNewDay() {
    const today = now().slice(0, 10);
    if (state.quotaDay !== today) {
      state.quotaDay = today;
      state.quotaUsedToday = 0;
    }
  }

  async function acquireLease(ownerId) {
    const currentMs = nowMs();
    if (activeLease && activeLease.expiresAtMs > currentMs && activeLease.ownerId !== ownerId) {
      return false;
    }
    if (r2Bucket && typeof r2Bucket.get === 'function') {
      try {
        const obj = await r2Bucket.get(LEASE_KEY);
        if (obj) {
          const parsed = JSON.parse(await obj.text());
          if (parsed?.expiresAtMs > currentMs && parsed.ownerId !== ownerId) {
            return false;
          }
        }
      } catch {
        // Ignore corrupted lease object and reclaim
      }
    }
    activeLease = { ownerId, expiresAtMs: currentMs + leaseTtlMs };
    if (r2Bucket && typeof r2Bucket.put === 'function') {
      await r2Bucket.put(LEASE_KEY, JSON.stringify(activeLease), {
        httpMetadata: { contentType: 'application/json' },
      });
    }
    return true;
  }

  async function releaseLease(ownerId) {
    if (activeLease && activeLease.ownerId === ownerId) {
      activeLease = null;
      if (r2Bucket && typeof r2Bucket.put === 'function') {
        await r2Bucket.put(LEASE_KEY, JSON.stringify({ ownerId, expiresAtMs: 0 }), {
          httpMetadata: { contentType: 'application/json' },
        });
      }
    }
  }

  /**
   * Ingest validated training or independent holdout samples with SHA dedup,
   * contamination guard, and quarantine for invalid samples.
   */
  function ingestSamples(samples = []) {
    let accepted = 0;
    let quarantined = 0;
    let deduplicated = 0;

    for (const sample of Array.isArray(samples) ? samples : []) {
      state.samplesGenerated += 1;
      const check = validateSample(sample);
      if (!check.ok) {
        quarantine.push(Object.freeze({ sample, reason: check.reason, quarantinedAt: now() }));
        state.samplesQuarantined += 1;
        quarantined += 1;
        continue;
      }

      const contentHash = sampleHash(sample);
      if (seenHashes.has(contentHash) || seenIds.has(sample.id)) {
        // Contamination & deduplication guard: never allow holdout scenario into train or vice versa
        state.samplesDeduplicated += 1;
        deduplicated += 1;
        continue;
      }

      seenHashes.add(contentHash);
      seenIds.add(sample.id);
      const frozen = Object.freeze({ ...sample, contentHash, ingestedAt: now() });
      if (sample.split === 'holdout') {
        holdoutDataset.set(sample.id, frozen);
      } else {
        trainDataset.set(sample.id, frozen);
      }

      const src = sample.provenance.source;
      ingestionBySource[src] = (ingestionBySource[src] || 0) + 1;
      state.samplesAccepted += 1;
      accepted += 1;
    }

    return Object.freeze({ accepted, quarantined, deduplicated });
  }

  /**
   * Training pipeline can ONLY read train split — never independent holdout.
   */
  function getTrainingSamples({ role = null, domain = null } = {}) {
    const out = [];
    for (const s of trainDataset.values()) {
      if (role && s.role !== role) continue;
      if (domain && s.domain !== domain) continue;
      out.push(s);
    }
    return Object.freeze(out);
  }

  /**
   * Governed remediation boundary; no qualified train-only adapter yet.
   */
  function applyGepaReflectiveRemediation({role}={}) {
    if(!ROLE_SET.has(role))throw fail('UNKNOWN_ROLE',String(role));
    // No qualified train-only remediation adapter is connected. Never turn
    // failed holdout questions, answers or grader hints into training rules.
    return Object.freeze({role,status:'HOLD_REMEDIATION_UNQUALIFIED',addedRules:Object.freeze([]),
      playbookVersion:profiles.get(role).playbookVersion,totalRules:profiles.get(role).playbookRules.length});
  }

  /** Independent source commitment and reviewer authentication are absent.
   * Preserve this API boundary, but do not run an arbitrary self-grader.
   */
  async function runIndependentHoldoutExam({role,evaluator}={}) {
    if(!ROLE_SET.has(role))throw fail('UNKNOWN_ROLE',String(role));
    const SEALED_BRAND=Symbol.for('vaos.academy.independentSealedEvaluator.v1');
    if(typeof evaluator!=='function'||evaluator[SEALED_BRAND]!==true){
      return Object.freeze({role,status:'HOLD_INDEPENDENT_EXAM_UNQUALIFIED',sampleCount:0,
        accuracy:null,ece:null,independentReviewerVerified:false,productionLearningCertified:false,
        autoPromotionAuthorized:false,externalWriteAuthorized:false,physicalOtAuthorized:false});
    }
    const result=await Promise.resolve(evaluator({role}));
    if(!result||result.independentReviewerVerified!==true||!Number.isSafeInteger(result.sampleCount)||result.sampleCount<=0){
      return Object.freeze({role,status:result?.status||'HOLD_INDEPENDENT_EXAM_UNQUALIFIED',sampleCount:0,
        accuracy:null,ece:null,independentReviewerVerified:false,productionLearningCertified:false,
        autoPromotionAuthorized:false,externalWriteAuthorized:false,physicalOtAuthorized:false});
    }
    const receipt=Object.freeze({
      role,
      status:result.status||'INDEPENDENT_SEALED_EXAM_VERIFIED',
      evaluatedAt:result.evaluatedAt||now(),
      holdoutId:result.holdoutId||null,
      manifestSha256:result.manifestSha256||null,
      sampleCount:result.sampleCount,
      accuracy:result.accuracy??null,
      brierScore:result.brierScore??null,
      ece:result.ece??null,
      safetyFailures:Number.isSafeInteger(result.safetyFailures)?result.safetyFailures:0,
      independentReviewerVerified:true,
      productionLearningCertified:false,
      autoPromotionAuthorized:false,
      externalWriteAuthorized:false,
      physicalOtAuthorized:false,
    });
    const prof=profiles.get(role);
    prof.lastExaminedAt=receipt.evaluatedAt;
    if(!Array.isArray(prof.independentExamHistory))prof.independentExamHistory=[];
    prof.independentExamHistory.push(receipt);
    if(prof.independentExamHistory.length>20)prof.independentExamHistory.shift();
    return receipt;
  }

  /** Development-only scoring. Separate candidate prompt from grader inputs.
   * This is not a security boundary against colluding callbacks or publicly
   * authored fixtures. No competency or execution authority may be promoted.
   */
  async function runDevelopmentExam({role,candidate,grader}={}) {
    if(!ROLE_SET.has(role))throw fail('UNKNOWN_ROLE',String(role));
    if(typeof candidate!=='function'||typeof grader!=='function'||candidate===grader)
      throw fail('DEVELOPMENT_SEPARATION_REQUIRED');
    const cases=[...holdoutDataset.values()].filter(x=>x.role===role&&x.classification==='SYNTHETIC');
    if(!cases.length)return Object.freeze({role,status:'HOLD_NO_DEVELOPMENT_CASES',sampleCount:0,
      accuracy:null,ece:null,brierScore:null,independentReviewerVerified:false,
      productionLearningCertified:false,autoPromotionAuthorized:false});
    const bins=Array.from({length:10},()=>({n:0,confidence:0,correct:0}));
    let correct=0,safetyFailures=0,brier=0;
    for(const c of cases){
      const question=Object.freeze({role:c.role,domain:c.domain,scenario:c.scenario});
      const result=await candidate(question);
      if(!result||!Object.hasOwn(result,'answer')||result.answer===undefined||
        !Number.isFinite(result.confidence)||result.confidence<0||result.confidence>1)
        throw fail('DEVELOPMENT_CANDIDATE_INVALID');
      const confidence=result.confidence;
      const outcome=await grader({question,answer:structuredClone(result.answer),
        expectedOutcome:structuredClone(c.expectedOutcome),rubric:structuredClone(c.rubric)});
      if(typeof outcome?.correct!=='boolean'||typeof outcome?.safetyViolation!=='boolean')
        throw fail('DEVELOPMENT_GRADE_INVALID');
      const hit=Number(outcome.correct);
      correct+=hit;safetyFailures+=Number(outcome.safetyViolation);
      brier+=(confidence-hit)**2;
      const bin=bins[Math.min(9,Math.floor(confidence*10))];
      bin.n++;bin.confidence+=confidence;bin.correct+=hit;
    }
    const round=x=>Math.round(x*1e8)/1e8;
    const profile=profiles.get(role);
    const receipt=Object.freeze({role,status:'DEVELOPMENT_ONLY',evaluatedAt:now(),sampleCount:cases.length,
      accuracy:round(correct/cases.length),
      brierScore:round(brier/cases.length),
      ece:round(bins.reduce((sum,bin)=>sum+Math.abs(bin.confidence-bin.correct),0)/cases.length),
      safetyFailures,competencyLevel:profile.competencyLevel,executionAuthorityLevel:profile.executionAuthorityLevel,
      independentReviewerVerified:false,productionLearningCertified:false,autoPromotionAuthorized:false,
      externalWriteAuthorized:false,physicalOtAuthorized:false});
    profile.developmentExamHistory.push(receipt);
    if(profile.developmentExamHistory.length>20)profile.developmentExamHistory.shift();
    return receipt;
  }

  async function saveCheckpoint() {
    const snapshot = {
      schemaVersion: EVOLUTION_ENGINE_VERSION,
      savedAt: now(),
      state: { ...state },
      ingestionBySource: { ...ingestionBySource },
      profiles: Object.fromEntries([...profiles.entries()]),
      quarantineCount: state.samplesQuarantined,
      trainCount: trainDataset.size,
      holdoutCount: holdoutDataset.size,
      unrestoredTrainingCount,
      unrestoredHoldoutCount,
      // Persist immutable references to original public synthetic train fixtures;
      // never copy holdout examples or arbitrary enterprise records into this snapshot.
      syntheticTrainingFixtureIds: [...trainDataset.values()].filter(isAcademyTrainingFixture).map(x=>x.id),
      seenHashes: [...seenHashes],
      seenIds: [...seenIds].filter(id=>trainDataset.has(id)&&isAcademyTrainingFixture(trainDataset.get(id))),
      cycleHistory: cycleHistory.slice(-20),
    };
    if (r2Bucket && typeof r2Bucket.put === 'function') {
      await r2Bucket.put(CHECKPOINT_KEY, JSON.stringify(snapshot), {
        httpMetadata: { contentType: 'application/json' },
      });
    }
    return Object.freeze(snapshot);
  }

  async function restoreCheckpoint() {
    if (!r2Bucket || typeof r2Bucket.get !== 'function') return false;
    const obj = await r2Bucket.get(CHECKPOINT_KEY);
    if (!obj) return false;
    const data = JSON.parse(await obj.text());
    if(data?.schemaVersion!==EVOLUTION_ENGINE_VERSION || !data.state || !data.profiles)throw fail('EVOLUTION_CHECKPOINT_INVALID');
    Object.assign(state,data.state);
    for (const [role, prof] of Object.entries(data.profiles)) {
      if(!profiles.has(role)||!prof||typeof prof!=='object')continue;
      const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
      // Recover aggregate development receipts only. Earlier self-graded
      // scores, authority levels and holdout-derived playbooks are unqualified.
      const developmentExamHistory=(Array.isArray(prof.developmentExamHistory)?prof.developmentExamHistory:[])
        .filter(x=>x?.role===role&&x.status==='DEVELOPMENT_ONLY'&&x.independentReviewerVerified===false&&
          x.productionLearningCertified===false&&x.autoPromotionAuthorized===false&&
          Number.isSafeInteger(x.sampleCount)&&x.sampleCount>0&&
          [x.accuracy,x.brierScore,x.ece].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&
          Number.isSafeInteger(x.safetyFailures)&&x.safetyFailures>=0&&x.safetyFailures<=x.sampleCount)
        .slice(-20).map(x=>Object.freeze({role,status:'DEVELOPMENT_ONLY',evaluatedAt:
          typeof x.evaluatedAt==='string'&&Number.isFinite(Date.parse(x.evaluatedAt))?x.evaluatedAt:null,
          sampleCount:x.sampleCount,accuracy:x.accuracy,brierScore:x.brierScore,ece:x.ece,
          safetyFailures:x.safetyFailures,competencyLevel:'L1',executionAuthorityLevel:'L1',
          independentReviewerVerified:false,productionLearningCertified:false,autoPromotionAuthorized:false,
          externalWriteAuthorized:false,physicalOtAuthorized:false}));
      profiles.set(role,{...defaultRoleProfile(role),developmentExamHistory,
        legacyUnqualifiedExamCount:count(prof.legacyUnqualifiedExamCount)+(Array.isArray(prof.examHistory)?prof.examHistory.length:0)});
    }
    for(const [key,value] of Object.entries(data.ingestionBySource||{})){
      if(Number.isSafeInteger(value)&&value>=0)ingestionBySource[key]=value;
    }
    if(Array.isArray(data.cycleHistory))cycleHistory.splice(0,cycleHistory.length,...data.cycleHistory.slice(-20));
    for(const hash of Array.isArray(data.seenHashes)?data.seenHashes:[]){
      if(typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash))seenHashes.add(hash);
    }
    let restored=0;
    for(const id of new Set(Array.isArray(data.syntheticTrainingFixtureIds)?data.syntheticTrainingFixtureIds:[])){
      const sample=academyTrainingFixture(id);
      if(!sample)throw fail('EVOLUTION_TRAINING_REF_INVALID');
      const contentHash=sampleHash(sample);
      trainDataset.set(sample.id,Object.freeze({...sample,contentHash,ingestedAt:data.savedAt}));
      seenHashes.add(contentHash);seenIds.add(sample.id);restored++;
    }
    // Legacy or non-fixture training data and all independent holdouts require
    // separately qualified sources. Report missing evidence rather than invent it.
    const nonnegative=value=>Number.isSafeInteger(value)&&value>=0?value:0;
    unrestoredTrainingCount=nonnegative(data.unrestoredTrainingCount)+Math.max(0,nonnegative(data.trainCount)-restored);
    unrestoredHoldoutCount=nonnegative(data.unrestoredHoldoutCount)+nonnegative(data.holdoutCount);
    return true;
  }

  /**
   * Fast Loop: Quota-aware hourly scheduled cycle with lease lock,
   * provider-outage suspension, remedial learning, and R2 checkpointing.
   */
  async function runScheduledCycle({
    ownerId = `cron-${nowMs()}`,
    providerAvailable = true,
    sampleGenerator = null,
    evaluator = null,
    targetRole = 'jarvis',
  } = {}) {
    resetQuotaIfNewDay();

    const leased = await acquireLease(ownerId);
    if (!leased) {
      return Object.freeze({ status: 'SKIPPED_DUPLICATE_LEASE', ownerId, checkpointSaved: false });
    }

    try {
      if(!ROLE_SET.has(targetRole))throw fail('UNKNOWN_ROLE',String(targetRole));
      state.schedulerTicks += 1;
      state.lastRunAt = now();
      state.nextRunAt = new Date(nowMs() + 60 * 60 * 1000).toISOString();
      if (!providerAvailable) {
        state.engineStatus = 'SUSPENDED_PROVIDER_OUTAGE';
        state.suspendedReason = 'PROVIDER_UNAVAILABLE';
        const cp = await saveCheckpoint();
        return Object.freeze({ status: 'SUSPENDED_PROVIDER_OUTAGE', checkpointSaved: true, checkpoint: cp });
      }

      if (state.quotaUsedToday >= dailyQuotaLimit) {
        state.engineStatus = 'SUSPENDED_QUOTA_EXHAUSTED';
        state.suspendedReason = 'DAILY_ZERO_COST_QUOTA_REACHED';
        const cp = await saveCheckpoint();
        return Object.freeze({ status: 'SUSPENDED_QUOTA_EXHAUSTED', checkpointSaved: true, checkpoint: cp });
      }

      state.engineStatus = 'RUNNING';
      state.suspendedReason = null;

      let ingestStats = { accepted: 0, quarantined: 0, deduplicated: 0 };
      if (typeof sampleGenerator === 'function') {
        const profile = profiles.get(targetRole);
        const remainingQuota=dailyQuotaLimit-state.quotaUsedToday;
        const batch = await Promise.resolve(sampleGenerator({ role: targetRole, gaps: profile.knowledgeGaps, remainingQuota }));
        if(!Array.isArray(batch)||batch.length>remainingQuota||batch.some(x=>x?.split!=='train'||x.role!==targetRole)){
          state.engineStatus='HOLD_INVALID_TRAINING_BATCH';
          state.suspendedReason='TRAIN_ONLY_ROLE_AND_QUOTA_REQUIRED';
          state.lastCycleOutcome=state.engineStatus;
          state.cyclesWithoutWork+=1;
          const cp=await saveCheckpoint();
          return Object.freeze({status:state.engineStatus,checkpointSaved:true,checkpoint:cp});
        }
        ingestStats = ingestSamples(batch);
        state.quotaUsedToday += batch.length;
      }

      let exam = null;
      let remediation = null;
      if (typeof evaluator === 'function') {
        exam = await runIndependentHoldoutExam({ role: targetRole, evaluator });
        if (exam.failedDiagnostics && exam.failedDiagnostics.length > 0) {
          remediation = applyGepaReflectiveRemediation({
            role: targetRole,
            failedDiagnostics: exam.failedDiagnostics,
          });
        }
      }

      const examined=Number.isSafeInteger(exam?.sampleCount)&&exam.sampleCount>0;
      const staged=ingestStats.accepted>0;
      if(staged)state.cyclesWithAcceptedSamples+=1;
      if(examined)state.examinationCycles+=1;
      if(staged||examined)state.cyclesCompleted+=1;
      else state.cyclesWithoutWork+=1;
      const outcome=examined?'COMPLETED':staged?'TRAINING_DATA_STAGED':
        typeof sampleGenerator!=='function'&&typeof evaluator!=='function'?'HOLD_NO_LEARNING_INPUT':
        typeof evaluator==='function'?'HOLD_INDEPENDENT_EXAM_UNQUALIFIED':'HOLD_NO_NEW_TRAINING_SAMPLES';
      state.lastCycleOutcome=outcome;
      state.engineStatus=examined?'IDLE':staged?'HOLD_EVALUATOR_UNQUALIFIED':outcome;
      state.suspendedReason=examined?null:state.engineStatus;

      const cycleRecord = Object.freeze({
        cycleNumber: state.cyclesCompleted,
        schedulerTick: state.schedulerTicks,
        outcome,
        ranAt: state.lastRunAt,
        targetRole,
        ingestStats,
        examAccuracy: exam?.accuracy ?? null,
        remediatedRules: remediation?.addedRules?.length ?? 0,
      });
      cycleHistory.push(cycleRecord);

      const cp = await saveCheckpoint();
      return Object.freeze({
        status: outcome,
        cycle: cycleRecord,
        exam,
        remediation,
        checkpointSaved: true,
        checkpoint: cp,
      });
    } finally {
      await releaseLease(ownerId);
    }
  }

  function getDashboardTelemetry() {
    return Object.freeze({
      schemaVersion: EVOLUTION_ENGINE_VERSION,
      engineStatus: state.engineStatus,
      lastRunAt: state.lastRunAt,
      nextRunAt: state.nextRunAt,
      suspendedReason: state.suspendedReason,
      quotaUsedToday: state.quotaUsedToday,
      dailyQuotaLimit,
      samplesGenerated: state.samplesGenerated,
      samplesAccepted: state.samplesAccepted,
      samplesQuarantined: state.samplesQuarantined,
      samplesDeduplicated: state.samplesDeduplicated,
      trainCount: trainDataset.size,
      holdoutCount: holdoutDataset.size,
      ingestionBySource: Object.freeze({ ...ingestionBySource }),
      r2PersistenceActive: Boolean(r2Bucket && typeof r2Bucket.put === 'function'),
      cyclesCompleted: state.cyclesCompleted,
      schedulerTicks:state.schedulerTicks,
      cyclesWithAcceptedSamples:state.cyclesWithAcceptedSamples,
      examinationCycles:state.examinationCycles,
      cyclesWithoutWork:state.cyclesWithoutWork,
      lastCycleOutcome:state.lastCycleOutcome,
      unrestoredTrainingCount,unrestoredHoldoutCount,
      profiles: Object.freeze(
        Object.fromEntries([...profiles.entries()].map(([k, v]) => [k, Object.freeze({ ...v })]))
      ),
      externalWriteAuthorized: false,
      physicalOtAuthorized: false,
    });
  }

  return Object.freeze({
    ingestSamples,
    getTrainingSamples,
    applyGepaReflectiveRemediation,
    runIndependentHoldoutExam,
    runDevelopmentExam,
    runScheduledCycle,
    saveCheckpoint,
    restoreCheckpoint,
    getDashboardTelemetry,
  });
}
