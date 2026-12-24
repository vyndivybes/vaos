/**
 * VAOS V9 IT15 — Enterprise Workforce Orchestration API (/api/workforce-orchestration)
 * Founder-only, same-origin, R2-backed (VAOS_ARTIFACTS). Covers WP01–WP12 at ₹0 additional expenditure.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import {
  IT15_TENANT_ID,
  REPRESENTATIVE_MISSIONS,
  createEnterpriseWorkforceOrchestrationEngine,
} from '../../../platform/workforce/enterprise-workforce-orchestration.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

export function createWorkforceOrchestrationHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  engineFactory = ({ env, now }) => createEnterpriseWorkforceOrchestrationEngine({ bucket: env?.VAOS_ARTIFACTS || null, now }),
  now = () => new Date(),
} = {}) {
  return async function workforceOrchestrationHandler(req, res) {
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
    const tenantId = url.searchParams.get('tenantId') || IT15_TENANT_ID;
    const engine = engineFactory({ env: req.env || {}, now });

    try {
      if (req.method === 'GET') {
        const view = (url.searchParams.get('view') || 'summary').toLowerCase();
        if (view === 'summary') {
          const data = await engine.getCommandCentreSummary({ tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'missions') {
          const status = url.searchParams.get('status') || null;
          const limit = Number(url.searchParams.get('limit') || 50);
          const data = await engine.listMissions({ status, limit, tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'mission') {
          const missionId = url.searchParams.get('missionId') || '';
          if (!missionId) return res.status(422).json(apiError('ORCHESTRATION_MISSION_ID_REQUIRED', 'missionId query param is required'));
          const data = await engine.getMission({ missionId, tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'approvals') {
          const data = await engine.getApprovalQueue({ tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'optimization') {
          const data = await engine.getOptimizationTelemetry({ tenantId });
          return res.status(200).json({ data });
        }
        if (view === 'catalog') {
          return res.status(200).json({
            data: {
              missions: Object.values(REPRESENTATIVE_MISSIONS),
              totalBlueprints: Object.keys(REPRESENTATIVE_MISSIONS).length,
              fabricatedRecords: 0,
            },
          });
        }
        return res.status(422).json(apiError('ORCHESTRATION_VIEW_UNKNOWN', `Unsupported view: ${view}`));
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

      if (action === 'decompose') {
        const data = engine.decomposeFounderInstruction({
          instruction: body.instruction,
          missionCode: body.missionCode,
          priority: body.priority,
          deadline: body.deadline,
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'create_mission') {
        const data = await engine.createMission({
          instruction: body.instruction,
          missionCode: body.missionCode,
          priority: body.priority,
          deadline: body.deadline,
          idempotencyKey: body.idempotencyKey,
          marker: body.marker,
          tenantId: bodyTenant,
        });
        return res.status(data.replayed ? 200 : 201).json({ data });
      }
      if (action === 'execute_mission') {
        const data = await engine.executeMission({
          missionId: body.missionId,
          maxParallel: body.maxParallel,
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'pause_mission' || action === 'resume_mission' || action === 'cancel_mission') {
        const lifecycle = action.replace('_mission', '');
        const data = await engine.transitionMissionLifecycle({
          missionId: body.missionId,
          action: lifecycle,
          reason: body.reason || '',
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'verify_deliverable') {
        const data = await engine.verifyDeliverable({
          missionId: body.missionId,
          taskId: body.taskId,
          checkerId: body.checkerId,
          forceFail: Boolean(body.forceFail),
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'decide_approval') {
        const data = await engine.decideFounderApproval({
          missionId: body.missionId,
          approvalId: body.approvalId,
          decision: body.decision,
          actorRole: body.actorRole || 'FOUNDER',
          notes: body.notes || '',
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'recover_task') {
        const data = await engine.recoverFailedTask({
          missionId: body.missionId,
          taskId: body.taskId,
          reassignTo: body.reassignTo || null,
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'run_qualification_suite') {
        const data = await engine.runSixMissionQualificationSuite({
          marker: body.marker || 'it15_qual_suite',
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }
      if (action === 'delete_mission') {
        const data = await engine.deleteMission({
          missionId: body.missionId,
          marker: body.marker,
          tenantId: bodyTenant,
        });
        return res.status(200).json({ data });
      }

      return res.status(422).json(apiError('ORCHESTRATION_ACTION_UNKNOWN', `Unsupported action: ${action}`));
    } catch (err) {
      const status = Number.isInteger(err?.status) ? err.status : 422;
      return res.status(status).json(apiError(err?.code || 'ORCHESTRATION_ERROR', err?.message || 'Orchestration request failed'));
    }
  };
}

export default createWorkforceOrchestrationHandler();
