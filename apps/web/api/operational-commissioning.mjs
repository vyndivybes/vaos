/**
 * VAOS V9 IT18 — Enterprise Operational Commissioning API (/api/operational-commissioning)
 * Founder-only, fail-closed, R2-persisted (VAOS_ARTIFACTS), production cutover strictly locked.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  FROZEN_ITERATION_LEDGER,
  COMMISSIONING_GATES,
  OPERATIONAL_RUNBOOKS,
  inspectLiveRuntimeHealth,
  loadCommissioningState,
  buildOperationalCommissioningSummary,
  recordCommissioningReview,
  runDisasterRecoveryReadinessDrill,
  deleteCommissioningMarkerRecords,
} from '../../../platform/commissioning/enterprise-operational-commissioning.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function checkSameOrigin(req) {
  const url = URL.canParse(req.url) ? new URL(req.url) : null;
  if (!url) return false;
  return (req.headers?.origin || '') === url.origin;
}

export function createOperationalCommissioningHandler({ sessionVerifier = verifySessionToken } = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Founder sign-in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const url = new URL(req.url);

    if (req.method === 'GET') {
      const view = (url.searchParams.get('view') || 'summary').toLowerCase();
      const { state, backend } = await loadCommissioningState(req.env);

      switch (view) {
        case 'summary':
          return res.status(200).json({ data: await buildOperationalCommissioningSummary(req.env) });
        case 'ledger':
          return res.status(200).json({ data: { iterations: FROZEN_ITERATION_LEDGER, count: FROZEN_ITERATION_LEDGER.length } });
        case 'gates':
          return res.status(200).json({ data: { gates: COMMISSIONING_GATES, productionCutoverAuthorized: false } });
        case 'runbooks':
        case 'rollback':
          return res.status(200).json({ data: { runbooks: OPERATIONAL_RUNBOOKS, rollbackChain: FROZEN_ITERATION_LEDGER } });
        case 'health':
          return res.status(200).json({ data: inspectLiveRuntimeHealth(req.env) });
        case 'reviews':
          return res.status(200).json({ data: { reviews: state.reviews, drills: state.drills, backend } });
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
        if (action === 'record_commissioning_review') {
          const saved = await recordCommissioningReview(req.env, {
            tenantId: body.tenantId,
            marker: body.marker,
            reviewer: body.reviewer,
            decision: body.decision,
            notes: body.notes,
          });
          return res.status(201).json({ data: saved });
        }

        if (action === 'run_dr_readiness_drill') {
          const saved = await runDisasterRecoveryReadinessDrill(req.env, {
            tenantId: body.tenantId,
            marker: body.marker,
          });
          return res.status(201).json({ data: saved });
        }

        if (action === 'attempt_autonomous_production_cutover') {
          return res.status(403).json(apiError(
            'PRODUCTION_CUTOVER_LOCKED',
            'Autonomous production cutover and PR merges are strictly forbidden; explicit Founder sign-off & physical gates required.',
          ));
        }

        return res.status(422).json(apiError('INVALID_ACTION', `Unsupported action: ${action}`));
      } catch (err) {
        const status = Number.isInteger(err?.status) ? err.status : 422;
        const code = typeof err?.code === 'string' ? err.code : 'COMMISSIONING_ERROR';
        return res.status(status).json(apiError(code, err?.message || 'Request rejected'));
      }
    }

    if (req.method === 'DELETE') {
      if (!checkSameOrigin(req)) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
      }
      const marker = url.searchParams.get('marker') || '';
      try {
        const result = await deleteCommissioningMarkerRecords(req.env, marker);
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

export default createOperationalCommissioningHandler();
