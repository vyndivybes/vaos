/**
 * B06: Intelligent Skill Router.
 * Routes user/agent intent to the highest-ranked eligible production skill based on
 * role, tenant scope, permissions, risk ceiling, provider health, zero-cost policy,
 * qualification status, and historical performance. Fails closed with HOLD reasons.
 */

const RISK_RANK = Object.freeze({ low: 1, medium: 2, high: 3, critical: 4 });

function tokenize(value) {
  return String(value || '')
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((t) => t.length >= 2);
}

function hold(reason, details = {}) {
  return Object.freeze({
    status: 'HOLD',
    reason,
    selectedSkill: null,
    approvalRequired: true,
    actionAuthorized: false,
    ...details,
  });
}

export function routeSkill({
  registry,
  intent = '',
  role = '',
  tenantId = '',
  permissions = [],
  maxRisk = 'critical',
  providerHealth = {},
  performanceScores = {},
  allowPaid = false,
} = {}) {
  if (!registry || typeof registry.list !== 'function') {
    throw new Error('SKILL_REGISTRY_REQUIRED');
  }
  const intentTokens = tokenize(intent);
  if (!intentTokens.length) return hold('NO_MATCHING_SKILL');
  if (!role || typeof role !== 'string') return hold('ROLE_DENIED');
  if (!tenantId || typeof tenantId !== 'string') return hold('TENANT_DENIED');
  const maxRiskRank = RISK_RANK[maxRisk] || 4;
  const granted = new Set(Array.isArray(permissions) ? permissions : []);

  const all = registry.list();
  const scoredMatches = all
    .map((skill) => {
      const haystack = `${skill.id} ${skill.name} ${skill.capability} ${skill.description}`.toLowerCase();
      const matchCount = intentTokens.filter((tok) => haystack.includes(tok)).length;
      return { skill, matchCount };
    })
    .filter((entry) => entry.matchCount > 0);
  if (!scoredMatches.length) return hold('NO_MATCHING_SKILL');
  const maxMatchedTokens = Math.max(...scoredMatches.map((entry) => entry.matchCount));
  const textMatches = (
    maxMatchedTokens >= 2
      ? scoredMatches.filter((entry) => entry.matchCount >= 2)
      : scoredMatches
  ).map((entry) => entry.skill);

  const roleEligible = textMatches.filter((s) => s.allowed_roles.includes(role));
  if (!roleEligible.length) return hold('ROLE_DENIED');

  const tenantEligible = roleEligible.filter((s) => s.tenant_scope.includes('*') || s.tenant_scope.includes(tenantId));
  if (!tenantEligible.length) return hold('TENANT_DENIED');

  const permEligible = tenantEligible.filter((s) => s.required_permissions.every((p) => granted.has(p)));
  if (!permEligible.length) return hold('PERMISSION_DENIED');

  const qualified = permEligible.filter((s) => s.qualification_status === 'qualified');
  if (!qualified.length) return hold('SKILL_UNQUALIFIED');

  const riskAllowed = qualified.filter((s) => (RISK_RANK[s.risk_classification] || 4) <= maxRiskRank);
  if (!riskAllowed.length) return hold('RISK_EXCEEDS_POLICY');

  const costAllowed = riskAllowed.filter((s) => allowPaid || (s.cost_limit?.maxInr ?? 0) === 0);
  if (!costAllowed.length) return hold('COST_POLICY_DENIED');

  const healthy = costAllowed.filter((s) => {
    const liveHealth = providerHealth[s.provider] ?? s.health_status;
    return liveHealth === 'healthy';
  });
  if (!healthy.length) return hold('PROVIDER_UNHEALTHY');

  const scored = healthy.map((skill) => {
    const haystack = `${skill.id} ${skill.name} ${skill.capability} ${skill.description}`.toLowerCase();
    const matchCount = intentTokens.filter((t) => haystack.includes(t)).length;
    const exactCap = intentTokens.some((t) => skill.capability.toLowerCase().includes(t)) ? 3 : 0;
    const perf = Number.isFinite(performanceScores[skill.id]) ? performanceScores[skill.id] : 0.8;
    const riskPenalty = (RISK_RANK[skill.risk_classification] || 1) * 0.1;
    const score = Math.round((matchCount * 2 + exactCap + perf * 2 - riskPenalty) * 1000) / 1000;
    return { skill, score };
  }).sort((a, b) => b.score - a.score || a.skill.id.localeCompare(b.skill.id));

  const winner = scored[0].skill;
  const approvalRequired = winner.approval_requirement !== 'none' || ['high', 'critical'].includes(winner.risk_classification);

  return Object.freeze({
    status: 'ROUTED',
    reason: 'ELIGIBLE_SKILL_SELECTED',
    selectedSkill: winner,
    score: scored[0].score,
    candidatesEvaluated: textMatches.length,
    approvalRequired,
    approvalRequirement: winner.approval_requirement,
    actionAuthorized: false,
  });
}
