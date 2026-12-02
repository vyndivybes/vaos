import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkforceOrchestrator, resolveConflict } from './workforce-orchestrator.mjs';
import { VAOS_WORKFORCE_AGENT_IDS, VAOS_JOB_CATALOG } from '../runtime/vaos-eight-operating-model.mjs';

test('workforce orchestrator executes full 16-employee DAG with handoffs, memory isolation, and 100% audit coverage', async () => {
  const orch = createWorkforceOrchestrator();
  orch.remember('tenant-1', 'orchestrator', 'priority', 'Q4-frame-launch');
  assert.equal(orch.recall('tenant-1', 'orchestrator', 'priority'), 'Q4-frame-launch');
  assert.equal(orch.recall('tenant-2', 'orchestrator', 'priority'), null);

  const tasks = VAOS_WORKFORCE_AGENT_IDS.map((agentId, idx) => ({
    id: `t-${agentId}`,
    agentId,
    actionType: VAOS_JOB_CATALOG[agentId][0].actionType,
    dependsOn: idx === 0 ? [] : [`t-${VAOS_WORKFORCE_AGENT_IDS[0]}`],
    idempotencyKey: `idem-${agentId}`,
  }));

  const executors = Object.fromEntries(
    VAOS_WORKFORCE_AGENT_IDS.map((id) => [id, async ({ task }) => ({ ok: true, owner: id, action: task.actionType })]),
  );

  const first = await orch.executePlan({ tenantId: 'tenant-1', missionId: 'M-16', tasks, executors });
  assert.equal(first.completedCount, 16);
  assert.equal(first.failedCount, 0);
  assert.equal(first.actionAuthorized, false);
  assert.equal(first.businessEffectsExecuted, false);

  // Replay verifies idempotency without re-invoking executors
  const second = await orch.executePlan({ tenantId: 'tenant-1', missionId: 'M-16', tasks, executors });
  assert.equal(second.completed.every((c) => c.replayed === true), true);
  assert.ok(orch.getAuditLog('tenant-1').length >= 32);
});

test('workforce orchestrator moves exhausted/timed-out tasks to DLQ and supports audited reconciliation', async () => {
  const orch = createWorkforceOrchestrator();
  const res = await orch.executePlan({
    tenantId: 'tenant-1',
    missionId: 'M-DLQ',
    tasks: [
      { id: 'slow-step', agentId: 'procurement', actionType: 'PROCUREMENT.OBSERVE_SHORTAGE', timeoutMs: 25, maxRetries: 1 },
      { id: 'downstream', agentId: 'inventory', actionType: 'INVENTORY.OBSERVE_STOCK', dependsOn: ['slow-step'] },
    ],
    executors: {
      procurement: () => new Promise((r) => setTimeout(r, 200)),
      inventory: async () => ({ ok: true }),
    },
  });
  assert.equal(res.failedCount, 2);
  const dlq = orch.listDeadLetters('tenant-1');
  assert.equal(dlq.length, 1);
  assert.equal(dlq[0].errorCode, 'AGENT_EXECUTION_TIMEOUT');

  const reconciled = orch.reconcileDeadLetter({
    tenantId: 'tenant-1',
    dlqId: dlq[0].dlqId,
    operator: 'founder',
    resolution: 'CLOSED_TERMINAL',
  });
  assert.equal(reconciled.status, 'CLOSED_TERMINAL');
});

test('resolveConflict enforces control-role precedence (security/qa HOLD overrides operational PROCEED)', () => {
  const outcome = resolveConflict([
    { agentId: 'commercial', decision: 'PROCEED', reason: 'CUSTOMER_READY' },
    { agentId: 'qa', decision: 'HOLD', reason: 'NCR_OPEN' },
  ]);
  assert.equal(outcome.decision, 'HOLD');
  assert.equal(outcome.winningAgentId, 'qa');
  assert.equal(outcome.actionAuthorized, false);
});
