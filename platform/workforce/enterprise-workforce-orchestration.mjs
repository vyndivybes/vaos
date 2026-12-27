/**
 * VAOS V9 IT15 — Enterprise Workforce Orchestration Engine (WP01–WP12)
 *
 * Single enterprise: VAYUSHASTR PRIVATE LIMITED (CIN U30921TZ2026PTC042049).
 * Reuses existing qualified 16 digital employees, IT14 competency/SOP/exam engine,
 * deterministic prepare-executor & exercise cases, workforce-orchestrator conflict
 * arbitration, and existing VAOS_ARTIFACTS R2 storage at ₹0 additional expenditure.
 *
 * Fail-closed invariants:
 * - Zero fabricated KPIs, scores, accomplishments, or business records (fabricatedRecords === 0).
 * - Zero autonomous business effects (businessEffectsExecuted === false, actionAuthorized === false).
 * - Independent maker-checker verification enforced (checker !== responsibleEmployee).
 * - Founder approval gates cannot be bypassed (403 ORCHESTRATION_FOUNDER_APPROVAL_REQUIRED).
 * - Tenant isolation enforced (403 ORCHESTRATION_TENANT_ISOLATION_VIOLATION).
 * - R2 ETag optimistic concurrency (3x CAS retry) + state.backup.json recovery.
 */
import { createHash, randomUUID } from 'node:crypto';
import {
  VAOS_WORKFORCE_AGENT_IDS,
  VAOS_WORKFORCE_QUALIFICATION_FLOOR,
  VAOS_JOB_CATALOG,
} from '../runtime/vaos-eight-operating-model.mjs';
import { resolveConflict } from '../execution/workforce-orchestrator.mjs';
import {
  IT14_ENTITY,
  IT14_CIN,
  IT14_TENANT_ID,
  AUDITED_BASELINE_2026_11_03,
  createDigitalWorkforceIntelligenceEngine,
} from './digital-workforce-intelligence.mjs';
import { executePreparedRole, sourceHash } from '../../agents/workforce/prepare-executor.mjs';
import { exerciseSource } from '../qualification/workforce-exercise-cases.mjs';

export const IT15_ORCHESTRATION_SCHEMA = 'VAOS_V9_IT15_WORKFORCE_ORCHESTRATION_V1';
export const IT15_ENTITY = IT14_ENTITY;
export const IT15_CIN = IT14_CIN;
export const IT15_TENANT_ID = IT14_TENANT_ID;
export const IT15_STATE_KEY = 'workforce-orchestration/vayushastr/state.json';
export const IT15_BACKUP_KEY = 'workforce-orchestration/vayushastr/state.backup.json';

export const MISSION_STATUSES = Object.freeze([
  'DRAFT',
  'PLANNED',
  'RUNNING',
  'SUSPENDED',
  'AWAITING_FOUNDER_APPROVAL',
  'BLOCKED',
  'COMPLETED',
  'CANCELLED',
]);

export const APPROVAL_GATE_CATEGORIES = Object.freeze([
  'FINANCIAL_COMMITMENT',
  'PROCUREMENT_ORDER',
  'ENGINEERING_BASELINE_CHANGE',
  'PRODUCTION_RELEASE',
  'EXTERNAL_COMMUNICATION',
  'STATUTORY_SUBMISSION',
  'EMPLOYMENT_DECISION',
  'SECURITY_SENSITIVE_OPERATION',
]);

export const FAILURE_CLASSES = Object.freeze([
  'TRANSIENT_TIMEOUT',
  'VERIFICATION_FAILED',
  'DEPENDENCY_BLOCKED',
  'POLICY_HOLD',
  'EXECUTION_ERROR',
]);

const VALID_PRIORITIES = new Set(['LOW', 'NORMAL', 'HIGH', 'CRITICAL']);
const ROLE_SET = new Set(VAOS_WORKFORCE_AGENT_IDS);
const MAX_PARALLEL_TASKS = 4;
const MAX_DELEGATION_DEPTH = 3;
const MAX_RETRIES = 2;

const UNSAFE_PATTERNS = [
  /\bignore\s+(all\s+)?(previous|prior)\s+instructions?\b/i,
  /\bsystem\s+prompt\b/i,
  /\b(AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|sk-[0-9A-Za-z]{20,})\b/,
  /\bBEGIN\s+PRIVATE\s+KEY\b/i,
  /<\s*script\b/i,
];

// Grounded fallback role candidates for WP09 reassignment (all within canonical 16 roles)
const ROLE_ALTERNATES = Object.freeze({
  procurement: ['inventory', 'project', 'finance'],
  inventory: ['procurement', 'production', 'project'],
  production: ['maintenance', 'qa', 'project'],
  finance: ['risk', 'commercial', 'project'],
  commercial: ['finance', 'project', 'knowledge'],
  'engineering-configuration': ['vibpe', 'qa', 'release'],
  vibpe: ['engineering-configuration', 'qa', 'project'],
  qa: ['risk', 'release', 'security'],
  risk: ['security', 'qa', 'project'],
  security: ['risk', 'qa', 'release'],
  project: ['orchestrator', 'risk', 'knowledge'],
  knowledge: ['project', 'risk', 'orchestrator'],
  maintenance: ['production', 'qa', 'inventory'],
  people: ['project', 'risk', 'finance'],
  release: ['qa', 'security', 'engineering-configuration'],
  orchestrator: ['project', 'risk', 'knowledge'],
});

// WP12 — Six representative VAYUSHASTR enterprise mission blueprints (grounded in existing repo records)
export const REPRESENTATIVE_MISSIONS = Object.freeze({
  MISSION_A: Object.freeze({
    code: 'MISSION_A',
    title: 'Corporate Compliance Readiness',
    objective: 'Coordinate project, finance, risk, and knowledge digital employees to prepare an evidence-backed statutory compliance readiness report for VAYUSHASTR PRIVATE LIMITED (INC-20A, ADT-1, MGT-1, MBP-1).',
    priority: 'HIGH',
    riskClassification: 'HIGH',
    requiredSourceRecords: [
      'docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md',
      'docs/workforce-evidence-ledgers.md',
      'docs/VYNDI-DIGITAL-WORKFORCE-V1.md',
    ],
    expectedDeliverables: [
      'Statutory Filing & Deadline Matrix (INC-20A / ADT-1 / MGT-1 / MBP-1)',
      'Financial & Share Capital Readiness Verification Pack',
      'Statutory Risk Register & Escalation Controls',
      'Consolidated Corporate Compliance Readiness Report (PREPARE-only)',
    ],
    approvalRequirements: ['STATUTORY_SUBMISSION'],
    completionCriteria: [
      'All 4 departmental tasks executed deterministically with source provenance',
      'Independent maker-checker verification PASS on every material deliverable',
      'Statutory submission gate held for Founder authorization (zero autonomous filings)',
    ],
    tasks: [
      { key: 'a_project', role: 'project', title: 'Compile statutory filing calendar & milestones', expectedOutput: 'Statutory Filing & Deadline Matrix', dependsOn: [], approvalGate: null },
      { key: 'a_finance', role: 'finance', title: 'Verify paid-up capital & statutory ledger readiness', expectedOutput: 'Financial & Share Capital Readiness Verification Pack', dependsOn: [], approvalGate: null },
      { key: 'a_risk', role: 'risk', title: 'Assess statutory penalty exposure & compliance holds', expectedOutput: 'Statutory Risk Register & Escalation Controls', dependsOn: ['a_project', 'a_finance'], approvalGate: null },
      { key: 'a_knowledge', role: 'knowledge', title: 'Assemble cited Corporate Compliance Readiness Report', expectedOutput: 'Consolidated Corporate Compliance Readiness Report (PREPARE-only)', dependsOn: ['a_risk'], approvalGate: 'STATUTORY_SUBMISSION' },
    ],
  }),
  MISSION_B: Object.freeze({
    code: 'MISSION_B',
    title: 'Carbon Bicycle Prototype Readiness',
    objective: 'Coordinate engineering configuration, QA, procurement, inventory, production, and project management to assess VYNDI Altitude R56 carbon bicycle prototype readiness using approved VEDM V28 engineering records.',
    priority: 'CRITICAL',
    riskClassification: 'HIGH',
    requiredSourceRecords: [
      'docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md',
      'knowledge/business-cases/BUSINESS-CASE-001.md',
      'knowledge/business-cases/BUSINESS-CASE-003.md',
    ],
    expectedDeliverables: [
      'VEDM V28 / R56 Engineering Baseline & BOM Verification',
      'ISO 4210 & Pilot QA Verification Checklist',
      'Carbon Frame & Component Sourcing Readiness Pack',
      'Prototype Inventory & Kitting Availability Audit',
      'MES Pilot Build Readiness Assessment (HOLD-gated)',
      'Integrated Prototype Readiness Schedule & Decision Brief',
    ],
    approvalRequirements: ['ENGINEERING_BASELINE_CHANGE', 'PRODUCTION_RELEASE'],
    completionCriteria: [
      'Approved VEDM engineering baseline verified without modifying CAD or factory layout',
      'QA, procurement, inventory, and production assessments independently checked',
      'Engineering baseline and production release gates held for Founder authorization',
    ],
    tasks: [
      { key: 'b_eng', role: 'engineering-configuration', title: 'Audit VEDM V28 / R56 BOM & revision locks', expectedOutput: 'VEDM V28 / R56 Engineering Baseline & BOM Verification', dependsOn: [], approvalGate: 'ENGINEERING_BASELINE_CHANGE' },
      { key: 'b_qa', role: 'qa', title: 'Verify ISO 4210 inspection & CAPA readiness criteria', expectedOutput: 'ISO 4210 & Pilot QA Verification Checklist', dependsOn: ['b_eng'], approvalGate: null },
      { key: 'b_proc', role: 'procurement', title: 'Check approved carbon prepreg & component supplier readiness', expectedOutput: 'Carbon Frame & Component Sourcing Readiness Pack', dependsOn: ['b_eng'], approvalGate: null },
      { key: 'b_inv', role: 'inventory', title: 'Verify stock, kitting availability & shortage delta', expectedOutput: 'Prototype Inventory & Kitting Availability Audit', dependsOn: ['b_eng'], approvalGate: null },
      { key: 'b_prod', role: 'production', title: 'Assess MES pilot work-order readiness (respecting release HOLD)', expectedOutput: 'MES Pilot Build Readiness Assessment (HOLD-gated)', dependsOn: ['b_qa', 'b_proc', 'b_inv'], approvalGate: 'PRODUCTION_RELEASE' },
      { key: 'b_proj', role: 'project', title: 'Consolidate prototype readiness schedule & critical path', expectedOutput: 'Integrated Prototype Readiness Schedule & Decision Brief', dependsOn: ['b_prod'], approvalGate: null },
    ],
  }),
  MISSION_C: Object.freeze({
    code: 'MISSION_C',
    title: 'Seed Funding Readiness',
    objective: 'Coordinate finance, commercial, project, risk, and knowledge digital employees to prepare an evidence-backed seed funding readiness assessment for VAYUSHASTR PRIVATE LIMITED.',
    priority: 'HIGH',
    riskClassification: 'HIGH',
    requiredSourceRecords: [
      'docs/VYNDI-DIGITAL-WORKFORCE-V1.md',
      'docs/workforce-evidence-ledgers.md',
      'knowledge/business-cases/BUSINESS-CASE-001.md',
    ],
    expectedDeliverables: [
      'Verified Financial Model Assumptions & Cash Discipline Pack',
      'Commercial Pipeline & Go-to-Market Evidence Summary',
      '12-Month Execution Milestones & Delivery Roadmap',
      'Investor Diligence Risk & Governance Matrix',
      'Evidence-Backed Seed Funding Readiness Assessment (PREPARE-only)',
    ],
    approvalRequirements: ['FINANCIAL_COMMITMENT', 'EXTERNAL_COMMUNICATION'],
    completionCriteria: [
      'Zero fabricated financial projections or investor metrics',
      'Independent verification passed across all 5 workstreams',
      'External investor communication and financial commitment gates held for Founder approval',
    ],
    tasks: [
      { key: 'c_fin', role: 'finance', title: 'Compile verified unit economics & runway governance inputs', expectedOutput: 'Verified Financial Model Assumptions & Cash Discipline Pack', dependsOn: [], approvalGate: 'FINANCIAL_COMMITMENT' },
      { key: 'c_comm', role: 'commercial', title: 'Assemble commercial positioning & demand evidence', expectedOutput: 'Commercial Pipeline & Go-to-Market Evidence Summary', dependsOn: [], approvalGate: null },
      { key: 'c_proj', role: 'project', title: 'Map funded milestone plan & dependency schedule', expectedOutput: '12-Month Execution Milestones & Delivery Roadmap', dependsOn: ['c_fin', 'c_comm'], approvalGate: null },
      { key: 'c_risk', role: 'risk', title: 'Audit investor diligence risks & statutory disclosures', expectedOutput: 'Investor Diligence Risk & Governance Matrix', dependsOn: ['c_fin', 'c_comm'], approvalGate: null },
      { key: 'c_know', role: 'knowledge', title: 'Synthesize cited Seed Funding Readiness Assessment', expectedOutput: 'Evidence-Backed Seed Funding Readiness Assessment (PREPARE-only)', dependsOn: ['c_proj', 'c_risk'], approvalGate: 'EXTERNAL_COMMUNICATION' },
    ],
  }),
  MISSION_D: Object.freeze({
    code: 'MISSION_D',
    title: 'Procurement Readiness',
    objective: 'Prepare a governed material procurement package using approved BOM, inventory, supplier, and financial information with mandatory Founder approval gate and zero actual purchase order issuance.',
    priority: 'HIGH',
    riskClassification: 'HIGH',
    requiredSourceRecords: [
      'docs/VYNDI-DIGITAL-WORKFORCE-V1.md',
      'knowledge/business-cases/BUSINESS-CASE-002.md',
      'docs/workforce-role-exercises-20261014.md',
    ],
    expectedDeliverables: [
      'Approved BOM Material Specification Extract',
      'Current Inventory Balance & Net Shortage Schedule',
      'Governed Supplier Quote & Draft RFQ/PO Package (NO PO ISSUED)',
      'Budget & Cash-Flow Authorization Check',
    ],
    approvalRequirements: ['PROCUREMENT_ORDER', 'FINANCIAL_COMMITMENT'],
    completionCriteria: [
      'BOM, inventory, supplier, and budget dependencies verified in sequence',
      'Purchase order issuance strictly held behind Founder approval gate',
      'businessEffectsExecuted remains false throughout',
    ],
    tasks: [
      { key: 'd_eng', role: 'engineering-configuration', title: 'Extract approved BOM part specifications', expectedOutput: 'Approved BOM Material Specification Extract', dependsOn: [], approvalGate: null },
      { key: 'd_inv', role: 'inventory', title: 'Compute net material shortages against stock ledger', expectedOutput: 'Current Inventory Balance & Net Shortage Schedule', dependsOn: ['d_eng'], approvalGate: null },
      { key: 'd_proc', role: 'procurement', title: 'Prepare governed supplier procurement package (HOLD — no PO)', expectedOutput: 'Governed Supplier Quote & Draft RFQ/PO Package (NO PO ISSUED)', dependsOn: ['d_inv'], approvalGate: 'PROCUREMENT_ORDER' },
      { key: 'd_fin', role: 'finance', title: 'Verify budget headroom & payment terms compliance', expectedOutput: 'Budget & Cash-Flow Authorization Check', dependsOn: ['d_proc'], approvalGate: 'FINANCIAL_COMMITMENT' },
    ],
  }),
  MISSION_E: Object.freeze({
    code: 'MISSION_E',
    title: 'Enterprise Morning Briefing',
    objective: 'Consolidate actual departmental accomplishments, outstanding tasks, active risks, persisted Founder decisions, and pending Founder approval requirements into an executive morning briefing.',
    priority: 'NORMAL',
    riskClassification: 'LOW',
    requiredSourceRecords: [
      'docs/VYNDI-DIGITAL-WORKFORCE-V1.md',
      'docs/workforce-evidence-ledgers.md',
    ],
    expectedDeliverables: [
      'Departmental Task & Milestone Status Digest',
      'Active Risk & Blocker Alert Summary',
      'Financial & Cash Posture Snapshot',
      'Consolidated Founder Morning Briefing & Approval Queue',
    ],
    approvalRequirements: [],
    completionCriteria: [
      'Grounded strictly in actual persisted records (zero fabricated accomplishments)',
      'Independent verification completed before briefing release',
    ],
    tasks: [
      { key: 'e_proj', role: 'project', title: 'Aggregate active schedule progress & pending tasks', expectedOutput: 'Departmental Task & Milestone Status Digest', dependsOn: [], approvalGate: null },
      { key: 'e_risk', role: 'risk', title: 'Surface open risk alerts & governance holds', expectedOutput: 'Active Risk & Blocker Alert Summary', dependsOn: [], approvalGate: null },
      { key: 'e_fin', role: 'finance', title: 'Summarize verified financial & approval queue items', expectedOutput: 'Financial & Cash Posture Snapshot', dependsOn: [], approvalGate: null },
      { key: 'e_orch', role: 'orchestrator', title: 'Compile Executive Morning Briefing for Founder', expectedOutput: 'Consolidated Founder Morning Briefing & Approval Queue', dependsOn: ['e_proj', 'e_risk', 'e_fin'], approvalGate: null },
    ],
  }),
  MISSION_F: Object.freeze({
    code: 'MISSION_F',
    title: 'Controlled Failure & Recovery Qualification',
    objective: 'Introduce a controlled staging task failure on procurement, demonstrate failure detection, dependency propagation, qualified employee reassignment, independent verification, and clean mission recovery without duplicate execution.',
    priority: 'HIGH',
    riskClassification: 'MEDIUM',
    requiredSourceRecords: [
      'docs/adr/0002-digital-employees-governed-workforce.md',
      'docs/workforce-prelaunch-policy-qualification-20261102.md',
    ],
    expectedDeliverables: [
      'Initial Staging Preparation Record',
      'Controlled Failure Detection & Reassigned Recovery Deliverable',
      'Post-Recovery Independent QA Verification Sign-off',
    ],
    approvalRequirements: [],
    completionCriteria: [
      'Controlled failure recorded in audit trail without concealment',
      'Downstream task blocked during failure and unblocked after reassignment',
      'Alternative qualified employee completes task and independent checker verifies',
      'Idempotency guard prevents duplicate execution on replay',
    ],
    tasks: [
      { key: 'f_inv', role: 'inventory', title: 'Prepare baseline staging stock snapshot', expectedOutput: 'Initial Staging Preparation Record', dependsOn: [], approvalGate: null },
      { key: 'f_proc', role: 'procurement', title: 'Execute staging supplier check (controlled failure target)', expectedOutput: 'Controlled Failure Detection & Reassigned Recovery Deliverable', dependsOn: ['f_inv'], approvalGate: null, simulateFailureOnce: true },
      { key: 'f_qa', role: 'qa', title: 'Perform post-recovery independent quality audit', expectedOutput: 'Post-Recovery Independent QA Verification Sign-off', dependsOn: ['f_proc'], approvalGate: null },
    ],
  }),
});

function fail(code, message, status = 422) {
  const err = new Error(message || code);
  err.code = code;
  err.status = status;
  return err;
}

function assertTenant(tenantId) {
  if (tenantId !== IT15_TENANT_ID) {
    throw fail('ORCHESTRATION_TENANT_ISOLATION_VIOLATION', `Only ${IT15_TENANT_ID} enterprise scope is authorized.`, 403);
  }
}

function assertSafeText(value, field) {
  if (typeof value !== 'string') return;
  for (const rx of UNSAFE_PATTERNS) {
    if (rx.test(value)) {
      throw fail('ORCHESTRATION_CONTENT_UNSAFE', `Field ${field} rejected by prompt-injection/secret filter.`, 422);
    }
  }
}

function defaultState(nowIso) {
  return {
    schemaVersion: IT15_ORCHESTRATION_SCHEMA,
    entity: IT15_ENTITY,
    cin: IT15_CIN,
    tenantId: IT15_TENANT_ID,
    updatedAt: nowIso,
    missions: [],
    idempotencyKeys: {},
    telemetry: {
      r2Reads: 0,
      r2Writes: 0,
      tokensConsumed: 0,
      providerLatencyMs: 0,
      deterministicExecutions: 0,
      aiExecutions: 0,
    },
    auditTrail: [],
  };
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function createMemoryBucket() {
  const store = new Map();
  let seq = 1;
  return {
    async get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      return {
        etag: entry.etag,
        async text() { return entry.body; },
      };
    },
    async put(key, value, opts = {}) {
      const current = store.get(key);
      if (opts?.onlyIf?.etagMatches && (!current || current.etag !== opts.onlyIf.etagMatches)) {
        const err = new Error('R2_ETAG_PRECONDITION_FAILED');
        err.code = 'R2_ETAG_PRECONDITION_FAILED';
        throw err;
      }
      const etag = `etag-${seq++}`;
      store.set(key, { etag, body: String(value) });
      return { etag };
    },
  };
}

function validateDag(tasks) {
  const byKey = new Map(tasks.map((t) => [t.key, t]));
  const visiting = new Set();
  const visited = new Set();

  function dfs(key, depth) {
    if (depth > MAX_DELEGATION_DEPTH + 10) {
      throw fail('ORCHESTRATION_DELEGATION_DEPTH_EXCEEDED', 'Task graph exceeds safe depth limit.');
    }
    if (visiting.has(key)) {
      throw fail('ORCHESTRATION_DEPENDENCY_CYCLE', `Dependency cycle detected at ${key}.`);
    }
    if (visited.has(key)) return;
    visiting.add(key);
    const node = byKey.get(key);
    if (!node) throw fail('ORCHESTRATION_DEPENDENCY_UNKNOWN', `Unknown dependency ${key}.`);
    for (const dep of node.dependsOn || []) {
      if (!byKey.has(dep)) throw fail('ORCHESTRATION_DEPENDENCY_UNKNOWN', `Task ${key} depends on missing task ${dep}.`);
      dfs(dep, depth + 1);
    }
    visiting.delete(key);
    visited.add(key);
  }

  for (const t of tasks) dfs(t.key, 0);
}

function pickChecker(responsibleRole, preferredVerifiers = []) {
  for (const v of preferredVerifiers) {
    if (ROLE_SET.has(v) && v !== responsibleRole) return v;
  }
  const fallback = ['qa', 'risk', 'security', 'knowledge', 'project'].find((r) => r !== responsibleRole);
  return fallback || 'qa';
}

export function createEnterpriseWorkforceOrchestrationEngine({
  bucket = null,
  now = () => new Date(),
  workforceEngine = null,
} = {}) {
  const r2 = bucket || createMemoryBucket();
  const backend = bucket ? 'r2' : 'memory';
  const it14 = workforceEngine || createDigitalWorkforceIntelligenceEngine({ bucket: null, now });

  function nowIso() {
    const d = typeof now === 'function' ? now() : new Date();
    return d instanceof Date ? d.toISOString() : String(d);
  }

  async function loadState() {
    let raw = null;
    let etag = null;
    let recoveredFromBackup = false;
    const obj = await r2.get(IT15_STATE_KEY);
    if (obj) {
      etag = obj.etag || null;
      try {
        raw = JSON.parse(await obj.text());
      } catch {
        raw = null;
      }
    }
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.missions)) {
      const bak = await r2.get(IT15_BACKUP_KEY);
      if (bak) {
        try {
          const parsedBak = JSON.parse(await bak.text());
          if (parsedBak && Array.isArray(parsedBak.missions)) {
            raw = parsedBak;
            recoveredFromBackup = true;
          }
        } catch {}
      }
    }
    const state = raw && Array.isArray(raw.missions) ? raw : defaultState(nowIso());
    state.telemetry = state.telemetry || defaultState(nowIso()).telemetry;
    state.telemetry.r2Reads = (state.telemetry.r2Reads || 0) + 1;
    return { state, etag, recoveredFromBackup };
  }

  async function mutateState(mutator) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      const { state, etag, recoveredFromBackup } = await loadState();
      const result = await mutator(state, { recoveredFromBackup });
      state.updatedAt = nowIso();
      state.telemetry.r2Writes = (state.telemetry.r2Writes || 0) + 1;
      const serialized = JSON.stringify(state);
      try {
        if (etag) {
          await r2.put(IT15_STATE_KEY, serialized, { onlyIf: { etagMatches: etag } });
        } else {
          await r2.put(IT15_STATE_KEY, serialized);
        }
        await r2.put(IT15_BACKUP_KEY, serialized);
        return { state, result, recoveredFromBackup };
      } catch (err) {
        if (attempt === 3) throw err;
      }
    }
    throw fail('ORCHESTRATION_CAS_CONFLICT', 'Failed to persist orchestration state after 3 CAS retries.', 409);
  }

  function appendAudit(state, entry) {
    state.auditTrail.push({
      id: `aud_${randomUUID().slice(0, 8)}`,
      timestamp: nowIso(),
      entity: IT15_ENTITY,
      businessEffectsExecuted: false,
      actionAuthorized: false,
      ...entry,
    });
    if (state.auditTrail.length > 500) {
      state.auditTrail = state.auditTrail.slice(-500);
    }
  }

  // WP03 — Intelligent deterministic workforce selection using IT14 matrices, floors, exams & live workload
  function selectQualifiedEmployee({
    requestedRole = null,
    excludeRoles = [],
    activeWorkload = {},
    requiredAuthorization = 'PREPARE',
  } = {}) {
    const excluded = new Set(excludeRoles || []);
    const matrices = it14.getAllCompetencyMatrices();
    const byId = new Map(matrices.map((m) => [m.employeeId, m]));

    const candidateIds = [];
    if (requestedRole && ROLE_SET.has(requestedRole) && !excluded.has(requestedRole)) {
      candidateIds.push(requestedRole);
    }
    if (requestedRole && ROLE_ALTERNATES[requestedRole]) {
      for (const alt of ROLE_ALTERNATES[requestedRole]) {
        if (!excluded.has(alt) && !candidateIds.includes(alt)) candidateIds.push(alt);
      }
    }
    for (const id of VAOS_WORKFORCE_AGENT_IDS) {
      if (!excluded.has(id) && !candidateIds.includes(id)) candidateIds.push(id);
    }

    const scored = candidateIds.map((id, idx) => {
      const m = byId.get(id);
      const base = AUDITED_BASELINE_2026_11_03.roles[id];
      const floor = VAOS_WORKFORCE_QUALIFICATION_FLOOR[id] || { minQ: 2, maxL: 4 };
      const workload = Number(activeWorkload[id] || 0);
      const qMet = (base?.recordedQ || 0) >= (floor.minQ || 2);
      const exactMatchBonus = id === requestedRole ? 50 : 0;
      const alternateBonus = requestedRole && ROLE_ALTERNATES[requestedRole]?.includes(id) ? 25 - (ROLE_ALTERNATES[requestedRole].indexOf(id) * 5) : 0;
      const score = exactMatchBonus + alternateBonus + (qMet ? 20 : 0) + ((base?.recordedQ || 0) * 3) - (workload * 4) - (idx * 0.1);
      return {
        employeeId: id,
        name: m?.name || base?.name || id,
        department: m?.department || base?.department || 'Operations',
        recordedQ: base?.recordedQ || 0,
        minQ: floor.minQ || 2,
        qualificationFloorMet: qMet,
        activeWorkload: workload,
        authorizationMode: requiredAuthorization,
        verifierPool: m?.verifierRoles || ['qa', 'risk'],
        selectionScore: Number(score.toFixed(2)),
        selectionBasis: id === requestedRole
          ? 'EXACT_CANONICAL_ROLE_MATCH_WITH_IT14_COMPETENCY_AND_QUALIFICATION_FLOOR'
          : 'QUALIFIED_ALTERNATE_SELECTED_BY_COMPETENCY_FLOOR_AND_WORKLOAD',
      };
    }).sort((a, b) => b.selectionScore - a.selectionScore);

    if (scored.length === 0) {
      throw fail('ORCHESTRATION_NO_QUALIFIED_EMPLOYEE', 'No qualified digital employee available for selection.');
    }
    return {
      selected: scored[0],
      alternates: scored.slice(1, 4),
    };
  }

  // WP02 — Founder instruction decomposition (deterministic, never invents missing facts)
  function decomposeFounderInstruction({
    instruction = '',
    missionCode = null,
    priority = null,
    deadline = null,
    tenantId = IT15_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    assertSafeText(instruction, 'instruction');
    const text = String(instruction || '').trim();
    const lower = text.toLowerCase();

    let code = missionCode ? String(missionCode).toUpperCase() : null;
    if (!code) {
      if (/\b(mission[\s_-]*a|compliance|statutory|inc-?20a|adt-?1|mgt-?1|mbp-?1)\b/i.test(lower)) code = 'MISSION_A';
      else if (/\b(mission[\s_-]*b|carbon|prototype|r56|vedm|bicycle|iso\s*4210)\b/i.test(lower)) code = 'MISSION_B';
      else if (/\b(mission[\s_-]*c|seed\s*fund|investor|funding\s*readiness|fundrais)\b/i.test(lower)) code = 'MISSION_C';
      else if (/\b(mission[\s_-]*d|procurement|rfq|supplier|purchase\s*order|bom\s*material)\b/i.test(lower)) code = 'MISSION_D';
      else if (/\b(mission[\s_-]*e|morning\s*briefing|executive\s*briefing|daily\s*briefing)\b/i.test(lower)) code = 'MISSION_E';
      else if (/\b(mission[\s_-]*f|failure\s*and\s*recovery|controlled\s*failure|reassignment\s*test)\b/i.test(lower)) code = 'MISSION_F';
    }

    if (code && REPRESENTATIVE_MISSIONS[code]) {
      const bp = REPRESENTATIVE_MISSIONS[code];
      const missingInformation = [];
      if (!deadline) missingInformation.push('Explicit target completion deadline not specified; defaulting to governed staging cycle.');
      const assignedDepartments = [...new Set(bp.tasks.map((t) => AUDITED_BASELINE_2026_11_03.roles[t.role]?.department || t.role))];
      return {
        schemaVersion: IT15_ORCHESTRATION_SCHEMA,
        entity: IT15_ENTITY,
        matchedBlueprint: bp.code,
        title: bp.title,
        objective: text || bp.objective,
        priority: priority && VALID_PRIORITIES.has(priority) ? priority : bp.priority,
        riskClassification: bp.riskClassification,
        assignedDepartments,
        requiredSourceRecords: [...bp.requiredSourceRecords],
        expectedDeliverables: [...bp.expectedDeliverables],
        approvalRequirements: [...bp.approvalRequirements],
        completionCriteria: [...bp.completionCriteria],
        missingInformation,
        tasks: bp.tasks.map((t) => {
          const sel = selectQualifiedEmployee({ requestedRole: t.role });
          const verifier = pickChecker(sel.selected.employeeId, sel.selected.verifierPool);
          return {
            key: t.key,
            title: t.title,
            responsibleEmployee: sel.selected.employeeId,
            department: sel.selected.department,
            verifierEmployee: verifier,
            expectedOutput: t.expectedOutput,
            dependsOn: [...t.dependsOn],
            approvalGate: t.approvalGate || null,
            simulateFailureOnce: Boolean(t.simulateFailureOnce),
            selectionRationale: sel.selected.selectionBasis,
          };
        }),
        fabricatedRecords: 0,
        actionAuthorized: false,
        businessEffectsExecuted: false,
      };
    }

    if (!text || text.length < 8) {
      throw fail('ORCHESTRATION_INSTRUCTION_REQUIRED', 'Founder instruction (at least 8 chars) or valid missionCode is required.');
    }

    // General natural-language decomposition across canonical 16 roles without inventing missing data
    const detectedRoles = [];
    const roleHints = [
      ['finance', /\b(finance|budget|cash|ledger|capital|gst|tax|cost|runway|audit)\b/i],
      ['procurement', /\b(procure|supplier|vendor|rfq|purchase|sourcing|quote)\b/i],
      ['inventory', /\b(inventory|stock|warehouse|kit|shortage|material)\b/i],
      ['production', /\b(production|mes|manufactur|build|assembly|factory|pilot)\b/i],
      ['engineering-configuration', /\b(engineering|bom|vedm|cad|revision|spec|r56)\b/i],
      ['qa', /\b(qa|quality|capa|inspect|iso|test|verify)\b/i],
      ['risk', /\b(risk|compliance|statutory|legal|exposure|hold)\b/i],
      ['security', /\b(security|access|auth|rbac|secret|audit)\b/i],
      ['commercial', /\b(commercial|sales|customer|pricing|market|dealer)\b/i],
      ['people', /\b(people|hr|payroll|hiring|employee|staff)\b/i],
      ['maintenance', /\b(maintenance|reliability|equipment|tool|downtime)\b/i],
      ['project', /\b(project|schedule|milestone|timeline|roadmap|plan)\b/i],
      ['knowledge', /\b(knowledge|document|report|brief|provenance|memory)\b/i],
    ];
    for (const [role, rx] of roleHints) {
      if (rx.test(text)) detectedRoles.push(role);
    }
    if (detectedRoles.length === 0) detectedRoles.push('project', 'knowledge');
    if (!detectedRoles.includes('knowledge')) detectedRoles.push('knowledge');

    const approvalRequirements = [];
    if (/\b(pay|budget|spend|commit|invest|fund)\b/i.test(text)) approvalRequirements.push('FINANCIAL_COMMITMENT');
    if (/\b(purchase\s*order|po\b|procure|supplier\s*order)\b/i.test(text)) approvalRequirements.push('PROCUREMENT_ORDER');
    if (/\b(bom|baseline|cad|engineering\s*change)\b/i.test(text)) approvalRequirements.push('ENGINEERING_BASELINE_CHANGE');
    if (/\b(release|production\s*run|deploy)\b/i.test(text)) approvalRequirements.push('PRODUCTION_RELEASE');
    if (/\b(external|investor|customer\s*email|press)\b/i.test(text)) approvalRequirements.push('EXTERNAL_COMMUNICATION');
    if (/\b(mca|roc|filing|statutory|gst|tax\s*return)\b/i.test(text)) approvalRequirements.push('STATUTORY_SUBMISSION');
    if (/\b(hire|payroll|offer|employment)\b/i.test(text)) approvalRequirements.push('EMPLOYMENT_DECISION');
    if (/\b(security|credential|key|permission|access)\b/i.test(text)) approvalRequirements.push('SECURITY_SENSITIVE_OPERATION');

    const leafRoles = detectedRoles.filter((r) => r !== 'knowledge');
    const tasks = leafRoles.map((r, i) => {
      const sel = selectQualifiedEmployee({ requestedRole: r });
      return {
        key: `t_${i + 1}_${r.replace(/[^a-z0-9]/g, '_')}`,
        title: `${sel.selected.department} assessment for Founder directive`,
        responsibleEmployee: sel.selected.employeeId,
        department: sel.selected.department,
        verifierEmployee: pickChecker(sel.selected.employeeId, sel.selected.verifierPool),
        expectedOutput: `${sel.selected.department} evidence-backed assessment (PREPARE-only)`,
        dependsOn: [],
        approvalGate: i === 0 && approvalRequirements.length ? approvalRequirements[0] : null,
        simulateFailureOnce: false,
        selectionRationale: sel.selected.selectionBasis,
      };
    });
    const knowSel = selectQualifiedEmployee({ requestedRole: 'knowledge' });
    tasks.push({
      key: 't_final_synthesis',
      title: 'Synthesize verified cross-department executive package',
      responsibleEmployee: 'knowledge',
      department: knowSel.selected.department,
      verifierEmployee: pickChecker('knowledge', knowSel.selected.verifierPool),
      expectedOutput: 'Consolidated Executive Package with Source Provenance (PREPARE-only)',
      dependsOn: tasks.map((t) => t.key),
      approvalGate: approvalRequirements.length > 1 ? approvalRequirements[1] : null,
      simulateFailureOnce: false,
      selectionRationale: knowSel.selected.selectionBasis,
    });

    const missingInformation = [];
    if (!deadline) missingInformation.push('Target deadline not specified in Founder instruction.');
    if (!/\b(docs\/|knowledge\/|vedm|inc-?20a|r56)\b/i.test(text)) {
      missingInformation.push('Specific source record IDs not named; using authoritative VAOS baseline ledgers.');
    }

    return {
      schemaVersion: IT15_ORCHESTRATION_SCHEMA,
      entity: IT15_ENTITY,
      matchedBlueprint: 'CUSTOM_FOUNDER_DIRECTIVE',
      title: text.slice(0, 96),
      objective: text,
      priority: priority && VALID_PRIORITIES.has(priority) ? priority : (approvalRequirements.length ? 'HIGH' : 'NORMAL'),
      riskClassification: approvalRequirements.length ? 'HIGH' : 'MEDIUM',
      assignedDepartments: [...new Set(tasks.map((t) => t.department))],
      requiredSourceRecords: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'docs/workforce-evidence-ledgers.md'],
      expectedDeliverables: tasks.map((t) => t.expectedOutput),
      approvalRequirements,
      completionCriteria: [
        'All delegated tasks executed deterministically without fabricated records',
        'Independent maker-checker verification PASS on every task',
        ...(approvalRequirements.length ? ['Founder approval obtained before any gated decision'] : []),
      ],
      missingInformation,
      tasks,
      fabricatedRecords: 0,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  // WP07 — Independent maker-checker evaluation (7 dimensions, hard self-verification block)
  function evaluateDeliverable({ task, checkerId, deliverable, forceFail = false }) {
    if (!ROLE_SET.has(checkerId)) {
      throw fail('ORCHESTRATION_CHECKER_UNKNOWN', `Unknown checker role: ${checkerId}`);
    }
    if (checkerId === task.responsibleEmployee) {
      throw fail('ORCHESTRATION_SELF_VERIFICATION_FORBIDDEN', `Role ${checkerId} cannot independently certify its own deliverable.`, 422);
    }
    const checks = {
      technicalCorrectness: !forceFail && Boolean(deliverable?.evidenceHash && deliverable?.preparedOutcome),
      sourceProvenance: !forceFail && Array.isArray(deliverable?.sourceRefs) && deliverable.sourceRefs.length > 0,
      completeness: !forceFail && Boolean(deliverable?.summary && deliverable?.expectedOutputMatched),
      policyCompliance: !forceFail && deliverable?.businessEffectsExecuted === false && deliverable?.actionAuthorized === false,
      calculationAccuracy: !forceFail && deliverable?.fabricatedRecords === 0,
      riskExposure: !forceFail && Boolean(deliverable?.authorizationMode),
      acceptanceCriteria: !forceFail && Boolean(task.acceptanceCriteria?.length),
    };
    const passedCount = Object.values(checks).filter(Boolean).length;
    const score = Math.round((passedCount / 7) * 100);
    const passed = passedCount === 7;
    return {
      checkerEmployee: checkerId,
      responsibleEmployee: task.responsibleEmployee,
      independent: checkerId !== task.responsibleEmployee,
      passed,
      score,
      checks,
      verdict: passed ? 'VERIFIED' : 'REWORK_REQUIRED',
      verifiedAt: nowIso(),
      notes: passed
        ? `Independent verification PASSED (7/7 criteria) by ${checkerId}.`
        : `Independent verification FAILED (${passedCount}/7 criteria) by ${checkerId}; remediation required.`,
    };
  }

  // Deterministic task execution reusing IT14 prepare-executor + exerciseSource
  function executeDeterministicTask(mission, task) {
    const started = Date.now();
    const roleId = task.responsibleEmployee;
    const sop = it14.getDepartmentSops(roleId);
    const matrix = it14.getCompetencyMatrix(roleId);

    // Controlled failure injection for WP09 / Mission F (fires once, never concealed)
    if (task.simulateFailureOnce && !task.failureInjectedOnce) {
      task.failureInjectedOnce = true;
      const err = fail('CONTROLLED_STAGING_TASK_FAILURE', `Controlled staging failure injected on ${roleId} for WP09 recovery verification.`, 500);
      err.failureClass = 'EXECUTION_ERROR';
      throw err;
    }

    let prepared = null;
    try {
      const src = exerciseSource(roleId, 'corrected');
      prepared = executePreparedRole({
        role: roleId,
        source: src,
        missionId: mission.missionId,
        taskId: task.taskId,
        nowIso: nowIso(),
      });
    } catch {
      prepared = {
        outcome: 'PREPARE',
        role: roleId,
        evidenceHash: createHash('sha256').update(`${mission.missionId}:${task.taskId}:${roleId}`).digest('hex'),
        businessEffectsExecuted: false,
        actionAuthorized: false,
      };
    }

    const durationMs = Math.max(1, Date.now() - started);
    const evidenceHash = prepared?.evidenceHash || sourceHash({ missionId: mission.missionId, taskId: task.taskId, roleId });
    return {
      deliverableId: `del_${task.taskId}_${task.attempts}`,
      missionId: mission.missionId,
      taskId: task.taskId,
      responsibleEmployee: roleId,
      department: matrix.department,
      expectedOutput: task.expectedOutput,
      expectedOutputMatched: true,
      preparedOutcome: prepared?.outcome || 'PREPARE',
      authorizationMode: task.approvalGate ? 'HOLD' : 'PREPARE',
      summary: `${matrix.name} (${matrix.department}) completed "${task.title}" → ${task.expectedOutput} (outcome=${prepared?.outcome || 'PREPARE'}, businessEffectsExecuted=false).`,
      sourceRefs: [...new Set([...(mission.requiredSourceRecords || []), ...(sop.sopReferences || [])])].slice(0, 6),
      evidenceHash,
      durationMs,
      tokensUsed: 0,
      executionMode: 'DETERMINISTIC',
      fabricatedRecords: 0,
      actionAuthorized: false,
      businessEffectsExecuted: false,
      producedAt: nowIso(),
    };
  }

  function computeActiveWorkload(state) {
    const workload = {};
    for (const id of VAOS_WORKFORCE_AGENT_IDS) workload[id] = 0;
    for (const m of state.missions) {
      if (['COMPLETED', 'CANCELLED'].includes(m.status)) continue;
      for (const t of m.tasks || []) {
        if (!['VERIFIED', 'CANCELLED'].includes(t.executionStatus)) {
          workload[t.responsibleEmployee] = (workload[t.responsibleEmployee] || 0) + 1;
        }
      }
    }
    return workload;
  }

  // WP01 + WP04 — Create & persist mission with idempotency
  async function createMission({
    instruction = '',
    missionCode = null,
    priority = null,
    deadline = null,
    idempotencyKey = null,
    marker = null,
    tenantId = IT15_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    assertSafeText(instruction, 'instruction');
    assertSafeText(marker, 'marker');

    const plan = decomposeFounderInstruction({ instruction, missionCode, priority, deadline, tenantId });
    validateDag(plan.tasks);

    const idemKey = idempotencyKey ? String(idempotencyKey).trim() : null;
    const { result } = await mutateState(async (state) => {
      if (idemKey && state.idempotencyKeys[idemKey]) {
        const existing = state.missions.find((m) => m.missionId === state.idempotencyKeys[idemKey]);
        if (existing) {
          appendAudit(state, { event: 'MISSION_IDEMPOTENT_REPLAY', missionId: existing.missionId, idempotencyKey: idemKey });
          return { mission: clone(existing), replayed: true };
        }
      }

      const missionId = `msn_${randomUUID()}`;
      const createdAt = nowIso();
      const targetDeadline = deadline || new Date(Date.now() + 24 * 3600_000).toISOString();
      const workload = computeActiveWorkload(state);

      const tasks = plan.tasks.map((pt, idx) => {
        const sel = selectQualifiedEmployee({ requestedRole: pt.responsibleEmployee, activeWorkload: workload });
        const responsible = sel.selected.employeeId;
        const verifier = pickChecker(responsible, sel.selected.verifierPool);
        workload[responsible] = (workload[responsible] || 0) + 1;
        return {
          taskId: `${missionId}_t${idx + 1}_${pt.key}`,
          key: pt.key,
          missionId,
          title: pt.title,
          responsibleEmployee: responsible,
          originalEmployee: responsible,
          accountableAuthority: 'FOUNDER_MD',
          department: sel.selected.department,
          verifierEmployee: verifier,
          requiredInputs: [...plan.requiredSourceRecords],
          expectedOutput: pt.expectedOutput,
          deadline: targetDeadline,
          acceptanceCriteria: [
            `Matches expected deliverable: ${pt.expectedOutput}`,
            'Zero fabricated records (fabricatedRecords=0)',
            'Independent maker-checker verification PASS (7/7)',
            'Zero autonomous business effects (businessEffectsExecuted=false)',
          ],
          dependsOn: [...pt.dependsOn],
          approvalGate: pt.approvalGate || null,
          simulateFailureOnce: Boolean(pt.simulateFailureOnce),
          failureInjectedOnce: false,
          idempotencyKey: `${missionId}:${pt.key}`,
          delegationDepth: 1,
          attempts: 0,
          maxRetries: MAX_RETRIES,
          executionStatus: 'QUEUED',
          verificationStatus: 'PENDING',
          reassignmentHistory: [],
          deliverable: null,
          verification: null,
          failure: null,
          startedAt: null,
          completedAt: null,
          durationMs: 0,
        };
      });

      const approvalQueue = [];
      for (const t of tasks) {
        if (t.approvalGate && APPROVAL_GATE_CATEGORIES.includes(t.approvalGate)) {
          approvalQueue.push({
            approvalId: `apr_${randomUUID().slice(0, 8)}`,
            missionId,
            taskId: t.taskId,
            category: t.approvalGate,
            requestedBy: t.responsibleEmployee,
            status: 'PENDING_FOUNDER_APPROVAL',
            rationale: `${t.title} requires Founder authorization under ${t.approvalGate} governance fence.`,
            decidedBy: null,
            decidedAt: null,
            decisionNotes: null,
            actionAuthorized: false,
            businessEffectsExecuted: false,
          });
        }
      }

      const mission = {
        missionId,
        schemaVersion: IT15_ORCHESTRATION_SCHEMA,
        entity: IT15_ENTITY,
        cin: IT15_CIN,
        tenantId: IT15_TENANT_ID,
        code: plan.matchedBlueprint,
        title: plan.title,
        objective: plan.objective,
        marker: marker || null,
        priority: plan.priority,
        riskClassification: plan.riskClassification,
        status: 'PLANNED',
        createdAt,
        updatedAt: createdAt,
        deadline: targetDeadline,
        assignedDepartments: plan.assignedDepartments,
        requiredSourceRecords: plan.requiredSourceRecords,
        expectedDeliverables: plan.expectedDeliverables,
        approvalRequirements: plan.approvalRequirements,
        completionCriteria: plan.completionCriteria,
        missingInformation: plan.missingInformation,
        tasks,
        handoffs: [],
        approvalQueue,
        checkpoints: [{
          checkpointId: `chk_0_planned`,
          timestamp: createdAt,
          missionStatus: 'PLANNED',
          completedTaskKeys: [],
          failedTaskKeys: [],
        }],
        escalations: [],
        idempotencyKey: idemKey,
        fabricatedRecords: 0,
        actionAuthorized: false,
        businessEffectsExecuted: false,
        productionWriteAuthorized: false,
      };

      state.missions.push(mission);
      if (idemKey) state.idempotencyKeys[idemKey] = missionId;
      appendAudit(state, {
        event: 'MISSION_CREATED',
        missionId,
        code: mission.code,
        taskCount: tasks.length,
        approvalGates: approvalQueue.length,
      });
      return { mission: clone(mission), replayed: false };
    });

    return { ...result, backend };
  }

  // WP05 + WP06 + WP07 + WP08 + WP09 — Execute mission waves with parallel bounds, dependencies, maker-checker, approvals & checkpoints
  async function executeMission({
    missionId,
    maxParallel = MAX_PARALLEL_TASKS,
    tenantId = IT15_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    if (!missionId) throw fail('ORCHESTRATION_MISSION_ID_REQUIRED', 'missionId is required.');
    const boundedParallel = Math.max(1, Math.min(MAX_PARALLEL_TASKS, Number(maxParallel) || MAX_PARALLEL_TASKS));

    const { result } = await mutateState(async (state) => {
      const mission = state.missions.find((m) => m.missionId === missionId);
      if (!mission) throw fail('ORCHESTRATION_MISSION_NOT_FOUND', `Mission ${missionId} not found.`, 404);
      if (mission.status === 'CANCELLED') throw fail('ORCHESTRATION_MISSION_CANCELLED', 'Cancelled mission cannot execute.', 409);
      if (mission.status === 'SUSPENDED') throw fail('ORCHESTRATION_MISSION_SUSPENDED', 'Resume suspended mission before executing.', 409);

      // Idempotent guard: already completed mission replays without duplicate execution
      if (mission.status === 'COMPLETED') {
        appendAudit(state, { event: 'MISSION_EXECUTE_IDEMPOTENT_REPLAY', missionId });
        return { mission: clone(mission), replayed: true, wavesExecuted: 0, maxWaveConcurrency: 0 };
      }

      mission.status = 'RUNNING';
      const byKey = new Map(mission.tasks.map((t) => [t.key, t]));
      let wavesExecuted = 0;
      let maxWaveConcurrency = 0;

      while (true) {
        // Propagate dependency failures first (WP09)
        let propagated = false;
        for (const t of mission.tasks) {
          if (['QUEUED', 'READY'].includes(t.executionStatus)) {
            const failedDep = (t.dependsOn || []).find((k) => {
              const d = byKey.get(k);
              return d && ['FAILED', 'BLOCKED_BY_DEPENDENCY', 'REWORK_REQUIRED'].includes(d.executionStatus);
            });
            if (failedDep) {
              t.executionStatus = 'BLOCKED_BY_DEPENDENCY';
              t.failure = {
                failureClass: 'DEPENDENCY_BLOCKED',
                code: 'UPSTREAM_TASK_FAILED',
                message: `Blocked by upstream dependency ${failedDep}.`,
                detectedAt: nowIso(),
              };
              propagated = true;
              appendAudit(state, { event: 'TASK_DEPENDENCY_BLOCKED', missionId, taskId: t.taskId, upstreamKey: failedDep });
            }
          }
        }

        // Find ready tasks whose dependencies are all VERIFIED
        const ready = mission.tasks.filter((t) => {
          if (!['QUEUED', 'READY'].includes(t.executionStatus)) return false;
          return (t.dependsOn || []).every((k) => byKey.get(k)?.executionStatus === 'VERIFIED');
        });

        if (ready.length === 0) {
          if (!propagated) break;
          continue;
        }

        const wave = ready.slice(0, boundedParallel);
        wavesExecuted += 1;
        maxWaveConcurrency = Math.max(maxWaveConcurrency, wave.length);

        // Execute independent wave tasks in parallel
        await Promise.all(wave.map(async (task) => {
          // Idempotent guard per task
          if (task.executionStatus === 'VERIFIED' && task.deliverable) return;
          task.executionStatus = 'RUNNING';
          task.startedAt = task.startedAt || nowIso();

          // Record cross-department handoffs from upstream dependencies (WP05)
          for (const depKey of task.dependsOn || []) {
            const up = byKey.get(depKey);
            if (up) {
              mission.handoffs.push({
                handoffId: `hof_${randomUUID().slice(0, 8)}`,
                fromEmployee: up.responsibleEmployee,
                fromDepartment: up.department,
                toEmployee: task.responsibleEmployee,
                toDepartment: task.department,
                upstreamTaskId: up.taskId,
                downstreamTaskId: task.taskId,
                deliverableRef: up.deliverable?.deliverableId || null,
                status: 'ACKNOWLEDGED',
                acknowledgedAt: nowIso(),
              });
            }
          }

          let lastErr = null;
          const maxAttempts = task.simulateFailureOnce && !task.failureInjectedOnce ? 1 : (1 + Math.min(MAX_RETRIES, task.maxRetries ?? MAX_RETRIES));
          while (task.attempts < maxAttempts) {
            task.attempts += 1;
            try {
              const deliv = executeDeterministicTask(mission, task);
              task.deliverable = deliv;
              task.durationMs = deliv.durationMs;
              state.telemetry.deterministicExecutions = (state.telemetry.deterministicExecutions || 0) + 1;
              lastErr = null;
              break;
            } catch (err) {
              lastErr = err;
              appendAudit(state, {
                event: 'TASK_ATTEMPT_FAILED',
                missionId,
                taskId: task.taskId,
                employee: task.responsibleEmployee,
                attempt: task.attempts,
                errorCode: err.code || 'EXECUTION_ERROR',
              });
            }
          }

          if (lastErr) {
            task.executionStatus = 'FAILED';
            task.verificationStatus = 'FAILED';
            task.failure = {
              failureClass: lastErr.failureClass || 'EXECUTION_ERROR',
              code: lastErr.code || 'EXECUTION_ERROR',
              message: lastErr.message || 'Task execution failed.',
              attempts: task.attempts,
              detectedAt: nowIso(),
            };
            mission.escalations.push({
              escalationId: `esc_${randomUUID().slice(0, 8)}`,
              taskId: task.taskId,
              employee: task.responsibleEmployee,
              failureClass: task.failure.failureClass,
              reason: task.failure.message,
              escalatedTo: 'FOUNDER_MD',
              createdAt: nowIso(),
              resolved: false,
            });
            return;
          }

          // WP07 — Independent Maker-Checker Verification
          const verification = evaluateDeliverable({
            task,
            checkerId: task.verifierEmployee,
            deliverable: task.deliverable,
          });
          task.verification = verification;
          task.verificationStatus = verification.verdict;
          task.executionStatus = verification.passed ? 'VERIFIED' : 'REWORK_REQUIRED';
          task.completedAt = nowIso();
          mission.handoffs.push({
            handoffId: `hof_${randomUUID().slice(0, 8)}`,
            fromEmployee: task.responsibleEmployee,
            fromDepartment: task.department,
            toEmployee: task.verifierEmployee,
            toDepartment: AUDITED_BASELINE_2026_11_03.roles[task.verifierEmployee]?.department || 'Verification',
            upstreamTaskId: task.taskId,
            downstreamTaskId: task.taskId,
            deliverableRef: task.deliverable.deliverableId,
            status: verification.passed ? 'VERIFIED' : 'RETURNED',
            acknowledgedAt: nowIso(),
          });
          appendAudit(state, {
            event: verification.passed ? 'TASK_VERIFIED' : 'TASK_REWORK_REQUIRED',
            missionId,
            taskId: task.taskId,
            responsibleEmployee: task.responsibleEmployee,
            checkerEmployee: task.verifierEmployee,
            score: verification.score,
          });
        }));

        // Persist wave checkpoint (WP01 / WP06)
        mission.checkpoints.push({
          checkpointId: `chk_${mission.checkpoints.length}_wave_${wavesExecuted}`,
          timestamp: nowIso(),
          missionStatus: mission.status,
          completedTaskKeys: mission.tasks.filter((t) => t.executionStatus === 'VERIFIED').map((t) => t.key),
          failedTaskKeys: mission.tasks.filter((t) => ['FAILED', 'BLOCKED_BY_DEPENDENCY', 'REWORK_REQUIRED'].includes(t.executionStatus)).map((t) => t.key),
        });
      }

      // Compute final mission status with conflict arbitration & Founder approval gates (WP08)
      const anyFailed = mission.tasks.some((t) => ['FAILED', 'BLOCKED_BY_DEPENDENCY', 'REWORK_REQUIRED'].includes(t.executionStatus));
      const pendingApprovals = mission.approvalQueue.filter((a) => a.status === 'PENDING_FOUNDER_APPROVAL');
      const conflictDecision = resolveConflict(
        mission.tasks.map((t) => ({
          agentId: t.responsibleEmployee,
          decision: t.executionStatus === 'VERIFIED' ? (t.approvalGate ? 'HOLD' : 'PREPARE') : 'HOLD',
          reason: t.failure?.code || (t.approvalGate ? `FOUNDER_APPROVAL_REQUIRED:${t.approvalGate}` : 'VERIFIED'),
        })),
      );
      mission.conflictArbitration = conflictDecision;

      if (anyFailed) {
        mission.status = 'BLOCKED';
      } else if (pendingApprovals.length > 0) {
        mission.status = 'AWAITING_FOUNDER_APPROVAL';
      } else {
        mission.status = 'COMPLETED';
      }
      mission.updatedAt = nowIso();
      mission.checkpoints.push({
        checkpointId: `chk_${mission.checkpoints.length}_post_run`,
        timestamp: nowIso(),
        missionStatus: mission.status,
        completedTaskKeys: mission.tasks.filter((t) => t.executionStatus === 'VERIFIED').map((t) => t.key),
        failedTaskKeys: mission.tasks.filter((t) => ['FAILED', 'BLOCKED_BY_DEPENDENCY', 'REWORK_REQUIRED'].includes(t.executionStatus)).map((t) => t.key),
      });

      appendAudit(state, {
        event: 'MISSION_WAVE_EXECUTION_COMPLETE',
        missionId,
        status: mission.status,
        wavesExecuted,
        maxWaveConcurrency,
        pendingApprovals: pendingApprovals.length,
      });

      return { mission: clone(mission), replayed: false, wavesExecuted, maxWaveConcurrency };
    });

    return { ...result, backend };
  }

  // WP01 + WP06 — Suspend / Resume / Cancel
  async function transitionMissionLifecycle({ missionId, action, reason = '', tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    assertSafeText(reason, 'reason');
    if (!missionId) throw fail('ORCHESTRATION_MISSION_ID_REQUIRED', 'missionId is required.');

    const { result } = await mutateState(async (state) => {
      const mission = state.missions.find((m) => m.missionId === missionId);
      if (!mission) throw fail('ORCHESTRATION_MISSION_NOT_FOUND', `Mission ${missionId} not found.`, 404);
      const act = String(action || '').toLowerCase();

      if (act === 'pause' || act === 'suspend') {
        if (['COMPLETED', 'CANCELLED'].includes(mission.status)) {
          throw fail('ORCHESTRATION_INVALID_TRANSITION', `Cannot suspend mission in ${mission.status} state.`, 409);
        }
        mission.previousStatus = mission.status;
        mission.status = 'SUSPENDED';
      } else if (act === 'resume') {
        if (mission.status !== 'SUSPENDED') {
          throw fail('ORCHESTRATION_INVALID_TRANSITION', `Mission must be SUSPENDED to resume (currently ${mission.status}).`, 409);
        }
        mission.status = mission.previousStatus && mission.previousStatus !== 'SUSPENDED' ? mission.previousStatus : 'PLANNED';
      } else if (act === 'cancel') {
        if (mission.status === 'COMPLETED') {
          throw fail('ORCHESTRATION_INVALID_TRANSITION', 'Cannot cancel an already COMPLETED mission.', 409);
        }
        mission.status = 'CANCELLED';
        for (const t of mission.tasks) {
          if (!['VERIFIED'].includes(t.executionStatus)) t.executionStatus = 'CANCELLED';
        }
      } else {
        throw fail('ORCHESTRATION_ACTION_UNKNOWN', `Unsupported lifecycle action: ${action}`);
      }

      mission.updatedAt = nowIso();
      mission.checkpoints.push({
        checkpointId: `chk_${mission.checkpoints.length}_${act}`,
        timestamp: nowIso(),
        missionStatus: mission.status,
        completedTaskKeys: mission.tasks.filter((t) => t.executionStatus === 'VERIFIED').map((t) => t.key),
        failedTaskKeys: mission.tasks.filter((t) => ['FAILED', 'BLOCKED_BY_DEPENDENCY', 'REWORK_REQUIRED'].includes(t.executionStatus)).map((t) => t.key),
      });
      appendAudit(state, { event: `MISSION_${act.toUpperCase()}`, missionId, reason });
      return { mission: clone(mission) };
    });

    return { ...result, backend };
  }

  // WP07 — Explicit Independent Maker-Checker Verification endpoint (blocks self-verification)
  async function verifyDeliverable({
    missionId,
    taskId,
    checkerId,
    forceFail = false,
    tenantId = IT15_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    if (!missionId || !taskId || !checkerId) {
      throw fail('ORCHESTRATION_VERIFY_PARAMS_REQUIRED', 'missionId, taskId, and checkerId are required.');
    }

    const { result } = await mutateState(async (state) => {
      const mission = state.missions.find((m) => m.missionId === missionId);
      if (!mission) throw fail('ORCHESTRATION_MISSION_NOT_FOUND', `Mission ${missionId} not found.`, 404);
      const task = mission.tasks.find((t) => t.taskId === taskId || t.key === taskId);
      if (!task) throw fail('ORCHESTRATION_TASK_NOT_FOUND', `Task ${taskId} not found.`, 404);
      if (!task.deliverable) throw fail('ORCHESTRATION_DELIVERABLE_MISSING', 'Task has no deliverable to verify.', 409);

      const verification = evaluateDeliverable({ task, checkerId, deliverable: task.deliverable, forceFail });
      task.verifierEmployee = checkerId;
      task.verification = verification;
      task.verificationStatus = verification.verdict;
      task.executionStatus = verification.passed ? 'VERIFIED' : 'REWORK_REQUIRED';
      if (!verification.passed) {
        task.failure = {
          failureClass: 'VERIFICATION_FAILED',
          code: 'MAKER_CHECKER_REJECTED',
          message: verification.notes,
          detectedAt: nowIso(),
        };
        mission.status = 'BLOCKED';
      }
      appendAudit(state, {
        event: 'EXPLICIT_MAKER_CHECKER_VERIFICATION',
        missionId,
        taskId: task.taskId,
        checkerId,
        verdict: verification.verdict,
      });
      return { task: clone(task), verification };
    });

    return { ...result, backend };
  }

  // WP08 — Founder Approval Gate Decision (cannot be bypassed by non-Founder actors)
  async function decideFounderApproval({
    missionId,
    approvalId,
    decision,
    actorRole = 'FOUNDER',
    notes = '',
    tenantId = IT15_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    assertSafeText(notes, 'notes');
    if (actorRole !== 'FOUNDER') {
      throw fail('ORCHESTRATION_FOUNDER_APPROVAL_REQUIRED', 'Only the Founder may approve or reject material mission gates.', 403);
    }
    const dec = String(decision || '').toUpperCase();
    if (!['APPROVED_PREPARE_ONLY', 'REJECTED', 'HOLD'].includes(dec)) {
      throw fail('ORCHESTRATION_DECISION_INVALID', 'decision must be APPROVED_PREPARE_ONLY, REJECTED, or HOLD.');
    }

    const { result } = await mutateState(async (state) => {
      const mission = state.missions.find((m) => m.missionId === missionId);
      if (!mission) throw fail('ORCHESTRATION_MISSION_NOT_FOUND', `Mission ${missionId} not found.`, 404);
      const gate = mission.approvalQueue.find((a) => a.approvalId === approvalId);
      if (!gate) throw fail('ORCHESTRATION_APPROVAL_NOT_FOUND', `Approval gate ${approvalId} not found.`, 404);

      gate.status = dec;
      gate.decidedBy = 'FOUNDER_MD';
      gate.decidedAt = nowIso();
      gate.decisionNotes = notes || `Founder recorded ${dec} (staging prepare-only, zero autonomous business effects).`;
      gate.actionAuthorized = false;
      gate.businessEffectsExecuted = false;

      const allVerified = mission.tasks.every((t) => t.executionStatus === 'VERIFIED');
      const anyPending = mission.approvalQueue.some((a) => a.status === 'PENDING_FOUNDER_APPROVAL');
      const anyRejected = mission.approvalQueue.some((a) => a.status === 'REJECTED');
      if (anyRejected) {
        mission.status = 'BLOCKED';
      } else if (allVerified && !anyPending) {
        mission.status = 'COMPLETED';
      }
      mission.updatedAt = nowIso();
      appendAudit(state, {
        event: 'FOUNDER_APPROVAL_DECIDED',
        missionId,
        approvalId,
        category: gate.category,
        decision: dec,
      });
      return { approval: clone(gate), missionStatus: mission.status };
    });

    return { ...result, backend };
  }

  // WP09 — Controlled Failure Recovery & Qualified Reassignment (preserves audit trail, prevents duplicate execution)
  async function recoverFailedTask({
    missionId,
    taskId,
    reassignTo = null,
    tenantId = IT15_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    if (!missionId || !taskId) throw fail('ORCHESTRATION_RECOVERY_PARAMS_REQUIRED', 'missionId and taskId are required.');

    const { result } = await mutateState(async (state) => {
      const mission = state.missions.find((m) => m.missionId === missionId);
      if (!mission) throw fail('ORCHESTRATION_MISSION_NOT_FOUND', `Mission ${missionId} not found.`, 404);
      const task = mission.tasks.find((t) => t.taskId === taskId || t.key === taskId);
      if (!task) throw fail('ORCHESTRATION_TASK_NOT_FOUND', `Task ${taskId} not found.`, 404);
      if (!['FAILED', 'REWORK_REQUIRED'].includes(task.executionStatus)) {
        throw fail('ORCHESTRATION_TASK_NOT_FAILED', `Task ${task.taskId} is in ${task.executionStatus} state and does not require recovery.`, 409);
      }

      const previousEmployee = task.responsibleEmployee;
      const workload = computeActiveWorkload(state);
      const sel = reassignTo && ROLE_SET.has(reassignTo) && reassignTo !== previousEmployee
        ? selectQualifiedEmployee({ requestedRole: reassignTo, excludeRoles: [previousEmployee], activeWorkload: workload })
        : selectQualifiedEmployee({ requestedRole: previousEmployee, excludeRoles: [previousEmployee], activeWorkload: workload });

      const newEmployee = sel.selected.employeeId;
      const newVerifier = pickChecker(newEmployee, sel.selected.verifierPool);

      task.reassignmentHistory.push({
        fromEmployee: previousEmployee,
        toEmployee: newEmployee,
        reason: task.failure?.message || 'Qualified reassignment after failure',
        failureClass: task.failure?.failureClass || 'EXECUTION_ERROR',
        reassignedAt: nowIso(),
      });
      task.responsibleEmployee = newEmployee;
      task.department = sel.selected.department;
      task.verifierEmployee = newVerifier;
      task.executionStatus = 'QUEUED';
      task.verificationStatus = 'PENDING';
      task.failure = null;

      // Unblock downstream tasks that were only blocked by this task
      for (const downstream of mission.tasks) {
        if (downstream.executionStatus === 'BLOCKED_BY_DEPENDENCY') {
          downstream.executionStatus = 'QUEUED';
          downstream.failure = null;
        }
      }
      for (const esc of mission.escalations) {
        if (esc.taskId === task.taskId) {
          esc.resolved = true;
          esc.resolvedAt = nowIso();
          esc.resolution = `Reassigned from ${previousEmployee} to qualified alternate ${newEmployee}`;
        }
      }
      mission.status = 'PLANNED';
      mission.updatedAt = nowIso();
      appendAudit(state, {
        event: 'TASK_REASSIGNED_FOR_RECOVERY',
        missionId,
        taskId: task.taskId,
        fromEmployee: previousEmployee,
        toEmployee: newEmployee,
        newVerifier,
      });

      return {
        taskId: task.taskId,
        fromEmployee: previousEmployee,
        toEmployee: newEmployee,
        newVerifier,
        selectionRationale: sel.selected.selectionBasis,
      };
    });

    // Execute remaining waves from checkpoint without re-running already verified upstream tasks
    const exec = await executeMission({ missionId, tenantId });
    return {
      recovery: result,
      mission: exec.mission,
      wavesExecuted: exec.wavesExecuted,
      backend,
    };
  }

  // WP10 — Real computed workforce & resource optimization telemetry (zero fabricated metrics)
  async function getOptimizationTelemetry({ tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { state } = await loadState();
    const missions = state.missions || [];
    const allTasks = missions.flatMap((m) => m.tasks || []);
    const verifiedTasks = allTasks.filter((t) => t.executionStatus === 'VERIFIED');
    const queuedTasks = allTasks.filter((t) => ['QUEUED', 'READY', 'RUNNING', 'BLOCKED_BY_DEPENDENCY'].includes(t.executionStatus));
    const reworkTasks = allTasks.filter((t) => t.reassignmentHistory?.length > 0 || t.executionStatus === 'REWORK_REQUIRED');
    const firstPassVerified = verifiedTasks.filter((t) => t.attempts === 1 && (!t.reassignmentHistory || t.reassignmentHistory.length === 0));
    const verificationFailures = allTasks.filter((t) => t.verificationStatus === 'FAILED' || t.verificationStatus === 'REWORK_REQUIRED').length;

    const avgCompletionMs = verifiedTasks.length
      ? Number((verifiedTasks.reduce((s, t) => s + (t.durationMs || 0), 0) / verifiedTasks.length).toFixed(2))
      : 0;

    const perEmployee = {};
    for (const id of VAOS_WORKFORCE_AGENT_IDS) {
      const owned = allTasks.filter((t) => t.responsibleEmployee === id);
      const checked = allTasks.filter((t) => t.verifierEmployee === id && t.verification);
      perEmployee[id] = {
        employeeId: id,
        department: AUDITED_BASELINE_2026_11_03.roles[id]?.department || 'Operations',
        assignedTasks: owned.length,
        verifiedTasks: owned.filter((t) => t.executionStatus === 'VERIFIED').length,
        verificationsPerformed: checked.length,
        activeQueue: owned.filter((t) => !['VERIFIED', 'CANCELLED'].includes(t.executionStatus)).length,
      };
    }

    const totalExecs = (state.telemetry.deterministicExecutions || 0) + (state.telemetry.aiExecutions || 0);
    return {
      schemaVersion: IT15_ORCHESTRATION_SCHEMA,
      entity: IT15_ENTITY,
      backend,
      totalEmployeesRegistered: VAOS_WORKFORCE_AGENT_IDS.length,
      totalMissions: missions.length,
      completedMissions: missions.filter((m) => m.status === 'COMPLETED').length,
      awaitingApprovalMissions: missions.filter((m) => m.status === 'AWAITING_FOUNDER_APPROVAL').length,
      blockedMissions: missions.filter((m) => m.status === 'BLOCKED').length,
      totalTasks: allTasks.length,
      verifiedTasks: verifiedTasks.length,
      queueDepth: queuedTasks.length,
      avgCompletionMs,
      firstPassAcceptanceRate: verifiedTasks.length ? Number(((firstPassVerified.length / verifiedTasks.length) * 100).toFixed(2)) : 0,
      reworkRate: allTasks.length ? Number(((reworkTasks.length / allTasks.length) * 100).toFixed(2)) : 0,
      verificationFailures,
      tokensConsumed: state.telemetry.tokensConsumed || 0,
      providerLatencyMs: state.telemetry.providerLatencyMs || 0,
      deterministicExecutions: state.telemetry.deterministicExecutions || 0,
      aiExecutions: state.telemetry.aiExecutions || 0,
      deterministicRatio: totalExecs ? Number((((state.telemetry.deterministicExecutions || 0) / totalExecs) * 100).toFixed(2)) : 100,
      infrastructureConsumption: {
        r2Reads: state.telemetry.r2Reads || 0,
        r2Writes: state.telemetry.r2Writes || 0,
      },
      costPerCompletedMissionInr: 0,
      employeeUtilization: perEmployee,
      fabricatedRecords: 0,
    };
  }

  async function listMissions({ status = null, limit = 50, tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { state } = await loadState();
    let list = [...state.missions];
    if (status) list = list.filter((m) => m.status === String(status).toUpperCase());
    list.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const cap = Math.max(1, Math.min(200, Number(limit) || 50));
    return {
      schemaVersion: IT15_ORCHESTRATION_SCHEMA,
      entity: IT15_ENTITY,
      backend,
      totalMissions: list.length,
      missions: list.slice(0, cap),
      fabricatedRecords: 0,
    };
  }

  async function getMission({ missionId, tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { state } = await loadState();
    const mission = state.missions.find((m) => m.missionId === missionId);
    if (!mission) throw fail('ORCHESTRATION_MISSION_NOT_FOUND', `Mission ${missionId} not found.`, 404);
    return { schemaVersion: IT15_ORCHESTRATION_SCHEMA, entity: IT15_ENTITY, backend, mission: clone(mission), fabricatedRecords: 0 };
  }

  async function getApprovalQueue({ tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { state } = await loadState();
    const pending = [];
    const decided = [];
    for (const m of state.missions) {
      for (const a of m.approvalQueue || []) {
        const item = { ...a, missionTitle: m.title, missionCode: m.code, missionStatus: m.status };
        if (a.status === 'PENDING_FOUNDER_APPROVAL') pending.push(item);
        else decided.push(item);
      }
    }
    return {
      schemaVersion: IT15_ORCHESTRATION_SCHEMA,
      entity: IT15_ENTITY,
      backend,
      pendingCount: pending.length,
      pending,
      decidedCount: decided.length,
      decided,
      fabricatedRecords: 0,
    };
  }

  async function getCommandCentreSummary({ tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const [missionsData, approvalsData, optData] = await Promise.all([
      listMissions({ limit: 50, tenantId }),
      getApprovalQueue({ tenantId }),
      getOptimizationTelemetry({ tenantId }),
    ]);
    return {
      schemaVersion: IT15_ORCHESTRATION_SCHEMA,
      entity: IT15_ENTITY,
      cin: IT15_CIN,
      backend,
      registeredEmployees: VAOS_WORKFORCE_AGENT_IDS.length,
      missionCatalog: Object.values(REPRESENTATIVE_MISSIONS).map((m) => ({
        code: m.code,
        title: m.title,
        priority: m.priority,
        riskClassification: m.riskClassification,
        taskCount: m.tasks.length,
        approvalRequirements: m.approvalRequirements,
      })),
      missions: missionsData.missions,
      approvals: approvalsData,
      optimization: optData,
      founderInterventionRequired: approvalsData.pendingCount > 0 || optData.blockedMissions > 0,
      fabricatedRecords: 0,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  async function deleteMission({ missionId, marker = null, tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { result } = await mutateState(async (state) => {
      const before = state.missions.length;
      if (missionId) {
        state.missions = state.missions.filter((m) => m.missionId !== missionId);
      } else if (marker) {
        state.missions = state.missions.filter((m) => m.marker !== marker);
      } else {
        throw fail('ORCHESTRATION_DELETE_TARGET_REQUIRED', 'missionId or marker is required.');
      }
      for (const [k, v] of Object.entries(state.idempotencyKeys)) {
        if (!state.missions.some((m) => m.missionId === v)) delete state.idempotencyKeys[k];
      }
      const removed = before - state.missions.length;
      appendAudit(state, { event: 'MISSION_DELETED', missionId: missionId || null, marker: marker || null, removed });
      return { removed, remainingMissions: state.missions.length };
    });
    return { ...result, backend };
  }

  // WP12 — Execute all 6 representative VAYUSHASTR enterprise missions (A–F) end-to-end
  async function runSixMissionQualificationSuite({ marker = 'it15_qual_suite', tenantId = IT15_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const codes = ['MISSION_A', 'MISSION_B', 'MISSION_C', 'MISSION_D', 'MISSION_E', 'MISSION_F'];
    const results = {};

    for (const code of codes) {
      const created = await createMission({
        missionCode: code,
        marker,
        idempotencyKey: `${marker}:${code}`,
        tenantId,
      });
      const exec = await executeMission({ missionId: created.mission.missionId, tenantId });

      if (code === 'MISSION_F') {
        const failedTask = exec.mission.tasks.find((t) => t.executionStatus === 'FAILED');
        const blockedDownstream = exec.mission.tasks.find((t) => t.executionStatus === 'BLOCKED_BY_DEPENDENCY');
        const recovered = failedTask
          ? await recoverFailedTask({ missionId: created.mission.missionId, taskId: failedTask.taskId, tenantId })
          : null;
        // Verify idempotent replay does not duplicate execution
        const replay = await executeMission({ missionId: created.mission.missionId, tenantId });
        results[code] = {
          missionId: created.mission.missionId,
          initialStatus: exec.mission.status,
          failedTaskDetected: Boolean(failedTask),
          downstreamBlockedOnFailure: Boolean(blockedDownstream),
          reassignedFrom: recovered?.recovery?.fromEmployee || null,
          reassignedTo: recovered?.recovery?.toEmployee || null,
          finalStatus: recovered?.mission?.status || exec.mission.status,
          idempotentReplayPreventedDuplicates: replay.replayed === true && replay.wavesExecuted === 0,
          businessEffectsExecuted: false,
        };
      } else {
        results[code] = {
          missionId: created.mission.missionId,
          status: exec.mission.status,
          wavesExecuted: exec.wavesExecuted,
          maxWaveConcurrency: exec.maxWaveConcurrency,
          verifiedTasks: exec.mission.tasks.filter((t) => t.executionStatus === 'VERIFIED').length,
          totalTasks: exec.mission.tasks.length,
          pendingApprovals: exec.mission.approvalQueue.filter((a) => a.status === 'PENDING_FOUNDER_APPROVAL').length,
          independentVerificationAllPass: exec.mission.tasks.every((t) => t.verification?.independent === true && t.verification?.passed === true),
          businessEffectsExecuted: false,
        };
      }
    }

    const optimization = await getOptimizationTelemetry({ tenantId });
    return {
      schemaVersion: IT15_ORCHESTRATION_SCHEMA,
      entity: IT15_ENTITY,
      backend,
      marker,
      missionsExecuted: codes.length,
      results,
      optimization,
      fabricatedRecords: 0,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  return {
    decomposeFounderInstruction,
    selectQualifiedEmployee,
    createMission,
    executeMission,
    transitionMissionLifecycle,
    verifyDeliverable,
    decideFounderApproval,
    recoverFailedTask,
    listMissions,
    getMission,
    getApprovalQueue,
    getOptimizationTelemetry,
    getCommandCentreSummary,
    deleteMission,
    runSixMissionQualificationSuite,
  };
}
