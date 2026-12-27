import test from 'node:test';
import assert from 'node:assert/strict';
import { createStage2MakerCheckerHandler } from './stage2-maker-checker.mjs';

const TEST_ORIGIN = 'http://localhost:8787';
const TEST_URL = `${TEST_ORIGIN}/api/stage2-maker-checker`;

function createMemoryR2() {
  const map = new Map();
  return {
    async get(key) {
      if (!map.has(key)) return null;
      const value = map.get(key);
      return { async json() { return JSON.parse(value); } };
    },
    async put(key, value) {
      map.set(key, String(value));
    },
    async delete(key) {
      map.delete(key);
    },
  };
}

function makeReq({ method = 'GET', url = TEST_URL, origin, cookie = 'vaos_session=ok', body, env } = {}) {
  return {
    method,
    url,
    headers: {
      cookie,
      ...(origin !== undefined ? { origin } : method === 'POST' ? { origin: TEST_ORIGIN } : {}),
    },
    body,
    env,
  };
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    payload: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(p) { this.payload = p; return this; },
  };
}

const FOUNDER = { email: 'shyamsundhar1982@gmail.com', role: 'founder' };

test('IT19 Stage 2 enforces Founder RBAC and same-origin CSRF', async () => {
  const r2 = createMemoryR2();
  const handler = createStage2MakerCheckerHandler({ sessionVerifier: () => null });
  const r401 = makeRes();
  await handler(makeReq({ env: { VAOS_ARTIFACTS: r2 } }), r401);
  assert.equal(r401.statusCode, 401);

  const nonFounder = createStage2MakerCheckerHandler({ sessionVerifier: () => ({ email: 'other@example.com' }) });
  const r403 = makeRes();
  await nonFounder(makeReq({ env: { VAOS_ARTIFACTS: r2 } }), r403);
  assert.equal(r403.statusCode, 403);

  const founder = createStage2MakerCheckerHandler({ sessionVerifier: () => FOUNDER });
  const csrf = makeRes();
  await founder(makeReq({ method: 'POST', origin: 'http://other.local', body: { action: 'propose_draft' }, env: { VAOS_ARTIFACTS: r2 } }), csrf);
  assert.equal(csrf.statusCode, 403);
  assert.equal(csrf.payload.error.code, 'CSRF_ORIGIN_MISMATCH');
});

test('IT19 Wave 2A blocks uncommissioned WRITE_PREPARED actions (403) and unsafe content (422)', async () => {
  const r2 = createMemoryR2();
  const handler = createStage2MakerCheckerHandler({ sessionVerifier: () => FOUNDER });

  const uncomm = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: { action: 'propose_draft', actionType: 'ENGINEERING.RELEASE_CONFIGURATION' },
  }), uncomm);
  assert.equal(uncomm.statusCode, 403);
  assert.equal(uncomm.payload.error.code, 'STAGE2_ACTION_NOT_COMMISSIONED');

  const locked = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: { action: 'propose_draft', actionType: 'BANK_TRANSFERS' },
  }), locked);
  assert.equal(locked.statusCode, 403);
  assert.equal(locked.payload.error.code, 'STAGE2_HARD_LOCKED');

  const unsafe = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'PEOPLE.CHANGE_EMPLOYEE_MASTER',
      id: 'emp-canary-1',
      expectedRevision: 1,
      displayName: '<script>alert(1)</script>',
      functionName: 'Engineering',
      roleTitle: 'Lead',
    },
  }), unsafe);
  assert.equal(unsafe.statusCode, 422);
  assert.equal(unsafe.payload.error.code, 'STAGE2_CONTENT_UNSAFE');
});

test('IT19 Wave 2A enforces SoD, persists immutable R2 receipt, blocks stale re-approve (409), and cleans up markers', async () => {
  const r2 = createMemoryR2();
  const handler = createStage2MakerCheckerHandler({ sessionVerifier: () => FOUNDER });

  const prop = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'PEOPLE.CHANGE_EMPLOYEE_MASTER',
      id: 'role-canary-it19',
      expectedRevision: 2,
      displayName: 'Canary Composite Engineer',
      functionName: 'Manufacturing',
      roleTitle: 'Composite Layup Lead',
      engagementType: 'planned_role',
      requestedBy: 'maker.lead@vayushastr.in',
      testMarker: 'it19-unit-marker',
    },
  }), prop);
  assert.equal(prop.statusCode, 201);
  const draftId = prop.payload.data.proposal.draftId;
  assert.equal(prop.payload.data.proposal.status, 'PENDING_CHECKER_APPROVAL');

  const sod = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: { action: 'approve_draft', draftId, approvedBy: 'maker.lead@vayushastr.in' },
  }), sod);
  assert.equal(sod.statusCode, 403);
  assert.equal(sod.payload.error.code, 'STAGE2_SOD_VIOLATION');

  const appr = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: { action: 'approve_draft', draftId, approvedBy: 'shyamsundhar1982@gmail.com', liveExecute: false },
  }), appr);
  assert.equal(appr.statusCode, 200);
  assert.equal(appr.payload.data.proposal.status, 'APPROVED_RECEIPT_ONLY');
  assert.equal(appr.payload.data.receipt.autoAppliedToProduction, false);
  assert.equal(appr.payload.data.receipt.finalState, 'draft');

  const stale = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: { action: 'approve_draft', draftId, approvedBy: 'shyamsundhar1982@gmail.com' },
  }), stale);
  assert.equal(stale.statusCode, 409);
  assert.equal(stale.payload.error.code, 'STAGE2_DRAFT_REVISION_CONFLICT');

  const get = makeRes();
  await handler(makeReq({ method: 'GET', env: { VAOS_ARTIFACTS: r2 } }), get);
  assert.equal(get.statusCode, 200);
  assert.equal(get.payload.data.proposals.length, 1);
  assert.equal(get.payload.data.receipts.length, 1);

  const clean = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: { action: 'cleanup_test_records', testMarker: 'it19-unit-marker' },
  }), clean);
  assert.equal(clean.statusCode, 200);
  assert.equal(clean.payload.data.deletedProposals, 1);
  assert.equal(clean.payload.data.deletedReceipts, 1);
});

test('IT19 Wave 2A records non-retryable hold receipt on live write 5xx/unknown error', async () => {
  const r2 = createMemoryR2();
  const handler = createStage2MakerCheckerHandler({
    sessionVerifier: () => FOUNDER,
    operationalWriteClientFactory: () => ({
      async execute() {
        const err = new Error('VYNDI_OPERATIONAL_WRITE_FAILED:503:unavailable');
        err.code = 'VYNDI_OPERATIONAL_WRITE_FAILED';
        err.retryable = false;
        throw err;
      },
    }),
  });

  const prop = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      id: 'role-canary-503',
      expectedRevision: 1,
      displayName: 'Canary 503',
      functionName: 'Quality',
      roleTitle: 'QA Lead',
      requestedBy: 'maker@vayushastr.in',
      testMarker: 'it19-503',
    },
  }), prop);
  assert.equal(prop.statusCode, 201);

  const appr = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'approve_draft',
      draftId: prop.payload.data.proposal.draftId,
      approvedBy: 'shyamsundhar1982@gmail.com',
      liveExecute: true,
    },
  }), appr);
  assert.equal(appr.statusCode, 502);
  assert.equal(appr.payload.error.code, 'STAGE2_WRITE_HOLD_NO_RETRY');

  const get = makeRes();
  await handler(makeReq({ method: 'GET', env: { VAOS_ARTIFACTS: r2 } }), get);
  assert.equal(get.payload.data.proposals[0].status, 'EXECUTION_UNKNOWN_HOLD');
  assert.equal(get.payload.data.receipts[0].retryable, false);
});

test('IT19 Wave 2B validates PROCUREMENT.CREATE_PO and MAINTENANCE.OPEN_WORK_ORDER, blocks liveExecute (403) and enforces corrective failureMode', async () => {
  const r2 = createMemoryR2();
  const handler = createStage2MakerCheckerHandler({ sessionVerifier: () => FOUNDER });

  // PO draft proposal -> 201
  const poProp = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'PROCUREMENT.CREATE_PO',
      id: 'po-canary-2b',
      supplierId: 'sup-toray-01',
      unitPriceInr: 48500,
      expectedReceiptOn: '2027-01-15',
      paymentTermsDays: 30,
      sourceReference: 'SHORTAGE-RESIN-01',
      requestedBy: 'procurement.maker@vayushastr.in',
      testMarker: 'it19-2b',
    },
  }), poProp);
  assert.equal(poProp.statusCode, 201);
  assert.equal(poProp.payload.data.proposal.wave, '2B');
  assert.equal(poProp.payload.data.proposal.payload.supplierId, 'SUP-TORAY-01');
  assert.equal(poProp.payload.data.proposal.payload.autoCommittedToSupplier, false);

  // Wave 2B liveExecute must fail closed with 403
  const poLive = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'approve_draft',
      draftId: poProp.payload.data.proposal.draftId,
      approvedBy: 'shyamsundhar1982@gmail.com',
      liveExecute: true,
    },
  }), poLive);
  assert.equal(poLive.statusCode, 403);
  assert.equal(poLive.payload.error.code, 'STAGE2_LIVE_WRITE_NOT_COMMISSIONED');

  // Wave 2B receipt-only approval -> 200
  const poAppr = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'approve_draft',
      draftId: poProp.payload.data.proposal.draftId,
      approvedBy: 'shyamsundhar1982@gmail.com',
      liveExecute: false,
    },
  }), poAppr);
  assert.equal(poAppr.statusCode, 200);
  assert.equal(poAppr.payload.data.receipt.executionResult.autoCommittedToSupplier, false);

  // Corrective MWO without failureMode -> 400
  const mwoBad = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'MAINTENANCE.OPEN_WORK_ORDER',
      equipmentId: 'CURE-01',
      type: 'corrective',
      title: 'Autoclave vacuum leak',
      sourceReference: 'ASSET-ALERT-01',
      requestedBy: 'maint.maker@vayushastr.in',
    },
  }), mwoBad);
  assert.equal(mwoBad.statusCode, 400);
  assert.equal(mwoBad.payload.error.code, 'STAGE2_MWO_FAILURE_MODE_REQUIRED');

  // Corrective MWO with failureMode -> 201
  const mwoOk = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'MAINTENANCE.OPEN_WORK_ORDER',
      equipmentId: 'CURE-01',
      type: 'corrective',
      priority: 'high',
      title: 'Autoclave vacuum leak',
      failureMode: 'Seal degradation on port B',
      sourceReference: 'ASSET-ALERT-01',
      requestedBy: 'maint.maker@vayushastr.in',
      testMarker: 'it19-2b',
    },
  }), mwoOk);
  assert.equal(mwoOk.statusCode, 201);
  assert.equal(mwoOk.payload.data.proposal.payload.returnToServiceHumanSigned, true);

  // RETURN_TO_SERVICE remains locked -> 403
  const rts = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: { action: 'propose_draft', actionType: 'MAINTENANCE.RETURN_TO_SERVICE' },
  }), rts);
  assert.equal(rts.statusCode, 403);
  assert.equal(rts.payload.error.code, 'STAGE2_ACTION_NOT_COMMISSIONED');
});

test('IT19 Wave 2C validates Commercial SO, Finance Payment Prep, People Payroll Prep & ECO draft with zero cash/GL/CAD and locks liveExecute (403)', async () => {
  const r2 = createMemoryR2();
  const handler = createStage2MakerCheckerHandler({ sessionVerifier: () => FOUNDER });

  const soBad = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'COMMERCIAL.COMMIT_ORDER',
      id: 'so-bad',
      month: 2,
      product: 'carbon',
      units: 1,
      aspLakh: 2.5,
      channel: 'direct',
      status: 'confirmed',
      requestedBy: 'sales.maker@vayushastr.in',
    },
  }), soBad);
  assert.equal(soBad.statusCode, 400);
  assert.equal(soBad.payload.error.code, 'STAGE2_SO_COMMIT_FIELDS_REQUIRED');

  const payOk = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'FINANCE.PREPARE_PAYMENT',
      id: 'pay-prep-2c',
      idempotencyKey: 'idem-pay-2c-001',
      supplierInvoiceId: 'inv-toray-001',
      paymentPlanMonth: 1,
      proposedPaidOn: '2027-01-20',
      amountInr: 48500,
      sourceReference: 'PO-2B-001',
      requestedBy: 'fin.maker@vayushastr.in',
      testMarker: 'it19-2c',
    },
  }), payOk);
  assert.equal(payOk.statusCode, 201);
  assert.equal(payOk.payload.data.proposal.wave, '2C');
  assert.equal(payOk.payload.data.proposal.payload.zeroCashMovement, true);
  assert.equal(payOk.payload.data.proposal.payload.zeroGlJournal, true);

  const payLive = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'approve_draft',
      draftId: payOk.payload.data.proposal.draftId,
      approvedBy: 'shyamsundhar1982@gmail.com',
      liveExecute: true,
    },
  }), payLive);
  assert.equal(payLive.statusCode, 403);
  assert.equal(payLive.payload.error.code, 'STAGE2_LIVE_WRITE_NOT_COMMISSIONED');

  const payrollOk = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'PEOPLE.PREPARE_PAYROLL',
      personId: 'person-001',
      periodKey: '2027-01',
      readinessStatus: 'ready',
      sourceReference: 'ATTENDANCE-2027-01',
      evidenceReference: 'EVID-HR-001',
      requestedBy: 'hr.maker@vayushastr.in',
      testMarker: 'it19-2c',
    },
  }), payrollOk);
  assert.equal(payrollOk.statusCode, 201);
  assert.equal(payrollOk.payload.data.proposal.payload.zeroCashMovement, true);

  const ecoOk = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'propose_draft',
      actionType: 'ENGINEERING.CONFIGURATION_CHANGE',
      ecrId: 'ECR-001',
      targetBaselineId: 'BASE-R56-V28',
      changeClass: 'minor',
      implementationPlan: 'Update layup ply label only',
      verificationPlan: 'QA visual check & doc review',
      sourceReference: 'VYNDI-ECO-2C',
      requestedBy: 'eng.maker@vayushastr.in',
      testMarker: 'it19-2c',
    },
  }), ecoOk);
  assert.equal(ecoOk.statusCode, 201);
  assert.equal(ecoOk.payload.data.proposal.payload.v28CadReadOnly, true);

  const payAppr = makeRes();
  await handler(makeReq({
    method: 'POST',
    env: { VAOS_ARTIFACTS: r2 },
    body: {
      action: 'approve_draft',
      draftId: payOk.payload.data.proposal.draftId,
      approvedBy: 'shyamsundhar1982@gmail.com',
      liveExecute: false,
    },
  }), payAppr);
  assert.equal(payAppr.statusCode, 200);
  assert.equal(payAppr.payload.data.receipt.executionResult.zeroCashMovement, true);
  assert.equal(payAppr.payload.data.receipt.executionResult.v28CadReadOnly, true);
});
