/**
 * VAOS V9 IT19 — Stage 2 Supervised Maker-Checker Draft Canary API
 * Route: /api/stage2-maker-checker
 * Founder-only, same-origin CSRF on POST, strict SoD enforcement, R2-persisted.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  approveStage2Draft,
  cleanupStage2TestRecords,
  getStage2CanaryStatus,
  proposeStage2Draft,
  rejectStage2Draft,
} from '../../../platform/execution/stage2-maker-checker-canary.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function checkSameOrigin(req) {
  const url = URL.canParse(req.url) ? new URL(req.url) : null;
  if (!url) return false;
  return (req.headers?.origin || '') === url.origin;
}

export function createStage2MakerCheckerHandler({
  sessionVerifier = verifySessionToken,
  operationalWriteClientFactory,
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Founder sign-in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    try {
      if (req.method === 'GET') {
        return res.status(200).json({ data: await getStage2CanaryStatus(req.env) });
      }

      if (req.method !== 'POST') {
        return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'Only GET and POST are supported'));
      }

      if (!checkSameOrigin(req)) {
        return res.status(403).json(apiError('CSRF_ORIGIN_MISMATCH', 'Same-origin header required'));
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const action = String(body.action || '').trim();

      if (action === 'propose_draft') {
        const result = await proposeStage2Draft(req.env, body, {
          requestedBy: body.requestedBy || session.email,
        });
        return res.status(201).json({ data: result });
      }

      if (action === 'approve_draft') {
        const client = operationalWriteClientFactory
          ? operationalWriteClientFactory(req.env)
          : undefined;
        const result = await approveStage2Draft(req.env, body, {
          approvedBy: body.approvedBy || session.email,
          operationalWriteClient: client,
        });
        return res.status(200).json({ data: result });
      }

      if (action === 'reject_draft') {
        const result = await rejectStage2Draft(req.env, body, {
          rejectedBy: body.rejectedBy || session.email,
        });
        return res.status(200).json({ data: result });
      }

      if (action === 'cleanup_test_records') {
        const result = await cleanupStage2TestRecords(req.env, body.testMarker);
        return res.status(200).json({ data: result });
      }

      return res.status(400).json(apiError('STAGE2_UNKNOWN_ACTION', `Unknown action: ${action}`));
    } catch (err) {
      const status = Number.isInteger(err?.status) ? err.status : 500;
      const code = err?.code || 'STAGE2_INTERNAL_ERROR';
      return res.status(status).json(apiError(code, err?.message || 'Stage 2 maker-checker error'));
    }
  };
}

export default createStage2MakerCheckerHandler();
