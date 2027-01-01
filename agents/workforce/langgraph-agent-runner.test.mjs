import test from 'node:test';
import assert from 'node:assert/strict';
import { AGENT_IDS } from './vyndi-bridge-adapter.mjs';
import { createLangGraph16AgentRunner } from './langgraph-agent-runner.mjs';

const FAKE_OBSIDIAN = {
  schemaVersion: 'VAOS_OBSIDIAN_VUIV_SNAPSHOT_V1',
  syncedAt: '2027-01-01T00:00:00Z',
  notes: [
    { path: '04-Agents/finance.md', folder: '04-Agents', title: 'Finance Agent SOP', sha256: 'a'.repeat(64), excerpt: 'Finance ledger and seed runway checks.' },
    { path: '06-Decisions/Decision-Register.md', folder: '06-Decisions', title: 'Decision Register', sha256: 'b'.repeat(64), excerpt: 'Zero production writes without Founder signoff.' },
  ],
};

test('LangGraph 16-agent runner executes all 4 nodes for finance agent with Obsidian + VYNDI + Gemini + Stage2 draft', async () => {
  const reads = [];
  const drafts = [];
  const runner = createLangGraph16AgentRunner({
    vyndiReader: {
      execute: async (job) => {
        reads.push(job.actionType);
        return { actionType: job.actionType, data: { ledgerCount: 12 } };
      },
    },
    submitDraft: async (draft) => {
      drafts.push(draft);
      return { draftId: 'lg-draft-1', status: 'PENDING_CHECKER_APPROVAL' };
    },
    obsidianLoader: async () => FAKE_OBSIDIAN,
    geminiReasoner: async ({ employeeId, vyndiData }) => ({
      mode: 'GEMINI_GOVERNED',
      summary: `Governed Gemini analysis for ${employeeId}: ${vyndiData.ledgerCount} ledger entries observed.`,
    }),
  });

  const out = await runner.run({
    employeeId: 'finance',
    question: 'Check finance ledger and seed runway',
    draftRequest: {
      actionType: 'FINANCE.PREPARE_PAYMENT',
      payload: { id: 'pay-1', amountInr: 12000 },
    },
  });

  assert.equal(out.engine, '@langchain/langgraph');
  assert.deepEqual(out.nodesExecuted, [
    'load_obsidian_context',
    'read_vyndi_fields',
    'reason_with_gemini',
    'prepare_stage2_draft',
  ]);
  assert.equal(out.obsidian.status, 'LOADED');
  assert.ok(out.obsidian.matchedNotes.length >= 1);
  assert.equal(out.vyndi.status, 'READ_OK');
  assert.equal(reads.length, 1);
  assert.equal(out.reasoning.mode, 'GEMINI_GOVERNED');
  assert.match(out.reasoning.summary, /12 ledger entries/);
  assert.equal(out.draft.status, 'PENDING_CHECKER_APPROVAL');
  assert.equal(drafts[0].liveExecute, false);
  assert.equal(out.actionAuthorized, false);
  assert.equal(out.productionWriteAuthorized, false);
});

test('LangGraph runner supports all 16 canonical agents with deterministic fallback and enforces human-only locks', async () => {
  const runner = createLangGraph16AgentRunner({
    vyndiReader: { execute: async (job) => ({ actionType: job.actionType, data: { ok: true } }) },
    obsidianLoader: async () => null,
  });

  for (const id of AGENT_IDS) {
    const out = await runner.run({ employeeId: id, question: `Status check for ${id}` });
    assert.equal(out.vyndi.status, 'READ_OK', id);
    assert.equal(out.obsidian.status, 'NOT_SYNCED', id);
    assert.equal(out.reasoning.mode, 'DETERMINISTIC_FALLBACK', id);
    assert.equal(out.draft.status, 'SKIPPED', id);
  }

  const locked = await runner.run({
    employeeId: 'finance',
    question: 'Execute bank transfer now',
    draftRequest: { actionType: 'BANK.EXECUTE_TRANSFER', payload: { amount: 50000 } },
  });
  assert.equal(locked.draft.status, 'LOCKED');
  assert.equal(locked.draft.dispatched, false);
});
