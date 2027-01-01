import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENT_IDS,
  HUMAN_LOCKED_ACTIONS,
  listAgentReadRoutes,
  getWorkforceBridgeMatrix,
  createAgentVyndiDispatchAdapter,
} from './vyndi-bridge-adapter.mjs';
import { getVyndiBridgeRoute } from '../../packages/contracts/vyndi-write-bridge.mjs';

test('COPILOT.QUERY_VIBPE is registered as READ_READY and executionEnabled', () => {
  const route = getVyndiBridgeRoute('COPILOT.QUERY_VIBPE');
  assert.ok(route);
  assert.equal(route.effectClass, 'read');
  assert.equal(route.state, 'READ_READY');
  assert.equal(route.executionEnabled, true);
  assert.equal(route.employeeId, 'knowledge');
});

test('all 16 digital employees map to at least one READ_READY VYNDI OS route', () => {
  assert.equal(AGENT_IDS.length, 16);
  const matrix = getWorkforceBridgeMatrix();
  assert.equal(matrix.length, 16);
  for (const row of matrix) {
    assert.ok(row.readRoutes.length >= 1, `Agent ${row.employeeId} missing READ_READY route`);
  }
});

test('vibpe agent maps directly to COPILOT.QUERY_VIBPE', () => {
  const routes = listAgentReadRoutes('vibpe');
  assert.ok(routes.includes('COPILOT.QUERY_VIBPE'));
  assert.ok(routes.includes('KNOWLEDGE.OBSERVE_VEDM_GRAPH'));
});

test('adapter executes authorized reads and rejects unauthorized reads', async () => {
  const calls = [];
  const adapter = createAgentVyndiDispatchAdapter({
    reader: {
      async execute(job) {
        calls.push(job);
        return { ok: true, actionType: job.actionType };
      },
    },
  });
  const res = await adapter.read({
    employeeId: 'knowledge',
    actionType: 'COPILOT.QUERY_VIBPE',
    payload: { question: 'Which confirmed orders lack job cards?' },
  });
  assert.equal(res.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].actionType, 'COPILOT.QUERY_VIBPE');

  await assert.rejects(
    () => adapter.read({ employeeId: 'procurement', actionType: 'COPILOT.QUERY_VIBPE' }),
    /AGENT_READ_NOT_AUTHORIZED/,
  );
});

test('adapter fails closed on human-locked actions and routes valid drafts with liveExecute=false', async () => {
  const adapter = createAgentVyndiDispatchAdapter({
    reader: { async execute() { return {}; } },
  });
  for (const locked of HUMAN_LOCKED_ACTIONS) {
    const out = await adapter.proposeDraft({
      employeeId: 'maintenance',
      actionType: locked,
    });
    assert.equal(out.status, 'LOCKED');
    assert.equal(out.dispatched, false);
  }
  const draft = await adapter.proposeDraft({
    employeeId: 'procurement',
    actionType: 'PROCUREMENT.CREATE_PO',
    rationale: 'Prepreg shortage reorder draft',
    payload: { supplierId: 'SUP-01' },
  });
  assert.equal(draft.status, 'QUEUED_LOCAL_PROPOSAL');
  assert.equal(draft.proposal.liveExecute, false);
  assert.equal(draft.proposal.makerCheckerRequired, true);
  assert.equal(draft.proposal.bridgeState, 'WRITE_PREPARED');
});
