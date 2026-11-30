import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACTION_POLICIES,
  POLICY_DECISION,
  evaluateActionPolicy,
  evaluateWriteQualificationPolicy,
} from './policy-engine.mjs';

test('unknown and prohibited actions fail closed', () => {
  assert.equal(evaluateActionPolicy({ actionType: 'UNKNOWN.ACTION', authority: 5 }).decision, POLICY_DECISION.DENY);
  assert.equal(evaluateActionPolicy({ actionType: 'EVIDENCE.DELETE', authority: 5 }).reason, 'ACTION_PROHIBITED');
});

test('authority below the action minimum is denied', () => {
  const result = evaluateActionPolicy({
    actionType: 'QA.OPEN_CAPA',
    authority: 3,
    risk: 'medium',
  });
  assert.equal(result.decision, POLICY_DECISION.DENY);
  assert.equal(result.reason, 'INSUFFICIENT_AUTHORITY');
});

test('L4 execution requires approval and L5 can autonomously authorize low/medium policy actions', () => {
  const l4 = evaluateActionPolicy({
    actionType: 'PROJECT.ESCALATE_RISK',
    authority: 4,
    risk: 'medium',
  });
  const l5 = evaluateActionPolicy({
    actionType: 'PROJECT.ESCALATE_RISK',
    authority: 5,
    risk: 'medium',
  });

  assert.equal(l4.decision, POLICY_DECISION.AWAIT_APPROVAL);
  assert.equal(l5.decision, POLICY_DECISION.ALLOW);
});

test('high-risk or explicitly human-gated effects require approval even at L5', () => {
  const baseline = evaluateActionPolicy({
    actionType: 'ENGINEERING.BASELINE_CHANGE',
    authority: 5,
    risk: 'high',
  });
  assert.equal(baseline.decision, POLICY_DECISION.AWAIT_APPROVAL);
  assert.equal(ACTION_POLICIES['ENGINEERING.BASELINE_CHANGE'].requiresApproval, true);
});


test('digital-thread relationship creation is human-gated at both L4 and L5', () => {
  const l4 = evaluateActionPolicy({
    actionType: 'DIGITAL_THREAD.CREATE_LINK',
    authority: 4,
    risk: 'medium',
  });
  const l5 = evaluateActionPolicy({
    actionType: 'DIGITAL_THREAD.CREATE_LINK',
    authority: 5,
    risk: 'low',
  });

  assert.equal(l4.decision, POLICY_DECISION.AWAIT_APPROVAL);
  assert.equal(l5.decision, POLICY_DECISION.AWAIT_APPROVAL);
  assert.equal(ACTION_POLICIES['DIGITAL_THREAD.CREATE_LINK'].requiresApproval, true);
});


test('every Digital Workforce lifecycle mutation is human-gated', () => {
  for (const actionType of [
    'WORKFORCE.START_TRAINING',
    'WORKFORCE.ASSESS_QUALIFICATION',
    'WORKFORCE.QUALIFY',
    'WORKFORCE.ACTIVATE',
    'WORKFORCE.RESTRICT',
    'WORKFORCE.START_RETRAINING',
    'WORKFORCE.RETIRE',
  ]) {
    const result = evaluateActionPolicy({ actionType, authority: 4, risk: 'medium' });
    assert.equal(result.decision, POLICY_DECISION.AWAIT_APPROVAL, actionType);
    assert.equal(ACTION_POLICIES[actionType].requiresApproval, true, actionType);
  }
});

test('Security identity observation is explicit high-risk human-gated authority', () => {
  const result = evaluateActionPolicy({
    actionType: 'SECURITY.OBSERVE_IDENTITY',
    authority: 4,
    risk: 'high',
  });

  assert.equal(result.decision, POLICY_DECISION.AWAIT_APPROVAL);
  assert.equal(ACTION_POLICIES['SECURITY.OBSERVE_IDENTITY'].requiresApproval, true);
});



test('P0B6 policy risk floors cannot be lowered by an agent request', () => {
  const levels = ['low', 'medium', 'high', 'critical'];
  for (const [actionType, policy] of Object.entries(ACTION_POLICIES)) {
    if (policy.prohibited) continue;
    for (const risk of levels) {
      const result = evaluateActionPolicy({ actionType, authority: 5, risk });
      const floor = levels[Math.max(levels.indexOf(policy.defaultRisk), levels.indexOf(risk))];
      assert.equal(result.risk, floor, actionType + ':' + risk);
      if (policy.commissioningMode === 'prepare_only') {
        assert.equal(result.decision, POLICY_DECISION.PREPARE_ONLY, actionType);
      } else if (policy.requiresApproval || ['high','critical'].includes(floor)) {
        assert.equal(result.decision, POLICY_DECISION.AWAIT_APPROVAL, actionType);
      }
    }
  }
});

test('P0B6 unrecognized action names cannot resolve inherited object properties', () => {
  for (const actionType of ['constructor','toString','__proto__','hasOwnProperty',null,{}]) {
    const result = evaluateActionPolicy({ actionType, authority: 5, risk: 'low' });
    assert.equal(result.decision, POLICY_DECISION.DENY);
    assert.equal(result.reason, 'UNKNOWN_ACTION');
    assert.equal(result.policy, null);
  }
});

test('P0B6 malformed explicit risk is rejected before autonomous authorization', () => {
  for (const risk of ['urgent', {}, ['low'], true, 0]) {
    const result = evaluateActionPolicy({ actionType: 'PROJECT.ESCALATE_RISK', authority: 5, risk });
    assert.equal(result.decision, POLICY_DECISION.DENY);
    assert.equal(result.reason, 'INVALID_RISK');
  }
  assert.equal(evaluateActionPolicy({ actionType: 'PROJECT.ESCALATE_RISK', authority: 5 }).decision, POLICY_DECISION.ALLOW);
  assert.equal(evaluateActionPolicy({ actionType: 'PROJECT.ESCALATE_RISK', authority: 5, risk: 'HIGH' }).decision, POLICY_DECISION.AWAIT_APPROVAL);
});

test('P0B6 controlled commercial canary retains risk floor and bounded authority', () => {
  const input = { actionType: 'COMMERCIAL.COMMIT_ORDER', risk: 'low',
    payload: { writeQualification: true, qualificationProfile: 'COMMERCIAL_WRITE_CANARY_V1' } };
  for (const authority of [4,5]) {
    const result = evaluateWriteQualificationPolicy({...input, authority});
    assert.equal(result.decision, POLICY_DECISION.AWAIT_APPROVAL);
    assert.equal(result.risk, 'high');
  }
  for (const authority of [-1,3,6,99,'5',4.5]) {
    assert.equal(evaluateWriteQualificationPolicy({...input, authority}).decision, POLICY_DECISION.DENY);
  }
  assert.equal(evaluateWriteQualificationPolicy({...input, authority: 5, risk: 'invalid'}).decision, POLICY_DECISION.DENY);
});
