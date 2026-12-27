#!/usr/bin/env node
/**
 * VAOS V9 IT19 — Quick Live Wave 2C Check on vaos-staging
 * Verifies COMMERCIAL.COMMIT_ORDER, FINANCE.PREPARE_PAYMENT, PEOPLE.PREPARE_PAYROLL,
 * and ENGINEERING.CONFIGURATION_CHANGE draft-queue validation, zero cash/GL/CAD
 * invariants, fail-closed 403 liveExecute, ENGINEERING.RELEASE_CONFIGURATION lock,
 * receipt-only approval, and marker cleanup.
 */
import fs from 'node:fs';
import { chromium } from 'playwright';

const BASE_URL = (process.env.VAOS_STAGING_URL || 'https://vaos-staging.vayushastr.workers.dev').replace(/\/$/, '');
const EVIDENCE_OUT = 'C:\\Users\\shyam\\Desktop\\VAOS-IT12-Evidence\\vaos_staging_it19_wave2c_evidence.json';
const TEST_MARKER = `IT19_2C_QUAL_${Date.now()}`;

async function main() {
  const checks = [];
  const record = (id, name, pass, details = {}) => {
    checks.push({ id, name, pass: Boolean(pass), details });
    console.log(`${pass ? 'PASS' : 'FAIL'} [${id}] ${name}`);
  };

  const unauth = await fetch(`${BASE_URL}/api/stage2-maker-checker`);
  record('C0', 'Unauthenticated GET returns 401', unauth.status === 401, { status: unauth.status });

  const browser = await chromium.launch({ headless: false });
  try {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.setDefaultTimeout(90_000);
    await page.goto(`${BASE_URL}/v9`, { waitUntil: 'domcontentloaded' });
    console.log('[SESSION] Sign in as Founder in the browser window (waiting up to 180s)...');
    await page.waitForFunction(() => Boolean(window.__VAOS_V9_IT12_RUNTIME__), null, { timeout: 180_000 });
    if (!page.url().includes('/v9')) {
      await page.goto(`${BASE_URL}/v9`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => Boolean(window.__VAOS_V9_IT12_RUNTIME__), null, { timeout: 30_000 });
    }

    const r = await page.evaluate(async ({ marker }) => {
      const api = async (url, init = {}) => {
        const res = await fetch(url, { credentials: 'include', ...init });
        let json = null;
        try { json = await res.json(); } catch {}
        return { status: res.status, json };
      };
      const post = (body) => api('/api/stage2-maker-checker', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

      const status = await api('/api/stage2-maker-checker');
      const soBad = await post({
        action: 'propose_draft',
        actionType: 'COMMERCIAL.COMMIT_ORDER',
        id: 'so-bad-2c',
        month: 2,
        product: 'carbon',
        units: 1,
        aspLakh: 2.5,
        channel: 'direct',
        status: 'confirmed',
        requestedBy: 'sales.maker@vayushastr.in',
      });
      const payOk = await post({
        action: 'propose_draft',
        actionType: 'FINANCE.PREPARE_PAYMENT',
        id: 'pay-live-2c',
        idempotencyKey: `idem-pay-2c-${Date.now()}`,
        supplierInvoiceId: 'inv-toray-live',
        paymentPlanMonth: 1,
        proposedPaidOn: '2027-01-20',
        amountInr: 48500,
        sourceReference: 'PO-LIVE-2C',
        requestedBy: 'fin.maker@vayushastr.in',
        testMarker: marker,
      });
      const payDraftId = payOk.json?.data?.proposal?.draftId;
      const payLiveBlocked = payDraftId
        ? await post({ action: 'approve_draft', draftId: payDraftId, approvedBy: 'shyamsundhar1982@gmail.com', liveExecute: true })
        : null;
      const payAppr = payDraftId
        ? await post({ action: 'approve_draft', draftId: payDraftId, approvedBy: 'shyamsundhar1982@gmail.com', liveExecute: false })
        : null;
      const payrollOk = await post({
        action: 'propose_draft',
        actionType: 'PEOPLE.PREPARE_PAYROLL',
        personId: 'person-live-2c',
        periodKey: '2027-01',
        readinessStatus: 'ready',
        sourceReference: 'ATTENDANCE-LIVE-2C',
        evidenceReference: 'EVID-HR-LIVE-2C',
        requestedBy: 'hr.maker@vayushastr.in',
        testMarker: marker,
      });
      const ecoOk = await post({
        action: 'propose_draft',
        actionType: 'ENGINEERING.CONFIGURATION_CHANGE',
        ecrId: 'ECR-LIVE-2C',
        targetBaselineId: 'BASE-R56-V28',
        changeClass: 'minor',
        implementationPlan: 'Update layup ply label only',
        verificationPlan: 'QA visual check & doc review',
        sourceReference: 'VYNDI-ECO-LIVE-2C',
        requestedBy: 'eng.maker@vayushastr.in',
        testMarker: marker,
      });
      const relLocked = await post({ action: 'propose_draft', actionType: 'ENGINEERING.RELEASE_CONFIGURATION' });
      const clean = await post({ action: 'cleanup_test_records', testMarker: marker });
      return { status, soBad, payOk, payLiveBlocked, payAppr, payrollOk, ecoOk, relLocked, clean };
    }, { marker: TEST_MARKER });

    const w2c = (r.status.json?.data?.waves || []).find((w) => w.wave === '2C');
    record('C1', 'GET returns Wave 2ABC runtime & Wave 2C canaryReady=true, liveWriteCommissioned=false',
      r.status.status === 200
      && r.status.json?.data?.runtimeVersion === 'V9_IT19_STAGE2_WAVE2ABC_CANARY'
      && w2c?.canaryReady === true
      && w2c?.liveWriteCommissioned === false,
      { runtimeVersion: r.status.json?.data?.runtimeVersion, w2c });

    record('C2', 'Confirmed Sales Order missing variant/config rejected with 400',
      r.soBad.status === 400 && r.soBad.json?.error?.code === 'STAGE2_SO_COMMIT_FIELDS_REQUIRED',
      { status: r.soBad.status, code: r.soBad.json?.error?.code });

    record('C3', 'FINANCE.PREPARE_PAYMENT draft returns 201 with zeroCashMovement & zeroGlJournal',
      r.payOk.status === 201
      && r.payOk.json?.data?.proposal?.payload?.zeroCashMovement === true
      && r.payOk.json?.data?.proposal?.payload?.zeroGlJournal === true,
      { status: r.payOk.status, draftId: r.payOk.json?.data?.proposal?.draftId });

    record('C4', 'Wave 2C liveExecute=true fails closed with 403 STAGE2_LIVE_WRITE_NOT_COMMISSIONED',
      r.payLiveBlocked?.status === 403 && r.payLiveBlocked?.json?.error?.code === 'STAGE2_LIVE_WRITE_NOT_COMMISSIONED',
      { status: r.payLiveBlocked?.status, code: r.payLiveBlocked?.json?.error?.code });

    record('C5', 'Wave 2C receipt-only checker approval returns 200 with zeroCashMovement & v28CadReadOnly',
      r.payAppr?.status === 200
      && r.payAppr?.json?.data?.receipt?.executionResult?.zeroCashMovement === true
      && r.payAppr?.json?.data?.receipt?.executionResult?.v28CadReadOnly === true,
      { status: r.payAppr?.status, receiptId: r.payAppr?.json?.data?.receipt?.receiptId });

    record('C6', 'PEOPLE.PREPARE_PAYROLL draft returns 201 with zeroCashMovement=true',
      r.payrollOk.status === 201 && r.payrollOk.json?.data?.proposal?.payload?.zeroCashMovement === true,
      { status: r.payrollOk.status, draftId: r.payrollOk.json?.data?.proposal?.draftId });

    record('C7', 'ENGINEERING.CONFIGURATION_CHANGE ECO draft returns 201 with v28CadReadOnly=true',
      r.ecoOk.status === 201 && r.ecoOk.json?.data?.proposal?.payload?.v28CadReadOnly === true,
      { status: r.ecoOk.status, draftId: r.ecoOk.json?.data?.proposal?.draftId });

    record('C8', 'ENGINEERING.RELEASE_CONFIGURATION remains locked (403)',
      r.relLocked.status === 403 && r.relLocked.json?.error?.code === 'STAGE2_ACTION_NOT_COMMISSIONED',
      { status: r.relLocked.status, code: r.relLocked.json?.error?.code });

    record('C9', 'Test markers cleaned cleanly from R2 (3 proposals, 1 receipt)',
      r.clean.status === 200
      && r.clean.json?.data?.deletedProposals === 3
      && r.clean.json?.data?.deletedReceipts === 1,
      { deletedProposals: r.clean.json?.data?.deletedProposals, deletedReceipts: r.clean.json?.data?.deletedReceipts });

    await ctx.close();
  } finally {
    await browser.close();
  }

  const passed = checks.filter((c) => c.pass).length;
  const total = checks.length;
  const report = {
    suite: 'VAOS_V9_IT19_WAVE2C_LIVE_STAGING',
    target: BASE_URL,
    executedAt: new Date().toISOString(),
    summary: { passed, total, allPass: passed === total },
    checks,
  };
  fs.writeFileSync(EVIDENCE_OUT, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\n=== IT19 WAVE 2C SUMMARY: ${passed}/${total} PASS ===`);
  console.log(`Evidence written to: ${EVIDENCE_OUT}`);
  if (passed !== total) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
