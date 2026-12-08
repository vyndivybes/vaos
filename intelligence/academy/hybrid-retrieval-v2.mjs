/**
 * Score-Calibrated Hybrid Role Retrieval v2 (PR #758 Upgrade).
 *
 * Fixes the two root causes observed in PR #758 (academy/hybrid-commissioning):
 * 1. Raw RRF ignored match score magnitude, causing out-of-domain queries with
 *    low-confidence rank-1 hits to be falsely accepted (3 false acceptances).
 * 2. Lexical + graph fusion tied dense-only MiniLM (26/34) because uncalibrated
 *    rank weights diluted strong multi-source agreement.
 *
 * Fail-closed: read-only shadow candidate proposal; never authorizes execution.
 */

import { VAOS_WORKFORCE_AGENT_IDS } from '../../platform/runtime/vaos-eight-operating-model.mjs';
export { readVerifiedWorkflowContext } from './hybrid-retrieval.mjs';

export const HYBRID_V2_SCHEMA_VERSION = 'vaos.academy.hybrid-retrieval.v2';
export const KNOWN_ROLES = Object.freeze(new Set(['jarvis', ...VAOS_WORKFORCE_AGENT_IDS]));

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

/**
 * Score-Calibrated Reciprocal Rank Fusion with per-source noise floor
 * and multi-source consensus boost.
 */
export function fuseCalibratedRoleRankings(
  sources,
  {
    rrfK = 60,
    minMatchScore = 0.35,
    consensusBoost = 1.25,
  } = {}
) {
  if (!Array.isArray(sources) || sources.length > 6 || !Number.isSafeInteger(rrfK) || rrfK < 10 || rrfK > 100) {
    throw fail('HYBRID_RANKINGS_INVALID');
  }

  const byRole = new Map();
  let maxObservedRawScore = 0;

  for (const source of sources) {
    if (!source || typeof source.name !== 'string' || !source.name.trim() || !Array.isArray(source.matches)) {
      throw fail('HYBRID_SOURCE_INVALID');
    }
    const weight = source.weight ?? 1;
    if (typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0 || weight > 10) {
      throw fail('HYBRID_WEIGHT_INVALID');
    }
    const sourceMinScore = Number.isFinite(source.minMatchScore) ? source.minMatchScore : minMatchScore;

    const validMatches = source.matches
      .filter((m) => m && typeof m.id === 'string' && KNOWN_ROLES.has(m.role))
      .map((m) => ({
        ...m,
        score: Number.isFinite(m.score) ? m.score : 0.5,
      }))
      .filter((m) => {
        if (m.score > maxObservedRawScore) maxObservedRawScore = m.score;
        return m.score >= sourceMinScore;
      })
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

    const firstByRole = new Map();
    for (const m of validMatches) {
      if (!firstByRole.has(m.role)) firstByRole.set(m.role, m);
    }

    [...firstByRole.entries()].forEach(([role, match], index) => {
      const candidate = byRole.get(role) ?? {
        role,
        score: 0,
        maxRawScore: 0,
        sources: [],
        citations: [],
      };
      // Confidence-weighted RRF: preserves rank stability while suppressing weak OOD noise
      const confidenceMultiplier = Math.min(1, Math.max(0.1, match.score));
      candidate.score += (weight * confidenceMultiplier) / (rrfK + index + 1);
      candidate.maxRawScore = Math.max(candidate.maxRawScore, match.score);
      candidate.sources.push(source.name);
      candidate.citations.push(
        Object.freeze({
          id: match.id,
          role,
          source: source.name,
          score: match.score,
          rank: index + 1,
        })
      );
      byRole.set(role, candidate);
    });
  }

  const rankedRoles = [...byRole.values()]
    .map((c) => {
      const uniqueSources = [...new Set(c.sources)];
      const boostedScore = uniqueSources.length >= 2 ? c.score * consensusBoost : c.score;
      return Object.freeze({
        role: c.role,
        score: Math.round(boostedScore * 1e6) / 1e6,
        maxRawScore: Math.round(c.maxRawScore * 1e4) / 1e4,
        sourceCount: uniqueSources.length,
        sources: Object.freeze(uniqueSources),
        citations: Object.freeze(c.citations),
      });
    })
    .sort((a, b) => b.score - a.score || a.role.localeCompare(b.role));

  return Object.freeze({
    schemaVersion: HYBRID_V2_SCHEMA_VERSION,
    method: 'SCORE_CALIBRATED_RRF_WITH_CONSENSUS',
    rrfK,
    minMatchScore,
    maxObservedRawScore: Math.round(maxObservedRawScore * 1e4) / 1e4,
    rankedRoles: Object.freeze(rankedRoles),
  });
}

/**
 * Route a request with strict Out-Of-Domain (OOD) abstention.
 */
export function routeHybridRequestV2({
  rankings = [],
  rrfK = 60,
  minMatchScore = 0.35,
  minimumScore = 0.012,
  minimumMargin = 0.003,
  minRawScore = 0.45,
} = {}) {
  const fused = fuseCalibratedRoleRankings(rankings, { rrfK, minMatchScore });
  const [best, second] = fused.rankedRoles;

  if (!best || best.maxRawScore < minRawScore) {
    return Object.freeze({
      status: 'ABSTAIN_OUT_OF_DOMAIN',
      role: null,
      candidateRole: null,
      score: best?.score ?? 0,
      margin: 0,
      citations: Object.freeze([]),
      method: fused.method,
      actionAuthorized: false,
      dispatchAuthorized: false,
      readOnly: true,
    });
  }

  const margin = Math.round((best.score - (second?.score ?? 0)) * 1e6) / 1e6;
  const accepted = best.score >= minimumScore && margin >= minimumMargin;

  return Object.freeze({
    status: accepted ? 'SHADOW_CANDIDATE' : 'REVIEW_REQUIRED',
    role: null,
    candidateRole: accepted ? best.role : null,
    score: best.score,
    margin: accepted ? margin : 0,
    sourceCount: best.sourceCount,
    citations: best.citations,
    method: fused.method,
    actionAuthorized: false,
    dispatchAuthorized: false,
    readOnly: true,
  });
}

/**
 * Unified Academy Router connecting PR #758 hybrid retrieval with
 * Phase 1 Durable Memory & Semantic-Spatial Ontology.
 */
export function createUnifiedAcademyRouter({ memoryStore, semanticOntology } = {}) {
  async function routeWithMemoryAndOntology({
    tenantId,
    query,
    zone = null,
    externalRankings = [],
    policy = {},
  } = {}) {
    const sources = [...externalRankings];

    if (memoryStore) {
      const memHits = await memoryStore.recall({ tenantId, query, zone, topK: 5, minScore: 0.1 });
      sources.push({
        name: 'durable-memory',
        weight: 1.2,
        matches: memHits.map((m) => ({
          id: m.memoryId,
          role: m.agentId,
          score: m.score,
        })),
      });
    }

    if (semanticOntology) {
      const ontHits = await semanticOntology.searchEntities({ tenantId, query, zone, topK: 5, minScore: 0.1 });
      sources.push({
        name: 'semantic-ontology',
        weight: 1.1,
        matches: ontHits
          .map((h) => ({
            id: h.entity.key || `${h.entity.type}::${h.entity.id}`,
            role: h.entity.attributes?.ownerRole || 'jarvis',
            score: h.score,
          }))
          .filter((m) => KNOWN_ROLES.has(m.role)),
      });
    }

    return routeHybridRequestV2({ rankings: sources, ...policy });
  }

  return Object.freeze({ routeWithMemoryAndOntology });
}
