#!/usr/bin/env node
/**
 * VAOS V9 IT19 — Stage 2 Wave 2A Live Staging Qualification Harness
 * Verifies /api/stage2-maker-checker on vaos-staging with two independent
 * authenticated Founder sessions: RBAC, Wave 2A/2B/2C registry, hard locks,
 * 403/422/409 guards, SoD enforcement, R2 receipt persistence & Session 2
 * recall, and clean marker deletion.
 */
import fs from 'node:fs';
import { chromium } from 'playwright';

const BASE_URL = (process.env.VAOS_STAGING_URL || 'https://vaos-staging.vayushastr.workers.dev').replace(/\/$/, '');
const EVIDENCE_OUT =
  process.env.IT19_EVIDENCE_OUT ||
  'C:\\Users\\shyam\\Desktop\\VAOS-IT12-Evidence\\vaos_staging_it19_stage2_wave2a_evidence.json';
const TEST_MARKER = `IT19_QUAL_${Date.now()}`;

async function waitForFounderSignIn(page, label) {
  await page.goto(`${BASE_URL}/v9`, { waitUntil: 'domcontentloaded' });
  console.log(`[${label}] Unauthenticated /v9 -> ${page.url()}`);
  console.log(`[${label}] Sign in as Founder in the browser window (waiting up to 180s)...`);
  await page.waitForFunction(
    () => Boolean(window.__VAOS_V9_IT12_RUNTIME__),
    null,
    { timeout: 180_000 },
  );
  if (!page.url().includes('/v9')) {
    await page.goto(`${BASE_URL}/v9`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__VAOS_V9_IT12_RUNTIME__), null, { timeout: 30_000 });
  }
}

async function main() {
  const checks = [];
  const record = (id, name, pass, details = {}) => {
    checks.push({ id, name, pass: Boolean(pass), details });
    console.log(`${pass ? 'PASS' : 'FAIL'} [${id}] ${name}`);
  };

  // 0. Unauthenticated check
  const unauthRes = await fetch(`${BASE_URL}/api/stage2-maker-checker`);
  record('C0', 'Unauthenticated GET /api/stage2-maker-checker returns 401', unauthRes.status === 401, { status: unauthRes.status });

  const browser = await chromium.launch({ headless: false });
  try {
    console.log('\n=== [SESSION 1/2] Founder Session: Guards, Wave 2A Propose, SoD, Receipt & Stale 409 ===');
    const ctx1 = await browser.newContext();
    const page1 = await ctx1.newPage();
    page1.setDefaultTimeout(90_000);
    await waitForFounderSignIn(page1, 'SESSION-1');

    const s1 = await page1.evaluate(async ({ marker }) => {
      const api = async (url, init = {}) => {
        const res = await fetch(url, { credentials: 'include', ...init });
        let json = null;
        try { json = await res.json(); } catch {}
        return { status: res.status, ok: res.ok, json };
      };
      const post = (body) => api('/api/stage2-maker-checker', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });

      const status = await api('/api/stage2-maker-checker');
      const uncomm = await post({ action: 'propose_draft', actionType: 'FINANCE.PREPARE_PAYMENT' });
      const locked = await post({ action: 'propose_draft', actionType: 'BANK_TRANSFERS' });
      const unsafe = await post({
        action: 'propose_draft',
        actionType: 'PEOPLE.CHANGE_EMPLOYEE_MASTER',
        id: 'role-unsafe',
        expectedRevision: 1,
        displayName: '<script>alert(1)</script>',
        functionName: 'Engineering',
        roleTitle: 'Lead',
      });
      const prop = await post({
        action: 'propose_draft',
        actionType: 'PEOPLE.CHANGE_EMPLOYEE_MASTER',
        id: 'role-it19-live-canary',
        expectedRevision: 1,
        displayName: 'IT19 Canary Planned Role',
        functionName: 'Manufacturing',
        roleTitle: 'Composite Layup Tech',
        engagementType: 'planned_role',
        requestedBy: 'maker.qual@vayushastr.in',
        testMarker: marker,
      });
      const draftId = prop.json?.data?.proposal?.draftId || null;
      const sod = draftId
        ? await post({ action: 'approve_draft', draftId, approvedBy: 'maker.qual@vayushastr.in' })
        : null;
      const appr = draftId
        ? await post({ action: 'approve_draft', draftId, approvedBy: 'shyamsundhar1982@gmail.com', liveExecute: false })
        : null;
      const stale = draftId
        ? await post({ action: 'approve_draft', draftId, approvedBy: 'shyamsundhar1982@gmail.com' })
        : null;

      return { status, uncomm, locked, unsafe, prop, draftId, sod, appr, stale };
    }, { marker: TEST_MARKER });

    record('C1', 'GET status returns R2_VAOS_ARTIFACTS, writeReady=1, 5 hard locks',
      s1.status.status === 200
      && s1.status.json?.data?.runtimeVersion === 'V9_IT19_STAGE2_WAVE2A_CANARY'
      && s1.status.json?.data?.backend === 'R2_VAOS_ARTIFACTS'
      && s1.status.json?.data?.bridgeReadiness?.writeReady === 1
      && s1.status.json?.data?.hardLocks?.length === 5,
      { status: s1.status.status, backend: s1.status.json?.data?.backend, vyndiBindingPresent: s1.status.json?.data?.vyndiBindingPresent });

    record('C2', 'Uncommissioned WRITE_PREPARED (FINANCE.PREPARE_PAYMENT) blocked with 403',
      s1.uncomm.status === 403 && s1.uncomm.json?.error?.code === 'STAGE2_ACTION_NOT_COMMISSIONED',
      { status: s1.uncomm.status, code: s1.uncomm.json?.error?.code });

    record('C3', 'Permanent hard lock (BANK_TRANSFERS) blocked with 403',
      s1.locked.status === 403 && s1.locked.json?.error?.code === 'STAGE2_HARD_LOCKED',
      { status: s1.locked.status, code: s1.locked.json?.error?.code });

    record('C4', 'Unsafe script markup rejected with 422',
      s1.unsafe.status === 422 && s1.unsafe.json?.error?.code === 'STAGE2_CONTENT_UNSAFE',
      { status: s1.unsafe.status, code: s1.unsafe.json?.error?.code });

    record('C5', 'Wave 2A propose_draft returns 201 PENDING_CHECKER_APPROVAL',
      s1.prop.status === 201 && s1.prop.json?.data?.proposal?.status === 'PENDING_CHECKER_APPROVAL',
      { status: s1.prop.status, draftId: s1.draftId });

    record('C6', 'Self-approval blocked by SoD with 403 STAGE2_SOD_VIOLATION',
      s1.sod?.status === 403 && s1.sod?.json?.error?.code === 'STAGE2_SOD_VIOLATION',
      { status: s1.sod?.status, code: s1.sod?.json?.error?.code });

    record('C7', 'Independent checker approval writes draft-only immutable receipt',
      s1.appr?.status === 200
      && s1.appr?.json?.data?.proposal?.status === 'APPROVED_RECEIPT_ONLY'
      && s1.appr?.json?.data?.receipt?.finalState === 'draft'
      && s1.appr?.json?.data?.receipt?.autoAppliedToProduction === false,
      { status: s1.appr?.status, receiptId: s1.appr?.json?.data?.receipt?.receiptId });

    record('C8', 'Re-approval of already processed draft rejected with 409',
      s1.stale?.status === 409 && s1.stale?.json?.error?.code === 'STAGE2_DRAFT_REVISION_CONFLICT',
      { status: s1.stale?.status, code: s1.stale?.json?.error?.code });

    await ctx1.close();

    console.log('\n=== [SESSION 2/2] Fresh Context: Cross-Session R2 Recall & Clean Marker Removal ===');
    const ctx2 = await browser.newContext();
    const page2 = await ctx2.newPage();
    page2.setDefaultTimeout(90_000);
    await waitForFounderSignIn(page2, 'SESSION-2');

    const s2 = await page2.evaluate(async ({ marker, draftId }) => {
      const res = await fetch('/api/stage2-maker-checker', { credentials: 'include' });
      const json = await res.json();
      const recalledProposal = (json?.data?.proposals || []).find((p) => p.draftId === draftId) || null;
      const recalledReceipt = (json?.data?.receipts || []).find((r) => r.draftId === draftId) || null;

      const cleanRes = await fetch('/api/stage2-maker-checker', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'cleanup_test_records', testMarker: marker }),
      });
      const cleanJson = await cleanRes.json();
      return { recalledProposal, recalledReceipt, cleanStatus: cleanRes.status, cleanJson };
    }, { marker: TEST_MARKER, draftId: s1.draftId });

    record('C9', 'Session 2 recalls R2 proposal + immutable receipt and cleans up test markers',
      Boolean(s2.recalledProposal && s2.recalledReceipt)
      && s2.cleanStatus === 200
      && s2.cleanJson?.data?.deletedProposals === 1
      && s2.cleanJson?.data?.deletedReceipts === 1,
      {
        recalledProposal: Boolean(s2.recalledProposal),
        recalledReceipt: Boolean(s2.recalledReceipt),
        deletedProposals: s2.cleanJson?.data?.deletedProposals,
        deletedReceipts: s2.cleanJson?.data?.deletedReceipts,
      });

    await ctx2.close();
  } finally {
    await browser.close();
  }

  const passed = checks.filter((c) => c.pass).length;
  const total = checks.length;
  const report = {
    suite: 'VAOS_V9_IT19_STAGE2_WAVE2A_LIVE_STAGING',
    target: BASE_URL,
    executedAt: new Date().toISOString(),
    summary: { passed, total, allPass: passed === total },
    checks,
  };
  fs.writeFileSync(EVIDENCE_OUT, JSON.stringify(report, null, 2), 'utf8');
  console.log(`\n=== IT19 SUMMARY: ${passed}/${total} PASS ===`);
  console.log(`Evidence written to: ${EVIDENCE_OUT}`);
  if (passed !== total) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
