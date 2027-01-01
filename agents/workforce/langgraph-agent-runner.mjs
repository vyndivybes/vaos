import { Annotation, StateGraph, START, END } from '@langchain/langgraph';
import {
  AGENT_IDS,
  createAgentVyndiDispatchAdapter,
  getWorkforceBridgeMatrix,
  listAgentReadRoutes,
} from './vyndi-bridge-adapter.mjs';

export const OBSIDIAN_SNAPSHOT_KEY = 'obsidian/vuiv-context-snapshot.json';

const AgentWorkflowState = Annotation.Root({
  employeeId: Annotation(),
  question: Annotation(),
  readActionType: Annotation(),
  draftRequest: Annotation(),
  nodesExecuted: Annotation({
    reducer: (prev, next) => [...(prev || []), ...(Array.isArray(next) ? next : [next])],
    default: () => [],
  }),
  obsidianStatus: Annotation(),
  obsidianNotes: Annotation(),
  vyndiStatus: Annotation(),
  vyndiActionType: Annotation(),
  vyndiData: Annotation(),
  reasoningMode: Annotation(),
  reasoningSummary: Annotation(),
  draftResult: Annotation(),
});

function selectRelevantObsidianNotes(snapshot, employeeId, question) {
  const entries = Array.isArray(snapshot?.notes) ? snapshot.notes : [];
  if (entries.length === 0) return [];
  const terms = new Set([
    employeeId.toLowerCase(),
    ...String(question || '').toLowerCase().split(/[^a-z0-9-]+/).filter((w) => w.length >= 4),
  ]);
  const scored = entries
    .map((n) => {
      const hay = `${n.path || ''} ${n.title || ''} ${n.excerpt || ''}`.toLowerCase();
      let score = 0;
      if (hay.includes(employeeId.toLowerCase())) score += 5;
      if (String(n.folder || '').startsWith('04-Agents') || String(n.folder || '').startsWith('06-Decisions')) score += 2;
      for (const t of terms) if (hay.includes(t)) score += 1;
      return { note: n, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((x) => ({
      path: x.note.path,
      folder: x.note.folder,
      sha256: x.note.sha256 || null,
      excerpt: String(x.note.excerpt || '').slice(0, 400),
    }));
  return scored;
}

/**
 * Governed LangGraph 4-node runner for all 16 VAOS canonical digital employees:
 *   1. load_obsidian_context  (read-only R2 VUIV/Obsidian snapshot)
 *   2. read_vyndi_fields      (signed VYNDI OS read bridge via vyndi-bridge-adapter)
 *   3. reason_with_gemini     (governed Gemini gateway or deterministic fallback)
 *   4. prepare_stage2_draft   (optional maker-checker draft; enforces 7 human locks)
 */
export function createLangGraph16AgentRunner({
  vyndiReader,
  submitDraft,
  obsidianLoader,
  geminiReasoner,
} = {}) {
  const adapter = vyndiReader
    ? createAgentVyndiDispatchAdapter({ reader: vyndiReader, submitDraft })
    : null;

  const graph = new StateGraph(AgentWorkflowState)
    .addNode('load_obsidian_context', async (state) => {
      let snapshot = null;
      if (typeof obsidianLoader === 'function') {
        try {
          snapshot = await obsidianLoader();
        } catch {
          snapshot = null;
        }
      }
      if (!snapshot || !Array.isArray(snapshot.notes)) {
        return {
          nodesExecuted: ['load_obsidian_context'],
          obsidianStatus: 'NOT_SYNCED',
          obsidianNotes: [],
        };
      }
      return {
        nodesExecuted: ['load_obsidian_context'],
        obsidianStatus: 'LOADED',
        obsidianNotes: selectRelevantObsidianNotes(snapshot, state.employeeId, state.question),
      };
    })
    .addNode('read_vyndi_fields', async (state) => {
      const allowed = listAgentReadRoutes(state.employeeId);
      const chosenAction = state.readActionType || allowed[0] || null;
      if (!adapter || !chosenAction || !allowed.includes(chosenAction)) {
        return {
          nodesExecuted: ['read_vyndi_fields'],
          vyndiStatus: chosenAction && !allowed.includes(chosenAction) ? 'ROUTE_NOT_AUTHORIZED' : 'BRIDGE_UNAVAILABLE',
          vyndiActionType: chosenAction,
          vyndiData: null,
        };
      }
      try {
        const res = await adapter.read({
          employeeId: state.employeeId,
          actionType: chosenAction,
          payload: { question: state.question, limit: 25 },
        });
        return {
          nodesExecuted: ['read_vyndi_fields'],
          vyndiStatus: 'READ_OK',
          vyndiActionType: chosenAction,
          vyndiData: res?.data ?? res ?? null,
        };
      } catch {
        return {
          nodesExecuted: ['read_vyndi_fields'],
          vyndiStatus: 'READ_UNAVAILABLE',
          vyndiActionType: chosenAction,
          vyndiData: null,
        };
      }
    })
    .addNode('reason_with_gemini', async (state) => {
      if (typeof geminiReasoner === 'function') {
        try {
          const out = await geminiReasoner({
            employeeId: state.employeeId,
            question: state.question,
            obsidianNotes: state.obsidianNotes,
            vyndiActionType: state.vyndiActionType,
            vyndiData: state.vyndiData,
          });
          if (out && typeof out.summary === 'string' && out.summary.trim()) {
            return {
              nodesExecuted: ['reason_with_gemini'],
              reasoningMode: out.mode || 'GEMINI_GOVERNED',
              reasoningSummary: out.summary.trim(),
            };
          }
        } catch {
          // Fall through cleanly to deterministic summary without fabricating data.
        }
      }
      const obsCount = Array.isArray(state.obsidianNotes) ? state.obsidianNotes.length : 0;
      return {
        nodesExecuted: ['reason_with_gemini'],
        reasoningMode: 'DETERMINISTIC_FALLBACK',
        reasoningSummary: `Agent ${state.employeeId} completed governed LangGraph pass (VYNDI ${state.vyndiStatus}${state.vyndiActionType ? ` via ${state.vyndiActionType}` : ''}; Obsidian ${state.obsidianStatus} with ${obsCount} matched notes). Advisory only; zero production writes executed.`,
      };
    })
    .addNode('prepare_stage2_draft', async (state) => {
      if (!state.draftRequest || !state.draftRequest.actionType) {
        return {
          nodesExecuted: ['prepare_stage2_draft'],
          draftResult: { status: 'SKIPPED', dispatched: false },
        };
      }
      if (!adapter) {
        return {
          nodesExecuted: ['prepare_stage2_draft'],
          draftResult: { status: 'HOLD', code: 'ADAPTER_UNAVAILABLE', dispatched: false },
        };
      }
      const draftResult = await adapter.proposeDraft({
        employeeId: state.employeeId,
        actionType: state.draftRequest.actionType,
        payload: state.draftRequest.payload || {},
        rationale: state.draftRequest.rationale || state.reasoningSummary || '',
      });
      return {
        nodesExecuted: ['prepare_stage2_draft'],
        draftResult,
      };
    })
    .addEdge(START, 'load_obsidian_context')
    .addEdge('load_obsidian_context', 'read_vyndi_fields')
    .addEdge('read_vyndi_fields', 'reason_with_gemini')
    .addEdge('reason_with_gemini', 'prepare_stage2_draft')
    .addEdge('prepare_stage2_draft', END)
    .compile();

  return Object.freeze({
    async run({ employeeId, question, readActionType = null, draftRequest = null }) {
      if (!AGENT_IDS.includes(employeeId)) {
        const err = new Error(`UNKNOWN_AGENT_ID:${employeeId}`);
        err.status = 422;
        err.code = 'UNKNOWN_AGENT_ID';
        throw err;
      }
      const q = String(question || '').trim();
      if (q.length < 3 || q.length > 1800) {
        const err = new Error('Bounded question (3-1800 chars) required');
        err.status = 422;
        err.code = 'QUESTION_INVALID';
        throw err;
      }
      const finalState = await graph.invoke({
        employeeId,
        question: q,
        readActionType,
        draftRequest,
      });
      return {
        engine: '@langchain/langgraph',
        employeeId,
        nodesExecuted: finalState.nodesExecuted,
        obsidian: {
          status: finalState.obsidianStatus,
          matchedNotes: finalState.obsidianNotes,
        },
        vyndi: {
          status: finalState.vyndiStatus,
          actionType: finalState.vyndiActionType,
          data: finalState.vyndiData,
        },
        reasoning: {
          mode: finalState.reasoningMode,
          summary: finalState.reasoningSummary,
        },
        draft: finalState.draftResult,
        actionAuthorized: false,
        productionWriteAuthorized: false,
      };
    },
    matrix: getWorkforceBridgeMatrix,
  });
}
