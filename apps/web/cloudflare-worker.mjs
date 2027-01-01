import {featureControl} from './lib/feature-flags.mjs';
import {runScheduledKpiRsiSnapshot} from '../../platform/kpi/enterprise-kpi-bank-investor-rsi.mjs';
import {runKpiAnomalyMissionTrigger} from '../../platform/workforce/kpi-anomaly-mission-trigger.mjs';
import {runFounderWorkspaceDigest} from '../../platform/execution/google-founder-daily-brief.mjs';
import googleWorkspace from './api/google-workspace.mjs';
import {runHourlyIncidentAlerts} from '../../platform/execution/slack-incident-observer.mjs';
import {runHourlyCiAlerts} from '../../platform/execution/github-slack-ci.mjs';
import { dispatchInfisicalWatchdog, infisicalDispatchFailureCode } from '../../platform/execution/cloudflare-infisical-dispatch.mjs';
import { runProductionReadOnlyObservation } from '../../platform/execution/production-l5-observer.mjs';
import { getDurableControlService } from './lib/durable-control-provider.mjs';
import { getExecutionEngine } from './lib/execution-provider.mjs';
import { runCloudflareInfisicalHealth, isCloudflareInfisicalHealthEnabled } from '../../platform/execution/cloudflare-infisical-direct-health.mjs';
import login from './api/login.mjs';
import {hardenedRevocationRequired,checkHardenedRevocation} from './lib/session-revocation.mjs';
import session from './api/session.mjs';
import {classifyV8Route,serveV8Home} from './lib/v8-home.mjs';
import {classifyV9Route,serveV9Home} from './lib/v9-home.mjs';
import factoryDigitalThread from './api/factory-digital-thread.mjs';
import factoryVyndiSnapshot from './api/factory-vyndi-snapshot.mjs';
import factoryTwinBridge from './api/factory-twin-bridge.mjs';
import factoryDppSign from './api/factory-dpp-sign.mjs';
import authCutoverReadiness from './api/auth-cutover-readiness.mjs';
import logout from './api/logout.mjs';
import controlPlane from './api/control-plane.mjs';
import intents from './api/intents.mjs';
import qualityRegister from './api/quality-register.mjs';
import approvals from './api/approvals.mjs';
import commissioning from './api/commissioning.mjs';
import activepiecesMcp from './api/activepieces-mcp.mjs';
import {runStirlingLiveQualification} from '../../platform/execution/stirling-live-qualification.mjs';
import stirlingQualification from './api/stirling-qualification.mjs';
import missions from './api/missions.mjs';
import projectSchedule from './api/project-schedule.mjs';
import windmillRuntimeStatus from './api/windmill-runtime-status.mjs';
import windmillScopedRun from './api/windmill-scoped-run.mjs';
import slackAgentStatus from './api/slack-agent-status.mjs';
import workforceAnalytics from './api/workforce-analytics.mjs';
import vyndiDepartmentReport from './api/vyndi-department-report.mjs';
import financeScorecard from './api/finance-scorecard.mjs';
import enterpriseBi from './api/enterprise-bi.mjs';
import founderInbox from './api/founder-inbox.mjs';
import founderAgentReport from './api/founder-agent-report.mjs';
import jarvisProjectMemory from './api/jarvis-project-memory.mjs';
import prelaunchWorkforce from './api/prelaunch-workforce.mjs';
import prelaunchRecovery from './api/prelaunch-recovery.mjs';
import workforceExercise from './api/workforce-exercise.mjs';
import sparkBridge from './api/spark-bridge.mjs';
import jarvisAutonomyInvestigate from './api/jarvis-autonomy-investigate.mjs';
import jarvisL5Sandbox from './api/jarvis-l5-sandbox.mjs';
import jarvisOperationalWatch from './api/jarvis-operational-watch.mjs';
import jarvisGemini from './api/jarvis-gemini.mjs';
import {runHourlyJarvisWatch} from '../../platform/execution/jarvis-operational-watch.mjs';
import {runWindmillProviderHealth} from '../../platform/execution/windmill-production-health.mjs';
import {runHourlyVyndiInternalDraftSync} from '../../platform/execution/jarvis-internal-draft-sync.mjs';
import {runJarvisL5Sandbox} from '../../intelligence/jarvis-l5-sandbox.mjs';
import {runScheduledMarketMonitor} from '../../intelligence/market-monitoring.mjs';
import jarvisAuthorityGraph from './api/jarvis-authority-graph.mjs';
import jarvisSourceAudit from './api/jarvis-source-audit.mjs';
import jarvisG3Readiness from './api/jarvis-g3-readiness.mjs';
import academyEvidence from './api/academy-evidence.mjs';
import durableMemory from './api/durable-memory.mjs';
import intelligenceAcademy from './api/intelligence-academy.mjs';
import { runAcademyStagingCycle } from '../../intelligence/academy/evolution-staging.mjs';
import agUiExchange from './api/ag-ui-exchange.mjs';
import {runScheduledAgentExchange} from '../../platform/execution/jarvis-agent-exchange.mjs';
import engineeringKnowledge from './api/engineering-knowledge.mjs';
import vibpeCopilot from './api/vibpe-copilot.mjs';
import agentDispatch from './api/agent-dispatch.mjs';
import groupPortfolio from './api/group-portfolio.mjs';
import historicalKnowledgeIndex from './api/historical-knowledge-index.mjs';
import historicalKnowledgeSearch from './api/historical-knowledge-search.mjs';
import ontologySourceStatus from './api/ontology-source-status.mjs';
import ontologyHealth from './api/ontology-health.mjs';
import jarvisA01 from './api/jarvis-a01.mjs';
import founderMdIdentity from './api/founder-md-identity.mjs';
import founderSsoStart from './api/founder-sso-start.mjs';
import founderSsoCallback from './api/founder-sso-callback.mjs';
import founderSsoProviderHealth from './api/founder-sso-provider-health.mjs';
import jarvisA03ReadCanary from './api/jarvis-a03-read-canary.mjs';
import jarvisA03Evidence from './api/jarvis-a03-evidence.mjs';
import jarvisA06A10Drill from './api/jarvis-a06-a10-drill.mjs';
import jarvisA01Evidence from './api/jarvis-a01-evidence.mjs';
import nvidiaOntologyReadiness from './api/nvidia-ontology-readiness.mjs';
import {runScheduledOntologyRefresh,ONTOLOGY_REFRESH_CRON} from './lib/ontology-scheduled-refresh.mjs';
import { getEightAgentOperatingService } from './lib/operating-provider.mjs';
import { runScheduledMissionSweep, runDailyWorkforceMission, runDailyQaRecovery } from '../../platform/execution/mission-scheduler.mjs';
import { runA01MissionTick, A01_MISSION_CRON } from '../../platform/execution/jarvis-a01-mission-tick.mjs';
import { readMissionDepartment } from './lib/mission-department-reader.mjs';
import { invokeCloudflareHandler } from './lib/cloudflare-adapter.mjs';
import {runSlackFounderAgent} from '../../platform/execution/slack-founder-agent.mjs';
import {handleSlackEvent} from './api/slack-events.mjs';
import enterpriseOntology from './api/enterprise-ontology.mjs';
import tenantsApi from './api/tenants.mjs';
import v8DocumentVersions from './api/v8-document-versions.mjs';
import enterpriseMemory, { runScheduledEnterpriseBriefings } from './api/enterprise-memory.mjs';
import workforceIntelligence from './api/workforce-intelligence.mjs';
import workforceOrchestration from './api/workforce-orchestration.mjs';
import decisionIntelligence from './api/decision-intelligence.mjs';
import legacyReconciliation from './api/legacy-reconciliation.mjs';
import v9ConsolidatedIntelligence from './api/v9-consolidated-intelligence.mjs';
import engineeringTwin from './api/engineering-twin.mjs';
import operationalCommissioning from './api/operational-commissioning.mjs';
import federatedEngineeringOs from './api/federated-engineering-os.mjs';
import enterpriseKpisRsi from './api/enterprise-kpis-rsi.mjs';
import stage2MakerChecker from './api/stage2-maker-checker.mjs';

export const DEFAULT_API_HANDLERS = Object.freeze({
  // Canonical V9 Core, Auth/SSO & Governance
  '/api/login': login,
  '/api/logout': logout,
  '/api/session': session,
  '/api/founder-md-identity': founderMdIdentity,
  '/api/founder-sso-start': founderSsoStart,
  '/api/founder-sso-callback': founderSsoCallback,
  '/api/founder-sso-provider-health': founderSsoProviderHealth,
  '/api/auth-cutover-readiness': authCutoverReadiness,
  '/api/tenants': tenantsApi,
  '/api/control-plane': controlPlane,
  '/api/commissioning': commissioning,
  // IT12-IT16B JARVIS, Memory, Digital Workforce, Orchestration, Decision & Consolidation
  '/api/jarvis-gemini': jarvisGemini,
  '/api/enterprise-memory': enterpriseMemory,
  '/api/durable-memory': durableMemory,
  '/api/jarvis-project-memory': jarvisProjectMemory,
  '/api/workforce-intelligence': workforceIntelligence,
  '/api/workforce-orchestration': workforceOrchestration,
  '/api/decision-intelligence': decisionIntelligence,
  '/api/legacy-reconciliation': legacyReconciliation,
  '/api/v9-consolidated-intelligence': v9ConsolidatedIntelligence,
  '/api/engineering-twin': engineeringTwin,
  '/api/operational-commissioning': operationalCommissioning,
  '/api/federated-engineering-os': federatedEngineeringOs,
  '/api/enterprise-kpis-rsi': enterpriseKpisRsi,
  '/api/stage2-maker-checker': stage2MakerChecker,
  '/api/missions': missions,
  '/api/prelaunch-workforce': prelaunchWorkforce,
  '/api/prelaunch-recovery': prelaunchRecovery,
  '/api/workforce-analytics': workforceAnalytics,
  '/api/workforce-exercise': workforceExercise,
  '/api/approvals': approvals,
  '/api/intents': intents,
  // VYNDI OS & Enterprise BI
  '/api/enterprise-bi': enterpriseBi,
  '/api/vyndi-department-report': vyndiDepartmentReport,
  '/api/finance-scorecard': financeScorecard,
  '/api/group-portfolio': groupPortfolio,
  '/api/project-schedule': projectSchedule,
  '/api/quality-register': qualityRegister,
  '/api/founder-inbox': founderInbox,
  '/api/founder-agent-report': founderAgentReport,
  // Primary Retained External Connectors (Zero Duplicates)
  '/api/google-workspace/status': googleWorkspace,
  '/api/google-workspace/start': googleWorkspace,
  '/api/google-workspace/callback': googleWorkspace,
  '/api/google-workspace/brief': googleWorkspace,
  '/api/google-workspace/events': googleWorkspace,
  '/api/google-workspace/mail': googleWorkspace,
  '/api/google-workspace/drive': googleWorkspace,
  '/api/google-workspace/reminders': googleWorkspace,
  '/api/activepieces-mcp': activepiecesMcp,
  '/api/activepieces-mcp/start': activepiecesMcp,
  '/api/activepieces-mcp/enroll/start': activepiecesMcp,
  '/api/activepieces-mcp/callback': activepiecesMcp,
  '/api/activepieces-mcp/status': activepiecesMcp,
  '/api/activepieces-mcp/code-recovery': activepiecesMcp,
  '/api/activepieces-mcp/discovery-health': activepiecesMcp,
  '/api/windmill-runtime-status': windmillRuntimeStatus,
  '/api/windmill-scoped-run': windmillScopedRun,
  '/api/slack-agent-status': slackAgentStatus,
  '/api/stirling-qualification/status': stirlingQualification,
  // 8 Best-in-Class Retained Qualification, Governance & Ontology Modules
  '/api/intelligence-academy': intelligenceAcademy,
  '/api/academy-evidence': academyEvidence,
  '/api/jarvis-a01': jarvisA01,
  '/api/jarvis-a01-evidence': jarvisA01Evidence,
  '/api/jarvis-a03-evidence': jarvisA03Evidence,
  '/api/jarvis-a03-read-canary': jarvisA03ReadCanary,
  '/api/jarvis-a06-a10-drill': jarvisA06A10Drill,
  '/api/jarvis-g3-readiness': jarvisG3Readiness,
  '/api/jarvis-authority-graph': jarvisAuthorityGraph,
  '/api/jarvis-operational-watch': jarvisOperationalWatch,
  '/api/jarvis-source-audit': jarvisSourceAudit,
  '/api/jarvis-l5-sandbox': jarvisL5Sandbox,
  '/api/jarvis-autonomy-investigate': jarvisAutonomyInvestigate,
  '/api/historical-knowledge-index': historicalKnowledgeIndex,
  '/api/historical-knowledge-search': historicalKnowledgeSearch,
  '/api/ontology/health': ontologyHealth,
  '/api/ontology/source-status': ontologySourceStatus,
  '/api/enterprise-ontology': enterpriseOntology,
  '/api/nvidia/ontology/readiness': nvidiaOntologyReadiness,
  '/api/spark-bridge': sparkBridge,
  '/api/ag-ui/agent-exchange': agUiExchange,
  // IT17 Read-Only Engineering, VEDM & Digital Product Passport Feeds (V28 CAD Protected)
  '/api/engineering-knowledge': engineeringKnowledge,
  '/api/vibpe-copilot': vibpeCopilot,
  '/api/agent-dispatch': agentDispatch,
  '/api/factory-dpp-sign': factoryDppSign,
  '/api/factory-digital-thread': factoryDigitalThread,
  '/api/factory-vyndi-snapshot': factoryVyndiSnapshot,
  '/api/factory-twin-bridge': factoryTwinBridge,
  '/api/v8/document-versions': v8DocumentVersions,
});

// IT16B: All legacy V3 & legacy V8 Factory/Spatial/Visual routes now redirect cleanly to V9
const LEGACY_V8_REDIRECTS = new Map([
  ['/v3', '/v9'],
  ['/v3/', '/v9'],
  ['/v3/index.html', '/v9'],
  ['/visual-command', '/v9'],
  ['/visual-command.html', '/v9'],
  ['/spatial-command', '/v9'],
  ['/spatial-command.html', '/v9'],
  ['/factory-twin', '/v9'],
  ['/factory-twin.html', '/v9'],
]);

function loginRedirect(request) {
  return Response.redirect(new URL('/login', request.url), 307);
}

function jsonError(status, code, message) {
  return new Response(JSON.stringify({
    error: { code, message },
  }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function uncachedWorkspaceAsset(path, response) {
  const isWorkspaceHtml = [
    '/v3', '/v3/', '/v3/index.html',
    '/factory-command-v5', '/factory-command-v5.html',
    '/factory-twin', '/factory-twin.html',
    '/product-twin', '/product-twin.html',
    '/workspace', '/workspace.html',
    '/skills', '/skills.html',
    '/mission-status', '/mission-status.html',
    '/agent-supervision', '/agent-supervision.html',
    '/founder-console', '/founder-console.html',
    '/workforce-analytics', '/workforce-analytics.html',
    '/prelaunch-workspace.html', '/engineering-viewer.html',
    '/visual-command.html',
    '/visual-intelligence', '/visual-intelligence.html',
    '/market-intelligence.html',
    '/neural-knowledge', '/neural-knowledge.html',
    '/spatial-command', '/spatial-command.html',
    '/agent-exchange', '/agent-exchange.html',
    '/jarvis-l5-sandbox.html', '/vaea-workbench', '/vaea-workbench/', '/vaea-workbench/index.html',
    '/jarvis-multimodal.html', '/tenants.html', '/slack-qualification.html', '/jarvis-a03-canary.html',
    '/jarvis-a06-a10.html', '/workforce-exercise.html',
  ].includes(path);
  const isExecutableModule = path.endsWith('.mjs') || path.endsWith('.js');
  const isWorkspaceStylesheet = path.endsWith('.css');
  if (!isWorkspaceHtml && !isExecutableModule && !isWorkspaceStylesheet) return response;

  const headers = new Headers(response.headers);
  if (isWorkspaceHtml) {
    // Sensitive or version-selecting HTML is always fetched fresh.
    headers.set('Cache-Control', 'no-store, max-age=0');
    headers.set('Pragma', 'no-cache');
    headers.set('Expires', '0');
  } else {
    // Browser may retain bytes but MUST validate before reusing JS/CSS after
    // a deployment. Preserve the origin ETag / Last-Modified validators.
    // No max-age or immutable caching for unversioned workspace imports.
    headers.set('Cache-Control', 'private, no-cache, must-revalidate');
    headers.delete('Pragma');
    headers.delete('Expires');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function isLegacyRoute(pathname) {
  return ['/house', '/range'].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function createCloudflareApp({
  apiHandlers = DEFAULT_API_HANDLERS,
  assetFetcher,
  runtimeEnv,
} = {}) {
  if (typeof assetFetcher !== 'function') {
    throw new Error('CLOUDFLARE_ASSET_FETCHER_REQUIRED');
  }

  return Object.freeze({
    async fetch(request) {
      const url = new URL(request.url);
      const path = url.pathname;

      if (['/factory-command-v5','/factory-command-v5/','/factory-command-v5.html','/factory-command-v5.html/'].includes(path)) {
        return new Response('<!doctype html><title>Factory Twin</title><script type=module src="/v8-factory-redirect.mjs"></script><a href="/v8#factory/0">Open Factory Twin</a>', {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'"}});
      }
      const legacyTarget = LEGACY_V8_REDIRECTS.get(path);
      if (legacyTarget) {
        return Response.redirect(new URL(legacyTarget, request.url), 307);
      }
      if (path === '/' || isLegacyRoute(path)) {
        return loginRedirect(request);
      }

      const readAuthenticatedSession=async original=>{
        const handler=apiHandlers['/api/session'];
        if(!handler)throw Error('SESSION_VERIFIER_UNAVAILABLE');
        if(hardenedRevocationRequired(runtimeEnv)){
          const checked=await checkHardenedRevocation(original.headers.get('cookie')||'',runtimeEnv?.VAOS_ARTIFACTS);
          if(checked.revoked)return null;
        }
        const sessionRequest=new Request(new URL('/api/session',original.url),{method:'GET',headers:original.headers});
        const verified=await invokeCloudflareHandler(handler,sessionRequest,runtimeEnv);
        if(verified.status===401||verified.status===403)return null;
        if(verified.status!==200)throw Error('SESSION_VERIFIER_UNAVAILABLE');
        return verified.json();
      };

      const v9Route=classifyV9Route(request,runtimeEnv);
      if(v9Route){
        const response=await serveV9Home({request,kind:v9Route,assetFetcher,env:runtimeEnv,readSession:readAuthenticatedSession});
        if(response)return response;
      }

      const v8Route=classifyV8Route(request,runtimeEnv);
      if(v8Route){
        const response=await serveV8Home({request,kind:v8Route,assetFetcher,env:runtimeEnv,readSession:readAuthenticatedSession});
        if(response)return response;
      }

      if (path === '/api' || path.startsWith('/api/')) {
        const handler = apiHandlers[path];
        if (!handler) return jsonError(404, 'NOT_FOUND', 'API route not found');
        if(hardenedRevocationRequired(runtimeEnv)){
          try{
            const checked=await checkHardenedRevocation(request.headers.get('cookie')||'',runtimeEnv?.VAOS_ARTIFACTS);
            if(checked.revoked)return jsonError(401,'SESSION_REVOKED','Session is no longer valid');
          }catch{
            return jsonError(503,'SESSION_REVOCATION_UNAVAILABLE','Authentication verification unavailable');
          }
        }
        return invokeCloudflareHandler(handler, request, runtimeEnv);
      }

      const assetResponse = await assetFetcher(request);
      if (assetResponse.status !== 404) return uncachedWorkspaceAsset(path, assetResponse);

      // Missing executable modules must never be redirected to HTML/login.
      // Browser module loaders reject HTML; surface a real 404 for diagnosis.
      if (/\.(?:mjs|js)$/i.test(path)) {
        return new Response('JavaScript module not found', {
          status: 404,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }
      return loginRedirect(request);
    },
  });
}

import { dispatchScheduledRoutes } from './lib/scheduled-routing.mjs';

const logicalWorker = {
  async scheduled(_controller, env, ctx) {
    // Dual-Loop Autonomous Intelligence Evolution Engine (piggybacks on existing hourly 0 * * * * cron; 24 runs/day, â‚¹0 free-tier).
    if (_controller?.cron === '0 * * * *') {
      const evoTask = (async () => {
        // Bounded public synthetic train-only staging. Independent evaluator is
        // intentionally not connected; no model call or autonomous promotion.
        const res = await runAcademyStagingCycle({
          r2Bucket: env?.VAOS_ARTIFACTS || null,
          ownerId: `cron-${_controller.scheduledTime || Date.now()}`,
        });
        console.log('VAOS_EVOLUTION_CYCLE', JSON.stringify({
          status: res.status,
          cyclesCompleted: res.checkpoint?.state?.cyclesCompleted ?? 0,
          stagedSamples: res.cycle?.ingestStats?.accepted ?? 0,
          examinationCycles: res.checkpoint?.state?.examinationCycles ?? 0,
          modelInvocation: false,
          targetRole: res.cycle?.targetRole ?? null,
          r2PersistenceActive: Boolean(env?.VAOS_ARTIFACTS),
          externalWriteAuthorized: false,
          physicalOtAuthorized: false,
        }));
        const briefRes = await runScheduledEnterpriseBriefings({ env });
        console.log('VAOS_IT13_SCHEDULED_BRIEFINGS', JSON.stringify(briefRes));
        const kpiCronRes = await runScheduledKpiRsiSnapshot({ env, scheduledTime: _controller.scheduledTime });
        console.log('VAOS_IT18C_SCHEDULED_KPI_SNAPSHOT', JSON.stringify(kpiCronRes));
        const anomalyRes = await runKpiAnomalyMissionTrigger({
          kpiSnapshot: kpiCronRes?.snapshot || kpiCronRes || null,
          env,
          scheduledTime: _controller.scheduledTime,
        });
        console.log('VAOS_V9_KPI_ANOMALY_MISSION_TRIGGER', JSON.stringify(anomalyRes));
      })().catch(() => console.warn('VAOS_EVOLUTION_CYCLE_HOLD'));
      if (ctx?.waitUntil) ctx.waitUntil(evoTask);
    }
    // Dedicated Windmill GET-only production health, with no code or business job dispatch.
    if(_controller?.cron === '*/5 * * * *') {
      const task=runWindmillProviderHealth({env,scheduledTime:_controller.scheduledTime})
       .then(async result=>{
         const receipt={
           scheduledAt:new Date(_controller.scheduledTime).toISOString(),
           status:result.status,
           reason:result.reason||null,
           configurationProblems:result.configurationProblems||[],
           providerEnabled:result.providerEnabled===true,
           productionActivation:false,businessWritesAllowed:false,
         };
         const payload=JSON.stringify(receipt);
         console.log('VAOS_WINDMILL_PRODUCTION_HEALTH',payload);
         try{
           await env?.VAOS_ARTIFACTS?.put('runtime/windmill/last-health.json',payload,
             {httpMetadata:{contentType:'application/json'}});
         }catch{console.warn('VAOS_WINDMILL_HEALTH_RECEIPT_UNAVAILABLE');}
       });
      if(ctx?.waitUntil)ctx.waitUntil(task);else await task;
      return;
    }
    // Isolated founder-commissioned A01 read-only mission tick; never invokes watchdog,
    // AI inference, generic enterprise tasks or any production domain mutation.
    if (_controller?.cron === A01_MISSION_CRON) {
      const task=runA01MissionTick({
        control:featureControl(env,'VAOS_A01_MISSION_CONTROL'),
        service:getEightAgentOperatingService(env),
        readDepartment:input=>readMissionDepartment({...input,env}),
        runSweep:runScheduledMissionSweep,
      }).then(async result=>{
        console.log('VAOS_JARVIS_A01_MISSION_TICK',JSON.stringify(result));
        if(result.status==='HOLD')throw Error('VAOS_JARVIS_A01_HOLD');
        if(result.status==='NO_A01_RUNNABLE_WORK'){
          const daily=await runDailyWorkforceMission({
            control:featureControl(env,'VAOS_DAILY_WORKFORCE_CONTROL'),
            service:getEightAgentOperatingService(env),
            readDepartment:input=>readMissionDepartment({...input,env}),
            scheduledTime:_controller.scheduledTime,
          });
          console.log('VAOS_DAILY_WORKFORCE_MISSION',JSON.stringify(daily));
          if(daily.status==='CORRECTION_REQUIRED')throw Error('VAOS_DAILY_WORKFORCE_CORRECTION_REQUIRED');
        }
      });
      if(ctx?.waitUntil)ctx.waitUntil(task);
      else await task;
      return;
    }
    // Dedicated signed-reader cron cannot dispatch any existing hourly mission or watchdog.
    if (_controller?.cron===ONTOLOGY_REFRESH_CRON) {
      const ontology=runScheduledOntologyRefresh({env,scheduledTime:_controller.scheduledTime})
       .then(async result=>{
        // Persist bounded codes only: no ERP rows, receipt bytes or credentials.
        const safe={checkedAt:new Date().toISOString(),status:result.status,
          reason:result.reason||null,sources:result.sources,
          agentUsable:false,actionAuthorized:false,productionWriteAuthorized:false};
        try{await env.VAOS_ARTIFACTS?.put('runtime/ontology/last-refresh.json',
          JSON.stringify(safe),{httpMetadata:{contentType:'application/json'}});}
        catch{console.warn('VAOS_ONTOLOGY_DIAGNOSTIC_STORE_UNAVAILABLE');}
        console.log('VAOS_ONTOLOGY_SCHEDULED_REFRESH',JSON.stringify(safe));
        if(result.status==='HOLD')throw Error('VAOS_ONTOLOGY_REFRESH_HOLD');
       });
      const agentExchange=Promise.resolve().then(()=>runScheduledAgentExchange({
        env,cron:_controller?.cron,scheduledTime:_controller?.scheduledTime
      })).then(result=>{
        if(result.status!=='SKIP')console.log('VAOS_AGENT_EXCHANGE_DIGEST',JSON.stringify(result));
      }).catch(()=>console.warn('VAOS_AGENT_EXCHANGE_DIGEST_HOLD'));
      const task=Promise.allSettled([ontology,agentExchange]).then(([result])=>{
        if(result.status==='rejected')throw result.reason;
      });
      if(ctx?.waitUntil)ctx.waitUntil(task);
      else await task;
      return;
    }
    // Keep the existing mission sweep independent from Infisical health dispatch.
    const mission = Promise.resolve().then(async () => {
      const service=getEightAgentOperatingService(env);
      if(_controller?.cron==='0 * * * *'){
        const recovery=await runDailyQaRecovery({service,control:featureControl(env,'VAOS_DAILY_WORKFORCE_CONTROL'),scheduledTime:_controller.scheduledTime});
        console.log('VAOS_DAILY_QA_RECOVERY',JSON.stringify(recovery));
        if(recovery.status==='HOLD')throw Error('VAOS_DAILY_QA_RECOVERY_HOLD');
      }
      return runScheduledMissionSweep({
        service,
        maxMissions: 2,
        maxHandoffs: 2,
        readDepartment: input => readMissionDepartment({ ...input, env }),
      });
    }).then((summary) => {
      console.log('VAOS_SAFE_MISSION_SWEEP', JSON.stringify(summary));
    });
    // Native canary is explicitly opt-in; preserve the existing route until
    // the scoped Cloudflare bootstrap keys and Supabase RPC migration qualify.
    const directWatchdog = isCloudflareInfisicalHealthEnabled(env);
    const watchdog = (directWatchdog
      ? runCloudflareInfisicalHealth({env,scheduledTime:_controller?.scheduledTime})
      : dispatchInfisicalWatchdog({
          token:env.VAOS_GITHUB_WATCHDOG_DISPATCH_TOKEN,
          scheduledTime:_controller?.scheduledTime,
        })
    ).then(result=>{
      if(directWatchdog){
        if(result.status!=='healthy')throw new Error('INFISICAL_DIRECT_HEALTH_NOT_VERIFIED');
        console.log('VAOS_INFISICAL_DIRECT_HEALTH',JSON.stringify({
          status:'healthy',scheduledTime:result.scheduledTime,
          productionActivation:false,
        }));
      }else{
        console.log('VAOS_INFISICAL_CRON_DISPATCH',JSON.stringify({
          status:result.status,scheduledTime:_controller?.scheduledTime||null,
        }));
        if(result.status!=='accepted')throw new Error('VAOS_INFISICAL_CRON_DISPATCH_UNCONFIGURED');
      }
    }).catch(error=>{
      if(directWatchdog){
        const code=typeof error?.code==='string'&&/^INFISICAL_DIRECT_[A-Z_]+$/.test(error.code)
          ?error.code:'INFISICAL_DIRECT_FAILED';
        console.error('VAOS_INFISICAL_DIRECT_HEALTH_FAILED',code);
      }else{
        console.error('VAOS_INFISICAL_CRON_DISPATCH_FAILED',infisicalDispatchFailureCode(error));
      }
      throw new Error('VAOS_INFISICAL_WATCHDOG_FAILED');
    });
    const productionObservation=Promise.resolve().then(async()=>{
      // Existing kill switch: absent/OFF skips the observer entirely.
      // Shadow assesses only stored workforce readiness; no jobs or VYNDI.
      if(!['read-only-v1','shadow-v1'].includes(featureControl(env,'VAOS_PRODUCTION_OBSERVER_CONTROL')))return;
      const result=await runProductionReadOnlyObservation({
        controlService:getDurableControlService(env),
        executionEngine:featureControl(env,'VAOS_PRODUCTION_OBSERVER_CONTROL')==='read-only-v1'
          ?getExecutionEngine(env):undefined,
        mode:()=>featureControl(env,'VAOS_PRODUCTION_OBSERVER_CONTROL'),
      });
      console.log('VAOS_PRODUCTION_L5_OBSERVATION',JSON.stringify(result));
      if(result.status==='HOLD')throw new Error('PRODUCTION_OBSERVATION_HOLD');
    }).catch(()=>console.warn('VAOS_PRODUCTION_L5_OBSERVATION_HOLD'));
    const synthetic = Promise.resolve().then(async()=>{
      if(featureControl(env,'ACTIVEPIECES_SYNTHETIC_QUALIFY')!=='approved-20261009')return;
      const ns=env.ACTIVEPIECES_HANDSHAKE;
      if(!ns)throw new Error('AP_SYNTHETIC_BINDING_UNAVAILABLE');
      const stub=ns.get(ns.idFromName('vaos-activepieces-v1'));
      const result=await stub.qualifyScheduledOnce();
      // Status is safe for audit; never log OAuth secrets or provider responses.
      console.log('VAOS_ACTIVEPIECES_SYNTHETIC_QUALIFICATION',JSON.stringify({
        status:result.status,phase:result.phase||null,reason:result.reason||null,
        checksumVerified:result.checksumVerified===true,
        markerVerified:result.markerVerified===true,auditOk:result.audit?.ok===true
      }));
    }).catch(()=>{
      console.warn('VAOS_ACTIVEPIECES_SYNTHETIC_QUALIFICATION_UNAVAILABLE');
    });
    const stirling = Promise.resolve().then(async()=>{
      if(featureControl(env,'STIRLING_SYNTHETIC_QUALIFY')!=='approved-20261010')return;
      const report=await runStirlingLiveQualification({env});
      // Only bounded machine-readable outcome fields; no API keys, tokens or PDF bytes.
      console.log('VAOS_STIRLING_CLOUD_QUALIFICATION',JSON.stringify({
        status:report.status,reason:report.reason||null,
        auditVerified:report.auditVerified===true,productionActivation:false,
      }));
    }).catch(error=>{
      const code=typeof error?.code==='string'&&/^STIRLING_[A-Z0-9_]+$/.test(error.code)
        ?error.code:'STIRLING_LIVE_UNAVAILABLE';
      console.warn('VAOS_STIRLING_CLOUD_QUALIFICATION_HOLD',code);
    });
    const githubCiAlert = Promise.resolve().then(async()=>{
      if(env.VAOS_GITHUB_SLACK_CONTROL!=='failure-alerts-v1')return;
      const result=await runHourlyCiAlerts(env);
      console.log('VAOS_GITHUB_CI_HOURLY',JSON.stringify(result));
    }).catch(()=>console.warn('VAOS_GITHUB_CI_HOURLY_HOLD'));
    const incidentAlert = Promise.resolve().then(async()=>{
      if(env.VAOS_INCIDENT_SLACK_CONTROL!=='read-only-v1')return;
      const result=await runHourlyIncidentAlerts(env);
      console.log('VAOS_INCIDENT_HOURLY',JSON.stringify(result));
    }).catch(()=>console.warn('VAOS_INCIDENT_HOURLY_HOLD'));
    const googleDigest=Promise.resolve().then(async()=>{
      if(env.VAOS_GOOGLE_BRIEF_CONTROL!=='founder-daily-readonly-v1')return;
      const result=await runFounderWorkspaceDigest(env);
      console.log('VAOS_GOOGLE_DAILY_BRIEF',JSON.stringify(result));
    }).catch(()=>console.warn('VAOS_GOOGLE_DAILY_BRIEF_HOLD'));
    const slackAgent = Promise.resolve().then(async()=>{
      if(featureControl(env,'VAOS_SLACK_AGENT_CONTROL')!=='founder-readonly-v1')return;
      const result=await runSlackFounderAgent({env});
      const status={status:result.status,processed:result.processed||0,route:result.route||null,
        reason:null,actionAuthorized:false,checkedAt:new Date().toISOString()};
      try{await env.VAOS_ARTIFACTS?.put('runtime/slack-agent/status.json',JSON.stringify(status),
        {httpMetadata:{contentType:'application/json'}});}catch{}
      console.log('VAOS_SLACK_FOUNDER_AGENT',JSON.stringify(status));
    }).catch(async error=>{
      const reason=typeof error?.message==='string'&&/^SLACK_[A-Z_]+$/.test(error.message)?error.message:'SLACK_AGENT_UNAVAILABLE';
      try{await env.VAOS_ARTIFACTS?.put('runtime/slack-agent/status.json',JSON.stringify({
        status:'HOLD',processed:0,route:null,reason,actionAuthorized:false,checkedAt:new Date().toISOString()
      }),{httpMetadata:{contentType:'application/json'}});}catch{}
      console.warn('VAOS_SLACK_FOUNDER_AGENT_HOLD',reason);
    });
    const marketMonitor=Promise.resolve().then(()=>runScheduledMarketMonitor({
      env,scheduledTime:_controller?.scheduledTime,
      controlValue:featureControl(env,'VAOS_MARKET_MONITOR_CONTROL')
    })).then(result=>console.log('VAOS_DAILY_MARKET_MONITOR',JSON.stringify({
      status:result.status,checkedAt:result.collectedAt||null,
      sourceStatus:result.evidence?.sourceQualification||null,
      demandForecastQualified:false,actionAuthorized:false
    }))).catch(()=>console.warn('VAOS_DAILY_MARKET_MONITOR_HOLD'));
    // JIX reuses the existing ten-minute trigger at 08:05 daily,
    // 08:15 Monday and 08:35 on the 1st (IST). Never block mission execution.
    // Founder-commissioned zero-provider-cost L5 policy rehearsal. It never imports an
    // execution adapter, reads company data, writes storage or claims live source authority.
    const l5Simulation=Promise.resolve().then(()=>{
      if(_controller?.cron!=='0 * * * *'||featureControl(env,'VAOS_L5_SIMULATION_CONTROL')!=='founder-l5-simulation-v1')return;
      const run=runJarvisL5Sandbox();
      console.log('VAOS_JARVIS_L5_SANDBOX_HOURLY',JSON.stringify({
        status:run.status,simulatedMutations:run.simulatedMutations,
        productionMutations:run.productionMutations,externalCalls:run.externalCalls,
        inferenceCalls:run.inferenceCalls,productionWriteAuthorized:false
      }));
    }).catch(()=>console.warn('VAOS_JARVIS_L5_SANDBOX_HOURLY_HOLD'));
    // Autonomous operational-health readback: one bounded hourly VAOS/provider
    // snapshot; sanitized R2 evidence only, never dispatch business actions.
    const operationalWatch=Promise.resolve().then(async()=>{
      const result=await runHourlyJarvisWatch({
        env,cron:_controller?.cron,scheduledTime:_controller?.scheduledTime
      });
      if(result.status!=='SKIP'&&result.status!=='DISABLED')
        console.log('VAOS_JARVIS_OPERATIONAL_WATCH',JSON.stringify(result));
      // Signed VYNDI internal drafts are strictly sequenced AFTER a verified R2
      // hourly archive. Source/test data never become operational ERP truth.
      if(result.status==='ARCHIVED'||result.status==='ALREADY_ARCHIVED'){
        const sync=await runHourlyVyndiInternalDraftSync({
          env,cron:_controller?.cron,scheduledTime:_controller?.scheduledTime,
        });
        if(sync.status!=='DISABLED'&&sync.status!=='SKIP')
          console.log('VAOS_VYNDI_INTERNAL_DRAFT_SYNC',JSON.stringify(sync));
      }
    }).catch(()=>console.warn('VAOS_JARVIS_OPERATIONAL_WATCH_HOLD'));
    // Settle both tasks before surfacing a failure; a failed watchdog cannot
    // terminate an otherwise pending mission sweep.
    // Preserve the independently qualified four-provider scheduling contract.
    const scheduledCore = Promise.allSettled([mission,watchdog,synthetic,stirling]).then(results=>{
      if(results.slice(0,2).some(result=>result.status==='rejected'))throw new Error('VAOS_SCHEDULED_TASK_FAILED');
    });
    // Keep the optional, fail-closed observer within waitUntil without changing
    // any existing mission/watchdog/synthetic/Stirling result semantics.
    const task = Promise.allSettled([scheduledCore,productionObservation,slackAgent,githubCiAlert,incidentAlert,googleDigest,marketMonitor,l5Simulation,operationalWatch]).then(results=>{
      if(results[0].status==='rejected')throw new Error('VAOS_SCHEDULED_TASK_FAILED');
    });

    if (ctx?.waitUntil) ctx.waitUntil(task);
    else await task;
  },

  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname === '/api/slack/events') {
      return handleSlackEvent(request, env, ctx);
    }
    if (!env?.ASSETS || typeof env.ASSETS.fetch !== 'function') {
      return jsonError(503, 'ASSET_BINDING_UNAVAILABLE', 'Static asset binding is unavailable');
    }

    return createCloudflareApp({
      apiHandlers: DEFAULT_API_HANDLERS,
      assetFetcher: (assetRequest) => env.ASSETS.fetch(assetRequest),
      runtimeEnv: env,
    }).fetch(request);
  },
};

export default {
  ...logicalWorker,
  async scheduled(controller, env, ctx) {
    return dispatchScheduledRoutes(controller, env, ctx, logicalWorker.scheduled);
  },
};
