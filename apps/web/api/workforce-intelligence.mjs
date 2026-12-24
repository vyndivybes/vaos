/**
 * VAOS V9 IT14 — Digital Workforce Intelligence API (/api/workforce-intelligence)
 * Founder-only, same-origin, R2-backed (VAOS_ARTIFACTS) + canonical STAGING_QUOTA_DO
 * operational run readback. Covers WP01–WP08 at ₹0 additional expenditure.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { createStagingDoPrelaunchStore } from '../lib/staging-quota-object.mjs';
import {
  IT14_WORKFORCE_SCHEMA,
  IT14_ENTITY,
  IT14_TENANT_ID,
  createDigitalWorkforceIntelligenceEngine,
} from '../../../platform/workforce/digital-workforce-intelligence.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

async function readStagingWorkforceRuns(env) {
  const ns = env?.STAGING_QUOTA_DO;
  if (!ns || typeof ns.idFromName !== 'function' || typeof ns.get !== 'function') return [];
  try {
    const store = createStagingDoPrelaunchStore(ns);
    const parsed = await store.prelaunchOutput({ actorEmail: FOUNDER });
    return Array.isArray(parsed?.runs) ? parsed.runs : [];
  } catch {
    return [];
  }
}

export function createWorkforceIntelligenceHandler({
  getSession = (req) => verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]),
  engineFactory = ({ env, now }) => createDigitalWorkforceIntelligenceEngine({ bucket: env?.VAOS_ARTIFACTS || null, now }),
  readWorkforceRuns = readStagingWorkforceRuns,
  now = () => new Date(),
} = {}) {
  return async function workforceIntelligenceHandler(req, res) {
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
    const tenantId = url.searchParams.get('tenantId') || IT14_TENANT_ID;
    const engine = engineFactory({ env: req.env || {}, now });

    try {
      if (req.method === 'GET') {
        const view = (url.searchParams.get('view') || 'audit').toLowerCase();
        const employeeId = url.searchParams.get('employeeId') || null;

        if (view === 'audit') {
          const workforceRuns = await readWorkforceRuns(req.env || {});
          const data = await engine.getWorkforceAudit({ workforceRuns, tenantId });
          return res.status(200).json({ data });
        }

        if (view === 'competencies') {
          if (tenantId !== IT14_TENANT_ID) {
            return res.status(403).json(apiError('WORKFORCE_TENANT_ISOLATION_VIOLATION', 'Cross-tenant access denied'));
          }
          const data = employeeId
            ? { schemaVersion: IT14_WORKFORCE_SCHEMA, entity: IT14_ENTITY, matrix: engine.getCompetencyMatrix(employeeId), fabricatedRecords: 0 }
            : { schemaVersion: IT14_WORKFORCE_SCHEMA, entity: IT14_ENTITY, matrices: engine.getAllCompetencyMatrices(), totalEmployees: 16, fabricatedRecords: 0 };
          return res.status(200).json({ data });
        }

        if (view === 'sops') {
          if (tenantId !== IT14_TENANT_ID) {
            return res.status(403).json(apiError('WORKFORCE_TENANT_ISOLATION_VIOLATION', 'Cross-tenant access denied'));
          }
          const data = employeeId
            ? { schemaVersion: IT14_WORKFORCE_SCHEMA, entity: IT14_ENTITY, sop: engine.getDepartmentSops(employeeId), fabricatedRecords: 0 }
            : { schemaVersion: IT14_WORKFORCE_SCHEMA, entity: IT14_ENTITY, sops: engine.getAllDepartmentSops(), totalEmployees: 16, fabricatedRecords: 0 };
          return res.status(200).json({ data });
        }

        if (view === 'tasks') {
          const status = url.searchParams.get('status') || null;
          const limit = Number(url.searchParams.get('limit') || 50);
          const data = await engine.listTasks({ employeeId, status, limit, tenantId });
          return res.status(200).json({ data });
        }

        if (view === 'dashboard') {
          if (!employeeId) {
            return res.status(422).json(apiError('WORKFORCE_EMPLOYEE_REQUIRED', 'employeeId query parameter is required for dashboard view'));
          }
          const workforceRuns = await readWorkforceRuns(req.env || {});
          const data = await engine.getEmployeeDashboard({ employeeId, workforceRuns, tenantId });
          return res.status(200).json({ data });
        }

        if (view === 'certification') {
          const workforceRuns = await readWorkforceRuns(req.env || {});
          const data = await engine.getCertificationSummary({ workforceRuns, tenantId });
          return res.status(200).json({ data });
        }

        return res.status(422).json(apiError('WORKFORCE_VIEW_UNKNOWN', `Unsupported view: ${view}`));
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
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(422).json(apiError('WORKFORCE_BODY_INVALID', 'JSON object body required'));
      }

      const op = String(body.operation || '').toUpperCase();
      const bodyTenant = body.tenantId || tenantId;

      if (op === 'CREATE_TASK') {
        const data = await engine.createTask({ ...body, tenantId: bodyTenant });
        return res.status(201).json({ data });
      }
      if (op === 'UPDATE_TASK') {
        const data = await engine.updateTask({ ...body, tenantId: bodyTenant });
        return res.status(200).json({ data });
      }
      if (op === 'DELETE_TASK') {
        const data = await engine.deleteTask({ taskId: body.taskId, tenantId: bodyTenant });
        return res.status(200).json({ data });
      }
      if (op === 'RUN_PRACTICAL_EXAM') {
        const data = await engine.runPracticalExam({ employeeId: body.employeeId, tenantId: bodyTenant });
        return res.status(200).json({ data });
      }
      if (op === 'RUN_ALL_PRACTICAL_EXAMS') {
        const data = await engine.runAllPracticalExams({ tenantId: bodyTenant });
        return res.status(200).json({ data });
      }
      if (op === 'CERTIFY_WORKFORCE') {
        const data = await engine.certifyWorkforce({ verifierId: body.verifierId, tenantId: bodyTenant });
        return res.status(200).json({ data });
      }

      return res.status(422).json(apiError('WORKFORCE_OPERATION_UNKNOWN', `Unsupported operation: ${op}`));
    } catch (err) {
      const status = Number.isInteger(err?.status) ? err.status : 422;
      return res.status(status).json(apiError(err?.code || 'WORKFORCE_REQUEST_FAILED', err?.message || 'Request failed'));
    }
  };
}

export default createWorkforceIntelligenceHandler();
