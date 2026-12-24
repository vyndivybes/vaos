/**
 * VAOS V9 IT16 — Enterprise Decision Intelligence API (/api/decision-intelligence)
 * Founder-only, same-origin, R2-backed (VAOS_ARTIFACTS). Reuses IT15 orchestration
 * telemetry for live KPI, risk, and early-warning intelligence at ₹0 additional spend.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  IT16_TENANT_ID,
  createEnterpriseDecisionIntelligenceEngine,
} from '../../../platform/decision/enterprise-decision-intelligence.mjs';
import { createEnterpriseWorkforceOrchestrationEngine } from '../../../platform/workforce/enterprise-workforce-orchestration.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export function createDecisionIntelligenceHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  engineFactory = ({ env, now }) => {
    const orch = createEnterpriseWorkforceOrchestrationEngine({ bucket: env?.VAOS_ARTIFACTS || null, now });
    return createEnterpriseDecisionIntelligenceEngine({
      bucket: env?.VAOS_ARTIFACTS || null,
      now,
      readOrchestrationSummary: () => orch.getCommandCentreSummary({ tenantId: IT16_TENANT_ID }),
    });
  },
  now = () => new Date(),
} = {}) {
  return async function decisionIntelligenceHandler(req, res) {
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
    const tenantId = url.searchParams.get('tenantId') || IT16_TENANT_ID;
    const engine = engineFactory({ env: req.env || {}, now });

    try {
      if (req.method === 'GET') {
        const view = (url.searchParams.get('view') || 'dashboard').toLowerCase();
        if (view === 'dashboard') {
          const data = await engine.getStrategicDashboard({ tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'indices' || view === 'kpis') {
          const data = await engine.computeEnterpriseIndices({ tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'predictive') {
          const data = await engine.runPredictiveAnalytics({ tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'risks' || view === 'warnings') {
          const data = await engine.getRiskAndEarlyWarnings({ tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'investor' || view === 'feasibility') {
          const data = await engine.getInvestorAndFeasibilityReadiness({ tenantId });
          return res.status(200).json({ data });
        }
        return res.status(422).json(apiError('DECISION_VIEW_UNKNOWN', `Unsupported view: ${view}`));
      }

      // POST — require same-origin & application/json
      let origin = '';
      try { origin = new URL(req.url).origin; } catch {}
      if (!origin || req.headers?.origin !== origin) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin header required'));
      }
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] || '')) {
        return res.status(415).json(apiError('JSON_REQUIRED', 'Content-Type application/json required'));
      }

      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const action = String(body.action || '').toLowerCase();
      const bodyTenant = body.tenantId || tenantId;

      if (action === 'forecast_runway') {
        const data = engine.forecastCashRunway({ ...body, tenantId: bodyTenant });
        return res.status(200).json({ data });
      }
      if (action === 'run_scenario') {
        const data = await engine.runScenarioAnalysis({
          title: body.title,
          baseInputs: body.baseInputs || {},
          marker: body.marker || null,
          tenantId: bodyTenant,
        });
        return res.status(201).json({ data });
      }
      if (action === 'evaluate_decision') {
        const data = await engine.evaluateStrategicDecision({
          title: body.title,
          objective: body.objective,
          options: body.options,
          category: body.category,
          marker: body.marker || null,
          tenantId: bodyTenant,
        });
        return res.status(201).json({ data });
      }
      if (action === 'optimize_capital') {
        const data = engine.optimizeCapitalAllocation({
          totalBudgetInr: body.totalBudgetInr,
          priorities: body.priorities || {},
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'delete_marker') {
        const data = await engine.deleteMarkerRecords({ marker: body.marker, tenantId: bodyTenant });
        return res.status(200).json({ data });
      }

      return res.status(422).json(apiError('DECISION_ACTION_UNKNOWN', `Unsupported action: ${action}`));
    } catch (err) {
      const status = Number.isInteger(err?.status) ? err.status : 422;
      return res.status(status).json(apiError(err?.code || 'DECISION_ERROR', err?.message || 'Decision intelligence request failed'));
    }
  };
}

export default createDecisionIntelligenceHandler();
