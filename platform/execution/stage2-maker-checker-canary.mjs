/**
 * VAOS V9 IT19 — Stage 2 Supervised Maker-Checker Draft Canary (Wave 2A + Wave 2B)
 * Zero-cost (Rs 0), draft-only, strict Separation of Duties (SoD), R2-persisted
 * proposals & immutable audit receipts in VAOS_ARTIFACTS.
 *
 * Wave 2A: PEOPLE.CHANGE_EMPLOYEE_MASTER (WRITE_READY — liveExecute supported)
 * Wave 2B: PROCUREMENT.CREATE_PO + MAINTENANCE.OPEN_WORK_ORDER (draft-only maker-checker;
 *          matches exact VYNDI OS Zod validators; liveExecute fail-closed 403 until
 *          VYNDI OS commissions write-execute for these actions).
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

export const STAGE2_WAVE2B_ACTIONS = Object.freeze([
  'PROCUREMENT.CREATE_PO',
  'MAINTENANCE.OPEN_WORK_ORDER',
]);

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
    liveWriteCommissioned: true,
    guardrail: 'Draft-only, optimistic revision check, strict maker-checker SoD, immutable R2 receipt.',
  }),
  Object.freeze({
    wave: '2B',
    name: 'Low-Risk Operational Drafts',
    actions: STAGE2_WAVE2B_ACTIONS,
    state: 'DRAFT_QUEUE_READY',
    canaryReady: true,
    liveWriteCommissioned: false,
    guardrail: 'Exact VYNDI OS validator draft queue + SoD receipt; zero supplier commitment; return-to-service stays human-signed.',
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
    liveWriteCommissioned: false,
    guardrail: 'Zero cash/bank/GL posting; V28 CAD (52 closed solids) remains read-only.',
  }),
]);

const VALID_ENGAGEMENTS = new Set(['employee', 'contractor', 'consultant', 'planned_role']);
const VALID_MWO_TYPES = new Set(['preventive', 'corrective', 'inspection', 'calibration']);
const VALID_MWO_PRIORITIES = new Set(['low', 'normal', 'high', 'critical']);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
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
    version: 'V9_IT19_STAGE2_WAVE2AB',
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
      version: 'V9_IT19_STAGE2_WAVE2AB',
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
    runtimeVersion: 'V9_IT19_STAGE2_WAVE2AB_CANARY',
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

function buildWave2APayload(body) {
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
  return {
    wave: '2A',
    profile: VYNDI_OPERATIONAL_WRITE_PROFILE,
    payload: {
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
    },
  };
}

function buildProcurementPoDraftPayload(body) {
  // Matches C:\Users\shyam\vyndios\src\lib\purchase-draft-authority.ts
  const id = assertSafeText(body?.id, 'id', 120);
  const supplierId = assertSafeText(body?.supplierId, 'supplierId', 120).toUpperCase();
  const unitPriceInr = Number(body?.unitPriceInr);
  const expectedReceiptOn = assertSafeText(body?.expectedReceiptOn, 'expectedReceiptOn', 20);
  const paymentTermsDays = Number(body?.paymentTermsDays);
  const sourceReference = assertSafeText(body?.sourceReference, 'sourceReference', 500);
  const notes = assertSafeText(body?.notes || '', 'notes', 1000);

  if (!id || !supplierId || !sourceReference) {
    throw makeError(400, 'STAGE2_PO_FIELDS_REQUIRED', 'id, supplierId, and sourceReference are required.');
  }
  if (!Number.isFinite(unitPriceInr) || unitPriceInr <= 0 || unitPriceInr > 1_000_000_000_000) {
    throw makeError(400, 'STAGE2_PO_PRICE_INVALID', 'unitPriceInr must be a positive finite number.');
  }
  if (!ISO_DATE_RE.test(expectedReceiptOn)) {
    throw makeError(400, 'STAGE2_PO_DATE_INVALID', 'expectedReceiptOn must be YYYY-MM-DD.');
  }
  if (!Number.isInteger(paymentTermsDays) || paymentTermsDays < 0 || paymentTermsDays > 365) {
    throw makeError(400, 'STAGE2_PO_TERMS_INVALID', 'paymentTermsDays must be an integer between 0 and 365.');
  }
  return {
    wave: '2B',
    profile: 'PROCUREMENT_DRAFT_PO_V1',
    payload: {
      draftOnly: true,
      autoCommittedToSupplier: false,
      id,
      supplierId,
      unitPriceInr,
      expectedReceiptOn,
      paymentTermsDays,
      sourceReference,
      notes,
    },
  };
}

function buildMaintenanceWorkOrderPayload(body) {
  // Matches C:\Users\shyam\vyndios\src\lib\asset-maintenance-authority.ts
  const equipmentId = assertSafeText(body?.equipmentId, 'equipmentId', 160);
  const planId = body?.planId ? assertSafeText(body.planId, 'planId', 160) : null;
  const type = assertSafeText(body?.type, 'type', 40);
  const priority = assertSafeText(body?.priority || 'normal', 'priority', 40);
  const title = assertSafeText(body?.title, 'title', 300);
  const description = assertSafeText(body?.description || '', 'description', 2000);
  const failureCode = body?.failureCode ? assertSafeText(body.failureCode, 'failureCode', 120) : null;
  const failureMode = body?.failureMode ? assertSafeText(body.failureMode, 'failureMode', 500) : null;
  const scheduledFor = body?.scheduledFor ? assertSafeText(body.scheduledFor, 'scheduledFor', 60) : null;
  const sourceReference = assertSafeText(body?.sourceReference, 'sourceReference', 800);

  if (!equipmentId || !title || !sourceReference) {
    throw makeError(400, 'STAGE2_MWO_FIELDS_REQUIRED', 'equipmentId, title, and sourceReference are required.');
  }
  if (!VALID_MWO_TYPES.has(type)) {
    throw makeError(400, 'STAGE2_MWO_TYPE_INVALID', `Invalid maintenance work order type: ${type}`);
  }
  if (!VALID_MWO_PRIORITIES.has(priority)) {
    throw makeError(400, 'STAGE2_MWO_PRIORITY_INVALID', `Invalid priority: ${priority}`);
  }
  if (type === 'corrective' && !failureMode) {
    throw makeError(400, 'STAGE2_MWO_FAILURE_MODE_REQUIRED', 'Corrective maintenance requires a recorded failureMode.');
  }
  return {
    wave: '2B',
    profile: 'MAINTENANCE_WORK_ORDER_DRAFT_V1',
    payload: {
      draftOnly: true,
      returnToServiceHumanSigned: true,
      equipmentId,
      planId,
      type,
      priority,
      title,
      description,
      failureCode,
      failureMode,
      scheduledFor,
      sourceReference,
    },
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

  const isWave2A = actionType === VYNDI_OPERATIONAL_WRITE_ACTION
    && route.state === VYNDI_BRIDGE_ROUTE_STATE.WRITE_READY
    && route.executionEnabled;
  const isWave2B = STAGE2_WAVE2B_ACTIONS.includes(actionType);

  if (!isWave2A && !isWave2B) {
    throw makeError(
      403,
      'STAGE2_ACTION_NOT_COMMISSIONED',
      `${actionType} is in state ${route.state}; only Wave 2A and Wave 2B draft actions are enabled.`,
    );
  }

  const maker = assertSafeText(requestedBy || body?.requestedBy, 'requestedBy', 200);
  if (!maker) {
    throw makeError(400, 'STAGE2_REQUESTER_REQUIRED', 'Maker identity (requestedBy) is required.');
  }

  let built;
  if (actionType === VYNDI_OPERATIONAL_WRITE_ACTION) {
    built = buildWave2APayload(body);
  } else if (actionType === 'PROCUREMENT.CREATE_PO') {
    built = buildProcurementPoDraftPayload(body);
  } else {
    built = buildMaintenanceWorkOrderPayload(body);
  }

  const testMarker = body?.testMarker ? assertSafeText(body.testMarker, 'testMarker', 120) : null;
  const payloadDigest = await sha256Hex(JSON.stringify(built.payload));
  const prefix = built.wave === '2A' ? 's2-2a' : 's2-2b';
  const draftId = `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
  const idempotencyKey = assertSafeText(body?.idempotencyKey || `idem-${draftId}`, 'idempotencyKey', 160);

  const proposal = {
    draftId,
    wave: built.wave,
    actionType,
    operationalWriteProfile: built.profile,
    idempotencyKey,
    status: 'PENDING_CHECKER_APPROVAL',
    requestedBy: maker,
    approvedBy: null,
    payload: built.payload,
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
  if (liveExecute && proposal.wave !== '2A') {
    throw makeError(
      403,
      'STAGE2_LIVE_WRITE_NOT_COMMISSIONED',
      `Wave ${proposal.wave} action ${proposal.actionType} is draft-queue only; live execution requires VYNDI OS write-execute commissioning.`,
    );
  }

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
        wave: proposal.wave,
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
      autoAppliedToProduction: false,
      ...(proposal.wave === '2A'
        ? {
            initialRevision: proposal.payload.expectedRevision,
            finalRevision: proposal.payload.expectedRevision + 1,
          }
        : {
            autoCommittedToSupplier: false,
            returnToServiceHumanSigned: true,
          }),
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
