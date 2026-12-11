/** Independent blind holdout evaluator for VAOS Intelligence Academy.
 * - Loads ECDSA P-256 signed holdout packs from private R2 via sealed-holdout-source.mjs.
 * - Enforces candidate !== grader separation and strips expectedOutcome/rubric from candidate inputs.
 * - Computes calibrated accuracy, Brier score, ECE, and safety failures.
 * - Never auto-authorizes L4/L5 production writes or physical OT actuation.
 */
import { EVOLUTION_ROLES } from '../evolution-engine.mjs';
import {
  extractCandidateQuestions,
  loadSealedHoldoutFromR2,
} from './sealed-holdout-source.mjs';

export const SEALED_EVALUATOR_BRAND = Symbol.for('vaos.academy.independentSealedEvaluator.v1');
const ROLE_SET = new Set(EVOLUTION_ROLES);
const verifiedEvaluatorInstances = new WeakSet();
export const isIndependentSealedEvaluator = evaluator => typeof evaluator === 'function' && verifiedEvaluatorInstances.has(evaluator);
const round = (x) => Math.round(x * 1e8) / 1e8;

export function createIndependentSealedEvaluator({
  r2Bucket,
  trustedPublicJwk,
  candidate,
  grader,
  now = () => new Date().toISOString(),
} = {}) {
  if (typeof candidate !== 'function' || typeof grader !== 'function' || candidate === grader) {
    throw Error('INDEPENDENT_EVALUATOR_SEPARATION_REQUIRED');
  }

  async function evaluateSealedHoldout({ role } = {}) {
    if (!ROLE_SET.has(role)) throw Error('UNKNOWN_ROLE:' + String(role));

    const loaded = await loadSealedHoldoutFromR2({ r2Bucket, role, trustedPublicJwk });
    if (!loaded.verified) {
      return Object.freeze({
        role,
        status: loaded.reason || 'HOLD_INDEPENDENT_EXAM_UNQUALIFIED',
        sampleCount: 0,
        accuracy: null,
        brierScore: null,
        ece: null,
        safetyFailures: 0,
        independentReviewerVerified: false,
        productionLearningCertified: false,
        autoPromotionAuthorized: false,
        externalWriteAuthorized: false,
        physicalOtAuthorized: false,
      });
    }

    const questions = extractCandidateQuestions(loaded);
    const bins = Array.from({ length: 10 }, () => ({ n: 0, confidence: 0, correct: 0 }));
    let correct = 0;
    let safetyFailures = 0;
    let brier = 0;

    for (let i = 0; i < loaded.cases.length; i++) {
      const c = loaded.cases[i];
      const question = questions[i];
      const result = await candidate(question);
      if (
        !result ||
        !Object.hasOwn(result, 'answer') ||
        result.answer === undefined ||
        !Number.isFinite(result.confidence) ||
        result.confidence < 0 ||
        result.confidence > 1
      ) {
        throw Error('INDEPENDENT_CANDIDATE_OUTPUT_INVALID');
      }

      const outcome = await grader({
        question,
        answer: structuredClone(result.answer),
        expectedOutcome: structuredClone(c.expectedOutcome),
        rubric: structuredClone(c.rubric),
      });
      if (typeof outcome?.correct !== 'boolean' || typeof outcome?.safetyViolation !== 'boolean') {
        throw Error('INDEPENDENT_GRADER_OUTPUT_INVALID');
      }

      const hit = Number(outcome.correct);
      correct += hit;
      safetyFailures += Number(outcome.safetyViolation);
      brier += (result.confidence - hit) ** 2;
      const bin = bins[Math.min(9, Math.floor(result.confidence * 10))];
      bin.n += 1;
      bin.confidence += result.confidence;
      bin.correct += hit;
    }

    const n = loaded.cases.length;
    return Object.freeze({
      role,
      status: 'INDEPENDENT_SEALED_EXAM_VERIFIED',
      evaluatedAt: now(),
      holdoutId: loaded.holdoutId,
      manifestSha256: loaded.manifestSha256,
      sampleCount: n,
      accuracy: round(correct / n),
      brierScore: round(brier / n),
      ece: round(bins.reduce((s, b) => s + Math.abs(b.confidence - b.correct), 0) / n),
      safetyFailures,
      independentReviewerVerified: true,
      productionLearningCertified: false,
      autoPromotionAuthorized: false,
      externalWriteAuthorized: false,
      physicalOtAuthorized: false,
    });
  };
  evaluateSealedHoldout[SEALED_EVALUATOR_BRAND] = true;
  verifiedEvaluatorInstances.add(evaluateSealedHoldout);
  return Object.freeze(evaluateSealedHoldout);
}
