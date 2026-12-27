import { VYNDI_BRIDGE_ROUTES, getVyndiBridgeRoute } from '../../packages/contracts/vyndi-write-bridge.mjs';

/**
 * Single thin governed dispatch adapter connecting all 16 VAOS digital employees
 * to VYNDI OS read routes (via signed bridge) and maker-checker draft proposals
 * (via /api/stage2-maker-checker). Never bypasses human-only approval locks.
 */

export const HUMAN_LOCKED_ACTIONS = Object.freeze(new Set([
  'BANK.EXECUTE_TRANSFER',
  'STATUTORY.DSC_FILING',
  'CAD.MUTATE_V28',
  'QUALITY.ISO4210_RELEASE_SIGNOFF',
  'RSI.AUTONOMOUS_PRODUCTION_APPLY',
  'MAINTENANCE.RETURN_TO_SERVICE',
  'ENGINEERING.RELEASE_CONFIGURATION',
]));

export const AGENT_IDS = Object.freeze([
  'security',
  'orchestrator',
  'project',
  'vibpe',
  'qa',
  'risk',
  'knowledge',
  'release',
  'commercial',
  'procurement',
  'inventory',
  'production',
  'maintenance',
  'finance',
  'people',
  'engineering-configuration',
]);

// Secondary cross-domain read mappings for agents whose ID doesn't directly own a route in VYNDI OS.
const FALLBACK_READ_ROUTES = Object.freeze({
  security: ['GOVERNANCE.OBSERVE_MD_IDENTITY', 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI'],
  vibpe: ['COPILOT.QUERY_VIBPE', 'KNOWLEDGE.OBSERVE_VEDM_GRAPH', 'ENGINEERING.OBSERVE_CONFIGURATION'],
  qa: ['PRODUCTION.OBSERVE_WIP', 'MAINTENANCE.OBSERVE_ASSET'],
  risk: ['ORCHESTRATOR.OBSERVE_ENTERPRISE_BI', 'FINANCE.OBSERVE_STATEMENTS'],
  release: ['ENGINEERING.OBSERVE_CONFIGURATION', 'PRODUCTION.OBSERVE_WIP'],
});

export function listAgentReadRoutes(employeeId) {
  if (!AGENT_IDS.includes(employeeId)) {
    throw new Error(`UNKNOWN_AGENT_ID:${employeeId}`);
  }
  const direct = VYNDI_BRIDGE_ROUTES
    .filter((r) => r.employeeId === employeeId && r.effectClass === 'read' && r.executionEnabled === true)
    .map((r) => r.actionType);
  if (direct.length > 0) return Object.freeze(direct);
  const fallback = (FALLBACK_READ_ROUTES[employeeId] || [])
    .filter((actionType) => {
      const route = getVyndiBridgeRoute(actionType);
      return route && route.effectClass === 'read' && route.executionEnabled === true;
    });
  return Object.freeze(fallback);
}

export function listAgentDraftWriteRoutes(employeeId) {
  if (!AGENT_IDS.includes(employeeId)) {
    throw new Error(`UNKNOWN_AGENT_ID:${employeeId}`);
  }
  return Object.freeze(
    VYNDI_BRIDGE_ROUTES
      .filter((r) => r.employeeId === employeeId && r.effectClass === 'mutation')
      .map((r) => ({
        actionType: r.actionType,
        state: r.state,
        executionEnabled: r.executionEnabled,
        approvalRequired: true,
        humanLocked: HUMAN_LOCKED_ACTIONS.has(r.actionType),
      })),
  );
}

export function getWorkforceBridgeMatrix() {
  return Object.freeze(
    AGENT_IDS.map((employeeId) => ({
      employeeId,
      readRoutes: listAgentReadRoutes(employeeId),
      draftWriteRoutes: listAgentDraftWriteRoutes(employeeId),
    })),
  );
}

export function createAgentVyndiDispatchAdapter({ reader, submitDraft } = {}) {
  if (!reader || typeof reader.execute !== 'function') {
    throw new Error('AGENT_ADAPTER_READER_REQUIRED');
  }
  return Object.freeze({
    async read({ employeeId, actionType, payload = {}, id, intentId }) {
      const allowed = listAgentReadRoutes(employeeId);
      if (!allowed.includes(actionType)) {
        throw new Error(`AGENT_READ_NOT_AUTHORIZED:${employeeId}:${actionType}`);
      }
      const route = getVyndiBridgeRoute(actionType);
      return reader.execute({
        actionType,
        id: id || `agent-read:${employeeId}:${Date.now()}`,
        intentId: intentId || `agent-intent:${employeeId}:${Date.now()}`,
        payload,
        _routeAuthority: route.authority,
      });
    },
    async proposeDraft({ employeeId, actionType, payload = {}, rationale = '' }) {
      if (!AGENT_IDS.includes(employeeId)) {
        throw new Error(`UNKNOWN_AGENT_ID:${employeeId}`);
      }
      if (HUMAN_LOCKED_ACTIONS.has(actionType)) {
        return {
          status: 'LOCKED',
          code: 'HUMAN_ONLY_APPROVAL_REQUIRED',
          actionType,
          employeeId,
          dispatched: false,
        };
      }
      const route = getVyndiBridgeRoute(actionType);
      if (!route || route.effectClass !== 'mutation') {
        throw new Error(`AGENT_DRAFT_ROUTE_INVALID:${actionType}`);
      }
      if (route.employeeId !== employeeId) {
        throw new Error(`AGENT_DRAFT_OWNER_MISMATCH:${employeeId}:${actionType}`);
      }
      const proposal = {
        proposedBy: employeeId,
        actionType,
        bridgeState: route.state,
        liveExecute: false,
        makerCheckerRequired: true,
        rationale: String(rationale || '').slice(0, 500),
        payload,
      };
      if (typeof submitDraft === 'function') {
        return submitDraft(proposal);
      }
      return {
        status: 'QUEUED_LOCAL_PROPOSAL',
        dispatched: false,
        proposal,
      };
    },
  });
}
