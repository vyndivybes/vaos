/**
 * B06: Governed Production Skill Registry.
 * Enforces the 22-field skill contract, separates production vs. development skills,
 * blocks raw shell/credential/eval capabilities, and enforces zero-cost (₹0) policy.
 */

export const SKILL_SCHEMA_VERSION = 'vaos.skill.v1';

export const REQUIRED_SKILL_FIELDS = Object.freeze([
  'id',
  'name',
  'version',
  'description',
  'capability',
  'input_schema',
  'output_schema',
  'allowed_roles',
  'tenant_scope',
  'required_permissions',
  'risk_classification',
  'approval_requirement',
  'execution_timeout',
  'retry_policy',
  'idempotency_policy',
  'quota_limit',
  'cost_limit',
  'provider',
  'health_status',
  'fallback_policy',
  'qualification_status',
  'evidence_reference',
]);

const FORBIDDEN_CAPABILITIES = new Set([
  'shell.exec',
  'raw.sql',
  'secrets.read',
  'credentials.export',
  'code.eval',
  'fs.unrestricted',
]);

const VALID_RISKS = new Set(['low', 'medium', 'high', 'critical']);
const VALID_APPROVALS = new Set(['none', 'verifier', 'founder']);
const VALID_HEALTH = new Set(['healthy', 'degraded', 'unavailable']);
const VALID_QUAL = new Set(['qualified', 'candidate', 'restricted', 'rejected']);
const SEMVER = /^\d+\.\d+\.\d+(?:-[a-z0-9.-]+)?$/i;
const SKILL_ID = /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/;

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
  for (const v of Object.values(obj)) deepFreeze(v);
  return Object.freeze(obj);
}

export function validateSkillDefinition(skill, { allowPaid = false } = {}) {
  if (!skill || typeof skill !== 'object' || Array.isArray(skill)) {
    throw fail('SKILL_INVALID', 'object');
  }
  for (const field of REQUIRED_SKILL_FIELDS) {
    if (!Object.hasOwn(skill, field) || skill[field] === undefined || skill[field] === null) {
      throw fail('SKILL_FIELD_MISSING', field);
    }
  }
  if (skill.environment !== 'production') {
    throw fail('SKILL_ENVIRONMENT_NOT_PRODUCTION', String(skill.environment || 'missing'));
  }
  if (typeof skill.id !== 'string' || !SKILL_ID.test(skill.id)) {
    throw fail('SKILL_ID_INVALID', String(skill.id));
  }
  if (typeof skill.version !== 'string' || !SEMVER.test(skill.version)) {
    throw fail('SKILL_VERSION_INVALID', String(skill.version));
  }
  if (typeof skill.capability !== 'string' || FORBIDDEN_CAPABILITIES.has(skill.capability) || !/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/.test(skill.capability)) {
    throw fail('SKILL_CAPABILITY_FORBIDDEN_OR_INVALID', String(skill.capability));
  }
  if (!Array.isArray(skill.allowed_roles) || skill.allowed_roles.length === 0) {
    throw fail('SKILL_ROLES_INVALID', skill.id);
  }
  if (!Array.isArray(skill.tenant_scope) || skill.tenant_scope.length === 0) {
    throw fail('SKILL_TENANT_SCOPE_INVALID', skill.id);
  }
  if (!Array.isArray(skill.required_permissions)) {
    throw fail('SKILL_PERMISSIONS_INVALID', skill.id);
  }
  if (!VALID_RISKS.has(skill.risk_classification)) {
    throw fail('SKILL_RISK_INVALID', String(skill.risk_classification));
  }
  if (!VALID_APPROVALS.has(skill.approval_requirement)) {
    throw fail('SKILL_APPROVAL_INVALID', String(skill.approval_requirement));
  }
  if (!Number.isInteger(skill.execution_timeout) || skill.execution_timeout < 100 || skill.execution_timeout > 60000) {
    throw fail('SKILL_TIMEOUT_INVALID', skill.id);
  }
  if (!skill.retry_policy || typeof skill.retry_policy.maxAttempts !== 'number' || skill.retry_policy.maxAttempts < 1 || skill.retry_policy.maxAttempts > 5) {
    throw fail('SKILL_RETRY_INVALID', skill.id);
  }
  if (!['required', 'optional'].includes(skill.idempotency_policy)) {
    throw fail('SKILL_IDEMPOTENCY_INVALID', skill.id);
  }
  if (!skill.quota_limit || !Number.isInteger(skill.quota_limit.daily) || skill.quota_limit.daily < 1) {
    throw fail('SKILL_QUOTA_INVALID', skill.id);
  }
  if (!skill.cost_limit || typeof skill.cost_limit.maxInr !== 'number' || skill.cost_limit.maxInr < 0 || (!allowPaid && skill.cost_limit.maxInr > 0)) {
    throw fail('SKILL_COST_POLICY_DENIED', skill.id);
  }
  if (!VALID_HEALTH.has(skill.health_status)) {
    throw fail('SKILL_HEALTH_INVALID', skill.id);
  }
  if (!['fail_closed', 'secondary_free_only'].includes(skill.fallback_policy)) {
    throw fail('SKILL_FALLBACK_INVALID', skill.id);
  }
  if (!VALID_QUAL.has(skill.qualification_status)) {
    throw fail('SKILL_QUALIFICATION_INVALID', skill.id);
  }
  if (typeof skill.evidence_reference !== 'string' || !skill.evidence_reference.trim()) {
    throw fail('SKILL_EVIDENCE_REQUIRED', skill.id);
  }
  return deepFreeze(structuredClone(skill));
}

export function createSkillRegistry({ skills = [], allowPaid = false } = {}) {
  if (!Array.isArray(skills)) throw fail('SKILL_LIST_INVALID');
  const byId = new Map();
  for (const raw of skills) {
    const valid = validateSkillDefinition(raw, { allowPaid });
    if (byId.has(valid.id)) throw fail('SKILL_DUPLICATE', valid.id);
    byId.set(valid.id, valid);
  }

  return Object.freeze({
    schemaVersion: SKILL_SCHEMA_VERSION,
    list: () => [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)),
    get: (id) => byId.get(id) || null,
    forRole: (role) => [...byId.values()].filter((s) => s.allowed_roles.includes(role)),
    size: () => byId.size,
  });
}
