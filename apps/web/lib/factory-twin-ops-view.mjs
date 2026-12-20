import { CANONICAL_FACILITY_PLAN, CANONICAL_HALL_M } from '../factory-twin-facility-canonical-44x28.mjs';
import { INDUSTRIAL_LAYOUT, INDUSTRIAL_FLOW_PATHS } from '../factory-twin-industrial-layout.mjs';
import { INDUSTRIAL_LIBRARY } from '../factory-twin-industrial-library.mjs';
import {
  DEFAULT_STAGE_CONFIG,
  PRODUCTION_ENVELOPE,
  runFiniteCapacityEnergyScenario,
} from './finite-capacity-energy.mjs';

export const INTEGRATED_OPS_PROVENANCE = Object.freeze({
  schemaVersion: 'vaos.factory-ops-view.v1',
  mode: 'SIMULATED_SCENARIO',
  physicalFactoryVerified: false,
  measuredPlantData: false,
  productionAuthorized: false,
  surveyCertified: false,
  iso4210Certified: false,
});

// Verified offline benchmark from PR #885 (scripts/twin-qualification/independent.py @ 9f6460ee)
export const OFACT_INDEPENDENT_BENCHMARK = Object.freeze([
  Object.freeze({
    key: '316-16',
    starts: 316,
    operators: 16,
    outLimitHours: 48,
    ofactGross: 316,
    ofactSaleable: 300,
    ofactPeakStaff: 16,
    ofactViolations: 0,
    vaosSaleable: 300,
    note: 'Exact match on 300-unit monthly target',
  }),
  Object.freeze({
    key: '316-15',
    starts: 316,
    operators: 15,
    outLimitHours: 48,
    ofactGross: 316,
    ofactSaleable: 300,
    ofactPeakStaff: 15,
    ofactViolations: 0,
    vaosSaleable: 300,
    note: 'Both engines achieve 300 saleable at 15 operators',
  }),
  Object.freeze({
    key: '316-14',
    starts: 316,
    operators: 14,
    outLimitHours: 48,
    ofactGross: 316,
    ofactSaleable: 300,
    ofactPeakStaff: 14,
    ofactViolations: 0,
    vaosSaleable: 281,
    note: 'OFacT dynamic post-setup release clears 300; VAOS planner conservatively projects 281',
  }),
  Object.freeze({
    key: '330-16',
    starts: 330,
    operators: 16,
    outLimitHours: 48,
    ofactGross: 330,
    ofactSaleable: 313,
    ofactPeakStaff: 16,
    ofactViolations: 0,
    vaosSaleable: 313,
    note: 'Exact match at 330 gross planning ceiling',
  }),
]);

export const V28_PRODUCT_ENGINEERING_LINKS = Object.freeze({
  cadMaster: Object.freeze({
    label: 'R56 V28 Complete Frameset (Rev 5.3.8 EK75 + Rev 5.4 FK75)',
    file: 'VYNDI_R56_V28_COMPLETE_FRAMESET_EK75_FK75.step',
    sha256Prefix: '56a5e12b…eab151',
    solids: '52/52 valid closed solids (0.0242% round-trip drift)',
    status: 'FOUNDER_APPROVED_FRAMESET_BASELINE',
    manifestPath: 'digital-thread/reviews/r56-v28/V28_configuration_manifest.json',
    href: '/product-twin.html',
  }),
  solidScreeningFea: Object.freeze({
    label: 'CalculiX C3D4 Solid-OML Screening FEA',
    coordinateSystem: 'V28 STEP mm (X longitudinal, Y lateral, Z vertical)',
    units: 'MPa / mm',
    frameSummary: '30,761 nodes · peak 7.42 MPa · disp 0.0167 mm (solid OML screening)',
    forkSummary: '33,532 nodes · peak 40.53 MPa · disp 0.9760 mm (solid OML screening)',
    validationLevel: 'SCREENING_SOLVED_NOT_ISO4210_CERTIFIED',
    receiptPath: 'digital-thread/reviews/r56-v28/V28_CALCULIX_SCREENING_FEA_RECEIPT.json',
  }),
  hollowOrthotropicFea: Object.freeze({
    label: 'CalculiX S3 Hollow-Shell Orthotropic Composite FEA (Toray T800H)',
    coordinateSystem: 'V28 STEP mm (CLT-homogenized orthotropic shell + per-ply Tsai-Wu)',
    units: 'MPa / mm',
    frameSummary: '1.0 mm 8-ply [0/45/-45/90]s · peak 26.94 MPa · disp 0.2039 mm · worst 90° RF 2.814',
    forkSummary: '1.2 mm 8-ply [0/45/-45/0]s · peak 117.48 MPa · disp 4.5377 mm · worst 45° RF 2.867',
    validationLevel: 'HOLLOW_ORTHOTROPIC_SHELL_SOLVED_NOT_ISO4210_CERTIFIED',
    receiptPath: 'digital-thread/reviews/r56-v28/V28_COMPOSITE_SHELL_ORTHOTROPIC_FEA_RECEIPT.json',
  }),
  openUsdStage: Object.freeze({
    label: 'OpenUSD 44×28 m Canonical Hall & Articulation Stage (Offline)',
    summary: '41/41 machines · 8 UsdPhysics joints · 820 static OBB pairs (0 overlaps) · 0 swept findings',
    scriptPath: 'scripts/twin-qualification/factory_usd.py',
    validationLevel: 'OFFLINE_SCENARIO_STAGE_NOT_SURVEYED_PLANT',
  }),
});

export const STAGE_GRAPH = Object.freeze({
  COLD_STORAGE: Object.freeze({ upstream: [], downstream: ['PLY_CUTTING'] }),
  PLY_CUTTING: Object.freeze({ upstream: ['COLD_STORAGE'], downstream: ['KITTING'] }),
  KITTING: Object.freeze({ upstream: ['PLY_CUTTING'], downstream: ['FRAME_LAYUP', 'FORK_LAYUP'] }),
  FRAME_LAYUP: Object.freeze({ upstream: ['KITTING'], downstream: ['FRAME_MOULDING'] }),
  FORK_LAYUP: Object.freeze({ upstream: ['KITTING'], downstream: ['FORK_MOULDING'] }),
  FRAME_MOULDING: Object.freeze({ upstream: ['FRAME_LAYUP'], downstream: ['AUTOCLAVE'] }),
  FORK_MOULDING: Object.freeze({ upstream: ['FORK_LAYUP'], downstream: ['AUTOCLAVE'] }),
  AUTOCLAVE: Object.freeze({ upstream: ['FRAME_MOULDING', 'FORK_MOULDING'], downstream: ['DEMOULDING'] }),
  DEMOULDING: Object.freeze({ upstream: ['AUTOCLAVE'], downstream: ['MACHINING'] }),
  MACHINING: Object.freeze({ upstream: ['DEMOULDING'], downstream: ['SURFACE_PREP'] }),
  SURFACE_PREP: Object.freeze({ upstream: ['MACHINING'], downstream: ['PAINTING'] }),
  PAINTING: Object.freeze({ upstream: ['SURFACE_PREP'], downstream: ['DRYING'] }),
  DRYING: Object.freeze({ upstream: ['PAINTING'], downstream: ['ASSEMBLY'] }),
  ASSEMBLY: Object.freeze({ upstream: ['DRYING'], downstream: ['INSPECTION'] }),
  INSPECTION: Object.freeze({ upstream: ['ASSEMBLY'], downstream: [] }),
});

const ASSET_ENGINEERING_MAP = Object.freeze({
  PLY_CUTTER: ['cadMaster', 'hollowOrthotropicFea'],
  LAYUP_STATION: ['cadMaster', 'hollowOrthotropicFea'],
  FRAME_PRESS: ['cadMaster', 'hollowOrthotropicFea', 'solidScreeningFea'],
  FORK_PRESS: ['cadMaster', 'hollowOrthotropicFea', 'solidScreeningFea'],
  AUTOCLAVE: ['cadMaster', 'hollowOrthotropicFea', 'openUsdStage'],
  CNC_TRIM: ['cadMaster', 'openUsdStage'],
  NDT_METROLOGY: ['cadMaster', 'hollowOrthotropicFea'],
  TEST_LAB: ['hollowOrthotropicFea', 'solidScreeningFea'],
});

const ASSET_TO_STAGE = Object.freeze({
  COLD_ROOM: 'COLD_STORAGE',
  PLY_CUTTER: 'PLY_CUTTING',
  LAYUP_STATION: 'FRAME_LAYUP',
  FRAME_PRESS: 'FRAME_MOULDING',
  FORK_PRESS: 'FORK_MOULDING',
  AUTOCLAVE: 'AUTOCLAVE',
  CNC_TRIM: 'MACHINING',
  ROBOT_CELL: 'SURFACE_PREP',
  PAINT_BOOTH: 'PAINTING',
  DRYING_OVEN: 'DRYING',
  ASSEMBLY_BAY: 'ASSEMBLY',
  NDT_METROLOGY: 'INSPECTION',
  TEST_LAB: 'INSPECTION',
});

function computeAssetFootprint(asset) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of (asset?.parts || [])) {
    const [px = 0, py = 0, pz = 0] = p.p || [];
    let hx = 0.25, hy = 0.25, hz = 0.25;
    if (p.shape === 'box' && Array.isArray(p.size)) {
      [hx, hy, hz] = [p.size[0] / 2, p.size[1] / 2, p.size[2] / 2];
    } else if (p.shape === 'cylinder') {
      const r = Number(p.r ?? p.rTop ?? (Array.isArray(p.size) ? p.size[0] / 2 : 0.25));
      const h = Number(p.h ?? (Array.isArray(p.size) ? p.size[1] : 0.5));
      hx = r; hy = h / 2; hz = r;
    } else if (p.shape === 'sphere') {
      const r = Number(p.r ?? 0.2);
      hx = r; hy = r; hz = r;
    } else if (p.shape === 'torus') {
      const r = Number(p.r ?? 0.3) + Number(p.tube ?? 0.05);
      hx = r; hy = r; hz = r;
    }
    minX = Math.min(minX, px - hx); maxX = Math.max(maxX, px + hx);
    minY = Math.min(minY, py - hy); maxY = Math.max(maxY, py + hy);
    minZ = Math.min(minZ, pz - hz); maxZ = Math.max(maxZ, pz + hz);
  }
  if (!Number.isFinite(minX)) return [1.4, 1.5, 1.4];
  return [
    Math.max(0.3, +(maxX - minX).toFixed(3)),
    Math.max(0.3, +(maxY - minY).toFixed(3)),
    Math.max(0.3, +(maxZ - minZ).toFixed(3)),
  ];
}

// Display policy: an observation is fresh through five minutes of wall-clock age.
// Source timestamps must include an explicit timezone. DES time is independent.
const TELEMETRY_FRESHNESS_MS = 5 * 60 * 1000;
const TELEMETRY_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function describeTelemetryFreshness(lastTimestamp, observedAtMs) {
  if (lastTimestamp == null || lastTimestamp === '') return 'Missing timestamp';
  if (typeof lastTimestamp !== 'string' || !TELEMETRY_TIMESTAMP.test(lastTimestamp)) return 'Invalid timestamp';

  const sourceTimeMs = Date.parse(lastTimestamp);
  const sourceDate = lastTimestamp.slice(0, 10);
  // Date.parse can roll invalid calendar dates into the following month.
  const calendarDate = new Date(sourceDate);
  if (!Number.isFinite(sourceTimeMs) || !Number.isFinite(calendarDate.getTime())
    || calendarDate.toISOString().slice(0, 10) !== sourceDate) return 'Invalid timestamp';
  if (!Number.isFinite(observedAtMs)) return 'Invalid observation clock';

  const ageMs = observedAtMs - sourceTimeMs;
  if (ageMs < 0) return 'Future timestamp';
  if (ageMs > TELEMETRY_FRESHNESS_MS) return 'Stale';
  return 'Fresh';
}

export function normalizeTelemetryState(telemetrySource, observedAtMs = Date.now()) {
  const enabledGateways = Number(telemetrySource?.enabledGateways ?? 0);
  const recentEvents = Number(telemetrySource?.recentEvents ?? 0);
  const lastTimestamp = telemetrySource?.lastTimestamp ?? null;
  const hasFeed = Number.isFinite(enabledGateways) && enabledGateways > 0
    && Number.isFinite(recentEvents) && recentEvents > 0;
  const freshness = hasFeed ? describeTelemetryFreshness(lastTimestamp, observedAtMs) : 'No live plant feed';
  return Object.freeze({
    // A timestamp and counts carry no gateway authentication or source authority.
    connectionState: 'OFFLINE_SIMULATION',
    label: hasFeed ? `Offline · Unverified telemetry metadata (${freshness})` : 'Offline · Simulation only',
    enabledGateways: Number.isFinite(enabledGateways) ? enabledGateways : 0,
    recentEvents: Number.isFinite(recentEvents) ? recentEvents : 0,
    source: hasFeed ? 'Unverified gateway metadata' : 'VAOS Finite-Capacity DES + OFacT Benchmark',
    lastTimestamp,
    freshness,
  });
}

function inferStageForLayoutItem(item) {
  const prefix = item.id.replace(/-\d+$/, '');
  if (Object.hasOwn(STAGE_GRAPH, prefix)) return prefix;
  return ASSET_TO_STAGE[item.assetId] || null;
}

export function buildIntegratedFactorySnapshot({
  requestedGrossStarts = PRODUCTION_ENVELOPE.baselineGrossStarts,
  shiftLaborHeadcount = 16,
  simMinute = 600,
  telemetrySource = null,
  observedAtMs,
  selectedMachineId = 'AUTOCLAVE-1',
  trackedKitId = 'KIT-001',
} = {}) {
  const starts = Math.max(1, Math.min(PRODUCTION_ENVELOPE.planningCeilingGrossStarts, Math.round(Number(requestedGrossStarts) || 316)));
  const staff = Math.max(1, Math.round(Number(shiftLaborHeadcount) || 16));
  const simResult = runFiniteCapacityEnergyScenario({
    requestedGrossStarts: starts,
    shiftLaborHeadcount: staff,
  });

  const maxEndMin = simResult.operations.reduce((m, op) => Math.max(m, op.endMin), 1440);
  const t = Math.max(0, Math.min(maxEndMin, Number(simMinute) || 0));

  const stageSpecByName = Object.fromEntries(DEFAULT_STAGE_CONFIG.map(s => [s.stage, s]));
  const activeOps = [];
  const activeByMachine = new Map();
  const stageActiveCount = {};
  const stageCompletedCount = {};
  const stageQueuedByStage = new Map(Object.keys(STAGE_GRAPH).map(stage => [stage, new Set()]));
  const releaseMinByKit = new Map((simResult.kitReleaseSchedule || []).map(kit => [kit.kitId, kit.earliestReleaseMin]));
  const operationsByStageKit = new Map();

  for (const op of simResult.operations) {
    for (const kitId of op.kitIds) {
      const key = `${op.stage}\u0000${kitId}`;
      const ops = operationsByStageKit.get(key) || [];
      ops.push(op);
      operationsByStageKit.set(key, ops);
    }
    if (op.startMin <= t && t < op.endMin) {
      activeOps.push(op);
      activeByMachine.set(op.machineId, op);
      stageActiveCount[op.stage] = (stageActiveCount[op.stage] || 0) + op.batchSize;
    } else if (op.endMin <= t) {
      stageCompletedCount[op.stage] = (stageCompletedCount[op.stage] || 0) + op.batchSize;
    }
  }

  for (const op of simResult.operations) {
    if (op.startMin <= t) continue;
    for (const kitId of op.kitIds) {
      if ((releaseMinByKit.get(kitId) ?? Infinity) > t) continue;
      const upstream = STAGE_GRAPH[op.stage]?.upstream || [];
      const upstreamComplete = upstream.every(stage =>
        (operationsByStageKit.get(`${stage}\u0000${kitId}`) || []).some(previous => previous.endMin <= t)
      );
      if (upstreamComplete) stageQueuedByStage.get(op.stage)?.add(kitId);
    }
  }
  const stageQueuedCount = Object.fromEntries(
    [...stageQueuedByStage].map(([stage, kitIds]) => [stage, kitIds.size])
  );

  // Identify modeled bottleneck from utilization
  const bottleneckObj = simResult.utilization?.bottleneck || null;
  const bottleneckStage = bottleneckObj?.bindingConstraint || bottleneckObj?.resource || null;
  const bottleneckUtilPct = Number.isFinite(bottleneckObj?.utilizationPct)
    ? +Number(bottleneckObj.utilizationPct).toFixed(1)
    : null;
  const byResourceUtil = new Map(
    (simResult.utilization?.byResource || []).map(r => [r.stage, r.utilizationPct])
  );

  const machines = INDUSTRIAL_LAYOUT.map(item => {
    const assetDef = INDUSTRIAL_LIBRARY.assets[item.assetId];
    const size = computeAssetFootprint(assetDef);
    const stage = inferStageForLayoutItem(item);
    const activeOp = activeByMachine.get(item.id) || null;
    const stageSpec = stage ? stageSpecByName[stage] : null;
    const engKeys = ASSET_ENGINEERING_MAP[item.assetId] || [];
    return {
      id: item.id,
      assetId: item.assetId,
      name: assetDef?.name || item.id,
      zoneId: item.zoneId,
      x: item.x,
      z: item.z,
      headingDeg: item.headingDeg ?? 0,
      size,
      stage,
      state: activeOp ? 'SIMULATED_RUNNING' : (stage ? 'SIMULATED_IDLE' : 'SUPPORT_EQUIPMENT'),
      activeOp: activeOp ? {
        opId: activeOp.opId,
        kitIds: activeOp.kitIds,
        startMin: activeOp.startMin,
        endMin: activeOp.endMin,
        progress: Math.max(0, Math.min(1, (t - activeOp.startMin) / Math.max(1, activeOp.endMin - activeOp.startMin))),
      } : null,
      upstream: stage ? STAGE_GRAPH[stage].upstream : [],
      downstream: stage ? STAGE_GRAPH[stage].downstream : [],
      modeledCycleMin: stageSpec ? (stageSpec.setupMin + stageSpec.processMin) : null,
      modeledBatchSize: stageSpec ? stageSpec.batchSize : null,
      stageQueueKits: stage ? (stageQueuedCount[stage] || 0) : 0,
      stageCompletedKits: stage ? (stageCompletedCount[stage] || 0) : 0,
      isBottleneck: Boolean(stage && stage === bottleneckStage),
      engineeringEvidence: engKeys.map(k => V28_PRODUCT_ENGINEERING_LINKS[k]),
    };
  });

  const machineById = new Map(machines.map(m => [m.id, m]));
  const selectedMachine = machineById.get(selectedMachineId) || machines[0];

  // Track specific kit route (only moving when scheduled ops support it)
  const kitOps = simResult.operations
    .filter(op => op.kitIds.includes(trackedKitId))
    .sort((a, b) => a.startMin - b.startMin);
  let kitActiveOp = null;
  let kitLastDoneOp = null;
  let kitNextOp = null;
  for (const op of kitOps) {
    if (op.startMin <= t && t < op.endMin) {
      kitActiveOp = op;
      break;
    }
    if (op.endMin <= t) kitLastDoneOp = op;
    else if (!kitNextOp) kitNextOp = op;
  }

  let kitPosition = null;
  let kitStatus = 'NOT_RELEASED';
  if (kitActiveOp) {
    const m = machineById.get(kitActiveOp.machineId);
    if (m) kitPosition = { x: m.x, z: m.z, machineId: m.id, stage: kitActiveOp.stage };
    kitStatus = `IN_PROCESS (${kitActiveOp.stage} @ ${kitActiveOp.machineId})`;
  } else if (kitLastDoneOp && kitNextOp) {
    const mPrev = machineById.get(kitLastDoneOp.machineId);
    const mNext = machineById.get(kitNextOp.machineId);
    const span = Math.max(1, kitNextOp.startMin - kitLastDoneOp.endMin);
    const frac = Math.max(0, Math.min(1, (t - kitLastDoneOp.endMin) / span));
    if (mPrev && mNext) {
      kitPosition = {
        x: +(mPrev.x + (mNext.x - mPrev.x) * frac).toFixed(3),
        z: +(mPrev.z + (mNext.z - mPrev.z) * frac).toFixed(3),
        machineId: `${kitLastDoneOp.machineId} → ${kitNextOp.machineId}`,
        stage: `WAITING_FOR_${kitNextOp.stage}`,
      };
    }
    kitStatus = `QUEUED / IN TRANSIT (${kitLastDoneOp.stage} → ${kitNextOp.stage})`;
  } else if (kitLastDoneOp && !kitNextOp) {
    const m = machineById.get(kitLastDoneOp.machineId);
    if (m) kitPosition = { x: m.x, z: m.z, machineId: m.id, stage: kitLastDoneOp.stage };
    kitStatus = kitLastDoneOp.stage === 'INSPECTION' ? 'COMPLETED_IN_SCENARIO' : `STOPPED_AFTER_${kitLastDoneOp.stage}`;
  }

  const benchmarkKey = `${starts}-${staff}`;
  const ofactMatch = OFACT_INDEPENDENT_BENCHMARK.find(b => b.key === benchmarkKey) || null;

  const flowPaths = [];
  for (const [group, routes] of Object.entries(INDUSTRIAL_FLOW_PATHS || {})) {
    if (!Array.isArray(routes)) continue;
    for (const machineIds of routes) {
      if (!Array.isArray(machineIds)) continue;
      const points = [];
      for (const id of machineIds) {
        const m = machineById.get(id);
        if (m) points.push([m.x, m.z]);
      }
      if (points.length >= 2) {
        flowPaths.push({ group, machineIds, points });
      }
    }
  }

  return {
    provenance: INTEGRATED_OPS_PROVENANCE,
    telemetry: normalizeTelemetryState(telemetrySource, observedAtMs),
    hall: CANONICAL_HALL_M,
    zones: CANONICAL_FACILITY_PLAN.departments,
    flowPaths,
    simMinute: t,
    maxSimMinute: maxEndMin,
    scheduledKitIds: (simResult.kitReleaseSchedule || []).map(kit => kit.kitId),
    scenario: {
      requestedGrossStarts: starts,
      shiftLaborHeadcount: staff,
      horizonDays: simResult.horizon?.workingDays ?? 22,
      feasible: simResult.feasible,
      production: simResult.production,
      energy: {
        totalElectricalKwh: simResult.energy.totalElectricalKwh,
        peakElectricalKw: simResult.energy.peakElectricalKw,
        kwhPerSaleableFrame: simResult.energy.kwhPerSaleableFrame,
        measuredPlantData: false,
      },
      bottleneckStage,
      bottleneckUtilizationPct: bottleneckUtilPct,
      activeOperationsCount: activeOps.length,
    },
    ofactComparison: ofactMatch,
    ofactBenchmarkTable: OFACT_INDEPENDENT_BENCHMARK,
    machines,
    selectedMachine,
    kitTrace: {
      kitId: trackedKitId,
      status: kitStatus,
      totalScheduledSteps: kitOps.length,
      completedSteps: kitOps.filter(op => op.endMin <= t).length,
      activeStage: kitActiveOp?.stage || null,
      nextStage: kitNextOp?.stage || null,
      position: kitPosition,
    },
    engineeringEvidence: V28_PRODUCT_ENGINEERING_LINKS,
  };
}
