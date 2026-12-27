/**
 * VAOS V9 IT17 — Engineering, Product & Factory Digital Twin API (/api/engineering-twin)
 * Founder-only, fail-closed, R2-persisted, zero fabricated actuals, zero autonomous business writes.
 */
import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { ACTIVE_FACTORY_BASELINE } from '../factory-twin-baseline.mjs';
import { CANONICAL_FACILITY_PLAN } from '../factory-twin-facility-canonical-44x28.mjs';
import { SCENARIO_STAGE_DEFINITIONS } from '../factory-twin-corrected-des-params.mjs';
import {
  AUTHORITATIVE_V28_BASELINE,
  NATIVE_CAD_3D_MANIFEST,
  EBOM_MBOM_RECONCILIATION,
  PLM_LIFECYCLE_STAGES,
  V28_FEA_SCREENING_RECEIPT,
  DIGITAL_THREAD_CHAIN,
  DPP_TRACEABILITY_POLICY,
  buildEngineeringTwinSummary,
  loadEngineeringTwinState,
  executeManufacturingProcessSimulation,
  executeCompositeLaminateAnalysis,
  computeEngineeringManufacturingIntelligence,
  recordSimulationRun,
  proposeEngineeringChangeOrder,
  deleteEngineeringTwinMarkerRecords,
} from '../../../platform/engineering/engineering-product-factory-twin.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function checkSameOrigin(req) {
  const url = URL.canParse(req.url) ? new URL(req.url) : null;
  if (!url) return false;
  const origin = req.headers?.origin || '';
  return origin === url.origin;
}

export function createEngineeringTwinHandler({ sessionVerifier = verifySessionToken } = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Founder sign-in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const url = new URL(req.url);

    if (req.method === 'GET') {
      const view = (url.searchParams.get('view') || 'summary').toLowerCase();
      const { state, backend } = await loadEngineeringTwinState(req.env);

      switch (view) {
        case 'summary':
          return res.status(200).json({ data: await buildEngineeringTwinSummary(req.env) });
        case 'baseline':
          return res.status(200).json({
            data: {
              productBaseline: AUTHORITATIVE_V28_BASELINE,
              factoryBaseline: ACTIVE_FACTORY_BASELINE,
              v28CadProtected: true,
              lockedPhysicalLayoutProtected: true,
              backend,
            },
          });
        case 'cad':
          return res.status(200).json({
            data: {
              manifest: NATIVE_CAD_3D_MANIFEST,
              v28Geometry: AUTHORITATIVE_V28_BASELINE.masterStep,
              keySolids: AUTHORITATIVE_V28_BASELINE.keySolids,
              assemblyScreening: AUTHORITATIVE_V28_BASELINE.assemblyScreening,
            },
          });
        case 'vedm':
          return res.status(200).json({
            data: {
              governance: AUTHORITATIVE_V28_BASELINE.governance,
              knowledgeFeedEndpoint: '/api/engineering-knowledge',
              documentVersionsEndpoint: '/api/v8/document-versions',
              engineeringApproval: 'HUMAN_ONLY',
              ecoProposals: state.ecoProposals,
              backend,
            },
          });
        case 'bom':
          return res.status(200).json({ data: EBOM_MBOM_RECONCILIATION });
        case 'plm':
          return res.status(200).json({
            data: {
              activeStage: 'PROTOTYPE_V28_APPROVED',
              stages: PLM_LIFECYCLE_STAGES,
              ecoProposals: state.ecoProposals,
              productionWriteAuthorized: false,
              backend,
            },
          });
        case 'product':
          return res.status(200).json({
            data: {
              baseline: AUTHORITATIVE_V28_BASELINE,
              feaScreeningReceipt: V28_FEA_SCREENING_RECEIPT,
              baselineCltAnalysis: executeCompositeLaminateAnalysis(),
              cad3d: NATIVE_CAD_3D_MANIFEST.productCadAssets,
            },
          });
        case 'factory':
          return res.status(200).json({
            data: {
              baseline: ACTIVE_FACTORY_BASELINE,
              canonicalPlan: CANONICAL_FACILITY_PLAN,
              stages: SCENARIO_STAGE_DEFINITIONS.map(([stage, machines, batchSize, baseDurationMin, setupDurationMin, continuous]) => ({
                stage, machines, batchSize, baseDurationMin, setupDurationMin, continuous,
              })),
              glbAssets: NATIVE_CAD_3D_MANIFEST.factory3dGlbAssets,
              vyndiSnapshotEndpoint: '/api/factory-vyndi-snapshot',
            },
          });
        case 'thread':
          return res.status(200).json({
            data: {
              chain: DIGITAL_THREAD_CHAIN,
              digitalThreadEndpoint: '/api/factory-digital-thread',
              vyndiSnapshotEndpoint: '/api/factory-vyndi-snapshot',
            },
          });
        case 'dpp':
          return res.status(200).json({ data: DPP_TRACEABILITY_POLICY });
        case 'intelligence':
          return res.status(200).json({ data: computeEngineeringManufacturingIntelligence(state) });
        case 'runs':
          return res.status(200).json({
            data: {
              ecoProposals: state.ecoProposals,
              simulationRuns: state.simulationRuns,
              backend,
            },
          });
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
        if (action === 'run_process_simulation') {
          const result = executeManufacturingProcessSimulation({
            scenario: body.scenario,
            seed: body.seed,
            workingDays: body.workingDays,
            shiftHours: body.shiftHours,
            layupThicknessMm: body.layupThicknessMm,
          });
          const saved = await recordSimulationRun(req.env, {
            tenantId: body.tenantId,
            kind: 'PROCESS_DES_CURE',
            marker: body.marker,
            result,
          });
          return res.status(201).json({ data: saved });
        }

        if (action === 'run_composite_analysis') {
          const result = executeCompositeLaminateAnalysis({
            Nx: body.Nx,
            Ny: body.Ny,
            Nxy: body.Nxy,
            Mx: body.Mx,
            My: body.My,
          });
          const saved = await recordSimulationRun(req.env, {
            tenantId: body.tenantId,
            kind: 'COMPOSITE_CLT',
            marker: body.marker,
            result,
          });
          return res.status(201).json({ data: saved });
        }

        if (action === 'propose_eco') {
          const saved = await proposeEngineeringChangeOrder(req.env, {
            tenantId: body.tenantId,
            changeTicket: body.changeTicket,
            title: body.title,
            rationale: body.rationale,
            reviewedBy: body.reviewedBy,
            targetDomain: body.targetDomain,
            proposedVersion: body.proposedVersion,
            modifications: body.modifications,
          });
          return res.status(201).json({ data: saved });
        }

        if (action === 'attempt_modify_v28_baseline') {
          return res.status(403).json(apiError(
            'V28_BASELINE_READ_ONLY',
            'Approved V28 CAD frameset and locked physical factory layout are strictly read-only.',
          ));
        }

        return res.status(422).json(apiError('INVALID_ACTION', `Unsupported action: ${action}`));
      } catch (err) {
        const status = Number.isInteger(err?.status) ? err.status : 422;
        const code = typeof err?.code === 'string' ? err.code : 'ENGINEERING_TWIN_ERROR';
        return res.status(status).json(apiError(code, err?.message || 'Request rejected'));
      }
    }

    if (req.method === 'DELETE') {
      if (!checkSameOrigin(req)) {
        return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
      }
      const marker = url.searchParams.get('marker') || '';
      try {
        const result = await deleteEngineeringTwinMarkerRecords(req.env, marker);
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

export default createEngineeringTwinHandler();
