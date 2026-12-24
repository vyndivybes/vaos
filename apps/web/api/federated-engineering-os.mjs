/**
 * VAOS V9 IT18A — Federated Engineering & Operations API (/api/federated-engineering-os)
 * Unifies VEDM, Veloxis Design Studio (VAEA Workbench), and VYNDI OS signed read bridge
 * while tracking Factory Twin as IN_PROGRESS (non-blocking).
 * Founder-only, fail-closed, R2-persisted (VAOS_ARTIFACTS), read-only external bridge.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  VELOXIS_STUDIO_CATALOG,
  FEDERATED_VYNDI_DOMAINS,
  loadFederationState,
  probeVyndiOsBridge,
  buildFederatedEngineeringSummary,
  recordDesignStudioHandoff,
  runFederatedSyncSnapshot,
  deleteFederationMarkerRecords,
} from '../../../platform/federation/vedm-veloxis-vyndi-federation.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function checkSameOrigin(req) {
  const url = URL.canParse(req.url) ? new URL(req.url) : null;
  if (!url) return false;
  return (req.headers?.origin || '') === url.origin;
}

export function createFederatedEngineeringOsHandler({
  sessionVerifier = verifySessionToken,
  bridgeFactory,
  storeFactory,
  fetchImpl,
} = {}) {
  const probeOpts = {};
  if (bridgeFactory) probeOpts.bridgeFactory = bridgeFactory;
  if (storeFactory) probeOpts.storeFactory = storeFactory;
  if (fetchImpl) probeOpts.fetchImpl = fetchImpl;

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
          return res.status(200).json({ data: await buildFederatedEngineeringSummary(req.env, probeOpts) });
        case 'vyndi':
          return res.status(200).json({ data: await probeVyndiOsBridge(req.env, probeOpts) });
        case 'veloxis':
          return res.status(200).json({ data: VELOXIS_STUDIO_CATALOG });
        case 'vedm': {
          const summary = await buildFederatedEngineeringSummary(req.env, probeOpts);
          return res.status(200).json({ data: summary.systems.vedm });
        }
        case 'domains':
          return res.status(200).json({ data: { domains: FEDERATED_VYNDI_DOMAINS, count: FEDERATED_VYNDI_DOMAINS.length } });
        case 'handoffs': {
          const { state, backend } = await loadFederationState(req.env);
          return res.status(200).json({ data: { handoffs: state.handoffs, syncRuns: state.syncRuns, backend } });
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
        if (action === 'record_veloxis_handoff') {
          const saved = await recordDesignStudioHandoff(req.env, {
            studioView: body.studioView,
            componentSlot: body.componentSlot,
            vedmRef: body.vedmRef,
            title: body.title,
            notes: body.notes,
            marker: body.marker,
          });
          return res.status(201).json({ data: saved });
        }

        if (action === 'run_federated_sync') {
          const saved = await runFederatedSyncSnapshot(req.env, {
            scope: body.scope,
            marker: body.marker,
          }, probeOpts);
          return res.status(201).json({ data: saved });
        }

        if (action === 'attempt_autonomous_federated_write') {
          return res.status(403).json(apiError(
            'FEDERATED_WRITE_LOCKED',
            'Autonomous writes to VEDM, Veloxis V28 CAD baseline, or VYNDI OS are strictly forbidden; read-only bridge & human-governed handoffs only.',
          ));
        }

        return res.status(422).json(apiError('INVALID_ACTION', `Unsupported action: ${action}`));
      } catch (err) {
        const status = Number.isInteger(err?.status) ? err.status : 422;
        const code = typeof err?.code === 'string' ? err.code : 'FEDERATION_ERROR';
        return res.status(status).json(apiError(code, err?.message || 'Request rejected'));
      }
    }

    if (req.method === 'DELETE') {
      if (!checkSameOrigin(req)) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
      }
      const marker = url.searchParams.get('marker') || '';
      try {
        const result = await deleteFederationMarkerRecords(req.env, marker);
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

export default createFederatedEngineeringOsHandler();
