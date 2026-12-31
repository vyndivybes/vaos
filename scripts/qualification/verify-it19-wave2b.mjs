#!/usr/bin/env node
/**
 * VAOS V9 IT19 — Quick Live Wave 2B Check on vaos-staging
 * Verifies PROCUREMENT.CREATE_PO + MAINTENANCE.OPEN_WORK_ORDER draft-queue
 * validation, fail-closed 403 liveExecute, corrective failureMode guard,
 * RETURN_TO_SERVICE lock, receipt-only approval, and marker cleanup.
 */
import fs from 'node:fs';
import { chromium } from 'playwright';

const BASE_URL = (process.env.VAOS_STAGING_URL || 'https://vaos-staging.vayushastr.workers.dev').replace(/\/$/, '');
const EVIDENCE_OUT = 'C:\\Users\\shyam\\Desktop\\VAOS-IT12-Evidence\\vaos_staging_it19_wave2b_evidence.json';
const TEST_MARKER = `IT19_2B_QUAL_${Date.now()}`;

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
      const poProp = await post({
        action: 'propose_draft',
        actionType: 'PROCUREMENT.CREATE_PO',
        id: 'po-live-2b-check',
        supplierId: 'sup-toray-01',
        unitPriceInr: 48500,
        expectedReceiptOn: '2027-01-15',
        paymentTermsDays: 30,
        sourceReference: 'SHORTAGE-RESIN-LIVE-2B',
        requestedBy: 'proc.maker@vayushastr.in',
        testMarker: marker,
      });
      const poDraftId = poProp.json?.data?.proposal?.draftId;
      const poLiveBlocked = poDraftId
        ? await post({ action: 'approve_draft', draftId: poDraftId, approvedBy: 'shyamsundhar1982@gmail.com', liveExecute: true })
        : null;
      const poAppr = poDraftId
        ? await post({ action: 'approve_draft', draftId: poDraftId, approvedBy: 'shyamsundhar1982@gmail.com', liveExecute: false })
        : null;
      const mwoBad = await post({
        action: 'propose_draft',
        actionType: 'MAINTENANCE.OPEN_WORK_ORDER',
        equipmentId: 'CURE-01',
        type: 'corrective',
        title: 'Autoclave vacuum leak check',
        sourceReference: 'ASSET-LIVE-2B',
        requestedBy: 'maint.maker@vayushastr.in',
      });
      const mwoOk = await post({
        action: 'propose_draft',
        actionType: 'MAINTENANCE.OPEN_WORK_ORDER',
        equipmentId: 'CURE-01',
        type: 'corrective',
        priority: 'high',
        title: 'Autoclave vacuum leak check',
        failureMode: 'Seal degradation port B',
        sourceReference: 'ASSET-LIVE-2B',
        requestedBy: 'maint.maker@vayushastr.in',
        testMarker: marker,
      });
      const rtsLocked = await post({ action: 'propose_draft', actionType: 'MAINTENANCE.RETURN_TO_SERVICE' });
      const clean = await post({ action: 'cleanup_test_records', testMarker: marker });
      return { status, poProp, poLiveBlocked, poAppr, mwoBad, mwoOk, rtsLocked, clean };
    }, { marker: TEST_MARKER });

    const w2b = (r.status.json?.data?.waves || []).find((w) => w.wave === '2B');
    record('C1', 'GET returns Wave 2AB runtime & Wave 2B canaryReady=true, liveWriteCommissioned=false',
      r.status.status === 200
      && r.status.json?.data?.runtimeVersion === 'V9_IT19_STAGE2_WAVE2AB_CANARY'
      && w2b?.canaryReady === true
      && w2b?.liveWriteCommissioned === false,
      { runtimeVersion: r.status.json?.data?.runtimeVersion, w2b });

    record('C2', 'PROCUREMENT.CREATE_PO draft returns 201, uppercased supplierId, autoCommittedToSupplier=false',
      r.poProp.status === 201
      && r.poProp.json?.data?.proposal?.payload?.supplierId === 'SUP-TORAY-01'
      && r.poProp.json?.data?.proposal?.payload?.autoCommittedToSupplier === false,
      { status: r.poProp.status, draftId: r.poProp.json?.data?.proposal?.draftId });

    record('C3', 'Wave 2B liveExecute=true fails closed with 403 STAGE2_LIVE_WRITE_NOT_COMMISSIONED',
      r.poLiveBlocked?.status === 403 && r.poLiveBlocked?.json?.error?.code === 'STAGE2_LIVE_WRITE_NOT_COMMISSIONED',
      { status: r.poLiveBlocked?.status, code: r.poLiveBlocked?.json?.error?.code });

    record('C4', 'Wave 2B receipt-only checker approval returns 200 APPROVED_RECEIPT_ONLY',
      r.poAppr?.status === 200
      && r.poAppr?.json?.data?.proposal?.status === 'APPROVED_RECEIPT_ONLY'
      && r.poAppr?.json?.data?.receipt?.executionResult?.autoCommittedToSupplier === false,
      { status: r.poAppr?.status, receiptId: r.poAppr?.json?.data?.receipt?.receiptId });

    record('C5', 'Corrective MWO without failureMode rejected with 400',
      r.mwoBad.status === 400 && r.mwoBad.json?.error?.code === 'STAGE2_MWO_FAILURE_MODE_REQUIRED',
      { status: r.mwoBad.status, code: r.mwoBad.json?.error?.code });

    record('C6', 'Corrective MWO with failureMode returns 201, returnToServiceHumanSigned=true',
      r.mwoOk.status === 201 && r.mwoOk.json?.data?.proposal?.payload?.returnToServiceHumanSigned === true,
      { status: r.mwoOk.status, draftId: r.mwoOk.json?.data?.proposal?.draftId });

    record('C7', 'MAINTENANCE.RETURN_TO_SERVICE remains locked (403)',
      r.rtsLocked.status === 403 && r.rtsLocked.json?.error?.code === 'STAGE2_ACTION_NOT_COMMISSIONED',
      { status: r.rtsLocked.status, code: r.rtsLocked.json?.error?.code });

    record('C8', 'Test markers cleaned cleanly from R2 (2 proposals, 1 receipt)',
      r.clean.status === 200
      && r.clean.json?.data?.deletedProposals === 2
      && r.clean.json?.data?.deletedReceipts === 1,
      { deletedProposals: r.clean.json?.data?.deletedProposals, deletedReceipts: r.clean.json?.data?.deletedReceipts });

    await ctx.close();
  } finally {
    await browser.close();
  }

  const passed = checks.filter((c) => c.pass).length;
  const total = checks.length;
  const report = {
    suite: 'VAOS_V9_IT19_WAVE2B_LIVE_STAGING',
    target: BASE_URL,
    executedAt: new Date().toISOString(),
    summary: { passed, total, allPass: passed === total },
    checks,
  };
  fs.writeFileSync(EVIDENCE_OUT, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\n=== IT19 WAVE 2B SUMMARY: ${passed}/${total} PASS ===`);
  console.log(`Evidence written to: ${EVIDENCE_OUT}`);
  if (passed !== total) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
