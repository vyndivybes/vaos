import crypto from 'node:crypto';
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { createSentinelModelGateway, inspectGeminiAdmission } from '../lib/ai-model-gateway.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';
const ALLOWED_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'text/plain']);
const ALLOWED_DOC_TYPES = new Set(['mca_filing', 'supplier_quote', 'ca_trial_balance', 'iso4210_report', 'other']);
const MAX_BYTES = 4 * 1024 * 1024;

function checkSameOrigin(req) {
  const url = URL.canParse(req.url) ? new URL(req.url) : null;
  if (!url) return false;
  return (req.headers?.origin || '') === url.origin;
}

export function computeCfoWhatIfProjection(input = {}) {
  const openingCashInr = Math.max(0, Number(input.openingCashInr ?? 20_000_000));
  const monthlyBurnInr = Math.max(0, Number(input.monthlyBurnInr ?? 850_000));
  const unitPriceInr = Math.max(1, Number(input.unitPriceInr ?? 250_000));
  const variableCostInr = Math.max(0, Number(input.variableCostInr ?? 135_000));
  const prepregCostDeltaPct = Math.max(-50, Math.min(100, Number(input.prepregCostDeltaPct ?? 0)));
  const unitsPerMonth = Math.max(0, Math.min(500, Number(input.unitsPerMonth ?? 6)));
  const secondAutoclaveMonth = Number.isInteger(Number(input.secondAutoclaveMonth)) ? Number(input.secondAutoclaveMonth) : 0;
  const secondAutoclaveCapexInr = Math.max(0, Number(input.secondAutoclaveCapexInr ?? 1_800_000));
  const horizonMonths = Math.max(1, Math.min(24, Math.trunc(Number(input.horizonMonths ?? 12))));

  const adjustedVarCost = Math.round(variableCostInr * (1 + prepregCostDeltaPct / 100));
  const unitMarginInr = unitPriceInr - adjustedVarCost;
  const breakEvenUnitsPerMonth = unitMarginInr > 0 ? Math.ceil(monthlyBurnInr / unitMarginInr) : null;

  let cash = openingCashInr;
  let runwayMonths = horizonMonths;
  let cashNegativeMonth = null;
  const schedule = [];
  for (let m = 1; m <= horizonMonths; m++) {
    const capex = secondAutoclaveMonth > 0 && m === secondAutoclaveMonth ? secondAutoclaveCapexInr : 0;
    const revenue = unitsPerMonth * unitPriceInr;
    const variableCost = unitsPerMonth * adjustedVarCost;
    const netCash = revenue - variableCost - monthlyBurnInr - capex;
    cash += netCash;
    if (cash < 0 && cashNegativeMonth === null) {
      cashNegativeMonth = m;
      runwayMonths = m - 1;
    }
    schedule.push({ month: m, revenueInr: revenue, variableCostInr: variableCost, fixedBurnInr: monthlyBurnInr, capexInr: capex, netCashInr: netCash, closingCashInr: cash });
  }

  return {
    schemaVersion: 'VAOS_CFO_WHATIF_PROJECTION_V1',
    classification: 'MODEL_PROJECTION_NOT_BOOKED_ACTUALS',
    inputs: { openingCashInr, monthlyBurnInr, unitPriceInr, variableCostInr, prepregCostDeltaPct, adjustedVarCostInr: adjustedVarCost, unitsPerMonth, secondAutoclaveMonth, secondAutoclaveCapexInr, horizonMonths },
    summary: {
      unitMarginInr,
      breakEvenUnitsPerMonth,
      endingCashInr: cash,
      runwayMonths,
      cashNegativeMonth,
    },
    schedule,
    actionAuthorized: false,
    productionWriteAuthorized: false,
  };
}

/**
 * IT24 Founder-only Intelligence Tools:
 *   - verify_document_pdf: SHA-256 verification + governed Gemini structured extraction + metadata-only R2 receipt
 *   - run_cfo_whatif_model: deterministic 12-month CFO/plant what-if math + optional governed Gemini commentary
 */
export function createFounderIntelToolsHandler({
  sessionVerifier = verifySessionToken,
  inspectAdmission = inspectGeminiAdmission,
  gatewayFactory = (env) => createSentinelModelGateway({ env }),
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Founder sign-in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    if (req.method === 'GET') {
      return res.status(200).json({
        data: {
          schemaVersion: 'VAOS_FOUNDER_INTEL_TOOLS_V1',
          operations: ['verify_document_pdf', 'run_cfo_whatif_model'],
          maxPdfBytes: MAX_BYTES,
          actionAuthorized: false,
          productionWriteAuthorized: false,
        },
      });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET or POST required'));
    }

    if (!checkSameOrigin(req)) {
      return res.status(403).json(apiError('CSRF_ORIGIN_MISMATCH', 'Same-origin header required'));
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const action = String(body.action || '').trim();

    if (action === 'run_cfo_whatif_model') {
      const projection = computeCfoWhatIfProjection(body);
      let commentary = null;
      let reasoningMode = 'DETERMINISTIC_MATH_ONLY';
      try {
        const admission = await inspectAdmission({ env: req.env, speech: false });
        if (admission?.providerEvidenceReady) {
          const { gateway } = gatewayFactory(req.env);
          const out = await gateway.generate({
            prompt: `You are VAOS CFO analyst (MODEL_PROJECTION_NOT_BOOKED_ACTUALS). Summarize this deterministic runway model in 2 concise sentences with key risk and break-even takeaway:\n${JSON.stringify(projection.summary)}`,
            maxOutputTokens: 160,
          });
          const text = String(out?.text || out?.output || '').trim();
          if (text) { commentary = text; reasoningMode = 'DETERMINISTIC_MATH_PLUS_GEMINI'; }
        }
      } catch {}
      return res.status(200).json({ data: { ...projection, reasoningMode, commentary } });
    }

    if (action === 'verify_document_pdf') {
      const fileName = String(body.fileName || '').trim();
      const mimeType = String(body.mimeType || '').trim().toLowerCase();
      const documentType = ALLOWED_DOC_TYPES.has(body.documentType) ? body.documentType : 'other';
      const base64 = String(body.base64 || '').replace(/^data:[^;]+;base64,/, '').trim();
      if (!fileName || fileName.length > 180 || !ALLOWED_MIMES.has(mimeType) || !base64) {
        return res.status(422).json(apiError('DOCUMENT_INPUT_INVALID', 'Valid fileName, allowed mimeType (PDF/PNG/JPEG/TXT), and base64 content required'));
      }
      const bytes = Buffer.from(base64, 'base64');
      if (bytes.length === 0 || bytes.length > MAX_BYTES) {
        return res.status(422).json(apiError('DOCUMENT_SIZE_INVALID', 'Document must be between 1 byte and 4 MB'));
      }
      const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
      const verifiedAt = new Date().toISOString();

      let extracted = null;
      let extractionMode = 'DETERMINISTIC_METADATA_ONLY';
      try {
        const admission = await inspectAdmission({ env: req.env, speech: false });
        if (admission?.providerEvidenceReady) {
          const { gateway } = gatewayFactory(req.env);
          const snippet = mimeType === 'text/plain' ? bytes.toString('utf8').slice(0, 2000) : `[Binary ${mimeType}, ${bytes.length} bytes, sha256=${sha256}]`;
          const out = await gateway.generate({
            prompt: `Extract structured verification fields (documentType, identifierOrSrn, entityName, date, amountInr, readinessNote) for ${documentType} file "${fileName}". Never fabricate missing values; use null if not visible.\nContent:\n${snippet}`,
            maxOutputTokens: 220,
          });
          const text = String(out?.text || out?.output || '').trim();
          if (text) { extracted = text; extractionMode = 'GEMINI_GOVERNED_EXTRACT'; }
        }
      } catch {}

      const receipt = {
        schemaVersion: 'VAOS_DOCUMENT_VERIFICATION_RECEIPT_V1',
        fileName,
        mimeType,
        documentType,
        byteLength: bytes.length,
        sha256,
        verifiedAt,
        extractionMode,
        extractedSummary: extracted,
        rawDocumentStored: false,
        actionAuthorized: false,
        productionWriteAuthorized: false,
      };

      let persistedToR2 = false;
      const bucket = req.env?.VAOS_ARTIFACTS;
      if (typeof bucket?.put === 'function') {
        try {
          await bucket.put(`founder-intel/doc-receipts/${sha256}.json`, JSON.stringify(receipt, null, 2));
          persistedToR2 = true;
        } catch {}
      }
      return res.status(200).json({ data: { ...receipt, persistedToR2 } });
    }

    return res.status(422).json(apiError('UNKNOWN_ACTION', `Unsupported action: ${action}`));
  };
}

export default createFounderIntelToolsHandler();
