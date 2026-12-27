/**
 * VAOS V9 IT19 — Stage 2 Supervised Maker-Checker Draft Canary (Wave 2A)
 * Zero-cost (Rs 0), draft-only, strict Separation of Duties (SoD), R2-persisted
 * proposals & immutable audit receipts in VAOS_ARTIFACTS.
 *
 * Permanent hard locks: NO bank transfers, NO statutory DSC filings,
 * NO V28 CAD mutation, NO ISO 4210 release, NO autonomous RSI apply.
 */
import {
  VYNDI_BRIDGE_ROUTE_STATE,
  getVyndiBridgeReadiness,
  getVyndiBridgeRoute,
} from '../../packages/contracts/vyndi-write-bridge.mjs';
import {
  VYNDI_OPERATIONAL_WRITE_ACTION,
  VYNDI_OPERATIONAL_WRITE_PROFILE,
} from './vyndi-operational-write-client.mjs';

export const STAGE2_R2_PREFIX = 'stage2/maker-checker/';
export const STAGE2_STATE_KEY = `${STAGE2_R2_PREFIX}state.json`;
export const STAGE2_RECEIPTS_PREFIX = `${STAGE2_R2_PREFIX}receipts/`;

export const STAGE2_HARD_LOCKS = Object.freeze([
  'BANK_TRANSFERS',
  'STATUTORY_DSC_FILINGS',
  'V28_CAD_MUTATION',
  'ISO_4210_RELEASE',
  'AUTONOMOUS_RSI_APPLY',
]);

export const STAGE2_WAVES = Object.freeze([
  Object.freeze({
    wave: '2A',
    name: 'Canary Baseline (People Master Draft)',
    actions: Object.freeze(['PEOPLE.CHANGE_EMPLOYEE_MASTER']),
    state: 'WRITE_READY',
    canaryReady: true,
    guardrail: 'Draft-only, optimistic revision check, strict maker-checker SoD, immutable R2 receipt.',
  }),
  Object.freeze({
    wave: '2B',
    name: 'Low-Risk Operational Drafts',
    actions: Object.freeze(['PROCUREMENT.CREATE_PO', 'MAINTENANCE.OPEN_WORK_ORDER']),
    state: 'WRITE_PREPARED',
    canaryReady: false,
    guardrail: 'Draft/pending approval only; zero supplier commitment; return-to-service stays human-signed.',
  }),
  Object.freeze({
    wave: '2C',
    name: 'Commercial, Finance Prep & ECO Drafts',
    actions: Object.freeze([
      'COMMERCIAL.COMMIT_ORDER',
      'FINANCE.PREPARE_PAYMENT',
      'PEOPLE.PREPARE_PAYROLL',
      'ENGINEERING.CONFIGURATION_CHANGE',
    ]),
    state: 'WRITE_PREPARED',
    canaryReady: false,
    guardrail: 'Zero cash/bank/GL posting; V28 CAD (52 closed solids) remains read-only.',
  }),
]);

const VALID_ENGAGEMENTS = new Set(['employee', 'contractor', 'consultant', 'planned_role']);
const UNSAFE_TEXT_RE = /<\s*script\b|javascript:|onerror\s*=|onload\s*=/i;

function makeError(status, code, message) {
  const err = new Error(message || code);
  err.status = status;
  err.code = code;
  return err;
}

function assertSafeText(value, fieldName, maxLen = 2000) {
  const str = typeof value === 'string' ? value.trim() : '';
  if (str.length > maxLen) {
    throw makeError(422, 'STAGE2_CONTENT_UNSAFE', `${fieldName} exceeds max length ${maxLen}`);
  }
  if (UNSAFE_TEXT_RE.test(str)) {
    throw makeError(422, 'STAGE2_CONTENT_UNSAFE', `${fieldName} contains disallowed markup or script content`);
  }
  return str;
}

function bytesToHex(buffer) {
  return Array.from(new Uint8Array(buffer), (v) => v.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(text) {
  return bytesToHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

function defaultState() {
  return {
    version: 'V9_IT19_STAGE2_WAVE2A',
    proposals: [],
    receiptIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export async function loadStage2State(env) {
  const bucket = env?.VAOS_ARTIFACTS;
  if (!bucket || typeof bucket.get !== 'function') {
    return { state: defaultState(), backend: 'IN_MEMORY_NO_R2' };
  }
  const obj = await bucket.get(STAGE2_STATE_KEY);
  if (!obj) {
    return { state: defaultState(), backend: 'R2_VAOS_ARTIFACTS' };
  }
  const parsed = await obj.json().catch(() => null);
  if (!parsed || typeof parsed !== 'object') {
    return { state: defaultState(), backend: 'R2_VAOS_ARTIFACTS' };
  }
  return {
    state: {
      version: 'V9_IT19_STAGE2_WAVE2A',
      proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [],
      receiptIds: Array.isArray(parsed.receiptIds) ? parsed.receiptIds : [],
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    },
    backend: 'R2_VAOS_ARTIFACTS',
  };
}

async function saveStage2State(env, state) {
  const bucket = env?.VAOS_ARTIFACTS;
  if (!bucket || typeof bucket.put !== 'function') {
    return 'IN_MEMORY_NO_R2';
  }
  state.updatedAt = new Date().toISOString();
  await bucket.put(STAGE2_STATE_KEY, JSON.stringify(state, null, 2), {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
  });
  return 'R2_VAOS_ARTIFACTS';
}

async function writeImmutableReceipt(env, receipt) {
  const key = `${STAGE2_RECEIPTS_PREFIX}${receipt.receiptId}.json`;
  const bucket = env?.VAOS_ARTIFACTS;
  if (bucket && typeof bucket.put === 'function') {
    await bucket.put(key, JSON.stringify(receipt, null, 2), {
      httpMetadata: { contentType: 'application/json; charset=utf-8' },
    });
  }
  return key;
}

export async function getStage2CanaryStatus(env) {
  const readiness = getVyndiBridgeReadiness();
  const { state, backend } = await loadStage2State(env);
  const receipts = [];
  const bucket = env?.VAOS_ARTIFACTS;
  if (bucket && typeof bucket.get === 'function') {
    for (const rid of state.receiptIds.slice(-25)) {
      const obj = await bucket.get(`${STAGE2_RECEIPTS_PREFIX}${rid}.json`);
      if (obj) {
        const parsed = await obj.json().catch(() => null);
        if (parsed) receipts.push(parsed);
      }
    }
  }
  return {
    runtimeVersion: 'V9_IT19_STAGE2_WAVE2A_CANARY',
    backend,
    vyndiBindingPresent: Boolean(env?.VYNDI && typeof env.VYNDI.fetch === 'function'),
    bridgeReadiness: readiness,
    waves: STAGE2_WAVES,
    hardLocks: STAGE2_HARD_LOCKS,
    proposals: state.proposals,
    receipts,
    updatedAt: state.updatedAt,
  };
}

export async function proposeStage2Draft(env, body, { requestedBy } = {}) {
  const actionType = assertSafeText(body?.actionType || VYNDI_OPERATIONAL_WRITE_ACTION, 'actionType', 120);
  if (STAGE2_HARD_LOCKS.includes(actionType)) {
    throw makeError(403, 'STAGE2_HARD_LOCKED', `${actionType} is permanently locked against autonomous execution.`);
  }

  const route = getVyndiBridgeRoute(actionType);
  if (!route) {
    throw makeError(400, 'STAGE2_ACTION_UNKNOWN', `Unknown VYNDI bridge action: ${actionType}`);
  }
  if (route.state !== VYNDI_BRIDGE_ROUTE_STATE.WRITE_READY || !route.executionEnabled) {
    throw makeError(
      403,
      'STAGE2_ACTION_NOT_COMMISSIONED',
      `${actionType} is in state ${route.state}; only Wave 2A WRITE_READY actions are enabled.`,
    );
  }
  if (actionType !== VYNDI_OPERATIONAL_WRITE_ACTION) {
    throw makeError(403, 'STAGE2_ACTION_NOT_COMMISSIONED', `Only ${VYNDI_OPERATIONAL_WRITE_ACTION} is enabled in Wave 2A.`);
  }

  const maker = assertSafeText(requestedBy || body?.requestedBy, 'requestedBy', 200);
  if (!maker) {
    throw makeError(400, 'STAGE2_REQUESTER_REQUIRED', 'Maker identity (requestedBy) is required.');
  }

  const expectedRevision = Number(body?.expectedRevision);
  if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
    throw makeError(400, 'STAGE2_EXPECTED_REVISION_REQUIRED', 'expectedRevision must be a positive integer.');
  }

  const targetId = assertSafeText(body?.id || body?.targetId, 'id', 160);
  const displayName = assertSafeText(body?.displayName, 'displayName', 200);
  const functionName = assertSafeText(body?.functionName, 'functionName', 160);
  const roleTitle = assertSafeText(body?.roleTitle, 'roleTitle', 160);
  const engagementType = assertSafeText(body?.engagementType || 'planned_role', 'engagementType', 60);
  if (!targetId || !displayName || !functionName || !roleTitle) {
    throw makeError(400, 'STAGE2_DRAFT_FIELDS_REQUIRED', 'id, displayName, functionName, and roleTitle are required.');
  }
  if (!VALID_ENGAGEMENTS.has(engagementType)) {
    throw makeError(400, 'STAGE2_ENGAGEMENT_INVALID', `Invalid engagementType: ${engagementType}`);
  }
  const notes = assertSafeText(body?.notes || '', 'notes', 2000);
  const testMarker = body?.testMarker ? assertSafeText(body.testMarker, 'testMarker', 120) : null;

  const payload = {
    operationalWrite: true,
    operationalWriteProfile: VYNDI_OPERATIONAL_WRITE_PROFILE,
    id: targetId,
    expectedRevision,
    displayName,
    functionName,
    roleTitle,
    engagementType,
    startMonth: body?.startMonth ?? null,
    endMonth: body?.endMonth ?? null,
    notes,
  };
  const payloadDigest = await sha256Hex(JSON.stringify(payload));
  const draftId = `s2-2a-${crypto.randomUUID().slice(0, 12)}`;
  const idempotencyKey = assertSafeText(body?.idempotencyKey || `idem-${draftId}`, 'idempotencyKey', 160);

  const proposal = {
    draftId,
    wave: '2A',
    actionType,
    operationalWriteProfile: VYNDI_OPERATIONAL_WRITE_PROFILE,
    idempotencyKey,
    status: 'PENDING_CHECKER_APPROVAL',
    requestedBy: maker,
    approvedBy: null,
    payload,
    payloadDigest,
    testMarker,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    receiptId: null,
    outcome: null,
  };

  const { state } = await loadStage2State(env);
  state.proposals.push(proposal);
  const backend = await saveStage2State(env, state);
  return { proposal, backend };
}

export async function approveStage2Draft(env, body, { approvedBy, operationalWriteClient } = {}) {
  const draftId = assertSafeText(body?.draftId, 'draftId', 120);
  const checker = assertSafeText(approvedBy || body?.approvedBy, 'approvedBy', 200);
  if (!draftId || !checker) {
    throw makeError(400, 'STAGE2_APPROVAL_INPUT_REQUIRED', 'draftId and approvedBy are required.');
  }

  const { state } = await loadStage2State(env);
  const proposal = state.proposals.find((p) => p.draftId === draftId);
  if (!proposal) {
    throw makeError(404, 'STAGE2_DRAFT_NOT_FOUND', `Draft not found: ${draftId}`);
  }
  if (proposal.status !== 'PENDING_CHECKER_APPROVAL') {
    throw makeError(
      409,
      'STAGE2_DRAFT_REVISION_CONFLICT',
      `Draft ${draftId} is already in state ${proposal.status} and cannot be re-approved.`,
    );
  }
  if (proposal.requestedBy.trim().toLowerCase() === checker.trim().toLowerCase()) {
    throw makeError(
      403,
      'STAGE2_SOD_VIOLATION',
      'Separation of Duties violation: maker and checker must be different identities.',
    );
  }

  const liveExecute = body?.liveExecute === true;
  const approvalId = `appr-${crypto.randomUUID().slice(0, 12)}`;
  const receiptId = `rcpt-${crypto.randomUUID().slice(0, 12)}`;
  const nowIso = new Date().toISOString();

  let executionResult;
  if (liveExecute) {
    if (!operationalWriteClient || typeof operationalWriteClient.execute !== 'function') {
      throw makeError(503, 'STAGE2_VYNDI_WRITE_UNAVAILABLE', 'Signed VYNDI operational write client is not bound.');
    }
    try {
      executionResult = await operationalWriteClient.execute({
        id: `job-${proposal.draftId}`,
        intentId: `intent-${proposal.draftId}`,
        actionType: proposal.actionType,
        payload: {
          ...proposal.payload,
          _vaosControl: {
            idempotencyKey: proposal.idempotencyKey,
            approvalId,
            requestedBy: proposal.requestedBy,
            approvedBy: checker,
          },
        },
      });
      proposal.status = 'EXECUTED_DRAFT_ONLY';
      proposal.outcome = executionResult.outcome || 'EXECUTED';
    } catch (err) {
      proposal.status = 'EXECUTION_UNKNOWN_HOLD';
      proposal.outcome = err?.code || 'VYNDI_OPERATIONAL_WRITE_FAILED';
      proposal.approvedBy = checker;
      proposal.receiptId = receiptId;
      proposal.updatedAt = nowIso;

      const holdReceipt = {
        receiptId,
        draftId: proposal.draftId,
        approvalId,
        mode: 'LIVE_SIGNED_WRITE_HOLD',
        actionType: proposal.actionType,
        requestedBy: proposal.requestedBy,
        approvedBy: checker,
        payloadDigest: proposal.payloadDigest,
        outcome: proposal.outcome,
        errorMessage: err?.message || 'Write failed without auto-retry.',
        retryable: false,
        testMarker: proposal.testMarker,
        recordedAt: nowIso,
      };
      await writeImmutableReceipt(env, holdReceipt);
      state.receiptIds.push(receiptId);
      await saveStage2State(env, state);
      throw makeError(502, 'STAGE2_WRITE_HOLD_NO_RETRY', holdReceipt.errorMessage);
    }
  } else {
    executionResult = {
      mode: 'QUALIFICATION_RECEIPT_ONLY',
      outcome: 'DRAFT_APPROVED_SIMULATED',
      finalState: 'draft',
      initialRevision: proposal.payload.expectedRevision,
      finalRevision: proposal.payload.expectedRevision + 1,
      autoAppliedToProduction: false,
    };
    proposal.status = 'APPROVED_RECEIPT_ONLY';
    proposal.outcome = executionResult.outcome;
  }

  proposal.approvedBy = checker;
  proposal.receiptId = receiptId;
  proposal.updatedAt = nowIso;

  const receipt = {
    receiptId,
    draftId: proposal.draftId,
    approvalId,
    wave: proposal.wave,
    mode: liveExecute ? 'LIVE_SIGNED_WRITE' : 'QUALIFICATION_RECEIPT_ONLY',
    actionType: proposal.actionType,
    operationalWriteProfile: proposal.operationalWriteProfile,
    requestedBy: proposal.requestedBy,
    approvedBy: checker,
    payloadDigest: proposal.payloadDigest,
    outcome: proposal.outcome,
    finalState: 'draft',
    executionResult,
    autoAppliedToProduction: false,
    testMarker: proposal.testMarker,
    recordedAt: nowIso,
  };
  await writeImmutableReceipt(env, receipt);
  state.receiptIds.push(receiptId);
  const backend = await saveStage2State(env, state);
  return { proposal, receipt, backend };
}

export async function rejectStage2Draft(env, body, { rejectedBy } = {}) {
  const draftId = assertSafeText(body?.draftId, 'draftId', 120);
  const reason = assertSafeText(body?.reason || 'Rejected by checker', 'reason', 500);
  const { state } = await loadStage2State(env);
  const proposal = state.proposals.find((p) => p.draftId === draftId);
  if (!proposal) throw makeError(404, 'STAGE2_DRAFT_NOT_FOUND', `Draft not found: ${draftId}`);
  if (proposal.status !== 'PENDING_CHECKER_APPROVAL') {
    throw makeError(409, 'STAGE2_DRAFT_REVISION_CONFLICT', `Draft ${draftId} is already in state ${proposal.status}.`);
  }
  proposal.status = 'REJECTED';
  proposal.outcome = reason;
  proposal.approvedBy = assertSafeText(rejectedBy || '', 'rejectedBy', 200) || null;
  proposal.updatedAt = new Date().toISOString();
  const backend = await saveStage2State(env, state);
  return { proposal, backend };
}

export async function cleanupStage2TestRecords(env, testMarker) {
  const marker = assertSafeText(testMarker, 'testMarker', 120);
  if (!marker) throw makeError(400, 'STAGE2_MARKER_REQUIRED', 'testMarker is required for safe cleanup.');
  const { state } = await loadStage2State(env);
  const beforeProposals = state.proposals.length;
  const removedProposals = state.proposals.filter((p) => p.testMarker === marker);
  const removedReceiptIds = new Set(removedProposals.map((p) => p.receiptId).filter(Boolean));
  state.proposals = state.proposals.filter((p) => p.testMarker !== marker);
  state.receiptIds = state.receiptIds.filter((id) => !removedReceiptIds.has(id));

  const bucket = env?.VAOS_ARTIFACTS;
  if (bucket && typeof bucket.delete === 'function') {
    for (const rid of removedReceiptIds) {
      await bucket.delete(`${STAGE2_RECEIPTS_PREFIX}${rid}.json`).catch(() => {});
    }
  }
  const backend = await saveStage2State(env, state);
  return {
    marker,
    deletedProposals: beforeProposals - state.proposals.length,
    deletedReceipts: removedReceiptIds.size,
    backend,
  };
}
