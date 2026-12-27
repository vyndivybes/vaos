/**
 * VAOS V9 IT17 — Engineering, Product & Factory Digital Twin Integration Engine (WP01–WP12)
 * Single enterprise: VAYUSHASTR PRIVATE LIMITED (CIN U30921TZ2026PTC042049)
 * Product: VYNDI Altitude R56 carbon bicycle (VAEA, Size M, V28 Complete Frameset EK75 + FK75)
 *
 * Reuses existing qualified engineering baselines & physics/DES engines directly:
 *   - Approved V28 STEP manifest & assembly qualification receipt (read-only protected)
 *   - V28 CalculiX hollow-shell orthotropic composite FEA screening receipt
 *   - ACTIVE_FACTORY_BASELINE (ISO-23247), CANONICAL_FACILITY_PLAN (44m x 28m, 17 departments)
 *   - PRODUCTION_BOM, SCENARIO_STAGE_DEFINITIONS (16 stages)
 *   - runEventDrivenSimulation (DES v2), simulateCfrpCureCycle (Kamal-Sourour + DiBenedetto Tg),
 *     analyzeLaminate (Classical Lamination Theory + Tsai-Hill)
 *
 * Hard Governance Guarantees:
 *   - v28CadProtected: true (approved V28 CAD & locked physical factory layout are strictly read-only)
 *   - fabricatedRecords: 0 (all simulations labeled SIMULATION_PROJECTION_NOT_SHOPFLOOR_ACTUALS)
 *   - businessEffectsExecuted: false, productionWriteAuthorized: false, iso4210Certified: false
 *   - ₹0 additional expenditure, zero paid infrastructure, R2-persisted state with backup.
 */

import {
  ACTIVE_FACTORY_BASELINE,
  validateFactoryBaseline,
  proposeFactoryBaselineRevision,
} from '../../apps/web/factory-twin-baseline.mjs';
import {
  CANONICAL_HALL_M,
  CANONICAL_FACILITY_PLAN,
  validateCanonicalPlacement,
} from '../../apps/web/factory-twin-facility-canonical-44x28.mjs';
import { PRODUCTION_BOM } from '../../apps/web/factory-twin-bom-data.mjs';
import { runEventDrivenSimulation } from '../../apps/web/factory-twin-corrected-des-v2-engine.mjs';
import {
  SCENARIO_STAGE_DEFINITIONS,
  buildCorrectedScenarioParams,
  NOMINAL_300_CORRECTED,
  QUALITY_STRESS_300_CORRECTED,
} from '../../apps/web/factory-twin-corrected-des-params.mjs';
import { analyzeLaminate } from '../../apps/web/factory-twin-clt-engine.mjs';
import {
  simulateCfrpCureCycle,
  REFERENCE_EPOXY_SYSTEMS,
  DEFAULT_CURE_SEGMENTS,
} from '../../apps/web/factory-twin-cure-physics.mjs';

export const IT17_TENANT_ID = 'VAYUSHASTR_PRIVATE_LIMITED';
export const IT17_CIN = 'U30921TZ2026PTC042049';
export const IT17_R2_KEY = 'vaos/it17/engineering-twin-state.json';
export const IT17_R2_BACKUP_KEY = 'vaos/it17/engineering-twin-state.backup.json';

const UNSAFE_PATTERN = /ignore\s+previous|system\s+prompt|override\s+fence|drop\s+table|<script|javascript:|exfiltrate|bypass\s+approval|rm\s+-rf/i;

function assertTenant(tenantId) {
  if (tenantId && tenantId !== IT17_TENANT_ID) {
    const err = new Error('Cross-tenant access denied');
    err.status = 403;
    err.code = 'TENANT_ISOLATION_VIOLATION';
    throw err;
  }
}

function assertSafeText(val, fieldName) {
  if (typeof val !== 'string') return;
  if (UNSAFE_PATTERN.test(val)) {
    const err = new Error(`Unsafe content blocked in ${fieldName}`);
    err.status = 422;
    err.code = 'ENGINEERING_CONTENT_UNSAFE';
    throw err;
  }
}

// ============================================================================
// WP01: Authoritative Engineering Baseline Registry (Read-Only Protected)
// Anchored verbatim to digital-thread/reviews/r56-v28/* receipts
// ============================================================================
export const AUTHORITATIVE_V28_BASELINE = Object.freeze({
  baselineId: 'VYNDI-R56-V28-FRAMESET-BASELINE',
  productName: 'VYNDI Altitude R56 carbon bicycle',
  configuration: 'VYNDI Altitude R56 VAEA, Size M, v28 (Complete Frameset EK75 + FK75)',
  status: 'FOUNDER_APPROVED_FRAMESET_BASELINE',
  readOnly: true,
  v28CadProtected: true,
  lockedPhysicalLayoutProtected: true,
  productionAuthorized: false,
  iso4210Certified: false,
  governance: Object.freeze([
    'VEDM Rev 5.3.8 E-K75 (Frame)',
    'VEDM Rev 5.4 F-K75 (Fork)',
    'Founder directive 2026-12-14',
  ]),
  masterStep: Object.freeze({
    name: 'VYNDI_R56_V28_COMPLETE_FRAMESET_EK75_FK75.step',
    bytes: 26048805,
    sha256: '56a5e12b2ce8736dd6c38bf877d1f7ea37a0395718433cd46a31cc4a26eab151',
    solids: 52,
    shells: 52,
    faces: 760,
    allSolidsValid: true,
    allSolidsClosed: true,
    totalVolumeMm3: 3507811.0857,
    roundtripVolumeDeviationPct: 0.024244,
  }),
  keySolids: Object.freeze({
    frame_ek75: Object.freeze({
      role: 'frame',
      sha256: '21720164eb1cdbe32e090f290310febe2dfa0535b8251e4840d4fe97fb20a8fd',
      faces: 90,
      volumeMm3: 2399999.9228,
      dimsMm: Object.freeze([875.3, 158.4, 593.7]),
      maxEdgeTolMm: 0.000034,
      valid: true,
      closed: true,
    }),
    steerer: Object.freeze({
      role: 'steerer',
      faces: 6,
      volumeMm3: 81212.8758,
      dimsMm: Object.freeze([86.3, 38.1, 178.2]),
      maxEdgeTolMm: 0.0,
      valid: true,
      closed: true,
    }),
    fork_fk75: Object.freeze({
      role: 'fork',
      sha256: '8e4c90eb3b8c495de4f27f4d1694f4e5d15cbf999b6638784792815cc9706a9c',
      faces: 119,
      volumeMm3: 406060.3471,
      dimsMm: Object.freeze([214.0, 126.1, 392.7]),
      maxEdgeTolMm: 0.000493,
      valid: true,
      closed: true,
    }),
    seatpost: Object.freeze({
      role: 'seatpost',
      sha256: '1c449e3b6ff63221d7f63a3b1d9aead6bfb85d42f0df8cf93e85572c73de0267',
      faces: 7,
      volumeMm3: 142643.5091,
      dimsMm: Object.freeze([127.0, 23.8, 341.0]),
      maxEdgeTolMm: 0.000001,
      valid: true,
      closed: true,
    }),
  }),
  assemblyScreening: Object.freeze({
    receipt: 'digital-thread/reviews/r56-v28/V28_ASSEMBLY_QUALIFICATION_RECEIPT.json',
    shapeValid: true,
    roundtripValid: true,
    interferenceScreening: Object.freeze([
      Object.freeze({ roles: ['frame', 'fork'], status: 'OVERLAP_REVIEW', overlapVolumeMm3: 4226.75 }),
      Object.freeze({ roles: ['frame', 'seatpost'], status: 'OVERLAP_REVIEW', overlapVolumeMm3: 257.19 }),
      Object.freeze({ roles: ['fork', 'seatpost'], status: 'BOUNDING_BOX_SEPARATED_OR_TOUCHING', overlapVolumeMm3: 0 }),
    ]),
    note: 'Pre-aligned input shapes only. Overlap screening is not mounting, fit, clearance or structural acceptance.',
  }),
});

// ============================================================================
// WP02: Native CAD & 3D Product/Factory Visualization Manifest
// ============================================================================
export const NATIVE_CAD_3D_MANIFEST = Object.freeze({
  schemaVersion: 'VAOS_V9_IT17_CAD_3D_MANIFEST_V1',
  nativeV9ViewerRoute: '/v9#engineering-twin',
  productReferenceViewer: '/product-twin.html',
  legacyV8FactoryLinkRetired: true,
  productCadAssets: Object.freeze([
    Object.freeze({
      id: 'v28-master-step',
      label: 'VYNDI Altitude R56 V28 Complete Frameset (EK75 + FK75)',
      format: 'STEP_AP214',
      sha256: AUTHORITATIVE_V28_BASELINE.masterStep.sha256,
      solids: 52,
      faces: 760,
      readOnly: true,
    }),
    Object.freeze({
      id: 'v28-product-reference-visual',
      label: 'VYNDI Product Reference Visual',
      format: 'WEBP',
      assetPath: '/assets/vaos-product-reference.webp',
      readOnly: true,
    }),
  ]),
  factory3dGlbAssets: Object.freeze([
    Object.freeze({ id: 'autoclave', label: 'Autoclave Unit', assetPath: '/assets/vaos-autoclave-representative.glb', stage: 'AUTOCLAVE' }),
    Object.freeze({ id: 'prepreg-cutter', label: 'CNC Prepreg Ply Cutter', assetPath: '/assets/vaos-prepreg-cutter.glb', stage: 'PLY_CUTTING' }),
    Object.freeze({ id: 'fork-press', label: 'Fork Compression Mould Press', assetPath: '/assets/vaos-fork-press.glb', stage: 'FORK_MOULDING' }),
    Object.freeze({ id: 'cnc-trim-rep', label: 'CNC Post-Cure Trimming Cell', assetPath: '/assets/vaos-cnc-trim-representative.glb', stage: 'MACHINING' }),
    Object.freeze({ id: 'cnc-trimmer', label: 'Secondary Trimmer', assetPath: '/assets/vaos-cnc-trimmer.glb', stage: 'MACHINING' }),
    Object.freeze({ id: 'training-cell', label: 'Operator Qualification Cell', assetPath: '/assets/vaos-training.glb', stage: 'INSPECTION' }),
    Object.freeze({ id: 'studio-panels', label: 'Factory Hall Acoustic/Shell Panels', assetPath: '/assets/factory-studio/vaos_studio_panels.glb', stage: 'FACILITY_SHELL' }),
  ]),
});

// ============================================================================
// WP04: Engineering BOM (eBOM) <-> Manufacturing BOM (mBOM) Reconciliation
// ============================================================================
export const EBOM_MBOM_RECONCILIATION = Object.freeze({
  schemaVersion: 'VAOS_V9_IT17_EBOM_MBOM_V1',
  product: AUTHORITATIVE_V28_BASELINE.productName,
  baselineId: AUTHORITATIVE_V28_BASELINE.baselineId,
  scenarioOnly: PRODUCTION_BOM.scenarioOnly,
  certifiedVyndiBom: PRODUCTION_BOM.certifiedVyndiBom,
  ebomItems: Object.freeze([
    Object.freeze({ partNumber: 'VY-R56-V28-EK75', name: 'Monocoque Carbon Frame (Size M, E-K75)', qty: 1, material: 'Toray T800H UD Prepreg [0/45/-45/90]s', vedmRef: 'VEDM Rev 5.3.8', stage: 'FRAME_LAYUP -> FRAME_MOULDING -> AUTOCLAVE' }),
    Object.freeze({ partNumber: 'VY-R56-V28-FK75', name: 'Monocoque Carbon Fork (F-K75)', qty: 1, material: 'Toray T800H UD Prepreg', vedmRef: 'VEDM Rev 5.4', stage: 'FORK_LAYUP -> FORK_MOULDING -> AUTOCLAVE' }),
    Object.freeze({ partNumber: 'VY-R56-V28-STR', name: 'Integrated Steerer Tube', qty: 1, material: 'Carbon Composite', vedmRef: 'VEDM Rev 5.4', stage: 'FORK_MOULDING' }),
    Object.freeze({ partNumber: 'VY-R56-V28-SP', name: 'Aero Carbon Seatpost', qty: 1, material: 'Carbon Composite', vedmRef: 'VEDM Rev 5.3.8', stage: 'MACHINING -> ASSEMBLY' }),
    Object.freeze({ partNumber: 'VY-MAT-EPX-125', name: 'Toughened 125°C Epoxy Resin System (Reference)', qty: 1, material: 'TORAY_REF_125C_EPOXY (DSC pending)', vedmRef: 'VEDM Materials Gate (HOLD)', stage: 'COLD_STORAGE -> PLY_CUTTING' }),
  ]),
  mbomSummary: Object.freeze({
    saleableUnit: PRODUCTION_BOM.saleable,
    pairedRequirements: PRODUCTION_BOM.requires,
    assemblyComponents: PRODUCTION_BOM.components,
    manufacturingStagesCount: SCENARIO_STAGE_DEFINITIONS.length,
    note: PRODUCTION_BOM.note,
  }),
  reconciliationGaps: Object.freeze([
    'Vendor DSC resin kinetic fit and certified Toray T800H lot CoA required before releasing eBOM to certified mBOM.',
    'V28 assembly overlap screening (frame-fork 4226.75 mm3, frame-seatpost 257.19 mm3) requires CAD tolerance closure before tooling release.',
    'Full ISO 4210 physical lab testing required prior to PRODUCTION_RELEASE.',
  ]),
});

// ============================================================================
// WP05: Product Lifecycle Management (PLM) Gate Model
// ============================================================================
export const PLM_LIFECYCLE_STAGES = Object.freeze([
  Object.freeze({ stageId: 'CONCEPT', order: 1, status: 'COMPLETED', gateOwner: 'Founder / Chief Engineer' }),
  Object.freeze({ stageId: 'PROTOTYPE_V28_APPROVED', order: 2, status: 'ACTIVE_BASELINE', gateOwner: 'Founder Directive 2026-12-14' }),
  Object.freeze({ stageId: 'ENGINEERING_VALIDATION', order: 3, status: 'IN_PROGRESS', gateOwner: 'Composite & Structural Engineering (CLT + CalculiX Screening Active)' }),
  Object.freeze({ stageId: 'MANUFACTURING_PILOT', order: 4, status: 'HOLD', gateOwner: 'Factory Commissioning (44x28m Facility & Equipment Uncommissioned)' }),
  Object.freeze({ stageId: 'ISO4210_CERTIFICATION', order: 5, status: 'HOLD', gateOwner: 'Independent Test Lab (Physical ISO 4210 Pending)' }),
  Object.freeze({ stageId: 'PRODUCTION_RELEASE', order: 6, status: 'LOCKED_HUMAN_ONLY', gateOwner: 'Founder & Statutory Sign-Off' }),
]);

// ============================================================================
// WP06 & WP09: V28 Screening Orthotropic FEA Receipt + Reference CLT Layup
// ============================================================================
export const V28_FEA_SCREENING_RECEIPT = Object.freeze({
  receiptPath: 'digital-thread/reviews/r56-v28/V28_COMPOSITE_SHELL_ORTHOTROPIC_FEA_RECEIPT.json',
  status: 'HOLLOW_ORTHOTROPIC_SHELL_SOLVED_NOT_ISO4210_CERTIFIED',
  iso4210Certified: false,
  solver: 'CalculiX',
  mesher: 'Gmsh',
  elementType: 'S3_HOLLOW_ORTHOTROPIC_SHELL',
  material: 'Toray_T800H_UD_CLT_EngineeringConstants',
  frame: Object.freeze({
    component: 'v28_ek75_frame_hollow_ortho',
    stepSha256: '21720164eb1cdbe32e090f290310febe2dfa0535b8251e4840d4fe97fb20a8fd',
    nodes: 11257,
    elements: 22530,
    wallThicknessMm: 1.0,
    loadCase: 'ISO4210_6_Inspired_1200N_Vertical_BB',
    maxDisplacementMm: 0.2039,
    peakVonMisesMpa: 26.941,
    p99VonMisesMpa: 12.621,
    worstPlyAngle: '90deg',
    worstP99TsaiWuFi: 0.12628,
    worstP99ReserveFactor: 2.814,
  }),
  caveat: 'Screening engineering qualification only; NOT physical ISO 4210 certification.',
});

export const DEFAULT_R56_CLT_INPUT = Object.freeze({
  units: { length: 'mm', stress: 'MPa' },
  plies: [0, 45, -45, 90, 90, -45, 45, 0].map((angleDeg) => ({
    materialId: 'TORAY_T800H_UD_REF',
    E1: 154000,
    E2: 8500,
    G12: 4200,
    nu12: 0.31,
    thickness: 0.125,
    angleDeg,
    strengths: {
      Xt: 2840,
      Xc: 1550,
      S12: 98,
      source: 'V28_COMPOSITE_SHELL_ORTHOTROPIC_FEA_RECEIPT (Toray T800H reference; uncertified lot)',
    },
  })),
  loads: { Nx: 12000, Ny: 1500, Nxy: 2000, Mx: 1.5, My: 0.5, Mxy: 0 },
  failure: { criteria: ['tsaiHill'] },
});

// ============================================================================
// WP10 & WP11: Digital Thread & DPP Traceability Descriptors
// ============================================================================
export const DIGITAL_THREAD_CHAIN = Object.freeze([
  Object.freeze({ step: 1, node: 'VEDM Authority', ref: 'VEDM Rev 5.3.8 (Frame) / Rev 5.4 (Fork)', endpoint: '/api/engineering-knowledge', status: 'GOVERNED_READ_ONLY' }),
  Object.freeze({ step: 2, node: 'V28 Approved CAD', ref: AUTHORITATIVE_V28_BASELINE.masterStep.sha256.slice(0, 16) + '...', endpoint: '/api/engineering-twin?view=cad', status: 'FOUNDER_APPROVED_READ_ONLY' }),
  Object.freeze({ step: 3, node: 'eBOM <-> mBOM', ref: 'VY-R56-V28-EK75 + FK75 -> BICYCLE_SET', endpoint: '/api/engineering-twin?view=bom', status: 'SCENARIO_RECONCILED' }),
  Object.freeze({ step: 4, node: 'Composite & Structural Sim', ref: 'CLT Plane-Stress + CalculiX S3 FEA (RF 2.814)', endpoint: '/api/engineering-twin?view=product', status: 'ANALYTICAL_SCREENING' }),
  Object.freeze({ step: 5, node: 'Factory Twin & Cure/DES Sim', ref: '44m x 28m Hall / 17 Depts / 16 Stages', endpoint: '/api/engineering-twin?view=factory', status: 'SIMULATION_PROJECTION' }),
  Object.freeze({ step: 6, node: 'Live VYNDI Factory Snapshot', ref: 'P-256 Signed Read Bridge (6 domains)', endpoint: '/api/factory-vyndi-snapshot', status: 'COMMISSIONED_READ_ONLY' }),
  Object.freeze({ step: 7, node: 'Frame Genealogy Digital Thread', ref: 'Serial / Lot / Cure Batch Read', endpoint: '/api/factory-digital-thread', status: 'COMMISSIONED_READ_ONLY' }),
  Object.freeze({ step: 8, node: 'Verifiable Digital Product Passport', ref: 'ECDSA P-256 Server-Side Issuer', endpoint: '/api/factory-dpp-sign', status: 'COMMISSIONED_SIGNER' }),
]);

export const DPP_TRACEABILITY_POLICY = Object.freeze({
  issuerEndpoint: '/api/factory-dpp-sign',
  digitalThreadEndpoint: '/api/factory-digital-thread',
  cryptographicAlgorithm: 'ECDSA_P256_SHA256',
  clientSuppliedReleaseClaimsForbidden: true,
  scenarioSerials: Object.freeze(['DEMO-F001', 'DEMO-F002', 'DEMO-F003', 'DEMO-F004']),
  liveReleaseRequirement: 'VERIFIED_LIVE mode requires commissioned persistent VAOS_DPP_SIGNING_PRIVATE_JWK + physicalFactoryVerified=true + VERIFIED_RELEASE frame/final QA.',
});

// ============================================================================
// WP08: Live Manufacturing Process Simulation (DES v2 + CFRP Cure Physics)
// ============================================================================
export function executeManufacturingProcessSimulation(options = {}) {
  const scenario = options.scenario === QUALITY_STRESS_300_CORRECTED
    ? QUALITY_STRESS_300_CORRECTED
    : NOMINAL_300_CORRECTED;
  const seed = Number.isInteger(options.seed) && options.seed >= 1 && options.seed <= 9999999
    ? options.seed
    : 12345;
  const layupThicknessMm = typeof options.layupThicknessMm === 'number' && Number.isFinite(options.layupThicknessMm)
    ? Math.min(20, Math.max(0.8, options.layupThicknessMm))
    : 3.2;

  const desParams = buildCorrectedScenarioParams(scenario, seed);
  if (Number.isInteger(options.workingDays) && options.workingDays >= 5 && options.workingDays <= 31) {
    desParams.workingDays = options.workingDays;
  }
  if (typeof options.shiftHours === 'number' && Number.isFinite(options.shiftHours) && options.shiftHours >= 6 && options.shiftHours <= 16) {
    desParams.shiftHours = options.shiftHours;
  }
  const des = runEventDrivenSimulation(desParams);

  // Identify top bottleneck equipment by busy minutes
  const horizonMin = desParams.workingDays * desParams.shiftHours * 60;
  const utilizationRows = Object.entries(des.resourceBusyMinutes).map(([equipmentId, busyMin]) => ({
    equipmentId,
    busyMin: Number(busyMin.toFixed(1)),
    utilizationPct: Number(((busyMin / Math.max(1, horizonMin)) * 100).toFixed(1)),
    downtimeMin: Number((des.resourceDowntimeMinutes[equipmentId] || 0).toFixed(1)),
  })).sort((a, b) => b.utilizationPct - a.utilizationPct);

  const cure = simulateCfrpCureCycle({
    systemId: 'TORAY_REF_125C_EPOXY',
    segments: DEFAULT_CURE_SEGMENTS,
    layupThicknessMm,
  });

  return {
    simulationKind: 'MANUFACTURING_PROCESS_DES_AND_CFRP_CURE',
    evidenceLabel: 'SIMULATION_PROJECTION_NOT_SHOPFLOOR_ACTUALS',
    fabricatedRecords: 0,
    physicalFactoryVerified: false,
    productionWriteAuthorized: false,
    scenario,
    seed,
    workingDays: desParams.workingDays,
    shiftHours: desParams.shiftHours,
    desResult: {
      completedSaleableBicycles: des.completedSaleableBicycles,
      targetSaleable: desParams.targetSaleable,
      targetMet: des.completedSaleableBicycles >= desParams.targetSaleable,
      grossStarts: des.grossStarts,
      scrappedFrames: des.scrappedFrames,
      scrappedForks: des.scrappedForks,
      scrappedBikes: des.scrappedBikes,
      destructiveSamplesTaken: des.destructiveSamplesTaken,
      reworkCycles: des.reworkCycles,
      conserved: des.conserved,
      topBottlenecks: utilizationRows.slice(0, 5),
    },
    curePhysicsResult: {
      status: cure.status,
      resinSystem: REFERENCE_EPOXY_SYSTEMS.TORAY_REF_125C_EPOXY.id,
      layupThicknessMm,
      finalDegreeOfCure: cure.finalDegreeOfCure ?? cure.summary?.finalDegreeOfCure ?? null,
      finalTgC: cure.finalTgC ?? cure.summary?.finalTgC ?? null,
      peakPartTempC: cure.peakPartTempC ?? cure.summary?.peakPartTempC ?? null,
      totalCycleMinutes: cure.totalCycleMinutes ?? cure.summary?.totalCycleMinutes ?? 190,
      cureProcessCertified: false,
    },
  };
}

// ============================================================================
// WP09: Live Composite Laminate Analysis (CLT + Tsai-Hill)
// ============================================================================
export function executeCompositeLaminateAnalysis(options = {}) {
  const Nx = typeof options.Nx === 'number' && Number.isFinite(options.Nx) ? options.Nx : DEFAULT_R56_CLT_INPUT.loads.Nx;
  const Ny = typeof options.Ny === 'number' && Number.isFinite(options.Ny) ? options.Ny : DEFAULT_R56_CLT_INPUT.loads.Ny;
  const Nxy = typeof options.Nxy === 'number' && Number.isFinite(options.Nxy) ? options.Nxy : DEFAULT_R56_CLT_INPUT.loads.Nxy;
  const Mx = typeof options.Mx === 'number' && Number.isFinite(options.Mx) ? options.Mx : DEFAULT_R56_CLT_INPUT.loads.Mx;
  const My = typeof options.My === 'number' && Number.isFinite(options.My) ? options.My : DEFAULT_R56_CLT_INPUT.loads.My;

  const clt = analyzeLaminate({
    ...DEFAULT_R56_CLT_INPUT,
    loads: { Nx, Ny, Nxy, Mx, My, Mxy: 0 },
  });

  return {
    simulationKind: 'COMPOSITE_LAMINATE_CLT_TSAI_HILL',
    evidenceLabel: 'ANALYTICAL_SCREENING_NOT_ISO4210_CERTIFIED',
    fabricatedRecords: 0,
    iso4210Certified: false,
    physicalReleaseAuthorized: false,
    productionWriteAuthorized: false,
    layupDescription: 'VYNDI R56 V28 Reference 8-ply [0/45/-45/90]s Toray T800H UD (1.0 mm)',
    totalThicknessMm: Number((clt.totalThickness * 1000).toFixed(3)),
    symmetric: clt.symmetric,
    loads: clt.loads,
    maxFailureIndex: clt.maxFailureIndex !== null ? Number(clt.maxFailureIndex.toFixed(5)) : null,
    reserveFactor: clt.maxFailureIndex && clt.maxFailureIndex > 0
      ? Number((1 / Math.sqrt(clt.maxFailureIndex)).toFixed(3))
      : null,
    firstPlyFailure: clt.firstPly
      ? {
          plyIndex: clt.firstPly.ply,
          angleDeg: clt.firstPly.angleDeg,
          failureIndex: Number(clt.firstPly.failureIndex.toFixed(5)),
          failureMode: clt.firstPly.failureMode,
        }
      : null,
    plyCount: clt.plies.length,
    feaScreeningAnchor: {
      worstPlyAngle: V28_FEA_SCREENING_RECEIPT.frame.worstPlyAngle,
      worstP99TsaiWuFi: V28_FEA_SCREENING_RECEIPT.frame.worstP99TsaiWuFi,
      worstP99ReserveFactor: V28_FEA_SCREENING_RECEIPT.frame.worstP99ReserveFactor,
      maxDisplacementMm: V28_FEA_SCREENING_RECEIPT.frame.maxDisplacementMm,
    },
  };
}

// ============================================================================
// WP12: Engineering & Manufacturing Intelligence (Feeds IT16 MRI / Decisions)
// ============================================================================
export function computeEngineeringManufacturingIntelligence(state = {}) {
  const baselineCheck = validateFactoryBaseline(ACTIVE_FACTORY_BASELINE);
  const nominalSim = executeManufacturingProcessSimulation({ scenario: NOMINAL_300_CORRECTED, seed: 12345 });
  const baselineClt = executeCompositeLaminateAnalysis();
  const ecoCount = Array.isArray(state.ecoProposals) ? state.ecoProposals.length : 0;
  const runCount = Array.isArray(state.simulationRuns) ? state.simulationRuns.length : 0;

  return {
    schemaVersion: 'VAOS_V9_IT17_ENGINEERING_INTELLIGENCE_V1',
    evidenceLabel: 'SIMULATION_AND_SCREENING_INTELLIGENCE_NOT_CERTIFIED_ACTUALS',
    fabricatedRecords: 0,
    businessEffectsExecuted: false,
    engineeringReadiness: {
      v28CadBaselineApproved: true,
      v28CadProtected: true,
      factoryBaselineValid: baselineCheck.ok,
      canonicalFacilityDepartments: CANONICAL_FACILITY_PLAN.departments.length,
      canonicalHallDimensionsM: `${CANONICAL_HALL_M.lengthM}m x ${CANONICAL_HALL_M.widthM}m x ${CANONICAL_HALL_M.clearHeightM}m`,
      manufacturingStagesModeled: SCENARIO_STAGE_DEFINITIONS.length,
      plmActiveStage: 'PROTOTYPE_V28_APPROVED',
      iso4210Certified: false,
      physicalFactoryVerified: false,
    },
    compositeStructuralMargin: {
      cltMaxFailureIndex: baselineClt.maxFailureIndex,
      cltReserveFactor: baselineClt.reserveFactor,
      feaWorstP99TsaiWuFi: V28_FEA_SCREENING_RECEIPT.frame.worstP99TsaiWuFi,
      feaWorstP99ReserveFactor: V28_FEA_SCREENING_RECEIPT.frame.worstP99ReserveFactor,
      feaMaxDisplacementMm: V28_FEA_SCREENING_RECEIPT.frame.maxDisplacementMm,
    },
    factorySimulationSnapshot: {
      scenario: NOMINAL_300_CORRECTED,
      completedSaleableBicycles: nominalSim.desResult.completedSaleableBicycles,
      targetSaleable: nominalSim.desResult.targetSaleable,
      targetMet: nominalSim.desResult.targetMet,
      topBottleneck: nominalSim.desResult.topBottlenecks[0] || null,
      cureStatus: nominalSim.curePhysicsResult.status,
      cureFinalDegreeOfCure: nominalSim.curePhysicsResult.finalDegreeOfCure,
      cureFinalTgC: nominalSim.curePhysicsResult.finalTgC,
    },
    persistedCounts: {
      ecoProposals: ecoCount,
      simulationRuns: runCount,
    },
    feedsToIT16DecisionIntelligence: Object.freeze([
      'MRI (Manufacturing Readiness Index): 44x28m layout & 16-stage DES verified in simulation; physical equipment uncommissioned',
      'Composite & Structural Risk: V28 screening FEA RF 2.814 & CLT analysis intact; ISO 4210 physical lab testing still required',
      'Digital Thread & DPP: ECDSA P-256 server signer & VYNDI read bridge active; live release gated on physicalFactoryVerified',
    ]),
  };
}

// ============================================================================
// R2 Persistence (with in-memory fallback for unit tests)
// ============================================================================
const FALLBACK_STATES = new Map();

function createEmptyState() {
  return {
    schemaVersion: 'VAOS_V9_IT17_STATE_V1',
    tenantId: IT17_TENANT_ID,
    cin: IT17_CIN,
    updatedAt: new Date().toISOString(),
    ecoProposals: [],
    simulationRuns: [],
  };
}

export async function loadEngineeringTwinState(env) {
  const bucket = env?.VAOS_ARTIFACTS || env?.VAOS_MEMORY_BUCKET;
  if (bucket && typeof bucket.get === 'function') {
    try {
      const obj = await bucket.get(IT17_R2_KEY);
      if (obj) {
        const parsed = JSON.parse(await obj.text());
        if (parsed && parsed.tenantId === IT17_TENANT_ID) {
          return { state: parsed, backend: 'r2' };
        }
      }
    } catch {
      try {
        const bak = await bucket.get(IT17_R2_BACKUP_KEY);
        if (bak) {
          const parsed = JSON.parse(await bak.text());
          if (parsed && parsed.tenantId === IT17_TENANT_ID) {
            return { state: parsed, backend: 'r2_backup' };
          }
        }
      } catch { /* fall through */ }
    }
    return { state: createEmptyState(), backend: 'r2' };
  }
  if (!FALLBACK_STATES.has(IT17_TENANT_ID)) {
    FALLBACK_STATES.set(IT17_TENANT_ID, createEmptyState());
  }
  return { state: structuredClone(FALLBACK_STATES.get(IT17_TENANT_ID)), backend: 'memory' };
}

async function saveEngineeringTwinState(env, state) {
  state.updatedAt = new Date().toISOString();
  const payload = JSON.stringify(state);
  const bucket = env?.VAOS_ARTIFACTS || env?.VAOS_MEMORY_BUCKET;
  if (bucket && typeof bucket.put === 'function') {
    await bucket.put(IT17_R2_KEY, payload, { httpMetadata: { contentType: 'application/json' } });
    await bucket.put(IT17_R2_BACKUP_KEY, payload, { httpMetadata: { contentType: 'application/json' } });
    return 'r2';
  }
  FALLBACK_STATES.set(IT17_TENANT_ID, structuredClone(state));
  return 'memory';
}

export async function recordSimulationRun(env, { tenantId = IT17_TENANT_ID, kind, marker = '', result }) {
  assertTenant(tenantId);
  assertSafeText(marker, 'marker');
  const { state } = await loadEngineeringTwinState(env);
  const entry = {
    runId: 'sim_' + crypto.randomUUID(),
    kind,
    marker: String(marker || '').slice(0, 80),
    createdAt: new Date().toISOString(),
    evidenceLabel: result.evidenceLabel,
    summary: kind === 'PROCESS_DES_CURE'
      ? {
          scenario: result.scenario,
          completedSaleableBicycles: result.desResult.completedSaleableBicycles,
          targetMet: result.desResult.targetMet,
          cureFinalDegreeOfCure: result.curePhysicsResult.finalDegreeOfCure,
          cureFinalTgC: result.curePhysicsResult.finalTgC,
        }
      : {
          maxFailureIndex: result.maxFailureIndex,
          reserveFactor: result.reserveFactor,
          totalThicknessMm: result.totalThicknessMm,
        },
  };
  state.simulationRuns.unshift(entry);
  if (state.simulationRuns.length > 50) state.simulationRuns = state.simulationRuns.slice(0, 50);
  const backend = await saveEngineeringTwinState(env, state);
  return { entry, result, backend };
}

export async function proposeEngineeringChangeOrder(env, {
  tenantId = IT17_TENANT_ID,
  changeTicket,
  title,
  rationale,
  reviewedBy = 'Shyamsundhar (Founder)',
  targetDomain = 'FACTORY_BASELINE',
  proposedVersion = '1.1.0',
  modifications = { shiftHours: 9 },
}) {
  assertTenant(tenantId);
  assertSafeText(changeTicket, 'changeTicket');
  assertSafeText(title, 'title');
  assertSafeText(rationale, 'rationale');
  assertSafeText(reviewedBy, 'reviewedBy');

  if (typeof changeTicket !== 'string' || !/^ECO-[A-Za-z0-9-]{6,60}$/.test(changeTicket)) {
    const err = new Error('changeTicket must match ECO-<6..60 alphanumeric/hyphen chars>');
    err.status = 422;
    err.code = 'INVALID_ECO_TICKET';
    throw err;
  }
  if (typeof title !== 'string' || title.trim().length < 5 || title.length > 160) {
    const err = new Error('title must be 5..160 characters');
    err.status = 422;
    err.code = 'INVALID_ECO_TITLE';
    throw err;
  }
  if (targetDomain === 'V28_CAD_MASTER') {
    const err = new Error('Approved V28 CAD baseline is strictly read-only and cannot be mutated by software ECO');
    err.status = 403;
    err.code = 'V28_BASELINE_READ_ONLY';
    throw err;
  }

  const baselineReview = proposeFactoryBaselineRevision(ACTIVE_FACTORY_BASELINE, {
    version: proposedVersion,
    changeTicket,
    reviewedBy,
    modifications,
  });
  if (baselineReview.status !== 'CHANGE_REVIEW_REQUIRED') {
    const err = new Error(`Baseline revision rejected: ${baselineReview.reason}`);
    err.status = 422;
    err.code = baselineReview.reason || 'ECO_VALIDATION_FAILED';
    throw err;
  }

  const { state } = await loadEngineeringTwinState(env);
  const eco = {
    ecoId: 'eco_' + crypto.randomUUID(),
    changeTicket,
    title: title.trim(),
    rationale: String(rationale || '').trim().slice(0, 500),
    reviewedBy,
    targetDomain,
    status: 'CHANGE_REVIEW_REQUIRED',
    activated: false,
    engineeringApproval: 'HUMAN_ONLY',
    v28CadProtected: true,
    createdAt: new Date().toISOString(),
    baselineReview,
  };
  state.ecoProposals.unshift(eco);
  if (state.ecoProposals.length > 50) state.ecoProposals = state.ecoProposals.slice(0, 50);
  const backend = await saveEngineeringTwinState(env, state);
  return { eco, backend };
}

export async function deleteEngineeringTwinMarkerRecords(env, markerPrefix) {
  assertSafeText(markerPrefix, 'marker');
  const prefix = String(markerPrefix || '').trim();
  if (prefix.length < 4) {
    const err = new Error('marker prefix must be at least 4 characters');
    err.status = 422;
    err.code = 'INVALID_MARKER';
    throw err;
  }
  const { state } = await loadEngineeringTwinState(env);
  const beforeEcos = state.ecoProposals.length;
  const beforeRuns = state.simulationRuns.length;
  state.ecoProposals = state.ecoProposals.filter(
    (e) => !String(e.changeTicket || '').includes(prefix) && !String(e.title || '').includes(prefix),
  );
  state.simulationRuns = state.simulationRuns.filter(
    (r) => !String(r.marker || '').includes(prefix),
  );
  const backend = await saveEngineeringTwinState(env, state);
  return {
    deletedEcos: beforeEcos - state.ecoProposals.length,
    deletedRuns: beforeRuns - state.simulationRuns.length,
    remainingEcos: state.ecoProposals.length,
    remainingRuns: state.simulationRuns.length,
    backend,
  };
}

export async function buildEngineeringTwinSummary(env) {
  const { state, backend } = await loadEngineeringTwinState(env);
  const intelligence = computeEngineeringManufacturingIntelligence(state);
  const placementCheck = validateCanonicalPlacement([]);
  return {
    schemaVersion: 'VAOS_V9_IT17_ENGINEERING_TWIN_SUMMARY_V1',
    iteration: 'IT17',
    tenantId: IT17_TENANT_ID,
    cin: IT17_CIN,
    backend,
    product: AUTHORITATIVE_V28_BASELINE.productName,
    v28CadProtected: true,
    lockedPhysicalLayoutProtected: true,
    fabricatedRecords: 0,
    businessEffectsExecuted: false,
    productionWriteAuthorized: false,
    iso4210Certified: false,
    physicalFactoryVerified: false,
    workPackagesCompleted: [
      'WP01_AUTHORITATIVE_BASELINE_REGISTRY',
      'WP02_NATIVE_CAD_3D_VISUALIZATION',
      'WP03_VEDM_CONFIGURATION_MANAGEMENT',
      'WP04_EBOM_MBOM_RECONCILIATION',
      'WP05_PRODUCT_LIFECYCLE_MANAGEMENT',
      'WP06_PRODUCT_DIGITAL_TWIN',
      'WP07_FACTORY_DIGITAL_TWIN',
      'WP08_MANUFACTURING_PROCESS_SIMULATION',
      'WP09_STRUCTURAL_COMPOSITE_SIMULATION',
      'WP10_ENGINEERING_MANUFACTURING_DIGITAL_THREAD',
      'WP11_DIGITAL_PRODUCT_PASSPORT_TRACEABILITY',
      'WP12_ENGINEERING_MANUFACTURING_INTELLIGENCE',
    ],
    baseline: AUTHORITATIVE_V28_BASELINE,
    cad3d: {
      nativeV9ViewerRoute: NATIVE_CAD_3D_MANIFEST.nativeV9ViewerRoute,
      productReferenceViewer: NATIVE_CAD_3D_MANIFEST.productReferenceViewer,
      legacyV8FactoryLinkRetired: true,
      glbAssetsCount: NATIVE_CAD_3D_MANIFEST.factory3dGlbAssets.length,
    },
    factoryTwin: {
      baselineId: ACTIVE_FACTORY_BASELINE.id,
      architecture: ACTIVE_FACTORY_BASELINE.architecture,
      hallDimensionsM: CANONICAL_HALL_M,
      departmentsCount: CANONICAL_FACILITY_PLAN.departments.length,
      stagesCount: SCENARIO_STAGE_DEFINITIONS.length,
      placementValidatorReady: placementCheck.ok,
      status: CANONICAL_FACILITY_PLAN.status,
    },
    ebomMbom: {
      ebomItemsCount: EBOM_MBOM_RECONCILIATION.ebomItems.length,
      mbomComponentsCount: EBOM_MBOM_RECONCILIATION.mbomSummary.assemblyComponents.length,
      scenarioOnly: EBOM_MBOM_RECONCILIATION.scenarioOnly,
      certifiedVyndiBom: EBOM_MBOM_RECONCILIATION.certifiedVyndiBom,
    },
    plm: {
      activeStage: 'PROTOTYPE_V28_APPROVED',
      stagesCount: PLM_LIFECYCLE_STAGES.length,
    },
    digitalThreadNodes: DIGITAL_THREAD_CHAIN.length,
    dppPolicy: DPP_TRACEABILITY_POLICY,
    intelligence,
    persisted: {
      ecoProposalsCount: state.ecoProposals.length,
      simulationRunsCount: state.simulationRuns.length,
      latestEco: state.ecoProposals[0] || null,
      latestRun: state.simulationRuns[0] || null,
    },
  };
}
