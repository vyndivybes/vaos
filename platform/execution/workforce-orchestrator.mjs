/**
 * B08: 16-Agent Workforce Orchestrator, Conflict Arbitration, Execution Memory & DLQ Reconciliation.
 * Reuses canonical VAOS_WORKFORCE_AGENT_IDS and routeJob from vaos-eight-operating-model.mjs.
 */

import {
  VAOS_WORKFORCE_AGENT_IDS,
  routeJob,
} from '../runtime/vaos-eight-operating-model.mjs';

const GOVERNANCE_PRECEDENCE = Object.freeze({
  security: 100,
  qa: 90,
  risk: 80,
  release: 70,
  knowledge: 60,
  orchestrator: 50,
  project: 40,
});

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

function defaultAgentBudgets() {
  const map = {};
  for (const id of VAOS_WORKFORCE_AGENT_IDS) {
    map[id] = Object.freeze({
      timeoutMs: 5000,
      maxRetries: 2,
      maxDailyRuns: 200,
      maxCostInr: 0,
    });
  }
  return map;
}

async function withTimeout(fn, timeoutMs) {
  let timer = null;
  try {
    return await Promise.race([
      Promise.resolve().then(fn),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(fail('AGENT_EXECUTION_TIMEOUT')), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function resolveConflict(proposals = []) {
  if (!Array.isArray(proposals) || proposals.length === 0) {
    return Object.freeze({ decision: 'HOLD', reason: 'NO_PROPOSALS', winningAgentId: null, actionAuthorized: false });
  }
  const ranked = [...proposals].map((p) => ({
    ...p,
    precedence: GOVERNANCE_PRECEDENCE[p.agentId] ?? 10,
  })).sort((a, b) => b.precedence - a.precedence);

  const blocker = ranked.find((p) => p.decision === 'DENY' || p.decision === 'HOLD');
  if (blocker) {
    return Object.freeze({
      decision: blocker.decision,
      reason: blocker.reason || 'CONTROL_ROLE_HOLD',
      winningAgentId: blocker.agentId,
      actionAuthorized: false,
    });
  }
  return Object.freeze({
    decision: ranked[0].decision || 'PREPARE',
    reason: 'CONSENSUS_PREPARED',
    winningAgentId: ranked[0].agentId,
    actionAuthorized: false,
  });
}

export function createWorkforceOrchestrator({
  now = () => new Date().toISOString(),
  budgets = {},
} = {}) {
  const agentBudgets = { ...defaultAgentBudgets(), ...budgets };
  const memory = new Map(); // `${tenantId}::${agentId}` -> Map<key, value>
  const dailyRuns = new Map(); // `${tenantId}::${agentId}` -> count
  const idempotencyCache = new Map(); // `${tenantId}::${idempotencyKey}` -> result
  const deadLetters = new Map(); // `${tenantId}::${dlqId}` -> record
  const auditLog = [];

  function recordAudit(entry) {
    const item = Object.freeze({
      timestamp: now(),
      businessEffectsExecuted: false,
      ...entry,
    });
    auditLog.push(item);
    return item;
  }

  function remember(tenantId, agentId, key, value) {
    if (!VAOS_WORKFORCE_AGENT_IDS.includes(agentId)) throw fail('WORKFORCE_AGENT_UNKNOWN', agentId);
    const scope = `${tenantId}::${agentId}`;
    if (!memory.has(scope)) memory.set(scope, new Map());
    memory.get(scope).set(key, structuredClone(value));
    recordAudit({ tenantId, agentId, event: 'MEMORY_RECORDED', key });
  }

  function recall(tenantId, agentId, key = null) {
    const scope = `${tenantId}::${agentId}`;
    const bag = memory.get(scope);
    if (!bag) return key ? null : {};
    if (key) return bag.has(key) ? structuredClone(bag.get(key)) : null;
    return Object.fromEntries([...bag.entries()].map(([k, v]) => [k, structuredClone(v)]));
  }

  async function executePlan({ tenantId, missionId, tasks = [], executors = {} } = {}) {
    if (!tenantId || !missionId) throw fail('ORCHESTRATOR_SCOPE_REQUIRED');
    if (!Array.isArray(tasks) || tasks.length === 0) throw fail('ORCHESTRATOR_TASKS_REQUIRED');

    const pending = new Map(tasks.map((t) => [t.id, t]));
    const completed = new Map();
    const failed = new Map();
    const handoffs = [];

    while (pending.size > 0) {
      let progressed = false;
      for (const [taskId, task] of [...pending.entries()]) {
        const deps = Array.isArray(task.dependsOn) ? task.dependsOn : [];
        if (deps.some((d) => failed.has(d))) {
          pending.delete(taskId);
          failed.set(taskId, { status: 'BLOCKED_BY_DEPENDENCY', taskId });
          recordAudit({ tenantId, missionId, agentId: task.agentId, taskId, actionType: task.actionType, outcome: 'BLOCKED_BY_DEPENDENCY' });
          progressed = true;
          continue;
        }
        if (!deps.every((d) => completed.has(d))) continue;

        progressed = true;
        pending.delete(taskId);
        const route = routeJob(task.actionType);
        const agentId = task.agentId || route.ownerAgentId;
        if (agentId !== route.ownerAgentId) {
          throw fail('ORCHESTRATOR_OWNER_MISMATCH', `${agentId}!=${route.ownerAgentId}`);
        }
        const idemKey = `${tenantId}::${task.idempotencyKey || `${missionId}:${taskId}`}`;
        if (idempotencyCache.has(idemKey)) {
          const cached = idempotencyCache.get(idemKey);
          completed.set(taskId, { ...cached, replayed: true });
          recordAudit({ tenantId, missionId, agentId, taskId, actionType: task.actionType, outcome: 'IDEMPOTENT_REPLAY' });
          continue;
        }

        const budget = agentBudgets[agentId];
        const runKey = `${tenantId}::${agentId}`;
        const used = dailyRuns.get(runKey) || 0;
        if (used >= budget.maxDailyRuns) {
          failed.set(taskId, { status: 'QUOTA_EXCEEDED', taskId });
          recordAudit({ tenantId, missionId, agentId, taskId, actionType: task.actionType, outcome: 'QUOTA_EXCEEDED' });
          continue;
        }

        const fn = executors[agentId] || executors[task.actionType];
        if (typeof fn !== 'function') {
          throw fail('ORCHESTRATOR_EXECUTOR_MISSING', agentId);
        }

        let attempt = 0;
        let lastErr = null;
        let output = null;
        const maxAttempts = 1 + (task.maxRetries ?? budget.maxRetries);

        while (attempt < maxAttempts) {
          attempt += 1;
          dailyRuns.set(runKey, (dailyRuns.get(runKey) || 0) + 1);
          try {
            const upstream = deps.map((d) => completed.get(d));
            output = await withTimeout(
              () => fn({ tenantId, missionId, task, upstream, memory: recall(tenantId, agentId) }),
              task.timeoutMs ?? budget.timeoutMs,
            );
            lastErr = null;
            break;
          } catch (err) {
            lastErr = err;
            recordAudit({ tenantId, missionId, agentId, taskId, actionType: task.actionType, attempt, outcome: 'ATTEMPT_FAILED', reason: err?.code || err?.message });
          }
        }

        if (lastErr) {
          const dlqId = `DLQ-${missionId}-${taskId}`;
          const dlqRecord = Object.freeze({
            dlqId,
            tenantId,
            missionId,
            taskId,
            agentId,
            actionType: task.actionType,
            attempts: attempt,
            errorCode: lastErr?.code || lastErr?.message || 'EXECUTION_FAILED',
            status: 'DEAD_LETTER',
            reconciledAt: null,
          });
          deadLetters.set(`${tenantId}::${dlqId}`, dlqRecord);
          failed.set(taskId, dlqRecord);
          recordAudit({ tenantId, missionId, agentId, taskId, actionType: task.actionType, outcome: 'MOVED_TO_DLQ', dlqId });
          continue;
        }

        const record = Object.freeze({
          taskId,
          agentId,
          actionType: task.actionType,
          verifierAgentIds: route.verifierAgentIds,
          status: 'COMPLETED_UNVERIFIED_EFFECT_FALSE',
          output,
          replayed: false,
        });
        idempotencyCache.set(idemKey, record);
        completed.set(taskId, record);
        for (const verifierId of route.verifierAgentIds) {
          handoffs.push(Object.freeze({ fromAgentId: agentId, toAgentId: verifierId, taskId, status: 'VERIFICATION_PENDING' }));
        }
        recordAudit({ tenantId, missionId, agentId, taskId, actionType: task.actionType, outcome: 'COMPLETED', verifiers: route.verifierAgentIds });
      }
      if (!progressed) throw fail('ORCHESTRATOR_DEPENDENCY_CYCLE');
    }

    return Object.freeze({
      tenantId,
      missionId,
      completedCount: completed.size,
      failedCount: failed.size,
      completed: Object.freeze([...completed.values()]),
      failed: Object.freeze([...failed.values()]),
      handoffs: Object.freeze(handoffs),
      actionAuthorized: false,
      businessEffectsExecuted: false,
    });
  }

  function listDeadLetters(tenantId) {
    return Object.freeze(
      [...deadLetters.values()].filter((d) => d.tenantId === tenantId),
    );
  }

  function reconcileDeadLetter({ tenantId, dlqId, operator, resolution } = {}) {
    const key = `${tenantId}::${dlqId}`;
    const existing = deadLetters.get(key);
    if (!existing) throw fail('DLQ_RECORD_NOT_FOUND', dlqId);
    if (!operator || typeof operator !== 'string') throw fail('DLQ_OPERATOR_REQUIRED');
    if (!['REPLAY_PREPARED', 'CLOSED_TERMINAL'].includes(resolution)) {
      throw fail('DLQ_RESOLUTION_INVALID', String(resolution));
    }
    if (existing.reconciledAt) return existing;
    const updated = Object.freeze({
      ...existing,
      status: resolution,
      reconciledBy: operator,
      reconciledAt: now(),
    });
    deadLetters.set(key, updated);
    recordAudit({ tenantId, missionId: existing.missionId, agentId: existing.agentId, taskId: existing.taskId, outcome: `DLQ_${resolution}`, operator });
    return updated;
  }

  return Object.freeze({
    remember,
    recall,
    executePlan,
    resolveConflict,
    listDeadLetters,
    reconcileDeadLetter,
    getAuditLog: (tenantId) => Object.freeze(auditLog.filter((e) => !tenantId || e.tenantId === tenantId)),
  });
}
