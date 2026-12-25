/**
 * VAOS V9 IT18B — Unified Startup, Investor, Analyst & Bank KPI + Governed RSI API
 * Route: /api/enterprise-kpis-rsi
 * Founder-only, fail-closed, R2-persisted (VAOS_ARTIFACTS), zero fabricated actuals,
 * autonomous production apply strictly locked (403 RSI_AUTONOMOUS_APPLY_LOCKED).
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  computeStakeholderKpiPack,
  buildUnifiedKpiAndRsiSummary,
  loadKpiRsiState,
  runAndPersistRsiCycle,
  deleteKpiRsiMarkerRecords,
} from '../../../platform/kpi/enterprise-kpi-bank-investor-rsi.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function checkSameOrigin(req) {
  const url = URL.canParse(req.url) ? new URL(req.url) : null;
  if (!url) return false;
  return (req.headers?.origin || '') === url.origin;
}

export function createEnterpriseKpisRsiHandler({
  sessionVerifier = verifySessionToken,
  bridgeFactory,
  storeFactory,
} = {}) {
  const probeOpts = {};
  if (bridgeFactory) probeOpts.bridgeFactory = bridgeFactory;
  if (storeFactory) probeOpts.storeFactory = storeFactory;

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Founder sign-in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const url = new URL(req.url);

    if (req.method === 'GET') {
      const view = (url.searchParams.get('view') || 'summary').toLowerCase();
      switch (view) {
        case 'summary':
          return res.status(200).json({ data: await buildUnifiedKpiAndRsiSummary(req.env, probeOpts) });
        case 'bank': {
          const pack = computeStakeholderKpiPack();
          return res.status(200).json({ data: { classification: pack.classification, bankMetrics: pack.bankMetrics, cmaFiveYear: pack.cmaFiveYear, bankCreditReadinessIndex: pack.summary.bankCreditReadinessIndex } });
        }
        case 'investor': {
          const pack = computeStakeholderKpiPack();
          return res.status(200).json({ data: { classification: pack.classification, investorMetrics: pack.investorMetrics, unitEconomicsAndInvestorIndex: pack.summary.unitEconomicsAndInvestorIndex } });
        }
        case 'analyst': {
          const pack = computeStakeholderKpiPack();
          return res.status(200).json({ data: { classification: pack.classification, analystMetrics: pack.analystMetrics, analystOperationsIndex: pack.summary.analystOperationsIndex } });
        }
        case 'rsi': {
          const { state, backend } = await loadKpiRsiState(req.env);
          return res.status(200).json({ data: { backend, rsiCycles: state.rsiCycles, learnedPlaybooks: state.learnedPlaybooks } });
        }
        default:
          return res.status(422).json(apiError('INVALID_VIEW', `Unsupported view: ${view}`));
      }
    }

    if (req.method === 'POST') {
      if (!checkSameOrigin(req)) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
      }
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(422).json(apiError('INVALID_BODY', 'JSON object body required'));
      }
      const action = String(body.action || '').trim();
      try {
        if (action === 'compute_stakeholder_kpis') {
          const pack = computeStakeholderKpiPack(body.modelInputs || {}, { asOfDate: body.asOfDate });
          return res.status(200).json({ data: pack });
        }

        if (action === 'run_rsi_improvement_cycle') {
          const result = await runAndPersistRsiCycle(req.env, {
            label: body.label,
            marker: body.marker,
            modelInputs: body.modelInputs,
            maxIterations: body.maxIterations,
            targetScore: body.targetScore,
          });
          return res.status(201).json({ data: result });
        }

        if (action === 'attempt_autonomous_rsi_production_apply') {
          return res.status(403).json(apiError(
            'RSI_AUTONOMOUS_APPLY_LOCKED',
            'Autonomous application of RSI recommendations to production, V28 CAD, or VYNDI OS is strictly forbidden; Founder approval required.',
          ));
        }

        return res.status(422).json(apiError('INVALID_ACTION', `Unsupported action: ${action}`));
      } catch (err) {
        const status = Number.isInteger(err?.status) ? err.status : 422;
        const code = typeof err?.code === 'string' ? err.code : 'KPI_RSI_ERROR';
        return res.status(status).json(apiError(code, err?.message || 'Request rejected'));
      }
    }

    if (req.method === 'DELETE') {
      if (!checkSameOrigin(req)) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
      }
      const marker = url.searchParams.get('marker') || '';
      try {
        const result = await deleteKpiRsiMarkerRecords(req.env, marker);
        return res.status(200).json({ data: result });
      } catch (err) {
        const status = Number.isInteger(err?.status) ? err.status : 422;
        const code = typeof err?.code === 'string' ? err.code : 'DELETE_FAILED';
        return res.status(status).json(apiError(code, err?.message || 'Delete rejected'));
      }
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET, POST, or DELETE required'));
  };
}

export default createEnterpriseKpisRsiHandler();
