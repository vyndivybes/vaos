import test from 'node:test';
import assert from 'node:assert/strict';
import { createDurableControlService } from './durable-control-service.mjs';
import { AGENT_DEFINITIONS } from '../runtime/development-runtime.mjs';

function makeStore() {
  const calls = { intents: [], decisions: [], workforceReads: [] };
  let workforceState = { status: 'ACTIVE', qualificationLevel: 2, responsibilityContractId: 'risk-contract' };
  let responsibilityContracts = [{
    id: 'risk-contract',
    approvalRequiredActions: ['PROJECT.ESCALATE_RISK'],
    autonomousActions: [],
    prohibitedActions: [],
  }];
  return {
    calls,
    setWorkforceState(value) { workforceState = value; },
    setResponsibilityContracts(value) { responsibilityContracts = value; },
    async getDigitalEmployee(employeeId) {
      calls.workforceReads.push(employeeId);
      return workforceState ? {
        id: employeeId,
        capabilities: AGENT_DEFINITIONS.find(agent => agent.id === employeeId)?.capabilities || {},
        ...workforceState,
      } : null;
    },
    async submitIntent(input) {
      calls.intents.push(input);
      return {
        outcome: 'CREATED',
        intent: { status: input.result.status },
        approvalId: input.result.status === 'AWAIT_APPROVAL' ? 'apr-1' : null,
      };
    },
    async decideApproval(id, input) {
      calls.decisions.push({ id, ...input });
      return { outcome: 'DECIDED', approval: { id, status: input.decision } };
    },
    async snapshot() {
      return {
        mode: 'DURABLE_POSTGRES',
        approvals: [{ id: 'apr-1', status: 'PENDING', agentId: 'qa', actionType: 'QA.OPEN_CAPA', risk: 'medium', authority: 4, reason: 'Recurring NCR' }],
        events: [{ id: 'evt-1', sequence: 1, type: 'GOVERNANCE.APPROVAL_REQUIRED', source: 'qa', payload: { actionType: 'QA.OPEN_CAPA' } }],
        metrics: { pendingApprovals: 1, eventCount: 1, intentCount: 1 },
        workforce: { responsibilityContracts },
        responsibilityContracts,
      };
    },
  };
}

test('durable service persists L4 intent as approval-gated', async () => {
  const store = makeStore();
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'qa:capa:024',
    agentId: 'qa',
    actionType: 'QA.OPEN_CAPA',
    risk: 'medium',
    reason: 'Recurring NCR',
    payload: { capaId: 'CAPA-024' },
  });

  assert.equal(result.status, 'AWAIT_APPROVAL');
  assert.equal(result.approvalId, 'apr-1');
  assert.equal(store.calls.intents[0].authority, 4);
  assert.equal(store.calls.intents[0].eventType, 'GOVERNANCE.APPROVAL_REQUIRED');
});

test('eligible L5 intent persists authorization without executing the effect', async () => {
  const store = makeStore();
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'risk:013',
    agentId: 'orchestrator',
    actionType: 'PROJECT.ESCALATE_RISK',
    risk: 'medium',
    reason: 'Schedule tolerance exceeded',
    payload: { riskId: 'RSK-013' },
  });

  assert.equal(result.status, 'AUTHORIZED');
  assert.equal(result.effectExecuted, false);
  assert.equal(store.calls.intents[0].eventType, 'GOVERNANCE.ACTION_AUTHORIZED');
});

test('same intent contract produces stable request hash and replays store response', async () => {
  const store = makeStore();
  store.submitIntent = async (input) => {
    store.calls.intents.push(input);
    return { outcome: 'REPLAY', intent: { status: input.result.status }, approvalId: 'apr-1' };
  };
  const service = createDurableControlService({ store });
  const input = {
    idempotencyKey: 'qa:capa:024',
    agentId: 'qa',
    actionType: 'QA.OPEN_CAPA',
    risk: 'medium',
    reason: 'Recurring NCR',
    payload: { capaId: 'CAPA-024' },
  };

  await service.proposeIntent(input);
  await service.proposeIntent(input);

  assert.equal(store.calls.intents[0].requestHash, store.calls.intents[1].requestHash);
});

test('control snapshot combines durable state with the capability-scoped agent fleet', async () => {
  const service = createDurableControlService({ store: makeStore() });
  const snapshot = await service.snapshot();

  assert.equal(snapshot.mode, 'DURABLE_POSTGRES');
  assert.equal(snapshot.agents.length, 16);
  assert.equal(snapshot.approvals[0].id, 'apr-1');
  assert.equal(snapshot.executionQueue.sampleLimit, 50);
});

test('control snapshot propagates authoritative execution queue counts without losing legacy metrics', async () => {
  const baseStore = makeStore();
  const store = {
    ...baseStore,
    async snapshot() {
      const base = await baseStore.snapshot();
      return {
        ...base,
        executions: [{ id: 'exec-1', status: 'SUCCEEDED', updatedAt: '2026-12-12T00:00:00Z' }],
        metrics: {
          ...base.metrics,
          executionPending: 50,
          executionDeadLetter: 53,
          executionLeased: 0,
          executionSucceeded: 937,
          pendingCount: 0,
          activeFailedCount: 0,
          historicalFailedCount: 103,
          disposedCount: 103,
          sampleLimit: 50,
          sampleTruncated: true,
        },
      };
    },
  };
  const service = createDurableControlService({ store });
  const snapshot = await service.snapshot();

  assert.equal(snapshot.executionQueue.authoritative, true);
  assert.equal(snapshot.executionQueue.pendingCount, 0);
  assert.equal(snapshot.executionQueue.activeFailedCount, 0);
  assert.equal(snapshot.executionQueue.historicalFailedCount, 103);
  assert.equal(snapshot.executionQueue.disposedCount, 103);
  assert.equal(snapshot.executionQueue.sampleLimit, 50);
  assert.equal(snapshot.executionQueue.sampleTruncated, true);
  assert.equal(snapshot.metrics.executionPending, 50);
  assert.equal(snapshot.metrics.executionDeadLetter, 53);
});

test('approval decisions are delegated with authenticated actor identity', async () => {
  const store = makeStore();
  const service = createDurableControlService({ store });
  const result = await service.decideApproval('apr-1', {
    decision: 'APPROVED',
    decidedBy: 'founder@example.com',
  });

  assert.equal(result.approval.status, 'APPROVED');
  assert.deepEqual(store.calls.decisions[0], {
    id: 'apr-1',
    decision: 'APPROVED',
    decidedBy: 'founder@example.com',
  });
});


test('normal agent work is denied until its Digital Employee is ACTIVE and qualified', async () => {
  const store = makeStore();
  store.setWorkforceState({ status: 'PROPOSED', qualificationLevel: 0 });
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'qa:capa:blocked',
    agentId: 'qa',
    actionType: 'QA.OPEN_CAPA',
    risk: 'medium',
    reason: 'Attempt before qualification',
    payload: { capaId: 'CAPA-BLOCKED' },
  });

  assert.equal(result.status, 'DENIED');
  assert.equal(result.reason, 'DIGITAL_EMPLOYEE_NOT_ACTIVE');
  assert.equal(store.calls.workforceReads[0], 'qa');
  assert.equal(store.calls.intents[0].result.reason, 'DIGITAL_EMPLOYEE_NOT_ACTIVE');
});

test('human-gated workforce lifecycle intents remain available for bootstrap qualification', async () => {
  const store = makeStore();
  store.setWorkforceState({ status: 'PROPOSED', qualificationLevel: 0 });
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'workforce:orchestrator:training',
    agentId: 'orchestrator',
    actionType: 'WORKFORCE.START_TRAINING',
    risk: 'medium',
    reason: 'Begin orchestrator qualification',
    payload: { employeeId: 'orchestrator' },
  });

  assert.equal(result.status, 'AWAIT_APPROVAL');
  assert.equal(result.authority, 4);
  assert.equal(store.calls.workforceReads.length, 0);
});


test('qualification assessment requires the Orchestrator Digital Employee to be ACTIVE and qualified', async () => {
  const store = makeStore();
  const service = createDurableControlService({ store });

  store.setWorkforceState({ status: 'PROPOSED', qualificationLevel: 0 });
  const blocked = await service.proposeIntent({
    idempotencyKey: 'workforce:vibpe:q3:assessment:blocked',
    agentId: 'orchestrator',
    actionType: 'WORKFORCE.ASSESS_QUALIFICATION',
    risk: 'high',
    reason: 'Run VIBPE Q3 assessment',
    payload: {
      employeeId: 'vibpe',
      targetLevel: 3,
      profileId: 'VIBPE_Q3_ENGINEERING_BASELINE_GOVERNANCE_V1',
    },
  });
  assert.equal(blocked.status, 'DENIED');
  assert.equal(blocked.reason, 'DIGITAL_EMPLOYEE_NOT_ACTIVE');

  store.setWorkforceState({ status: 'ACTIVE', qualificationLevel: 2 });
  const allowed = await service.proposeIntent({
    idempotencyKey: 'workforce:vibpe:q3:assessment:allowed',
    agentId: 'orchestrator',
    actionType: 'WORKFORCE.ASSESS_QUALIFICATION',
    risk: 'high',
    reason: 'Run VIBPE Q3 assessment',
    payload: {
      employeeId: 'vibpe',
      targetLevel: 3,
      profileId: 'VIBPE_Q3_ENGINEERING_BASELINE_GOVERNANCE_V1',
    },
  });
  assert.equal(allowed.status, 'AWAIT_APPROVAL');
  assert.equal(allowed.authority, 4);
});

test('TRAINING employee may produce qualification evidence only when explicitly flagged and contract-declared', async () => {
  const store = makeStore();
  store.setWorkforceState({
    status: 'TRAINING',
    qualificationLevel: 0,
    responsibilityContractId: 'risk-contract',
  });
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'risk:q3:evidence:014',
    agentId: 'risk',
    actionType: 'PROJECT.ESCALATE_RISK',
    risk: 'medium',
    reason: 'Q3 qualification evidence: second governed risk escalation',
    payload: {
      riskId: 'RSK-014',
      qualificationMode: true,
    },
  });

  assert.equal(result.status, 'AWAIT_APPROVAL');
  assert.equal(result.reason, 'QUALIFICATION_EVIDENCE_APPROVAL_REQUIRED');
  assert.equal(result.authority, 4);
  assert.equal(store.calls.intents[0].eventType, 'GOVERNANCE.APPROVAL_REQUIRED');
});

test('TRAINING employee remains blocked for ordinary domain work when qualification mode is absent', async () => {
  const store = makeStore();
  store.setWorkforceState({
    status: 'TRAINING',
    qualificationLevel: 0,
    responsibilityContractId: 'risk-contract',
  });
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'risk:ordinary:blocked',
    agentId: 'risk',
    actionType: 'PROJECT.ESCALATE_RISK',
    risk: 'medium',
    reason: 'Ordinary work must remain blocked while training',
    payload: { riskId: 'RSK-BLOCKED' },
  });

  assert.equal(result.status, 'DENIED');
  assert.equal(result.reason, 'DIGITAL_EMPLOYEE_NOT_ACTIVE');
});

test('qualification mode fails closed when the training action is outside the responsibility contract', async () => {
  const store = makeStore();
  store.setWorkforceState({
    status: 'TRAINING',
    qualificationLevel: 0,
    responsibilityContractId: 'risk-contract',
  });
  store.setResponsibilityContracts([{
    id: 'risk-contract',
    approvalRequiredActions: [],
    autonomousActions: [],
    prohibitedActions: [],
  }]);
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'risk:q3:undeclared',
    agentId: 'risk',
    actionType: 'PROJECT.ESCALATE_RISK',
    risk: 'medium',
    reason: 'Undeclared qualification action',
    payload: {
      riskId: 'RSK-UNDECLARED',
      qualificationMode: true,
    },
  });

  assert.equal(result.status, 'DENIED');
  assert.equal(result.reason, 'RESPONSIBILITY_ACTION_UNDECLARED');
});



test('VYNDI operational read intent is authorized through the default durable control registry', async () => {
  const store = makeStore();
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'inventory:observe:canary',
    agentId: 'inventory',
    actionType: 'INVENTORY.OBSERVE_STOCK',
    risk: 'low',
    reason: 'Commissioned VYNDI inventory read canary',
    payload: { limit: 1 },
  });

  assert.equal(result.status, 'AUTHORIZED');
  assert.equal(result.authority, 5);
  assert.equal(store.calls.intents[0].eventType, 'GOVERNANCE.ACTION_AUTHORIZED');
});

test('VYNDI operational mutation intent remains preparation-only through the default durable control registry', async () => {
  const store = makeStore();
  const service = createDurableControlService({ store });

  const result = await service.proposeIntent({
    idempotencyKey: 'inventory:reserve:guard',
    agentId: 'inventory',
    actionType: 'INVENTORY.RESERVE_MATERIAL',
    risk: 'medium',
    reason: 'Verify mutation remains fail-closed before write commissioning',
    payload: { materialId: 'MAT-CANARY-001' },
  });

  assert.equal(result.status, 'PREPARED');
  assert.equal(result.reason, 'WORKFORCE_BRIDGE_PREPARE_ONLY');
  assert.equal(result.authority, 4);
  assert.equal(store.calls.intents[0].eventType, 'AGENT.ACTION_PREPARED');
});

test('Stage-3 commercial write qualification is approval-gated while ordinary writes remain prepare-only', async () => {
  const store = makeStore();
  const service = createDurableControlService({ store });

  const qualified = await service.proposeIntent({
    idempotencyKey: 'stage3:commercial:write-canary:001',
    agentId: 'commercial',
    actionType: 'COMMERCIAL.COMMIT_ORDER',
    risk: 'low',
    reason: 'Stage-3 controlled write qualification canary',
    payload: {
      writeQualification: true,
      qualificationProfile: 'COMMERCIAL_WRITE_CANARY_V1',
      requestedBy: 'maker@example.com',
    },
  });

  assert.equal(qualified.status, 'AWAIT_APPROVAL');
  assert.equal(qualified.reason, 'WRITE_QUALIFICATION_APPROVAL_REQUIRED');
  assert.equal(qualified.authority, 4);
  assert.equal(store.calls.intents[0].eventType, 'GOVERNANCE.APPROVAL_REQUIRED');

  const ordinary = await service.proposeIntent({
    idempotencyKey: 'stage3:commercial:ordinary:guard',
    agentId: 'commercial',
    actionType: 'COMMERCIAL.COMMIT_ORDER',
    risk: 'low',
    reason: 'Ordinary write remains fail-closed',
    payload: {},
  });

  assert.equal(ordinary.status, 'PREPARED');
  assert.equal(ordinary.reason, 'WORKFORCE_BRIDGE_PREPARE_ONLY');
});

test('P0B3 rejects a substituted employee identity and malformed qualification', async () => {
  for (const [state, reason] of [
    [{ id: 'qa', status: 'ACTIVE', qualificationLevel: 4 }, 'DIGITAL_EMPLOYEE_IDENTITY_MISMATCH'],
    [{ status: 'ACTIVE', qualificationLevel: '4' }, 'DIGITAL_EMPLOYEE_NOT_ACTIVE'],
    [{ status: 'ACTIVE', qualificationLevel: 5 }, 'DIGITAL_EMPLOYEE_NOT_ACTIVE'],
  ]) {
    const store = makeStore();
    store.setWorkforceState(state);
    const result = await createDurableControlService({ store }).proposeIntent({
      idempotencyKey: 'p0b3:identity', agentId: 'orchestrator',
      actionType: 'PROJECT.ESCALATE_RISK', risk: 'medium',
    });
    assert.equal(result.status, 'DENIED');
    assert.equal(result.reason, reason);
    assert.equal(result.effectExecuted, false);
  }
});

test('P0B3 current workforce capability revocation and downgrade restrict static authority', async () => {
  for (const [capabilities, status, reason] of [
    [{}, 'DENIED', 'DIGITAL_EMPLOYEE_CAPABILITY_NOT_GRANTED'],
    [null, 'DENIED', 'DIGITAL_EMPLOYEE_CAPABILITY_NOT_GRANTED'],
    [{'PROJECT.ESCALATE_RISK': 6}, 'DENIED', 'DIGITAL_EMPLOYEE_CAPABILITY_NOT_GRANTED'],
    [{'PROJECT.ESCALATE_RISK': 3}, 'DENIED', 'INSUFFICIENT_AUTHORITY'],
    [{'PROJECT.ESCALATE_RISK': 4}, 'AWAIT_APPROVAL', 'HUMAN_APPROVAL_REQUIRED'],
  ]) {
    const store = makeStore();
    store.setWorkforceState({ status: 'ACTIVE', qualificationLevel: 2, capabilities });
    const result = await createDurableControlService({ store }).proposeIntent({
      idempotencyKey: 'p0b3:grant', agentId: 'orchestrator',
      actionType: 'PROJECT.ESCALATE_RISK', risk: 'medium',
    });
    assert.equal(result.status, status);
    assert.equal(result.reason, reason);
    assert.equal(result.effectExecuted, false);
    if (status === 'AWAIT_APPROVAL') assert.equal(result.authority, 4);
  }
});

test('P0B3 durable grants cannot exceed the static role ceiling', async () => {
  const store = makeStore();
  store.setWorkforceState({ status: 'ACTIVE', qualificationLevel: 4,
    capabilities: { 'PROJECT.ESCALATE_RISK': 5 } });
  const result = await createDurableControlService({ store }).proposeIntent({
    idempotencyKey: 'p0b3:ceiling', agentId: 'risk',
    actionType: 'PROJECT.ESCALATE_RISK', risk: 'medium',
  });
  assert.equal(result.status, 'AWAIT_APPROVAL');
  assert.equal(result.authority, 4);
  assert.equal(result.effectExecuted, false);
});


test('P0B6 durable approval and intent risk never fall below policy classification', async () => {
  for (const input of [
    {agentId: 'vibpe', actionType: 'ENGINEERING.BASELINE_CHANGE', risk: 'low', expected: 'high', status: 'AWAIT_APPROVAL'},
    {agentId: 'orchestrator', actionType: 'PROJECT.ESCALATE_RISK', risk: 'low', expected: 'medium', status: 'AUTHORIZED'},
    {agentId: 'inventory', actionType: 'INVENTORY.ISSUE_MATERIAL', risk: 'low', expected: 'high', status: 'PREPARED'},
    {agentId: 'orchestrator', actionType: 'PROJECT.ESCALATE_RISK', risk: 'critical', expected: 'critical', status: 'AWAIT_APPROVAL'},
  ]) {
    const store = makeStore();
    const { expected, status, ...intent } = input;
    const result = await createDurableControlService({ store }).proposeIntent({
      idempotencyKey: 'p0b6:effective-risk', ...intent,
    });
    assert.equal(result.status, status);
    assert.equal(store.calls.intents[0].risk, expected);
    assert.equal(result.effectExecuted, false);
  }
});

test('P0B6 denied intent persists a safe risk instead of malformed caller metadata', async () => {
  const store = makeStore();
  const result = await createDurableControlService({ store }).proposeIntent({
    idempotencyKey: 'p0b6:invalid-risk', agentId: 'orchestrator',
    actionType: 'PROJECT.ESCALATE_RISK', risk: 'urgent',
  });
  assert.equal(result.status, 'DENIED');
  assert.equal(result.reason, 'INVALID_RISK');
  assert.equal(store.calls.intents[0].risk, 'medium');
});
