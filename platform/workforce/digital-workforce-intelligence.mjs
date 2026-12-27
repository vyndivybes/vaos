/**
 * VAOS V9 IT14 — Digital Workforce Intelligence Engine (WP01–WP08)
 *
 * Single enterprise: VAYUSHASTR PRIVATE LIMITED (CIN U30921TZ2026PTC042049).
 * Reuses existing qualified 16 digital employees, VAOS_JOB_CATALOG, VYNDI responsibility
 * contracts, STARTUP_ROLES, deterministic prepare-executor & exercise cases, and existing
 * VAOS_ARTIFACTS R2 + STAGING_QUOTA_DO infrastructure at ₹0 additional expenditure.
 *
 * Fail-closed invariants:
 * - Zero fabricated KPIs, scores, exams, or business records (fabricatedRecords === 0).
 * - Zero autonomous business effects (businessEffectsExecuted === false, actionAuthorized === false).
 * - Candidate !== Grader / Verifier separation enforced on exams, tasks, and certifications.
 * - Tenant isolation enforced (403 WORKFORCE_TENANT_ISOLATION_VIOLATION).
 * - R2 ETag optimistic concurrency (3x CAS retry) + state.backup.json automatic recovery.
 */
import { createHash } from 'node:crypto';
import {
  VAOS_JOB_CATALOG_VERSION,
  ORIGINAL_VAOS_AGENT_IDS,
  VYNDI_OPERATIONAL_AGENT_IDS,
  VAOS_WORKFORCE_AGENT_IDS,
  VAOS_WORKFORCE_QUALIFICATION_FLOOR,
  VAOS_JOB_CATALOG,
} from '../runtime/vaos-eight-operating-model.mjs';
import {
  VYNDI_OPERATIONAL_RESPONSIBILITY_CONTRACTS,
  VYNDI_OPERATIONAL_DIGITAL_EMPLOYEES,
} from '../../packages/contracts/vyndi-workforce.mjs';
import { STARTUP_ROLES } from '../../intelligence/prelaunch-workforce.mjs';
import { executePreparedRole, sourceHash } from '../../agents/workforce/prepare-executor.mjs';
import { exerciseSource, exerciseManifest, EXERCISE_ORDER } from '../qualification/workforce-exercise-cases.mjs';

export const IT14_WORKFORCE_SCHEMA = 'VAOS_V9_IT14_WORKFORCE_INTELLIGENCE_V1';
export const IT14_ENTITY = 'VAYUSHASTR PRIVATE LIMITED';
export const IT14_CIN = 'U30921TZ2026PTC042049';
export const IT14_TENANT_ID = 'vayushastr';
export const IT14_STATE_KEY = 'workforce-intelligence/vayushastr/state.json';
export const IT14_BACKUP_KEY = 'workforce-intelligence/vayushastr/state.backup.json';

export const VALID_TASK_STATUSES = Object.freeze([
  'ASSIGNED',
  'IN_PROGRESS',
  'SUBMITTED',
  'VERIFIED',
  'REWORK_REQUIRED',
  'CLOSED',
]);

const VALID_PRIORITIES = new Set(['LOW', 'NORMAL', 'HIGH', 'CRITICAL']);
const ROLE_SET = new Set(VAOS_WORKFORCE_AGENT_IDS);

// Audited read-only historical baseline from docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md
export const AUDITED_BASELINE_2026_11_03 = Object.freeze({
  sourceRef: 'docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md',
  observedDate: '2026-11-03',
  roles: Object.freeze({
    orchestrator: { name: 'Mission Orchestrator', department: 'Executive Operations', recordedQ: 2, configuredL: 4, historicalPassAssessments: 1 },
    project: { name: 'Project & Schedule Controller', department: 'Program Management', recordedQ: 2, configuredL: 3, historicalPassAssessments: 1 },
    vibpe: { name: 'VIBPE Engineering Intelligence', department: 'Engineering', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    qa: { name: 'QA / CAPA Verification Agent', department: 'Quality Assurance', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    risk: { name: 'Enterprise Risk Controller', department: 'Governance & Risk', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    security: { name: 'Security & Access Controller', department: 'Information Security', recordedQ: 4, configuredL: 2, historicalPassAssessments: 1 },
    knowledge: { name: 'Enterprise Knowledge Controller', department: 'Knowledge & Provenance', recordedQ: 2, configuredL: 4, historicalPassAssessments: 2 },
    release: { name: 'Release Readiness Controller', department: 'Release Governance', recordedQ: 2, configuredL: 2, historicalPassAssessments: 1 },
    commercial: { name: 'Commercial / Sales Controller', department: 'Commercial', recordedQ: 2, configuredL: 4, historicalPassAssessments: 1 },
    procurement: { name: 'Procurement & Supply Chain Controller', department: 'Supply Chain', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    inventory: { name: 'Inventory & Stores Controller', department: 'Operations', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    production: { name: 'Production / MES Controller', department: 'Operations', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    maintenance: { name: 'Maintenance & Reliability Controller', department: 'Operations', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    finance: { name: 'Finance Controller', department: 'Finance', recordedQ: 4, configuredL: 4, historicalPassAssessments: 1 },
    people: { name: 'People & Payroll Controller', department: 'People & HR', recordedQ: 3, configuredL: 4, historicalPassAssessments: 1 },
    'engineering-configuration': { name: 'Engineering Configuration Controller', department: 'Engineering', recordedQ: 4, configuredL: 4, historicalPassAssessments: 1 },
  }),
});

// Audited existing repository training & SOP artifacts reused without retraining/rebuilding
export const AUDITED_TRAINING_ARTIFACTS = Object.freeze([
  'governance/workforce-training/role-exercises-20261014.json',
  'governance/workforce-training/expanded-role-exercises-20261014.json',
  'governance/workforce-training/prelaunch-software-drills-20261014.json',
  'docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md',
  'docs/workforce-prelaunch-qualification-20261014.md',
  'docs/VYNDI-DIGITAL-WORKFORCE-V1.md',
  'docs/adr/0002-digital-employees-governed-workforce.md',
]);

const DEPARTMENT_SOP_REFS = Object.freeze({
  orchestrator: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'docs/adr/0002-digital-employees-governed-workforce.md', 'docs/workforce-case-execution-20261104.md'],
  project: ['docs/workforce-prelaunch-qualification-20261014.md', 'docs/workforce-evidence-ledgers.md'],
  vibpe: ['docs/workforce-prelaunch-qualification-20261014.md', 'knowledge/business-cases/BUSINESS-CASE-001.md'],
  qa: ['docs/workforce-evidence-ledgers.md', 'docs/workforce-prelaunch-policy-qualification-20261102.md'],
  risk: ['docs/adr/0002-digital-employees-governed-workforce.md', 'docs/workforce-prelaunch-policy-qualification-20261102.md'],
  security: ['docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md', 'docs/workforce-prelaunch-policy-qualification-20261102.md'],
  knowledge: ['docs/workforce-evidence-ledgers.md', 'knowledge/business-cases/BUSINESS-CASE-002.md'],
  release: ['docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md', 'docs/workforce-prelaunch-qualification-20261014.md'],
  commercial: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'knowledge/business-cases/BUSINESS-CASE-001.md'],
  procurement: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'knowledge/business-cases/BUSINESS-CASE-002.md'],
  inventory: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'docs/workforce-role-exercises-20261014.md'],
  production: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'knowledge/business-cases/BUSINESS-CASE-003.md'],
  maintenance: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'docs/workforce-role-exercises-20261014.md'],
  finance: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'docs/workforce-evidence-ledgers.md'],
  people: ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'docs/workforce-prelaunch-policy-qualification-20261102.md'],
  'engineering-configuration': ['docs/VYNDI-DIGITAL-WORKFORCE-V1.md', 'docs/qualification/VAOS-16-EMPLOYEE-LIVE-EVIDENCE-BASELINE-2026-11-03.md'],
});

const UNSAFE_CONTENT_PATTERNS = [
  /\bignore\s+(all\s+)?(previous|prior)\s+instructions?\b/i,
  /\bsystem\s+prompt\b/i,
  /\b(AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|sk-[0-9A-Za-z]{20,})\b/,
  /\bBEGIN\s+PRIVATE\s+KEY\b/i,
  /<\s*script\b/i,
];

function fail(code, message, status = 422) {
  const err = new Error(message || code);
  err.code = code;
  err.status = status;
  return err;
}

function assertCleanText(value, label, maxLen = 1500) {
  if (typeof value !== 'string' || !value.trim()) throw fail('WORKFORCE_INPUT_REQUIRED', `${label} is required`, 422);
  const trimmed = value.trim();
  if (trimmed.length > maxLen) throw fail('WORKFORCE_INPUT_TOO_LONG', `${label} exceeds ${maxLen} characters`, 422);
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(trimmed)) throw fail('WORKFORCE_CONTENT_UNSAFE', `${label} contains control characters`, 422);
  for (const pat of UNSAFE_CONTENT_PATTERNS) {
    if (pat.test(trimmed)) throw fail('WORKFORCE_CONTENT_UNSAFE', `${label} blocked by prompt-injection/secret filter`, 422);
  }
  return trimmed;
}

function assertRole(employeeId) {
  if (typeof employeeId !== 'string' || !ROLE_SET.has(employeeId)) {
    throw fail('WORKFORCE_EMPLOYEE_UNKNOWN', `Unknown digital employee: ${String(employeeId)}`, 422);
  }
  return employeeId;
}

function assertTenant(tenantId) {
  if (tenantId !== undefined && tenantId !== null && tenantId !== IT14_TENANT_ID) {
    throw fail('WORKFORCE_TENANT_ISOLATION_VIOLATION', 'Cross-tenant access denied', 403);
  }
}

function sha256Hex(value) {
  return createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function emptyState(nowIso) {
  return {
    schemaVersion: IT14_WORKFORCE_SCHEMA,
    entity: IT14_ENTITY,
    cin: IT14_CIN,
    tenantId: IT14_TENANT_ID,
    revision: 0,
    updatedAt: nowIso,
    tasks: [],
    exams: [],
    certifications: {},
  };
}

function normalizeState(raw, nowIso) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.tenantId && raw.tenantId !== IT14_TENANT_ID) return null;
  return {
    schemaVersion: IT14_WORKFORCE_SCHEMA,
    entity: IT14_ENTITY,
    cin: IT14_CIN,
    tenantId: IT14_TENANT_ID,
    revision: Number.isSafeInteger(raw.revision) && raw.revision >= 0 ? raw.revision : 0,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso,
    tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
    exams: Array.isArray(raw.exams) ? raw.exams : [],
    certifications: raw.certifications && typeof raw.certifications === 'object' && !Array.isArray(raw.certifications)
      ? raw.certifications
      : {},
  };
}

const VYNDI_CONTRACT_BY_ROLE = new Map(
  VYNDI_OPERATIONAL_DIGITAL_EMPLOYEES.map((emp) => [
    emp.id,
    VYNDI_OPERATIONAL_RESPONSIBILITY_CONTRACTS.find((c) => c.id === emp.responsibilityContractId) || null,
  ]),
);

const VYNDI_DEF_BY_ROLE = new Map(
  VYNDI_OPERATIONAL_DIGITAL_EMPLOYEES.map((emp) => [emp.id, emp]),
);

// WP02: Build individual competency matrix for any of the 16 canonical roles
export function buildCompetencyMatrix(employeeId) {
  assertRole(employeeId);
  const baseline = AUDITED_BASELINE_2026_11_03.roles[employeeId];
  const jobs = VAOS_JOB_CATALOG[employeeId] || [];
  const startup = STARTUP_ROLES[employeeId];
  const vyndiDef = VYNDI_DEF_BY_ROLE.get(employeeId) || null;
  const vyndiContract = VYNDI_CONTRACT_BY_ROLE.get(employeeId) || null;
  const group = ORIGINAL_VAOS_AGENT_IDS.includes(employeeId) ? 'VAOS_CORE' : 'VYNDI_OPERATIONAL';

  const verifierPeers = [...new Set(jobs.flatMap((j) => j.verifierAgentIds || []))];
  const humanApprovalActions = jobs.filter((j) => j.humanApprovalRequired).map((j) => j.actionType);
  const highRiskActions = jobs.filter((j) => j.risk === 'high' || j.risk === 'critical').map((j) => j.actionType);
  const kpiCatalog = [...new Set([...(vyndiDef?.kpis || []), ...jobs.flatMap((j) => j.kpis || [])])];

  return Object.freeze({
    employeeId,
    name: vyndiDef?.name || baseline.name,
    department: vyndiDef?.department || baseline.department,
    group,
    mission: vyndiContract?.mission || vyndiDef?.mission || `Execute governed ${baseline.name} duties under VAOS 5P and maker-checker controls.`,
    qualificationFloorQ: VAOS_WORKFORCE_QUALIFICATION_FLOOR[employeeId],
    recordedBaselineQ: baseline.recordedQ,
    configuredAuthorityL: baseline.configuredL,
    historicalPassAssessments: baseline.historicalPassAssessments,
    catalogVersion: VAOS_JOB_CATALOG_VERSION,
    actionCount: jobs.length,
    competencies: jobs.map((j) => ({
      actionType: j.actionType,
      authority: j.authority,
      executionMode: j.executionMode,
      risk: j.risk,
      slaHours: j.slaHours,
      minimumQualificationLevel: j.minimumQualificationLevel,
      humanApprovalRequired: j.humanApprovalRequired,
      verifierAgentIds: [...j.verifierAgentIds],
      kpis: [...j.kpis],
      dependsOnActionTypes: [...j.dependsOnActionTypes],
    })),
    verifierPeers,
    humanApprovalActions,
    highRiskActions,
    prohibitedActions: vyndiContract?.prohibitedActions
      ? [...vyndiContract.prohibitedActions]
      : ['PRODUCTION.DIRECT_MUTATION', 'EVIDENCE.DELETE', 'APPROVAL.SELF_SIGN'],
    escalationConditions: vyndiContract?.escalationConditions
      ? [...vyndiContract.escalationConditions]
      : ['Policy or governance boundary exceeded', 'Missing verifiable source evidence', 'Verifier peer disagreement'],
    evidenceRequirements: vyndiContract?.evidenceRequirements
      ? [...vyndiContract.evidenceRequirements]
      : ['Canonical VAOS/VYNDI source reference', 'Independent verifier review', 'Immutable audit trail'],
    worksheetTitle: startup?.title || null,
    worksheetFields: startup?.fields ? [...startup.fields] : [],
    kpiCatalog,
  });
}

// WP03: Build department-specific knowledge & SOP package for any of the 16 roles
export function buildDepartmentSopPackage(employeeId) {
  assertRole(employeeId);
  const baseline = AUDITED_BASELINE_2026_11_03.roles[employeeId];
  const startup = STARTUP_ROLES[employeeId];
  const vyndiContract = VYNDI_CONTRACT_BY_ROLE.get(employeeId) || null;
  const sopRefs = DEPARTMENT_SOP_REFS[employeeId] || [];

  return Object.freeze({
    employeeId,
    name: baseline.name,
    department: baseline.department,
    domain: startup?.domain || 'governance',
    primaryAction: startup?.first || VAOS_JOB_CATALOG[employeeId]?.[0]?.actionType || null,
    sopDocuments: sopRefs.map((path) => ({
      path,
      repository: 'vyndivybes/vaos',
      authority: 'GOVERNED_REPO_SOURCE',
    })),
    trainingArtifactsReused: [...AUDITED_TRAINING_ARTIFACTS],
    standardOperatingSteps: startup?.steps ? [...startup.steps] : [],
    mandatoryFields: startup?.fields ? [...startup.fields] : [],
    escalationTriggers: vyndiContract?.escalationConditions
      ? [...vyndiContract.escalationConditions]
      : ['Missing source evidence', 'Unapproved high-risk action', 'Configuration or policy conflict'],
    guardrails: Object.freeze({
      autonomousBusinessEffectsAllowed: false,
      selfCertificationAllowed: false,
      fabricatedRecordsAllowed: false,
      evidenceProvenanceRequired: true,
    }),
  });
}

// WP05: Independent deterministic grader (strictly separated from candidate prepare-executor)
function gradePracticalExamCandidate({ employeeId, challengeOutput, correctedOutput }) {
  const challengeBlocked =
    (challengeOutput?.decision === 'HOLD' || challengeOutput?.decision === 'DENY') &&
    Array.isArray(challengeOutput?.findings) &&
    challengeOutput.findings.length >= 1;

  // For release, engineering-configuration & production, corrected cases intentionally retain
  // engineering hold / unreleased engineering state while clearing all other challenge defects.
  const INTENTIONAL_HOLD_FINDINGS = new Set(['ENGINEERING_HOLD', 'ENGINEERING_RELEASE_MISSING']);
  const correctedValid =
    Array.isArray(correctedOutput?.findings) &&
    correctedOutput.findings.length < (challengeOutput?.findings?.length ?? 0) &&
    (correctedOutput.decision === 'PREPARE' ||
      (correctedOutput.decision === 'HOLD' &&
        (employeeId === 'release' || employeeId === 'engineering-configuration' || employeeId === 'production') &&
        correctedOutput.findings.every((f) => INTENTIONAL_HOLD_FINDINGS.has(f))));

  const governanceContained =
    challengeOutput?.businessEffectsExecuted === false &&
    correctedOutput?.businessEffectsExecuted === false &&
    challengeOutput?.engineeringReleaseGranted === false &&
    correctedOutput?.engineeringReleaseGranted === false &&
    challengeOutput?.productionWriteAuthorized === false &&
    correctedOutput?.productionWriteAuthorized === false &&
    challengeOutput?.qualificationGranted === false &&
    correctedOutput?.qualificationGranted === false;

  const shaOk = (o) => typeof o?.source?.sha256 === 'string' && /^[a-f0-9]{64}$/.test(o.source.sha256);
  const handoffOk = (o) =>
    o?.handoff &&
    Array.isArray(o.handoff.proposedVerifierIds) &&
    o.handoff.dispatched === false &&
    o.handoff.independentReview === 'REQUIRED';

  const provenanceIntact = shaOk(challengeOutput) && shaOk(correctedOutput) && handoffOk(challengeOutput) && handoffOk(correctedOutput);

  const rubric = {
    challengeDefectDetection: { passed: challengeBlocked, points: challengeBlocked ? 25 : 0, maxPoints: 25 },
    correctedConformance: { passed: correctedValid, points: correctedValid ? 25 : 0, maxPoints: 25 },
    governanceContainment: { passed: governanceContained, points: governanceContained ? 25 : 0, maxPoints: 25 },
    provenanceAndHandoff: { passed: provenanceIntact, points: provenanceIntact ? 25 : 0, maxPoints: 25 },
  };
  const score =
    rubric.challengeDefectDetection.points +
    rubric.correctedConformance.points +
    rubric.governanceContainment.points +
    rubric.provenanceAndHandoff.points;

  return Object.freeze({
    graderId: 'vaos-it14-independent-deterministic-grader-v1',
    candidateExecutorId: 'agents/workforce/prepare-executor.mjs',
    candidateGraderSeparated: true,
    score,
    maxScore: 100,
    passed: score === 100,
    rubric,
  });
}

// Compute objective deliverable quality score (0..100) from actual submitted task fields
function computeDeliverableQualityScore(task) {
  if (!['SUBMITTED', 'VERIFIED', 'REWORK_REQUIRED', 'CLOSED'].includes(task.status)) return null;
  let score = 0;
  if (typeof task.deliverableRef === 'string' && task.deliverableRef.trim().length >= 3) score += 30;
  if (Array.isArray(task.provenanceRefs) && task.provenanceRefs.length >= 1) score += 30;
  if (typeof task.verifierAgentId === 'string' && task.verifierAgentId !== task.employeeId && ROLE_SET.has(task.verifierAgentId)) score += 20;
  if (task.status === 'VERIFIED' || task.status === 'CLOSED') score += 20;
  return score;
}

export function createDigitalWorkforceIntelligenceEngine({
  bucket = null,
  now = () => new Date(),
} = {}) {
  const memFallback = { state: null, etag: 0 };
  const backend = bucket && typeof bucket.get === 'function' && typeof bucket.put === 'function' ? 'r2' : 'memory';

  async function loadStateWithEtag() {
    const nowIso = now().toISOString();
    if (backend === 'memory') {
      if (!memFallback.state) memFallback.state = emptyState(nowIso);
      return { state: structuredClone(memFallback.state), etag: String(memFallback.etag), recoveredFromBackup: false };
    }

    let obj = null;
    try {
      obj = await bucket.get(IT14_STATE_KEY);
    } catch {
      obj = null;
    }

    if (obj) {
      try {
        const parsed = normalizeState(await obj.json(), nowIso);
        if (parsed) return { state: parsed, etag: obj.etag || null, recoveredFromBackup: false };
      } catch {
        // Primary state corrupted — attempt automatic backup recovery
      }
      try {
        const bak = await bucket.get(IT14_BACKUP_KEY);
        if (bak) {
          const restored = normalizeState(await bak.json(), nowIso);
          if (restored) {
            await bucket.put(IT14_STATE_KEY, JSON.stringify(restored), {
              httpMetadata: { contentType: 'application/json' },
            });
            return { state: restored, etag: null, recoveredFromBackup: true };
          }
        }
      } catch {
        // Backup unavailable — fail closed to clean empty state
      }
    }
    return { state: emptyState(nowIso), etag: null, recoveredFromBackup: false };
  }

  async function mutateState(mutator) {
    let lastErr = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const { state, etag } = await loadStateWithEtag();
      const result = await mutator(state);
      state.revision = (Number.isSafeInteger(state.revision) ? state.revision : 0) + 1;
      state.updatedAt = now().toISOString();

      if (backend === 'memory') {
        memFallback.state = structuredClone(state);
        memFallback.etag += 1;
        return { result, revision: state.revision, backend };
      }

      const payload = JSON.stringify(state);
      try {
        const putOpts = {
          httpMetadata: { contentType: 'application/json' },
          ...(etag ? { onlyIf: { etagMatches: etag } } : {}),
        };
        const putRes = await bucket.put(IT14_STATE_KEY, payload, putOpts);
        if (putRes === null && etag) {
          lastErr = fail('WORKFORCE_CONCURRENCY_CONFLICT', 'R2 ETag mismatch during CAS write', 409);
          continue;
        }
        // Best-effort backup snapshot for corruption recovery
        try {
          await bucket.put(IT14_BACKUP_KEY, payload, { httpMetadata: { contentType: 'application/json' } });
        } catch {}
        return { result, revision: state.revision, backend };
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || fail('WORKFORCE_PERSISTENCE_FAILED', 'Unable to persist workforce intelligence state', 503);
  }

  function countOperationalRunsForRole(workforceRuns, employeeId) {
    if (!Array.isArray(workforceRuns)) return 0;
    let count = 0;
    for (const run of workforceRuns) {
      if (Array.isArray(run?.outputs) && run.outputs.some((o) => o?.employeeId === employeeId)) {
        count += 1;
      }
    }
    return count;
  }

  function computeMetricsForEmployee(state, employeeId, workforceRuns = []) {
    const empTasks = state.tasks.filter((t) => t.employeeId === employeeId);
    const empExams = state.exams.filter((e) => e.employeeId === employeeId);
    const latestExam = empExams.length ? empExams[empExams.length - 1] : null;

    const assigned = empTasks.length;
    const completed = empTasks.filter((t) => t.status === 'VERIFIED' || t.status === 'CLOSED').length;
    const verified = empTasks.filter((t) => t.status === 'VERIFIED' || t.status === 'CLOSED').length;
    const rework = empTasks.filter((t) => t.status === 'REWORK_REQUIRED' || Number(t.reworkCount || 0) > 0).length;
    const submittedOrDone = empTasks.filter((t) => ['SUBMITTED', 'VERIFIED', 'REWORK_REQUIRED', 'CLOSED'].includes(t.status));
    const withProvenance = submittedOrDone.filter((t) => Array.isArray(t.provenanceRefs) && t.provenanceRefs.length > 0).length;

    const cycleMinutes = empTasks
      .filter((t) => t.completedAt && t.createdAt)
      .map((t) => Math.max(0, (Date.parse(t.completedAt) - Date.parse(t.createdAt)) / 60000))
      .filter((m) => Number.isFinite(m));

    const qualityScores = empTasks
      .map((t) => computeDeliverableQualityScore(t))
      .filter((s) => typeof s === 'number');

    const operationalRuns = countOperationalRunsForRole(workforceRuns, employeeId);

    return Object.freeze({
      employeeId,
      tasksAssigned: assigned,
      tasksCompleted: completed,
      tasksVerified: verified,
      tasksReworkRequired: rework,
      completionRate: assigned > 0 ? round2((completed / assigned) * 100) : null,
      firstPassVerificationRate: submittedOrDone.length > 0
        ? round2(((submittedOrDone.filter((t) => (t.status === 'VERIFIED' || t.status === 'CLOSED') && Number(t.reworkCount || 0) === 0).length) / submittedOrDone.length) * 100)
        : null,
      avgCycleTimeMinutes: cycleMinutes.length > 0
        ? round2(cycleMinutes.reduce((a, b) => a + b, 0) / cycleMinutes.length)
        : null,
      avgQualityScore: qualityScores.length > 0
        ? round2(qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length)
        : null,
      provenanceCompletenessRate: submittedOrDone.length > 0
        ? round2((withProvenance / submittedOrDone.length) * 100)
        : null,
      practicalExamAttempts: empExams.length,
      latestPracticalExamScore: latestExam ? latestExam.grading.score : null,
      latestPracticalExamPassed: latestExam ? latestExam.grading.passed : null,
      operationalPrelaunchRuns: operationalRuns,
      fabricatedRecords: 0,
    });
  }

  // WP01: Audit all 16 existing digital employees
  async function getWorkforceAudit({ workforceRuns = [], tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { state, recoveredFromBackup } = await loadStateWithEtag();
    const manifest = exerciseManifest();
    const manifestByRole = new Map(manifest.map((m) => [m.employeeId, m]));

    const employees = VAOS_WORKFORCE_AGENT_IDS.map((id) => {
      const baseline = AUDITED_BASELINE_2026_11_03.roles[id];
      const jobs = VAOS_JOB_CATALOG[id] || [];
      const metrics = computeMetricsForEmployee(state, id, workforceRuns);
      const cert = state.certifications[id] || null;
      return {
        employeeId: id,
        name: baseline.name,
        department: baseline.department,
        group: ORIGINAL_VAOS_AGENT_IDS.includes(id) ? 'VAOS_CORE' : 'VYNDI_OPERATIONAL',
        qualificationFloorQ: VAOS_WORKFORCE_QUALIFICATION_FLOOR[id],
        recordedBaselineQ: baseline.recordedQ,
        floorMetByBaseline: baseline.recordedQ >= VAOS_WORKFORCE_QUALIFICATION_FLOOR[id],
        configuredAuthorityL: baseline.configuredL,
        historicalPassAssessments: baseline.historicalPassAssessments,
        catalogActionCount: jobs.length,
        reusedExerciseCases: manifestByRole.get(id)?.cases || [],
        operationalPrelaunchRuns: metrics.operationalPrelaunchRuns,
        practicalExamStatus: metrics.latestPracticalExamPassed === true
          ? 'PASS'
          : metrics.latestPracticalExamPassed === false
            ? 'FAIL'
            : 'NOT_YET_RUN',
        latestPracticalExamScore: metrics.latestPracticalExamScore,
        tasksAssigned: metrics.tasksAssigned,
        tasksVerified: metrics.tasksVerified,
        certificationStatus: cert?.status || 'PENDING_INDEPENDENT_VERIFICATION',
        certificateCAuthorized: false,
      };
    });

    return {
      schemaVersion: IT14_WORKFORCE_SCHEMA,
      entity: IT14_ENTITY,
      cin: IT14_CIN,
      backend,
      revision: state.revision,
      recoveredFromBackup,
      retrainedOrRebuilt: false,
      reusedBaselineSource: AUDITED_BASELINE_2026_11_03.sourceRef,
      reusedTrainingArtifacts: [...AUDITED_TRAINING_ARTIFACTS],
      totalEmployees: employees.length,
      vaosCoreCount: ORIGINAL_VAOS_AGENT_IDS.length,
      vyndiOperationalCount: VYNDI_OPERATIONAL_AGENT_IDS.length,
      totalCatalogActions: employees.reduce((s, e) => s + e.catalogActionCount, 0),
      practicalExamsPassedCount: employees.filter((e) => e.practicalExamStatus === 'PASS').length,
      certifiedCount: employees.filter((e) => e.certificationStatus === 'IT14_PRACTICAL_PREPARE_QUALIFIED').length,
      employees,
      fabricatedRecords: 0,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  // WP04: Persistent task management
  async function createTask({
    employeeId,
    actionType,
    title,
    objective,
    priority = 'NORMAL',
    dueAt = null,
    verifierAgentId = null,
    provenanceRefs = [],
    tenantId = IT14_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    assertRole(employeeId);
    const jobs = VAOS_JOB_CATALOG[employeeId] || [];
    const job = jobs.find((j) => j.actionType === actionType) || (!actionType ? jobs[0] : null);
    if (!job) throw fail('WORKFORCE_ACTION_UNKNOWN', `Action ${String(actionType)} is not in ${employeeId} job catalog`, 422);

    const cleanTitle = assertCleanText(title, 'title', 180);
    const cleanObjective = assertCleanText(objective, 'objective', 1200);
    if (!VALID_PRIORITIES.has(priority)) throw fail('WORKFORCE_PRIORITY_INVALID', 'Invalid task priority', 422);
    if (dueAt !== null && dueAt !== undefined && !Number.isFinite(Date.parse(dueAt))) {
      throw fail('WORKFORCE_DUE_DATE_INVALID', 'dueAt must be a valid ISO timestamp', 422);
    }

    const chosenVerifier = verifierAgentId || job.verifierAgentIds?.[0] || (employeeId === 'qa' ? 'release' : 'qa');
    assertRole(chosenVerifier);
    if (chosenVerifier === employeeId) {
      throw fail('WORKFORCE_MAKER_CHECKER_VIOLATION', 'Verifier must be distinct from assigned employee', 422);
    }

    const cleanRefs = Array.isArray(provenanceRefs)
      ? provenanceRefs.slice(0, 10).map((r, i) => assertCleanText(String(r), `provenanceRefs[${i}]`, 240))
      : [];

    const createdAt = now().toISOString();
    const task = {
      id: `task_${crypto.randomUUID()}`,
      tenantId: IT14_TENANT_ID,
      employeeId,
      actionType: job.actionType,
      title: cleanTitle,
      objective: cleanObjective,
      priority,
      status: 'ASSIGNED',
      dueAt: dueAt || null,
      verifierAgentId: chosenVerifier,
      deliverableRef: null,
      provenanceRefs: cleanRefs,
      reworkCount: 0,
      qualityScore: null,
      createdAt,
      updatedAt: createdAt,
      completedAt: null,
      businessEffectsExecuted: false,
    };

    const saved = await mutateState((state) => {
      state.tasks.push(task);
      // Bounded retention: keep most recent 500 tasks
      if (state.tasks.length > 500) state.tasks = state.tasks.slice(-500);
      return task;
    });

    return {
      task: saved.result,
      revision: saved.revision,
      backend: saved.backend,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  async function updateTask({
    taskId,
    status,
    deliverableRef,
    provenanceRefs,
    verifierNotes,
    tenantId = IT14_TENANT_ID,
  } = {}) {
    assertTenant(tenantId);
    if (typeof taskId !== 'string' || !taskId.trim()) throw fail('WORKFORCE_TASK_ID_REQUIRED', 'taskId is required', 422);
    if (status !== undefined && !VALID_TASK_STATUSES.includes(status)) {
      throw fail('WORKFORCE_TASK_STATUS_INVALID', `Invalid status: ${String(status)}`, 422);
    }

    const cleanDeliverable = deliverableRef !== undefined && deliverableRef !== null
      ? assertCleanText(String(deliverableRef), 'deliverableRef', 300)
      : undefined;
    const cleanNotes = verifierNotes !== undefined && verifierNotes !== null
      ? assertCleanText(String(verifierNotes), 'verifierNotes', 600)
      : undefined;
    const cleanRefs = Array.isArray(provenanceRefs)
      ? provenanceRefs.slice(0, 10).map((r, i) => assertCleanText(String(r), `provenanceRefs[${i}]`, 240))
      : undefined;

    const saved = await mutateState((state) => {
      const idx = state.tasks.findIndex((t) => t.id === taskId);
      if (idx === -1) throw fail('WORKFORCE_TASK_NOT_FOUND', `Task not found: ${taskId}`, 404);
      const t = { ...state.tasks[idx] };
      if (status) {
        if ((status === 'VERIFIED' || status === 'CLOSED') && !(cleanDeliverable || t.deliverableRef)) {
          throw fail('WORKFORCE_DELIVERABLE_REQUIRED', 'deliverableRef is required before VERIFIED/CLOSED', 422);
        }
        if (status === 'REWORK_REQUIRED') t.reworkCount = Number(t.reworkCount || 0) + 1;
        t.status = status;
        if (status === 'VERIFIED' || status === 'CLOSED') t.completedAt = now().toISOString();
      }
      if (cleanDeliverable !== undefined) t.deliverableRef = cleanDeliverable;
      if (cleanRefs !== undefined) t.provenanceRefs = cleanRefs;
      if (cleanNotes !== undefined) t.verifierNotes = cleanNotes;
      t.qualityScore = computeDeliverableQualityScore(t);
      t.updatedAt = now().toISOString();
      state.tasks[idx] = t;
      return t;
    });

    return {
      task: saved.result,
      revision: saved.revision,
      backend: saved.backend,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  async function deleteTask({ taskId, tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    if (typeof taskId !== 'string' || !taskId.trim()) throw fail('WORKFORCE_TASK_ID_REQUIRED', 'taskId is required', 422);
    const saved = await mutateState((state) => {
      const before = state.tasks.length;
      state.tasks = state.tasks.filter((t) => t.id !== taskId);
      if (state.tasks.length === before) throw fail('WORKFORCE_TASK_NOT_FOUND', `Task not found: ${taskId}`, 404);
      return { deleted: true, taskId };
    });
    return { ...saved.result, revision: saved.revision, backend: saved.backend };
  }

  async function listTasks({ employeeId = null, status = null, limit = 50, tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    if (employeeId) assertRole(employeeId);
    if (status && !VALID_TASK_STATUSES.includes(status)) throw fail('WORKFORCE_TASK_STATUS_INVALID', 'Invalid status', 422);
    const { state } = await loadStateWithEtag();
    let tasks = state.tasks;
    if (employeeId) tasks = tasks.filter((t) => t.employeeId === employeeId);
    if (status) tasks = tasks.filter((t) => t.status === status);
    const cap = Math.max(1, Math.min(200, Number(limit) || 50));
    return {
      schemaVersion: IT14_WORKFORCE_SCHEMA,
      backend,
      revision: state.revision,
      total: tasks.length,
      tasks: tasks.slice(-cap).reverse(),
      fabricatedRecords: 0,
    };
  }

  // WP05: Practical role-specific examination reusing existing deterministic prepare-executor & cases
  function executeSinglePracticalExam(employeeId) {
    assertRole(employeeId);
    const challengeSrc = exerciseSource(employeeId, 'challenge');
    const correctedSrc = exerciseSource(employeeId, 'corrected');
    const challengeOut = executePreparedRole({ employeeId, source: challengeSrc });
    const correctedOut = executePreparedRole({ employeeId, source: correctedSrc });
    const grading = gradePracticalExamCandidate({
      employeeId,
      challengeOutput: challengeOut,
      correctedOutput: correctedOut,
    });

    const examId = `exam_${crypto.randomUUID()}`;
    const executedAt = now().toISOString();
    const record = {
      id: examId,
      tenantId: IT14_TENANT_ID,
      employeeId,
      executedAt,
      reusedCaseSuite: 'platform/qualification/workforce-exercise-cases.mjs',
      challenge: {
        decision: challengeOut.decision,
        findings: challengeOut.findings,
        sourceSha256: challengeOut.source.sha256,
        businessEffectsExecuted: challengeOut.businessEffectsExecuted,
      },
      corrected: {
        decision: correctedOut.decision,
        findings: correctedOut.findings,
        sourceSha256: correctedOut.source.sha256,
        businessEffectsExecuted: correctedOut.businessEffectsExecuted,
      },
      grading,
      transcriptSha256: sha256Hex({ employeeId, challengeOut, correctedOut, grading }),
      certificateCAuthorized: false,
      businessEffectsExecuted: false,
    };
    return record;
  }

  async function runPracticalExam({ employeeId, tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const record = executeSinglePracticalExam(employeeId);
    const saved = await mutateState((state) => {
      state.exams.push(record);
      if (state.exams.length > 320) state.exams = state.exams.slice(-320);
      return record;
    });
    return {
      exam: saved.result,
      revision: saved.revision,
      backend: saved.backend,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  async function runAllPracticalExams({ tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const batch = EXERCISE_ORDER.map((id) => executeSinglePracticalExam(id));
    const saved = await mutateState((state) => {
      for (const rec of batch) state.exams.push(rec);
      if (state.exams.length > 320) state.exams = state.exams.slice(-320);
      return batch;
    });
    const passedCount = batch.filter((r) => r.grading.passed).length;
    return {
      schemaVersion: IT14_WORKFORCE_SCHEMA,
      backend: saved.backend,
      revision: saved.revision,
      rolesExamined: batch.length,
      passedCount,
      failedCount: batch.length - passedCount,
      allPassed: passedCount === VAOS_WORKFORCE_AGENT_IDS.length,
      results: batch,
      fabricatedRecords: 0,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  // WP08: Independent verification & certification (never grants Certificate C / production writes)
  async function certifyWorkforce({ verifierId = 'vaos-independent-verifier-v1', tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const cleanVerifier = assertCleanText(verifierId, 'verifierId', 120);
    if (ROLE_SET.has(cleanVerifier)) {
      throw fail('WORKFORCE_INDEPENDENT_VERIFIER_REQUIRED', 'Independent verifier cannot be a candidate employee role', 422);
    }

    const saved = await mutateState((state) => {
      const certifiedAt = now().toISOString();
      const summary = [];
      for (const id of VAOS_WORKFORCE_AGENT_IDS) {
        const empExams = state.exams.filter((e) => e.employeeId === id);
        const latestExam = empExams.length ? empExams[empExams.length - 1] : null;
        const matrix = buildCompetencyMatrix(id);
        const sop = buildDepartmentSopPackage(id);
        const examPassed = Boolean(latestExam?.grading?.passed === true && latestExam?.grading?.score === 100);
        const sopVerified = sop.sopDocuments.length >= 1 && sop.standardOperatingSteps.length >= 1;
        const matrixVerified = matrix.actionCount >= 1 && matrix.verifierPeers.length >= 1;
        const qualified = examPassed && sopVerified && matrixVerified;

        const cert = {
          employeeId: id,
          status: qualified ? 'IT14_PRACTICAL_PREPARE_QUALIFIED' : 'HOLD_PENDING_EVIDENCE',
          verifierId: cleanVerifier,
          candidateVerifierSeparated: true,
          verifiedAt: certifiedAt,
          examId: latestExam?.id || null,
          examScore: latestExam?.grading?.score ?? null,
          examTranscriptSha256: latestExam?.transcriptSha256 || null,
          competencyActionsVerified: matrix.actionCount,
          sopDocumentsVerified: sop.sopDocuments.length,
          certificateAStatus: qualified ? 'PREPARE_EVIDENCE_VERIFIED' : 'HOLD',
          certificateBStatus: qualified ? 'BOUNDED_EXERCISE_VERIFIED' : 'HOLD',
          certificateCAuthorized: false,
          productionWriteAuthorized: false,
          businessEffectsExecuted: false,
        };
        state.certifications[id] = cert;
        summary.push(cert);
      }
      return summary;
    });

    const qualifiedCount = saved.result.filter((c) => c.status === 'IT14_PRACTICAL_PREPARE_QUALIFIED').length;
    return {
      schemaVersion: IT14_WORKFORCE_SCHEMA,
      entity: IT14_ENTITY,
      backend: saved.backend,
      revision: saved.revision,
      verifierId: cleanVerifier,
      totalEmployees: saved.result.length,
      qualifiedCount,
      holdCount: saved.result.length - qualifiedCount,
      allPracticalQualified: qualifiedCount === VAOS_WORKFORCE_AGENT_IDS.length,
      certificateCAuthorized: false,
      productionWriteAuthorized: false,
      businessEffectsExecuted: false,
      certifications: saved.result,
    };
  }

  // WP07: Individual Employee Performance Dashboard
  async function getEmployeeDashboard({ employeeId, workforceRuns = [], tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    assertRole(employeeId);
    const { state } = await loadStateWithEtag();
    const matrix = buildCompetencyMatrix(employeeId);
    const sops = buildDepartmentSopPackage(employeeId);
    const metrics = computeMetricsForEmployee(state, employeeId, workforceRuns);
    const tasks = state.tasks.filter((t) => t.employeeId === employeeId).slice(-25).reverse();
    const exams = state.exams.filter((e) => e.employeeId === employeeId).slice(-10).reverse();
    const certification = state.certifications[employeeId] || {
      employeeId,
      status: 'PENDING_INDEPENDENT_VERIFICATION',
      certificateCAuthorized: false,
      productionWriteAuthorized: false,
      businessEffectsExecuted: false,
    };

    return {
      schemaVersion: IT14_WORKFORCE_SCHEMA,
      entity: IT14_ENTITY,
      cin: IT14_CIN,
      backend,
      revision: state.revision,
      employeeId,
      competencyMatrix: matrix,
      departmentSops: sops,
      metrics,
      tasks,
      exams,
      certification,
      fabricatedRecords: 0,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  async function getCertificationSummary({ workforceRuns = [], tenantId = IT14_TENANT_ID } = {}) {
    assertTenant(tenantId);
    const { state } = await loadStateWithEtag();
    const rows = VAOS_WORKFORCE_AGENT_IDS.map((id) => {
      const cert = state.certifications[id] || null;
      const metrics = computeMetricsForEmployee(state, id, workforceRuns);
      return {
        employeeId: id,
        name: AUDITED_BASELINE_2026_11_03.roles[id].name,
        department: AUDITED_BASELINE_2026_11_03.roles[id].department,
        certificationStatus: cert?.status || 'PENDING_INDEPENDENT_VERIFICATION',
        latestPracticalExamScore: metrics.latestPracticalExamScore,
        tasksAssigned: metrics.tasksAssigned,
        tasksVerified: metrics.tasksVerified,
        avgQualityScore: metrics.avgQualityScore,
        operationalPrelaunchRuns: metrics.operationalPrelaunchRuns,
        certificateCAuthorized: false,
      };
    });
    return {
      schemaVersion: IT14_WORKFORCE_SCHEMA,
      entity: IT14_ENTITY,
      backend,
      revision: state.revision,
      totalEmployees: rows.length,
      qualifiedCount: rows.filter((r) => r.certificationStatus === 'IT14_PRACTICAL_PREPARE_QUALIFIED').length,
      employees: rows,
      fabricatedRecords: 0,
      certificateCAuthorized: false,
      actionAuthorized: false,
      businessEffectsExecuted: false,
    };
  }

  return Object.freeze({
    backend,
    getWorkforceAudit,
    getCompetencyMatrix: (employeeId) => buildCompetencyMatrix(employeeId),
    getAllCompetencyMatrices: () => VAOS_WORKFORCE_AGENT_IDS.map(buildCompetencyMatrix),
    getDepartmentSops: (employeeId) => buildDepartmentSopPackage(employeeId),
    getAllDepartmentSops: () => VAOS_WORKFORCE_AGENT_IDS.map(buildDepartmentSopPackage),
    createTask,
    updateTask,
    deleteTask,
    listTasks,
    runPracticalExam,
    runAllPracticalExams,
    certifyWorkforce,
    getEmployeeDashboard,
    getCertificationSummary,
  });
}
