/**
 * VAOS V9 IT16A — Legacy Configuration & Integration Reconciliation API (/api/legacy-reconciliation)
 * Founder-only, same-origin, R2-backed (VAOS_ARTIFACTS). Zero destructive removals, ₹0 additional spend.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  IT16A_TENANT_ID,
  createLegacyReconciliationEngine,
} from '../../../platform/reconciliation/legacy-reconciliation-registry.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export function createLegacyReconciliationHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  engineFactory = ({ env, now }) => createLegacyReconciliationEngine({ bucket: env?.VAOS_ARTIFACTS || null, now }),
  now = () => new Date(),
} = {}) {
  return async function legacyReconciliationHandler(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET or POST required'));
    }

    let session = null;
    try { session = getSession(req); } catch {}
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const url = new URL(req.url, 'https://vaos.local');
    const tenantId = url.searchParams.get('tenantId') || IT16A_TENANT_ID;
    const engine = engineFactory({ env: req.env || {}, now });

    try {
      if (req.method === 'GET') {
        const data = await engine.getReconciliationSummary({ tenantId });
        return res.status(200).json({ data });
      }

      // POST: Same-origin + JSON enforcement
      const origin = req.headers?.origin;
      const host = req.headers?.host;
      if (origin && host) {
        let originHost = '';
        try { originHost = new URL(origin).host; } catch {}
        if (originHost && originHost !== host) {
          return res.status(403).json(apiError('CROSS_ORIGIN_FORBIDDEN', 'Same-origin required'));
        }
      }
      const ct = String(req.headers?.['content-type'] || '').toLowerCase();
      if (!ct.includes('application/json')) {
        return res.status(415).json(apiError('UNSUPPORTED_MEDIA_TYPE', 'application/json required'));
      }

      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const bodyTenant = body.tenantId || tenantId;
      const action = String(body.action || '').toUpperCase();

      if (action === 'RECORD_DISPOSITION_OVERRIDE') {
        const data = await engine.recordDispositionOverride({
          tenantId: bodyTenant,
          itemId: body.itemId,
          disposition: body.disposition,
          rationale: body.rationale,
          marker: body.marker || null,
          actor: session.email,
        });
        return res.status(201).json({ data });
      }
      if (action === 'LOCK_IT16A_RECONCILIATION') {
        const data = await engine.lockReconciliationPlan({
          tenantId: bodyTenant,
          label: body.label || 'IT16A_RECONCILIATION_LOCKED',
          marker: body.marker || null,
          actor: session.email,
        });
        return res.status(201).json({ data });
      }
      if (action === 'DELETE_TEST_MARKER') {
        const data = await engine.deleteTestMarker({
          tenantId: bodyTenant,
          marker: body.marker,
        });
        return res.status(200).json({ data });
      }

      return res.status(400).json(apiError('INVALID_ACTION', `Unsupported action: ${action || '(empty)'}`));
    } catch (err) {
      const status = err?.status || 500;
      const code = err?.code || 'LEGACY_RECONCILIATION_ERROR';
      return res.status(status).json(apiError(code, err?.message || 'Reconciliation error'));
    }
  };
}

export default createLegacyReconciliationHandler();
