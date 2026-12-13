/**
 * DES-Clock-Bound Machinery Kinematics & Material/WIP Transport Binding.
 *
 * Deterministically binds Discrete-Event Simulation (DES) clock ticks and
 * stage/machine transitions (PREPREG, LAYUP, AUTOCLAVE, CNC_TRIM, QC, PAINT) to:
 *   1. Machine kinematic states (autoclave door/pressure phase, CNC spindle/gantry
 *      position, fork/frame press stroke, robot arm pick/place phase, ply cutter,
 *      layup, and QC metrology) — strictly driven by DES state
 *      (RUNNING / IDLE / DOWN / PAUSED), with guaranteed zero motion when
 *      IDLE, DOWN, or PAUSED.
 *   2. Material/WIP transport trolley positions along canonical 44x28m facility
 *      waypoints bound directly to DES transfer events (never decorative loops).
 *   3. WIP buffer conservation verification (in-transit + queued + in-process == active WIP).
 *
 * Strictly scenario-only: never claims physical plant telemetry or write authority.
 */

import {
  INDUSTRIAL_HALL,
  INDUSTRIAL_LAYOUT,
  INDUSTRIAL_FLOW_PATHS,
} from '../factory-twin-industrial-layout.mjs';
import { DES_MOTION_ASSETS } from '../factory-command-v5-des-motion.mjs';

export const DES_MOTION_BINDING_AUTHORITY = Object.freeze({
  physicalFactoryVerified: false,
  productionWriteAuthorized: false,
  calibratedToPlant: false,
  telemetryAuthority: 'SCENARIO_ONLY',
});

export const CANONICAL_DES_STAGES = Object.freeze([
  'PREPREG',
  'LAYUP',
  'AUTOCLAVE',
  'CNC_TRIM',
  'QC',
  'PAINT',
]);

export const DES_MACHINE_STATES = Object.freeze([
  'RUNNING',
  'IDLE',
  'DOWN',
  'PAUSED',
]);

export const FACILITY_BOUNDS = Object.freeze({
  lengthM: INDUSTRIAL_HALL.length,
  widthM: INDUSTRIAL_HALL.width,
  minX: -INDUSTRIAL_HALL.length / 2,
  maxX: INDUSTRIAL_HALL.length / 2,
  minZ: -INDUSTRIAL_HALL.width / 2,
  maxZ: INDUSTRIAL_HALL.width / 2,
  aisleHalfWidthM: INDUSTRIAL_HALL.aisleHalfWidth,
});

export const STAGE_TO_EQUIPMENT_IDS = Object.freeze({
  PREPREG: Object.freeze(['COLD_STORAGE-1', 'PLY_CUTTING-1', 'KITTING-1']),
  LAYUP: Object.freeze([
    'FRAME_LAYUP-1',
    'FRAME_LAYUP-2',
    'FRAME_LAYUP-3',
    'FRAME_LAYUP-4',
    'FORK_LAYUP-1',
    'FORK_LAYUP-2',
    'FRAME_MOULDING-1',
    'FRAME_MOULDING-2',
    'FORK_MOULDING-1',
  ]),
  AUTOCLAVE: Object.freeze(['AUTOCLAVE-1']),
  CNC_TRIM: Object.freeze([
    'DEMOULDING-1',
    'DEMOULDING-2',
    'MACHINING-1',
    'ROBOT-01',
    'SURFACE_PREP-1',
  ]),
  QC: Object.freeze(['INSPECTION-1', 'FINAL-QA-01']),
  PAINT: Object.freeze(['PAINTING-1', 'DRYING-1']),
});

export const STAGE_PRIMARY_EQUIPMENT = Object.freeze({
  PREPREG: 'PLY_CUTTING-1',
  LAYUP: 'FRAME_LAYUP-1',
  AUTOCLAVE: 'AUTOCLAVE-1',
  CNC_TRIM: 'MACHINING-1',
  QC: 'INSPECTION-1',
  PAINT: 'PAINTING-1',
});

const LAYOUT_BY_ID = new Map(INDUSTRIAL_LAYOUT.map((p) => [p.id, p]));

export const EQUIPMENT_TO_STAGE = Object.freeze(
  Object.fromEntries(
    Object.entries(STAGE_TO_EQUIPMENT_IDS).flatMap(([stage, ids]) =>
      ids.map((id) => [id, stage]),
    ),
  ),
);

export const STAGE_WAYPOINTS = Object.freeze(
  Object.fromEntries(
    CANONICAL_DES_STAGES.map((stage) => {
      const primaryId = STAGE_PRIMARY_EQUIPMENT[stage];
      const placement = LAYOUT_BY_ID.get(primaryId);
      if (!placement) {
        throw new Error(`Missing canonical layout placement for ${stage} (${primaryId})`);
      }
      return [
        stage,
        Object.freeze({
          stage,
          equipmentId: primaryId,
          assetId: placement.assetId,
          zoneId: placement.zoneId,
          x: placement.x,
          z: placement.z,
        }),
      ];
    }),
  ),
);

const STAGE_ALIASES = Object.freeze({
  PREPREG: 'PREPREG',
  COLD_STORAGE: 'PREPREG',
  PLY_CUTTING: 'PREPREG',
  KITTING: 'PREPREG',
  CUTTING: 'PREPREG',
  LAYUP: 'LAYUP',
  FRAME_LAYUP: 'LAYUP',
  FORK_LAYUP: 'LAYUP',
  FRAME_MOULDING: 'LAYUP',
  FORK_MOULDING: 'LAYUP',
  AUTOCLAVE: 'AUTOCLAVE',
  CURING: 'AUTOCLAVE',
  CNC_TRIM: 'CNC_TRIM',
  MACHINING: 'CNC_TRIM',
  DRESSING: 'CNC_TRIM',
  DEMOULDING: 'CNC_TRIM',
  SURFACE_PREP: 'CNC_TRIM',
  ROBOT: 'CNC_TRIM',
  QC: 'QC',
  INSPECTION: 'QC',
  FINAL_QA: 'QC',
  FINALQA: 'QC',
  PAINT: 'PAINT',
  PAINTING: 'PAINT',
  DRYING: 'PAINT',
});

const EVENT_KIND_TO_STATE = Object.freeze({
  STAGE_START: 'RUNNING',
  STAGE_RESUME: 'RUNNING',
  STAGE_PAUSE: 'PAUSED',
  STAGE_COMPLETE: 'IDLE',
  MACHINE_FAILURE: 'DOWN',
  REPAIR_COMPLETE: 'IDLE',
  PM_START: 'DOWN',
  PM_COMPLETE: 'IDLE',
});

const DEFAULT_STAGE_DURATION_MIN = Object.freeze({
  PREPREG: 20,
  LAYUP: 65,
  AUTOCLAVE: 150,
  CNC_TRIM: 20,
  QC: 18,
  PAINT: 80,
});

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function clamp01(n) {
  if (!Number.isFinite(n)) return 0;
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

export function normalizeDesStage(rawStage) {
  if (typeof rawStage !== 'string' || !rawStage.trim()) {
    throw new RangeError(`Invalid DES stage: ${String(rawStage)}`);
  }
  const key = rawStage.trim().toUpperCase().replace(/[\s-]+/g, '_');
  const mapped = STAGE_ALIASES[key];
  if (!mapped) {
    throw new RangeError(`Unsupported DES stage: ${rawStage}`);
  }
  return mapped;
}

export function normalizeMachineState(rawState) {
  if (typeof rawState !== 'string' || !rawState.trim()) {
    throw new RangeError(`Invalid DES machine state: ${String(rawState)}`);
  }
  const upper = rawState.trim().toUpperCase();
  if (DES_MACHINE_STATES.includes(upper)) return upper;
  if (Object.hasOwn(EVENT_KIND_TO_STATE, upper)) return EVENT_KIND_TO_STATE[upper];
  throw new RangeError(`Unsupported DES machine state: ${rawState}`);
}

export function resolveEquipmentArchetype(equipmentId, stage) {
  const placement = LAYOUT_BY_ID.get(equipmentId);
  const assetId = placement?.assetId ?? DES_MOTION_ASSETS[equipmentId] ?? null;
  if (assetId === 'AUTOCLAVE' || stage === 'AUTOCLAVE') return 'AUTOCLAVE';
  if (assetId === 'CNC_TRIM' || equipmentId === 'MACHINING-1') return 'CNC_TRIM';
  if (assetId === 'FORK_PRESS' || equipmentId?.startsWith('FORK_MOULDING')) return 'FORK_PRESS';
  if (assetId === 'FRAME_PRESS' || equipmentId?.startsWith('FRAME_MOULDING')) return 'FRAME_PRESS';
  if (assetId === 'ROBOT_CELL' || equipmentId?.startsWith('ROBOT')) return 'ROBOT_ARM';
  if (assetId === 'PAINT_BOOTH' || stage === 'PAINT') return 'PAINT_ROBOT';
  if (assetId === 'PLY_CUTTER' || stage === 'PREPREG') return 'PLY_CUTTER';
  if (assetId === 'NDT_METROLOGY' || stage === 'QC') return 'QC_SCANNER';
  return 'LAYUP_CELL';
}

function evaluateAutoclaveKinematics(state, progress, cycleDurationMin) {
  const isRunning = state === 'RUNNING';
  if (state === 'IDLE') {
    return Object.freeze({
      archetype: 'AUTOCLAVE',
      state,
      phase: 'SEALED_IDLE',
      progress: 0,
      doorOpenRatio: 0,
      pressureBar: 0,
      tempC: 22,
      velocity: 0,
      moving: false,
    });
  }
  if (state === 'DOWN') {
    return Object.freeze({
      archetype: 'AUTOCLAVE',
      state,
      phase: 'FAULT_LOCKOUT',
      progress: round4(progress),
      doorOpenRatio: 0,
      pressureBar: 0,
      tempC: 22,
      velocity: 0,
      moving: false,
    });
  }

  let doorOpenRatio = 0;
  let pressureBar = 0;
  let tempC = 22;
  let phase = 'CURE_HOLD';

  if (progress < 0.1) {
    const local = progress / 0.1;
    doorOpenRatio = 1 - local;
    pressureBar = 0;
    tempC = 22;
    phase = 'LOADING_DOOR_CLOSING';
  } else if (progress < 0.25) {
    const local = (progress - 0.1) / 0.15;
    doorOpenRatio = 0;
    pressureBar = 7.0 * local;
    tempC = 22 + 113 * local;
    phase = 'RAMP_PRESSURIZE';
  } else if (progress < 0.85) {
    doorOpenRatio = 0;
    pressureBar = 7.0;
    tempC = 135;
    phase = 'CURE_HOLD';
  } else {
    const local = (progress - 0.85) / 0.15;
    pressureBar = 7.0 * (1 - local);
    tempC = 135 - 113 * local;
    doorOpenRatio = local > 0.6 ? (local - 0.6) / 0.4 : 0;
    phase = 'DEPRESSURIZE_UNLOAD';
  }

  const moving = isRunning && cycleDurationMin > 0;
  return Object.freeze({
    archetype: 'AUTOCLAVE',
    state,
    phase: state === 'PAUSED' ? 'PAUSED_HOLD' : phase,
    progress: round4(progress),
    doorOpenRatio: round4(clamp01(doorOpenRatio)),
    pressureBar: round4(pressureBar),
    tempC: round4(tempC),
    velocity: moving ? round4(1 / cycleDurationMin) : 0,
    moving,
  });
}

function evaluateCncKinematics(state, progress, cycleDurationMin) {
  const isRunning = state === 'RUNNING';
  if (state === 'IDLE') {
    return Object.freeze({
      archetype: 'CNC_TRIM',
      state,
      phase: 'HOME_IDLE',
      progress: 0,
      spindleRpm: 0,
      gantryX: 0,
      gantryY: 0.45,
      gantryZ: 0,
      velocity: 0,
      moving: false,
    });
  }
  if (state === 'DOWN') {
    return Object.freeze({
      archetype: 'CNC_TRIM',
      state,
      phase: 'FAULT_ESTOP',
      progress: round4(progress),
      spindleRpm: 0,
      gantryX: 0,
      gantryY: 0.45,
      gantryZ: 0,
      velocity: 0,
      moving: false,
    });
  }

  const theta = progress * Math.PI * 4;
  const gantryX = 0.75 * Math.sin(theta);
  const gantryZ = 0.35 * Math.cos(theta * 0.5);
  const gantryY = 0.12 + 0.08 * Math.sin(theta * 2);
  const moving = isRunning && cycleDurationMin > 0;

  return Object.freeze({
    archetype: 'CNC_TRIM',
    state,
    phase: state === 'PAUSED' ? 'PAUSED_FEED_HOLD' : 'CUTTING_TOOLPATH',
    progress: round4(progress),
    spindleRpm: moving ? 14000 : 0,
    gantryX: round4(gantryX),
    gantryY: round4(gantryY),
    gantryZ: round4(gantryZ),
    velocity: moving ? round4(1.8 / Math.max(1, cycleDurationMin / 20)) : 0,
    moving,
  });
}

function evaluatePressKinematics(archetype, state, progress, cycleDurationMin) {
  const maxForceTon = archetype === 'FRAME_PRESS' ? 200 : 100;
  const maxStrokeMm = 320;
  const isRunning = state === 'RUNNING';

  if (state === 'IDLE') {
    return Object.freeze({
      archetype,
      state,
      phase: 'OPEN_IDLE',
      progress: 0,
      strokeMm: 0,
      clampingForceTon: 0,
      velocity: 0,
      moving: false,
    });
  }
  if (state === 'DOWN') {
    return Object.freeze({
      archetype,
      state,
      phase: 'FAULT_LOCKOUT',
      progress: round4(progress),
      strokeMm: 0,
      clampingForceTon: 0,
      velocity: 0,
      moving: false,
    });
  }

  let strokeMm = 0;
  let clampingForceTon = 0;
  let phase = 'CLAMPED_CURE';

  if (progress < 0.15) {
    const local = progress / 0.15;
    strokeMm = maxStrokeMm * local;
    clampingForceTon = maxForceTon * local * 0.25;
    phase = 'CLOSING';
  } else if (progress < 0.85) {
    strokeMm = maxStrokeMm;
    clampingForceTon = maxForceTon;
    phase = 'CLAMPED_CURE';
  } else {
    const local = (progress - 0.85) / 0.15;
    strokeMm = maxStrokeMm * (1 - local);
    clampingForceTon = 0;
    phase = 'OPENING';
  }

  const moving = isRunning && cycleDurationMin > 0;
  return Object.freeze({
    archetype,
    state,
    phase: state === 'PAUSED' ? 'PAUSED_HOLD' : phase,
    progress: round4(progress),
    strokeMm: round4(strokeMm),
    clampingForceTon: round4(clampingForceTon),
    velocity: moving ? round4(maxStrokeMm / Math.max(1, cycleDurationMin * 0.15)) : 0,
    moving,
  });
}

function evaluateRobotKinematics(archetype, state, progress, cycleDurationMin) {
  const isPaint = archetype === 'PAINT_ROBOT';
  const isRunning = state === 'RUNNING';
  const homeJoints = Object.freeze([0, -45, 90, 0, 45, 0]);

  if (state === 'IDLE') {
    return Object.freeze({
      archetype,
      state,
      phase: 'HOME_IDLE',
      progress: 0,
      jointAnglesDeg: homeJoints,
      gripperClosed: false,
      sprayActive: false,
      velocity: 0,
      moving: false,
    });
  }
  if (state === 'DOWN') {
    return Object.freeze({
      archetype,
      state,
      phase: 'FAULT_STOP',
      progress: round4(progress),
      jointAnglesDeg: homeJoints,
      gripperClosed: false,
      sprayActive: false,
      velocity: 0,
      moving: false,
    });
  }

  const rad = progress * Math.PI * 2;
  const jointAnglesDeg = Object.freeze([
    round4(60 * Math.sin(rad)),
    round4(-45 + 25 * Math.cos(rad)),
    round4(90 - 30 * Math.sin(rad)),
    round4(20 * Math.sin(rad * 2)),
    round4(45 + 15 * Math.cos(rad * 2)),
    round4(90 * Math.sin(rad)),
  ]);

  let phase;
  let gripperClosed = false;
  let sprayActive = false;

  if (isPaint) {
    phase = progress < 0.1 ? 'APPROACH_BOOTH' : progress < 0.9 ? 'SPRAY_PASS' : 'RETRACT';
    sprayActive = isRunning && phase === 'SPRAY_PASS';
  } else {
    if (progress < 0.2) phase = 'APPROACH_PICK';
    else if (progress < 0.35) {
      phase = 'PICK';
      gripperClosed = true;
    } else if (progress < 0.7) {
      phase = 'TRANSFER';
      gripperClosed = true;
    } else if (progress < 0.85) {
      phase = 'PLACE';
      gripperClosed = false;
    } else {
      phase = 'RETRACT';
    }
  }

  const moving = isRunning && cycleDurationMin > 0;
  return Object.freeze({
    archetype,
    state,
    phase: state === 'PAUSED' ? 'PAUSED_HOLD' : phase,
    progress: round4(progress),
    jointAnglesDeg,
    gripperClosed,
    sprayActive,
    velocity: moving ? round4(360 / Math.max(1, cycleDurationMin)) : 0,
    moving,
  });
}

function evaluateStationKinematics(archetype, state, progress, cycleDurationMin) {
  const isRunning = state === 'RUNNING';
  if (state === 'IDLE') {
    return Object.freeze({
      archetype,
      state,
      phase: 'IDLE_READY',
      progress: 0,
      headX: 0,
      headZ: 0,
      toolActive: false,
      velocity: 0,
      moving: false,
    });
  }
  if (state === 'DOWN') {
    return Object.freeze({
      archetype,
      state,
      phase: 'FAULT_LOCKOUT',
      progress: round4(progress),
      headX: 0,
      headZ: 0,
      toolActive: false,
      velocity: 0,
      moving: false,
    });
  }

  const headX = round4(0.6 * Math.sin(progress * Math.PI * 2));
  const headZ = round4(0.4 * Math.cos(progress * Math.PI * 2));
  const moving = isRunning && cycleDurationMin > 0;
  const activePhase =
    archetype === 'PLY_CUTTER'
      ? 'LASER_NEST_CUT'
      : archetype === 'QC_SCANNER'
        ? 'NDT_SCAN_SWEEP'
        : 'PLY_LAYUP_ACTIVE';

  return Object.freeze({
    archetype,
    state,
    phase: state === 'PAUSED' ? 'PAUSED_HOLD' : activePhase,
    progress: round4(progress),
    headX,
    headZ,
    toolActive: moving,
    velocity: moving ? round4(1 / Math.max(1, cycleDurationMin)) : 0,
    moving,
  });
}

/**
 * Evaluate deterministic kinematics for a single machine at a given DES clock minute.
 * Guarantees zero motion (velocity === 0, moving === false, frozen pose) whenever
 * DES state is IDLE, DOWN, or PAUSED.
 */
export function evaluateMachineKinematics(descriptor, clockMin) {
  if (!descriptor || typeof descriptor !== 'object') {
    throw new TypeError('Machine descriptor is required');
  }
  if (!Number.isFinite(clockMin) || clockMin < 0) {
    throw new RangeError(`Invalid DES clockMin: ${clockMin}`);
  }

  const state = normalizeMachineState(descriptor.state ?? 'IDLE');
  const stage = descriptor.stage
    ? normalizeDesStage(descriptor.stage)
    : EQUIPMENT_TO_STAGE[descriptor.equipmentId] ?? 'PREPREG';
  const archetype = descriptor.archetype ?? resolveEquipmentArchetype(descriptor.equipmentId, stage);
  const cycleDurationMin =
    Number.isFinite(descriptor.cycleDurationMin) && descriptor.cycleDurationMin > 0
      ? descriptor.cycleDurationMin
      : DEFAULT_STAGE_DURATION_MIN[stage];

  let progress = 0;
  if (state === 'RUNNING') {
    const startMin = Number.isFinite(descriptor.cycleStartMin) ? descriptor.cycleStartMin : 0;
    const pausedAccumMin = Number.isFinite(descriptor.pausedAccumMin) ? descriptor.pausedAccumMin : 0;
    const elapsed = Math.max(0, clockMin - startMin - pausedAccumMin);
    progress = clamp01(elapsed / cycleDurationMin);
  } else if (state === 'PAUSED' || state === 'DOWN') {
    if (Number.isFinite(descriptor.frozenProgress)) {
      progress = clamp01(descriptor.frozenProgress);
    } else if (Number.isFinite(descriptor.frozenAtMin) && Number.isFinite(descriptor.cycleStartMin)) {
      const pausedAccumMin = Number.isFinite(descriptor.pausedAccumMin) ? descriptor.pausedAccumMin : 0;
      const elapsed = Math.max(0, descriptor.frozenAtMin - descriptor.cycleStartMin - pausedAccumMin);
      progress = clamp01(elapsed / cycleDurationMin);
    }
  }

  let kinematics;
  switch (archetype) {
    case 'AUTOCLAVE':
      kinematics = evaluateAutoclaveKinematics(state, progress, cycleDurationMin);
      break;
    case 'CNC_TRIM':
      kinematics = evaluateCncKinematics(state, progress, cycleDurationMin);
      break;
    case 'FORK_PRESS':
    case 'FRAME_PRESS':
      kinematics = evaluatePressKinematics(archetype, state, progress, cycleDurationMin);
      break;
    case 'ROBOT_ARM':
    case 'PAINT_ROBOT':
      kinematics = evaluateRobotKinematics(archetype, state, progress, cycleDurationMin);
      break;
    default:
      kinematics = evaluateStationKinematics(archetype, state, progress, cycleDurationMin);
      break;
  }

  return Object.freeze({
    equipmentId: descriptor.equipmentId ?? STAGE_PRIMARY_EQUIPMENT[stage],
    stage,
    jobId: descriptor.jobId ?? null,
    ...kinematics,
  });
}

function resolveFacilityPoint(ref) {
  if (typeof ref === 'string') {
    const placement = LAYOUT_BY_ID.get(ref);
    if (placement) {
      return { id: placement.id, x: placement.x, z: placement.z };
    }
    const stage = normalizeDesStage(ref);
    const wp = STAGE_WAYPOINTS[stage];
    return { id: wp.equipmentId, x: wp.x, z: wp.z };
  }
  throw new RangeError(`Unknown facility waypoint reference: ${String(ref)}`);
}

function assertInsideFacility(point) {
  if (
    point.x < FACILITY_BOUNDS.minX ||
    point.x > FACILITY_BOUNDS.maxX ||
    point.z < FACILITY_BOUNDS.minZ ||
    point.z > FACILITY_BOUNDS.maxZ
  ) {
    throw new RangeError(
      `Waypoint (${point.x}, ${point.z}) exceeds 44x28m facility bounds`,
    );
  }
}

/**
 * Build a deterministic orthogonal aisle route between two canonical facility
 * stages or equipment IDs within the 44x28m hall.
 */
export function buildTransferRoute(fromRef, toRef) {
  const from = resolveFacilityPoint(fromRef);
  const to = resolveFacilityPoint(toRef);
  assertInsideFacility(from);
  assertInsideFacility(to);

  const rawPoints = [{ x: from.x, z: from.z, label: from.id }];

  const sameSideZ = Math.sign(from.z) === Math.sign(to.z) && from.z !== 0;
  const sameSideX = Math.sign(from.x) === Math.sign(to.x) && from.x !== 0;

  if (from.x !== to.x || from.z !== to.z) {
    if (sameSideZ && sameSideX) {
      // Short intra-quadrant orthogonal hop
      rawPoints.push({ x: to.x, z: from.z, label: 'AISLE_TURN' });
    } else {
      // Route via canonical central aisle spine (z = 0, x = 0)
      rawPoints.push({ x: from.x, z: 0, label: 'MAIN_AISLE_Z0_EXIT' });
      rawPoints.push({ x: to.x, z: 0, label: 'MAIN_AISLE_Z0_ENTRY' });
    }
    rawPoints.push({ x: to.x, z: to.z, label: to.id });
  }

  // Deduplicate adjacent identical waypoints
  const waypoints = [];
  for (const pt of rawPoints) {
    assertInsideFacility(pt);
    const prev = waypoints.at(-1);
    if (!prev || prev.x !== pt.x || prev.z !== pt.z) {
      waypoints.push(Object.freeze({ x: round4(pt.x), z: round4(pt.z), label: pt.label }));
    }
  }

  const segments = [];
  let totalDistanceM = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const lengthM = Math.hypot(b.x - a.x, b.z - a.z);
    if (lengthM > 0) {
      segments.push(
        Object.freeze({
          from: a,
          to: b,
          startDistM: round4(totalDistanceM),
          lengthM: round4(lengthM),
          headingRad: round4(Math.atan2(b.z - a.z, b.x - a.x)),
        }),
      );
      totalDistanceM += lengthM;
    }
  }

  return Object.freeze({
    fromId: from.id,
    toId: to.id,
    waypoints: Object.freeze(waypoints),
    segments: Object.freeze(segments),
    totalDistanceM: round4(totalDistanceM),
    facilityBounds: FACILITY_BOUNDS,
    canonicalFlowPathsCount:
      INDUSTRIAL_FLOW_PATHS.inbound.length +
      INDUSTRIAL_FLOW_PATHS.frame.length +
      INDUSTRIAL_FLOW_PATHS.fork.length +
      INDUSTRIAL_FLOW_PATHS.finishing.length,
  });
}

/**
 * Evaluate a single WIP transport trolley position along canonical 44x28m
 * facility waypoints, strictly bound to a DES transfer event.
 */
export function evaluateTrolleyPosition(transfer, clockMin, { clockPaused = false } = {}) {
  if (!transfer || typeof transfer !== 'object') {
    throw new TypeError('Transfer event is required');
  }
  if (!Number.isFinite(clockMin) || clockMin < 0) {
    throw new RangeError(`Invalid DES clockMin: ${clockMin}`);
  }
  const { startMin, endMin } = transfer;
  if (!Number.isFinite(startMin) || !Number.isFinite(endMin) || endMin <= startMin) {
    throw new RangeError(`Invalid transfer window [${startMin}, ${endMin}]`);
  }

  const fromRef = transfer.fromEquipmentId ?? transfer.fromStage;
  const toRef = transfer.toEquipmentId ?? transfer.toStage;
  const route = transfer.route ?? buildTransferRoute(fromRef, toRef);

  if (clockMin < startMin) {
    const startPt = route.waypoints[0];
    return Object.freeze({
      transferId: transfer.transferId,
      jobId: transfer.jobId,
      fromStage: transfer.fromStage ? normalizeDesStage(transfer.fromStage) : EQUIPMENT_TO_STAGE[route.fromId] ?? null,
      toStage: transfer.toStage ? normalizeDesStage(transfer.toStage) : EQUIPMENT_TO_STAGE[route.toId] ?? null,
      status: 'SCHEDULED',
      progress: 0,
      x: startPt.x,
      z: startPt.z,
      headingRad: route.segments[0]?.headingRad ?? 0,
      speedMpm: 0,
      moving: false,
      routeDistanceM: route.totalDistanceM,
    });
  }

  if (clockMin >= endMin) {
    const endPt = route.waypoints.at(-1);
    return Object.freeze({
      transferId: transfer.transferId,
      jobId: transfer.jobId,
      fromStage: transfer.fromStage ? normalizeDesStage(transfer.fromStage) : EQUIPMENT_TO_STAGE[route.fromId] ?? null,
      toStage: transfer.toStage ? normalizeDesStage(transfer.toStage) : EQUIPMENT_TO_STAGE[route.toId] ?? null,
      status: 'ARRIVED',
      progress: 1,
      x: endPt.x,
      z: endPt.z,
      headingRad: route.segments.at(-1)?.headingRad ?? 0,
      speedMpm: 0,
      moving: false,
      routeDistanceM: route.totalDistanceM,
    });
  }

  const durationMin = endMin - startMin;
  const progress = clamp01((clockMin - startMin) / durationMin);
  const targetDist = progress * route.totalDistanceM;

  let x = route.waypoints[0].x;
  let z = route.waypoints[0].z;
  let headingRad = 0;

  for (const seg of route.segments) {
    if (targetDist <= seg.startDistM + seg.lengthM + 1e-9) {
      const localAlpha = seg.lengthM > 0 ? clamp01((targetDist - seg.startDistM) / seg.lengthM) : 0;
      x = seg.from.x + (seg.to.x - seg.from.x) * localAlpha;
      z = seg.from.z + (seg.to.z - seg.from.z) * localAlpha;
      headingRad = seg.headingRad;
      break;
    }
  }

  const moving = !clockPaused && route.totalDistanceM > 0;
  return Object.freeze({
    transferId: transfer.transferId,
    jobId: transfer.jobId,
    fromStage: transfer.fromStage ? normalizeDesStage(transfer.fromStage) : EQUIPMENT_TO_STAGE[route.fromId] ?? null,
    toStage: transfer.toStage ? normalizeDesStage(transfer.toStage) : EQUIPMENT_TO_STAGE[route.toId] ?? null,
    status: clockPaused ? 'PAUSED_IN_TRANSIT' : 'IN_TRANSIT',
    progress: round4(progress),
    x: round4(x),
    z: round4(z),
    headingRad: round4(headingRad),
    speedMpm: moving ? round4(route.totalDistanceM / durationMin) : 0,
    moving,
    routeDistanceM: route.totalDistanceM,
  });
}

/**
 * Verify WIP buffer conservation invariant:
 *   inTransit + queued + inProcess === activeWip
 * Also verifies non-negativity, disjoint job sets (when job lists provided),
 * and overall material balance (activeWip + completed + scrapped === released).
 */
export function verifyWipConservation(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new TypeError('WIP snapshot is required');
  }

  const inTransit = snapshot.inTransit;
  const queued = snapshot.queued;
  const inProcess = snapshot.inProcess;
  const activeWip = snapshot.activeWip;
  const violations = [];

  for (const [label, value] of [
    ['inTransit', inTransit],
    ['queued', queued],
    ['inProcess', inProcess],
    ['activeWip', activeWip],
  ]) {
    if (!Number.isSafeInteger(value) || value < 0) {
      violations.push(`INVALID_${label.toUpperCase()}`);
    }
  }

  const accountedWip =
    Number.isSafeInteger(inTransit) && Number.isSafeInteger(queued) && Number.isSafeInteger(inProcess)
      ? inTransit + queued + inProcess
      : NaN;
  const delta = Number.isSafeInteger(accountedWip) && Number.isSafeInteger(activeWip)
    ? accountedWip - activeWip
    : NaN;

  if (delta !== 0) {
    violations.push(`WIP_CONSERVATION_MISMATCH:${accountedWip}!=${activeWip}`);
  }

  // Optional disjointness check when job ID arrays are supplied
  if (
    Array.isArray(snapshot.inTransitJobIds) ||
    Array.isArray(snapshot.queuedJobIds) ||
    Array.isArray(snapshot.inProcessJobIds)
  ) {
    const buckets = [
      snapshot.inTransitJobIds ?? [],
      snapshot.queuedJobIds ?? [],
      snapshot.inProcessJobIds ?? [],
    ];
    const seen = new Set();
    for (const bucket of buckets) {
      for (const jobId of bucket) {
        if (seen.has(jobId)) {
          violations.push(`DUPLICATE_ACTIVE_JOB:${jobId}`);
        }
        seen.add(jobId);
      }
    }
    if (seen.size !== activeWip) {
      violations.push(`JOB_PARTITION_SIZE_MISMATCH:${seen.size}!=${activeWip}`);
    }
  }

  let materialBalanceConserved = true;
  if (snapshot.released !== undefined) {
    const released = snapshot.released;
    const completed = snapshot.completed ?? 0;
    const scrapped = snapshot.scrapped ?? 0;
    if (
      !Number.isSafeInteger(released) ||
      !Number.isSafeInteger(completed) ||
      !Number.isSafeInteger(scrapped) ||
      activeWip + completed + scrapped !== released
    ) {
      materialBalanceConserved = false;
      violations.push(
        `MATERIAL_BALANCE_MISMATCH:${activeWip}+${completed}+${scrapped}!=${released}`,
      );
    }
  }

  return Object.freeze({
    conserved: violations.length === 0,
    inTransit,
    queued,
    inProcess,
    accountedWip,
    activeWip,
    delta,
    released: snapshot.released ?? null,
    completed: snapshot.completed ?? 0,
    scrapped: snapshot.scrapped ?? 0,
    materialBalanceConserved,
    violations: Object.freeze(violations),
  });
}

function resolveEventEquipmentId(event) {
  if (event.equipmentId) return event.equipmentId;
  if (event.stage) {
    const stage = normalizeDesStage(event.stage);
    return STAGE_PRIMARY_EQUIPMENT[stage];
  }
  return null;
}

/**
 * Compile a DES event stream into a deterministic clock-bound evaluator.
 *
 * Supported event kinds:
 *   - Machine lifecycle: STAGE_START, STAGE_PAUSE, STAGE_RESUME, STAGE_COMPLETE,
 *     MACHINE_FAILURE, REPAIR_COMPLETE, PM_START, PM_COMPLETE
 *   - Material/WIP lifecycle: JOB_RELEASE, TRANSFER_START, TRANSFER_COMPLETE,
 *     JOB_COMPLETE, JOB_SCRAP
 */
export function createDesMotionBinding(rawEvents, options = {}) {
  if (!Array.isArray(rawEvents)) {
    throw new TypeError('DES events must be an array');
  }
  const horizonMin = options.horizonMin ?? Infinity;
  if (!Number.isFinite(horizonMin) && horizonMin !== Infinity) {
    throw new RangeError(`Invalid horizonMin: ${horizonMin}`);
  }
  if (horizonMin < 0) {
    throw new RangeError(`Invalid negative horizonMin: ${horizonMin}`);
  }

  // Validate chronological order and normalize events
  let lastTime = -Infinity;
  const normalizedEvents = [];
  const transferMap = new Map();
  let autoTransferSeq = 1;

  for (const ev of rawEvents) {
    if (!ev || typeof ev !== 'object') throw new TypeError('Invalid DES event entry');
    const { timeMin, kind } = ev;
    if (!Number.isFinite(timeMin) || timeMin < 0) {
      throw new RangeError(`Invalid DES event timeMin: ${timeMin}`);
    }
    if (timeMin < lastTime) {
      throw new RangeError(`Out-of-order DES event at ${timeMin} < ${lastTime}`);
    }
    lastTime = timeMin;
    if (timeMin > horizonMin) break;

    if (kind === 'TRANSFER_START') {
      const transferId = ev.transferId ?? `TR-${autoTransferSeq++}`;
      const fromStage = ev.fromStage ? normalizeDesStage(ev.fromStage) : EQUIPMENT_TO_STAGE[ev.fromEquipmentId];
      const toStage = ev.toStage ? normalizeDesStage(ev.toStage) : EQUIPMENT_TO_STAGE[ev.toEquipmentId];
      const fromRef = ev.fromEquipmentId ?? fromStage;
      const toRef = ev.toEquipmentId ?? toStage;
      const route = buildTransferRoute(fromRef, toRef);
      const record = {
        transferId,
        jobId: ev.jobId,
        fromStage,
        toStage,
        fromEquipmentId: route.fromId,
        toEquipmentId: route.toId,
        startMin: timeMin,
        endMin: Number.isFinite(ev.endMin) ? ev.endMin : null,
        route,
        hasExplicitComplete: false,
      };
      transferMap.set(transferId, record);
      normalizedEvents.push({ ...ev, transferId, fromStage, toStage });
    } else if (kind === 'TRANSFER_COMPLETE') {
      let record = ev.transferId ? transferMap.get(ev.transferId) : null;
      if (!record && ev.jobId !== undefined) {
        for (const candidate of transferMap.values()) {
          if (candidate.jobId === ev.jobId && !candidate.hasExplicitComplete) {
            record = candidate;
          }
        }
      }
      if (record) {
        record.endMin = timeMin;
        record.hasExplicitComplete = true;
      }
      normalizedEvents.push({ ...ev, transferId: record?.transferId ?? ev.transferId });
    } else {
      normalizedEvents.push(ev);
    }
  }

  // Synthesize deterministic arrival events for TRANSFER_START events that carry endMin
  // without an explicit TRANSFER_COMPLETE event.
  const expandedEvents = [...normalizedEvents];
  for (const record of transferMap.values()) {
    if (!Number.isFinite(record.endMin) || record.endMin <= record.startMin) {
      throw new RangeError(`Transfer ${record.transferId} missing valid endMin > startMin`);
    }
    if (!record.hasExplicitComplete && record.endMin <= horizonMin) {
      expandedEvents.push({
        kind: 'TRANSFER_COMPLETE',
        timeMin: record.endMin,
        transferId: record.transferId,
        jobId: record.jobId,
        toStage: record.toStage,
        toEquipmentId: record.toEquipmentId,
        syntheticArrival: true,
      });
    }
  }

  // Stable sort by timeMin, with completions before starts at identical timestamps
  const kindOrder = {
    TRANSFER_COMPLETE: 0,
    STAGE_COMPLETE: 1,
    JOB_COMPLETE: 2,
    JOB_SCRAP: 3,
    REPAIR_COMPLETE: 4,
    PM_COMPLETE: 5,
    JOB_RELEASE: 6,
    TRANSFER_START: 7,
    STAGE_START: 8,
    STAGE_RESUME: 9,
    STAGE_PAUSE: 10,
    MACHINE_FAILURE: 11,
    PM_START: 12,
  };
  expandedEvents.sort((a, b) => {
    if (a.timeMin !== b.timeMin) return a.timeMin - b.timeMin;
    return (kindOrder[a.kind] ?? 50) - (kindOrder[b.kind] ?? 50);
  });

  // Collect all tracked equipment IDs (at least primary equipment for each canonical stage + any referenced in events)
  const trackedEquipmentIds = new Set(Object.values(STAGE_PRIMARY_EQUIPMENT));
  for (const ev of expandedEvents) {
    const eqId = resolveEventEquipmentId(ev);
    if (eqId) trackedEquipmentIds.add(eqId);
  }
  const equipmentList = Object.freeze([...trackedEquipmentIds]);
  const transfers = Object.freeze([...transferMap.values()].map((r) => Object.freeze({ ...r })));

  /**
   * Evaluate full factory kinematics, trolley positions, and WIP conservation
   * at a specific DES clock tick.
   */
  function evaluateAt(clockMin, evalOptions = {}) {
    if (!Number.isFinite(clockMin) || clockMin < 0) {
      throw new RangeError(`Invalid DES clockMin: ${clockMin}`);
    }
    const clockPaused = Boolean(evalOptions.clockPaused);
    const effectiveClock = Math.min(clockMin, horizonMin);

    const machineState = new Map(
      equipmentList.map((equipmentId) => {
        const stage = EQUIPMENT_TO_STAGE[equipmentId] ?? 'PREPREG';
        return [
          equipmentId,
          {
            equipmentId,
            stage,
            state: 'IDLE',
            jobId: null,
            cycleStartMin: 0,
            cycleDurationMin: DEFAULT_STAGE_DURATION_MIN[stage],
            pausedAccumMin: 0,
            pausedSinceMin: null,
            frozenProgress: 0,
            frozenAtMin: 0,
            completions: 0,
          },
        ];
      }),
    );

    // Job bucket tracking: 'QUEUED' | 'IN_TRANSIT' | 'IN_PROCESS' | 'COMPLETED' | 'SCRAPPED'
    const jobStatus = new Map();
    let releasedCount = 0;
    let completedCount = 0;
    let scrappedCount = 0;

    const ensureReleased = (jobId) => {
      if (jobId === undefined || jobId === null) return;
      if (!jobStatus.has(jobId)) {
        jobStatus.set(jobId, 'QUEUED');
        releasedCount++;
      }
    };

    for (const ev of expandedEvents) {
      if (ev.timeMin > effectiveClock) break;
      const { kind, timeMin } = ev;

      if (kind === 'JOB_RELEASE') {
        ensureReleased(ev.jobId);
        continue;
      }

      if (kind === 'TRANSFER_START') {
        ensureReleased(ev.jobId);
        if (ev.jobId !== undefined && ev.jobId !== null) {
          jobStatus.set(ev.jobId, 'IN_TRANSIT');
        }
        continue;
      }

      if (kind === 'TRANSFER_COMPLETE') {
        if (ev.jobId !== undefined && ev.jobId !== null && jobStatus.get(ev.jobId) === 'IN_TRANSIT') {
          jobStatus.set(ev.jobId, 'QUEUED');
        }
        continue;
      }

      if (kind === 'JOB_COMPLETE') {
        ensureReleased(ev.jobId);
        if (jobStatus.get(ev.jobId) !== 'COMPLETED' && jobStatus.get(ev.jobId) !== 'SCRAPPED') {
          jobStatus.set(ev.jobId, 'COMPLETED');
          completedCount++;
        }
        continue;
      }

      if (kind === 'JOB_SCRAP') {
        ensureReleased(ev.jobId);
        if (jobStatus.get(ev.jobId) !== 'COMPLETED' && jobStatus.get(ev.jobId) !== 'SCRAPPED') {
          jobStatus.set(ev.jobId, 'SCRAPPED');
          scrappedCount++;
        }
        continue;
      }

      if (Object.hasOwn(EVENT_KIND_TO_STATE, kind)) {
        const eqId = resolveEventEquipmentId(ev);
        if (!eqId) continue;
        const m = machineState.get(eqId);
        if (!m) continue;
        const nextState = EVENT_KIND_TO_STATE[kind];

        if (kind === 'STAGE_START') {
          m.state = 'RUNNING';
          m.cycleStartMin = timeMin;
          m.cycleDurationMin =
            Number.isFinite(ev.durationMin) && ev.durationMin > 0
              ? ev.durationMin
              : DEFAULT_STAGE_DURATION_MIN[m.stage];
          m.pausedAccumMin = 0;
          m.pausedSinceMin = null;
          m.frozenProgress = 0;
          m.jobId = ev.jobId ?? null;
          if (ev.jobId !== undefined && ev.jobId !== null) {
            ensureReleased(ev.jobId);
            jobStatus.set(ev.jobId, 'IN_PROCESS');
          }
        } else if (kind === 'STAGE_PAUSE' || kind === 'MACHINE_FAILURE' || kind === 'PM_START') {
          if (m.state === 'RUNNING') {
            const elapsed = Math.max(0, timeMin - m.cycleStartMin - m.pausedAccumMin);
            m.frozenProgress = clamp01(elapsed / m.cycleDurationMin);
            m.frozenAtMin = timeMin;
            m.pausedSinceMin = timeMin;
          }
          m.state = nextState;
        } else if (kind === 'STAGE_RESUME') {
          if (m.pausedSinceMin !== null) {
            m.pausedAccumMin += Math.max(0, timeMin - m.pausedSinceMin);
            m.pausedSinceMin = null;
          }
          m.state = 'RUNNING';
        } else if (kind === 'STAGE_COMPLETE') {
          m.state = 'IDLE';
          m.completions++;
          m.pausedSinceMin = null;
          m.frozenProgress = 0;
          if (m.jobId !== null && jobStatus.get(m.jobId) === 'IN_PROCESS') {
            jobStatus.set(m.jobId, 'QUEUED');
          }
          m.jobId = null;
        } else if (kind === 'REPAIR_COMPLETE' || kind === 'PM_COMPLETE') {
          m.state = 'IDLE';
          m.pausedSinceMin = null;
          if (m.jobId !== null && jobStatus.get(m.jobId) === 'IN_PROCESS') {
            jobStatus.set(m.jobId, 'QUEUED');
          }
          m.jobId = null;
        }
      }
    }

    // Evaluate kinematics for every tracked machine
    const machines = {};
    for (const [eqId, m] of machineState.entries()) {
      const effectiveState = clockPaused && m.state === 'RUNNING' ? 'PAUSED' : m.state;
      const descriptor = {
        ...m,
        state: effectiveState,
        frozenAtMin: clockPaused && m.state === 'RUNNING' ? effectiveClock : m.frozenAtMin,
        frozenProgress:
          clockPaused && m.state === 'RUNNING'
            ? clamp01(Math.max(0, effectiveClock - m.cycleStartMin - m.pausedAccumMin) / m.cycleDurationMin)
            : m.frozenProgress,
      };
      machines[eqId] = evaluateMachineKinematics(descriptor, effectiveClock);
    }

    // Stage-level rollups across the 6 canonical stages
    const stages = {};
    for (const stage of CANONICAL_DES_STAGES) {
      const stageMachines = Object.values(machines).filter((m) => m.stage === stage);
      const runningCount = stageMachines.filter((m) => m.state === 'RUNNING').length;
      const downCount = stageMachines.filter((m) => m.state === 'DOWN').length;
      const pausedCount = stageMachines.filter((m) => m.state === 'PAUSED').length;
      const aggregateState =
        runningCount > 0 ? 'RUNNING' : downCount > 0 ? 'DOWN' : pausedCount > 0 ? 'PAUSED' : 'IDLE';
      stages[stage] = Object.freeze({
        stage,
        state: aggregateState,
        moving: stageMachines.some((m) => m.moving),
        runningCount,
        pausedCount,
        downCount,
        idleCount: stageMachines.length - runningCount - pausedCount - downCount,
        primaryEquipmentId: STAGE_PRIMARY_EQUIPMENT[stage],
        waypoint: STAGE_WAYPOINTS[stage],
      });
    }

    // Evaluate ONLY active DES transfer trolleys (zero decorative loops)
    const trolleys = [];
    for (const transfer of transfers) {
      if (effectiveClock >= transfer.startMin && effectiveClock < transfer.endMin) {
        trolleys.push(evaluateTrolleyPosition(transfer, effectiveClock, { clockPaused }));
      }
    }

    // Partition active WIP and verify conservation
    const inTransitJobIds = [];
    const queuedJobIds = [];
    const inProcessJobIds = [];
    for (const [jobId, status] of jobStatus.entries()) {
      if (status === 'IN_TRANSIT') inTransitJobIds.push(jobId);
      else if (status === 'QUEUED') queuedJobIds.push(jobId);
      else if (status === 'IN_PROCESS') inProcessJobIds.push(jobId);
    }

    const activeWip = releasedCount - completedCount - scrappedCount;
    const wip = verifyWipConservation({
      inTransit: inTransitJobIds.length,
      queued: queuedJobIds.length,
      inProcess: inProcessJobIds.length,
      activeWip,
      released: releasedCount,
      completed: completedCount,
      scrapped: scrappedCount,
      inTransitJobIds,
      queuedJobIds,
      inProcessJobIds,
    });

    return Object.freeze({
      clockMin: effectiveClock,
      horizonMin,
      clockPaused,
      authority: DES_MOTION_BINDING_AUTHORITY,
      facilityBounds: FACILITY_BOUNDS,
      machines: Object.freeze(machines),
      stages: Object.freeze(stages),
      trolleys: Object.freeze(trolleys),
      wip,
    });
  }

  return Object.freeze({
    authority: DES_MOTION_BINDING_AUTHORITY,
    horizonMin,
    equipmentIds: equipmentList,
    transfers,
    evaluateAt,
  });
}

/**
 * Sample a DES motion binding across an ordered array of clock ticks.
 */
export function sampleDesMotionTimeline(events, ticks, options = {}) {
  if (!Array.isArray(ticks)) throw new TypeError('ticks must be an array');
  const binding = createDesMotionBinding(events, options);
  return Object.freeze(ticks.map((t) => binding.evaluateAt(t, options)));
}
