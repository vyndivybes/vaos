import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createJarvisGeminiHandler } from './jarvis-gemini.mjs';

const FOUNDER = { email: 'shyamsundhar1982@gmail.com', role: 'founder' };
const ORIGIN = 'https://vaos-staging.vayushastr.workers.dev';

const EXPECTED_35_TOOLS = [
  'navigate_workspace',
  'read_dashboard_state',
  'read_workforce_status',
  'exercise_workforce_role',
  'read_enterprise_bi',
  'set_lifecycle_posture',
  'update_finance_sandbox',
  'set_kpi_display_mode',
  'open_kpi_provenance',
  'adjust_ui_appearance',
  'focus_or_pin_kpi',
  'set_display_sleep',
  'select_digital_employee',
  'get_active_screen_context',
  'run_founder_briefing',
  'open_governed_twin',
  'read_founder_operations',
  'read_project_memory',
  'read_statutory_clocks',
  'read_google_workspace_brief',
  'read_factory_digital_thread',
  'read_automation_stack_status',
  'read_intelligence_and_portfolio',
  'toggle_live_vision',
  'run_gemini_grounded_research',
  'run_structured_extraction',
  'manage_file_search_rag',
  'run_studio_media_generation',
  'run_batch_or_embedding_job',
  'run_adk_multi_agent_panel',
  'recall_enterprise_memory',
  'record_founder_decision',
  'delete_enterprise_memory',
  'read_workforce_accomplishments',
  'run_management_briefing',
  'read_workforce_audit',
  'read_employee_competency_and_sops',
  'manage_workforce_task',
  'read_employee_performance_dashboard',
  'run_workforce_exam_or_certification',
  'decompose_enterprise_mission',
  'manage_enterprise_mission',
  'inspect_mission_status_and_approvals',
  'verify_or_recover_mission_task',
  'read_orchestration_optimization',
  'read_enterprise_kpi_indices',
  'run_financial_and_scenario_forecast',
  'evaluate_strategic_decision',
  'read_risk_and_early_warnings',
  'read_investor_and_feasibility_readiness',
  'read_legacy_reconciliation_plan',
  'read_consolidated_qualification_and_governance',
  'read_engineering_twin_summary',
  'read_product_twin_and_cad_baseline',
  'read_factory_twin_and_bom',
  'run_manufacturing_process_simulation',
  'run_composite_laminate_analysis',
  'read_operational_commissioning_status',
  'read_release_gates_and_rollback_playbook',
  'run_commissioning_readiness_drill',
  'read_federated_engineering_os',
  'record_veloxis_studio_handoff',
  'run_federated_vyndi_sync',
  'read_startup_investor_bank_kpis',
  'compute_bank_cma_and_unit_economics',
  'run_governed_rsi_improvement_cycle',
];

async function getDeclaredTools() {
  let sent = null;
  const handler = createJarvisGeminiHandler({
    getSession: () => FOUNDER,
    inspectAdmission: async () => ({ providerEvidenceReady: true, reason: 'OK' }),
    resolveQuota: () => ({ claim: async () => ({ admitted: true, remaining: { tenant: 999 } }) }),
    fetcher: async (_url, init) => {
      sent = JSON.parse(init.body);
      return new Response(JSON.stringify({ name: 'auth_tokens/qual-35-tools' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  const res = await handler({
    method: 'POST',
    url: `${ORIGIN}/api/jarvis-gemini`,
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: { operation: 'LIVE_TOKEN', voice: 'Kore', tools: true, context: 'VAYUSHASTR qualification' },
    env: { VAOS_JARVIS_GEMINI_CONTROL: 'founder-secure-v1', GEMINI_API_KEY: 'test-key' },
  });
  assert.equal(res.status, 200);
  return sent.bidiGenerateContentSetup.tools[0].functionDeclarations;
}

test('IT13-IT18B: 1-to-1 parity between all 66 declared Live tools and v9-live-runtime.mjs handlers + governance containment', async () => {
  const decls = await getDeclaredTools();
  const declNames = decls.map((d) => d.name);
  assert.equal(declNames.length, 66, 'Expected exactly 66 declared Live tools');
  assert.deepEqual([...declNames].sort(), [...EXPECTED_35_TOOLS].sort(), 'Declared tools must match canonical 66-tool registry');

  const runtimeSrc = fs.readFileSync(path.resolve('apps/web/v9-live-runtime.mjs'), 'utf8');
  const handlerNames = [...runtimeSrc.matchAll(/name\s*===\s*'([a-z0-9_]+)'/g)].map((m) => m[1]);
  assert.equal(handlerNames.length, 66, 'Expected exactly 66 tool handlers in v9-live-runtime.mjs');
  assert.deepEqual([...handlerNames].sort(), [...EXPECTED_35_TOOLS].sort(), 'Runtime handlers must match declared 66 tools 1-to-1');

  // Verify fail-closed fallback for non-allowlisted tools
  assert.match(runtimeSrc, /return\s*\{\s*ok:\s*false,\s*error:\s*'TOOL_NOT_ALLOWLISTED'\s*\}/);

  // Governance containment: no tool handler may ever set businessEffectsExecuted: true or actionAuthorized: true
  assert.doesNotMatch(runtimeSrc, /businessEffectsExecuted\s*:\s*true/);
  assert.doesNotMatch(runtimeSrc, /actionAuthorized\s*:\s*true/);

  // Every declaration must have description and OBJECT parameters schema
  for (const d of decls) {
    assert.ok(typeof d.description === 'string' && d.description.length > 10, `Tool ${d.name} missing description`);
    assert.equal(d.parameters?.type, 'OBJECT', `Tool ${d.name} parameters must be OBJECT`);
  }
});

test('IT13 Item #4: Runtime parameter validation and governance enforcement across mutating/gateway tools', async () => {
  const decls = await getDeclaredTools();
  const byName = new Map(decls.map((d) => [d.name, d]));

  // Verify required parameters are declared on every parameterized tool
  assert.deepEqual(byName.get('exercise_workforce_role').parameters.required, ['employee_id']);
  assert.deepEqual(byName.get('set_lifecycle_posture').parameters.required, ['posture']);
  assert.deepEqual(byName.get('set_kpi_display_mode').parameters.required, ['mode']);
  assert.deepEqual(byName.get('open_kpi_provenance').parameters.required, ['kpi_index']);
  assert.deepEqual(byName.get('recall_enterprise_memory').parameters.required, ['query']);
  assert.deepEqual(byName.get('record_founder_decision').parameters.required, ['statement']);
  assert.deepEqual(byName.get('delete_enterprise_memory').parameters.required, ['kind', 'id']);
  assert.deepEqual([...byName.get('run_gemini_grounded_research').parameters.required].sort(), ['mode', 'query']);
  assert.deepEqual(byName.get('run_structured_extraction').parameters.required, ['text', 'schema_preset']);
  assert.deepEqual(byName.get('manage_file_search_rag').parameters.required, ['query']);
  assert.deepEqual(byName.get('run_studio_media_generation').parameters.required, ['modality', 'prompt']);
  assert.deepEqual(byName.get('run_batch_or_embedding_job').parameters.required, ['job_type', 'payload_summary']);
  assert.deepEqual(byName.get('run_adk_multi_agent_panel').parameters.required, ['mode', 'objective']);
  assert.deepEqual(byName.get('read_employee_competency_and_sops').parameters.required, ['employee_id']);
  assert.deepEqual(byName.get('manage_workforce_task').parameters.required, ['mode']);
  assert.deepEqual(byName.get('read_employee_performance_dashboard').parameters.required, ['employee_id']);
  assert.deepEqual(byName.get('run_workforce_exam_or_certification').parameters.required, ['mode']);

  // Verify unauthorized/non-founder access is blocked at the gateway before any Live tool token is issued
  const unauthHandler = createJarvisGeminiHandler({ getSession: () => null });
  const rUnauth = await unauthHandler({
    method: 'POST',
    url: `${ORIGIN}/api/jarvis-gemini`,
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: { operation: 'LIVE_TOKEN', tools: true },
    env: { VAOS_JARVIS_GEMINI_CONTROL: 'founder-secure-v1' },
  });
  assert.equal(rUnauth.status, 401);

  const nonFounderHandler = createJarvisGeminiHandler({ getSession: () => ({ email: 'other@vayushastr.local' }) });
  const rDenied = await nonFounderHandler({
    method: 'POST',
    url: `${ORIGIN}/api/jarvis-gemini`,
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
    body: { operation: 'LIVE_TOKEN', tools: true },
    env: { VAOS_JARVIS_GEMINI_CONTROL: 'founder-secure-v1' },
  });
  assert.equal(rDenied.status, 403);
});
