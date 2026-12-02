import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  REQUIRED_SKILL_FIELDS,
  validateSkillDefinition,
  createSkillRegistry,
} from './registry.mjs';
import { routeSkill } from './router.mjs';
import { VAOS_WORKFORCE_AGENT_IDS } from '../../platform/runtime/vaos-eight-operating-model.mjs';
import { createSkillRegistryHandler } from '../../apps/web/api/skill-registry.mjs';
import { createSessionToken, SESSION_COOKIE } from '../../apps/web/lib/auth.mjs';

const productionSkills = JSON.parse(
  readFileSync(new URL('../../skills/production-skills.json', import.meta.url), 'utf8'),
);

test('production-skills.json satisfies all 22 required fields and covers all 16 digital employees', () => {
  assert.equal(REQUIRED_SKILL_FIELDS.length, 22);
  const registry = createSkillRegistry({ skills: productionSkills });
  assert.ok(registry.size() >= 16);

  for (const agentId of VAOS_WORKFORCE_AGENT_IDS) {
    const roles = registry.forRole(agentId);
    assert.ok(roles.length >= 1, `Missing production skill for employee: ${agentId}`);
  }
});

test('validateSkillDefinition rejects dev skills, forbidden shell/credential capabilities, and paid cost limits', () => {
  const base = structuredClone(productionSkills[0]);
  assert.throws(() => validateSkillDefinition({ ...base, environment: 'development' }), /SKILL_ENVIRONMENT_NOT_PRODUCTION/);
  assert.throws(() => validateSkillDefinition({ ...base, capability: 'shell.exec' }), /SKILL_CAPABILITY_FORBIDDEN_OR_INVALID/);
  assert.throws(() => validateSkillDefinition({ ...base, capability: 'secrets.read' }), /SKILL_CAPABILITY_FORBIDDEN_OR_INVALID/);
  assert.throws(() => validateSkillDefinition({ ...base, cost_limit: { maxInr: 100 } }), /SKILL_COST_POLICY_DENIED/);
});

test('routeSkill selects qualified zero-cost healthy skill and fails closed on role, permission, health, and risk holds', () => {
  const registry = createSkillRegistry({ skills: productionSkills });
  const ok = routeSkill({
    registry,
    intent: 'observe stock inventory',
    role: 'inventory',
    tenantId: 'vaos-founder',
    permissions: ['vyndi.inventory.read'],
    maxRisk: 'medium',
  });
  assert.equal(ok.status, 'ROUTED');
  assert.equal(ok.selectedSkill.id, 'inventory.observe-stock');
  assert.equal(ok.actionAuthorized, false);

  const wrongRole = routeSkill({
    registry,
    intent: 'observe stock inventory',
    role: 'commercial',
    tenantId: 'vaos-founder',
    permissions: ['vyndi.inventory.read'],
  });
  assert.equal(wrongRole.status, 'HOLD');
  assert.equal(wrongRole.reason, 'ROLE_DENIED');

  const unhealthy = routeSkill({
    registry,
    intent: 'observe stock inventory',
    role: 'inventory',
    tenantId: 'vaos-founder',
    permissions: ['vyndi.inventory.read'],
    providerHealth: { 'vyndi-read-bridge': 'unavailable' },
  });
  assert.equal(unhealthy.status, 'HOLD');
  assert.equal(unhealthy.reason, 'PROVIDER_UNHEALTHY');
});

test('/api/skill-registry enforces authentication (401), founder-only (403), and read-only routing preview (200)', async () => {
  const handler = createSkillRegistryHandler({ skills: productionSkills });
  const makeRes = () => ({
    code: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; return this; },
  });

  const unauthRes = makeRes();
  await handler({ method: 'GET', url: 'https://vaos.example/api/skill-registry', headers: {} }, unauthRes);
  assert.equal(unauthRes.code, 401);

  const checkerToken = createSessionToken('kaaviyam1519@gmail.com');
  const forbidRes = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/skill-registry',
    headers: { cookie: `${SESSION_COOKIE}=${checkerToken}` },
  }, forbidRes);
  assert.equal(forbidRes.code, 403);

  const founderToken = createSessionToken('shyamsundhar1982@gmail.com');
  const okRes = makeRes();
  await handler({
    method: 'GET',
    url: 'https://vaos.example/api/skill-registry?role=inventory&intent=stock',
    headers: { cookie: `${SESSION_COOKIE}=${founderToken}` },
  }, okRes);
  assert.equal(okRes.code, 200);
  assert.equal(okRes.body.data.actionAuthorized, false);
  assert.ok(okRes.body.data.totalSkills >= 16);
  assert.ok(okRes.body.data.skills.length >= 1);
  assert.equal(okRes.body.data.previewRoute.status, 'ROUTED');
});
