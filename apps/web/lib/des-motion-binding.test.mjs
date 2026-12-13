import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANONICAL_DES_STAGES,
  DES_MACHINE_STATES,
  DES_MOTION_BINDING_AUTHORITY,
  FACILITY_BOUNDS,
  STAGE_WAYPOINTS,
  buildTransferRoute,
  createDesMotionBinding,
  evaluateMachineKinematics,
  evaluateTrolleyPosition,
  normalizeDesStage,
  normalizeMachineState,
  sampleDesMotionTimeline,
  verifyWipConservation,
} from './des-motion-binding.mjs';

test('canonical stages, states, authority, and 44x28m facility bounds are frozen and valid', () => {
  assert.deepEqual(CANONICAL_DES_STAGES, [
    'PREPREG',
    'LAYUP',
    'AUTOCLAVE',
    'CNC_TRIM',
    'QC',
    'PAINT',
  ]);
  assert.deepEqual(DES_MACHINE_STATES, ['RUNNING', 'IDLE', 'DOWN', 'PAUSED']);
  assert.equal(FACILITY_BOUNDS.lengthM, 44);
  assert.equal(FACILITY_BOUNDS.widthM, 28);
  assert.equal(FACILITY_BOUNDS.minX, -22);
  assert.equal(FACILITY_BOUNDS.maxX, 22);
  assert.equal(FACILITY_BOUNDS.minZ, -14);
  assert.equal(FACILITY_BOUNDS.maxZ, 14);
  assert.equal(DES_MOTION_BINDING_AUTHORITY.physicalFactoryVerified, false);
  assert.equal(DES_MOTION_BINDING_AUTHORITY.productionWriteAuthorized, false);
  assert.equal(DES_MOTION_BINDING_AUTHORITY.telemetryAuthority, 'SCENARIO_ONLY');

  for (const stage of CANONICAL_DES_STAGES) {
    const wp = STAGE_WAYPOINTS[stage];
    assert.ok(wp, `missing waypoint for ${stage}`);
    assert.ok(wp.x >= FACILITY_BOUNDS.minX && wp.x <= FACILITY_BOUNDS.maxX);
    assert.ok(wp.z >= FACILITY_BOUNDS.minZ && wp.z <= FACILITY_BOUNDS.maxZ);
  }

  assert.equal(normalizeDesStage('cutting'), 'PREPREG');
  assert.equal(normalizeDesStage('curing'), 'AUTOCLAVE');
  assert.equal(normalizeDesStage('machining'), 'CNC_TRIM');
  assert.equal(normalizeMachineState('STAGE_START'), 'RUNNING');
  assert.equal(normalizeMachineState('MACHINE_FAILURE'), 'DOWN');
  assert.throws(() => normalizeDesStage('UNKNOWN_STAGE'), RangeError);
  assert.throws(() => normalizeMachineState('TELEPORTING'), RangeError);
});

test('autoclave, CNC, fork press, and robot arm kinematics progress deterministically when RUNNING', () => {
  // Autoclave phases across a 100-minute cure cycle
  const acDoor = evaluateMachineKinematics(
    { equipmentId: 'AUTOCLAVE-1', stage: 'AUTOCLAVE', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 100 },
    5,
  );
  const acRamp = evaluateMachineKinematics(
    { equipmentId: 'AUTOCLAVE-1', stage: 'AUTOCLAVE', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 100 },
    18,
  );
  const acHold = evaluateMachineKinematics(
    { equipmentId: 'AUTOCLAVE-1', stage: 'AUTOCLAVE', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 100 },
    50,
  );
  const acUnload = evaluateMachineKinematics(
    { equipmentId: 'AUTOCLAVE-1', stage: 'AUTOCLAVE', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 100 },
    97,
  );

  assert.equal(acDoor.phase, 'LOADING_DOOR_CLOSING');
  assert.ok(acDoor.doorOpenRatio > 0 && acDoor.pressureBar === 0);
  assert.equal(acRamp.phase, 'RAMP_PRESSURIZE');
  assert.ok(acRamp.pressureBar > 0 && acRamp.pressureBar < 7.0);
  assert.equal(acHold.phase, 'CURE_HOLD');
  assert.equal(acHold.doorOpenRatio, 0);
  assert.equal(acHold.pressureBar, 7);
  assert.equal(acHold.tempC, 135);
  assert.equal(acUnload.phase, 'DEPRESSURIZE_UNLOAD');
  assert.ok(acUnload.doorOpenRatio > 0 && acUnload.pressureBar < 2);
  assert.equal(acHold.moving, true);
  assert.ok(acHold.velocity > 0);

  // CNC spindle & gantry position
  const cncT1 = evaluateMachineKinematics(
    { equipmentId: 'MACHINING-1', stage: 'CNC_TRIM', state: 'RUNNING', cycleStartMin: 10, cycleDurationMin: 20 },
    12,
  );
  const cncT2 = evaluateMachineKinematics(
    { equipmentId: 'MACHINING-1', stage: 'CNC_TRIM', state: 'RUNNING', cycleStartMin: 10, cycleDurationMin: 20 },
    17,
  );
  assert.equal(cncT1.spindleRpm, 14000);
  assert.equal(cncT1.moving, true);
  assert.notEqual(cncT1.gantryX, cncT2.gantryX);

  // Fork press stroke & clamping force
  const pressClose = evaluateMachineKinematics(
    { equipmentId: 'FORK_MOULDING-1', stage: 'LAYUP', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 100 },
    10,
  );
  const pressClamp = evaluateMachineKinematics(
    { equipmentId: 'FORK_MOULDING-1', stage: 'LAYUP', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 100 },
    50,
  );
  assert.equal(pressClose.phase, 'CLOSING');
  assert.ok(pressClose.strokeMm > 0 && pressClose.strokeMm < 320);
  assert.equal(pressClamp.phase, 'CLAMPED_CURE');
  assert.equal(pressClamp.strokeMm, 320);
  assert.equal(pressClamp.clampingForceTon, 100);

  // Robot arm pick/place phases
  const robPick = evaluateMachineKinematics(
    { equipmentId: 'ROBOT-01', stage: 'CNC_TRIM', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 20 },
    5,
  );
  const robPlace = evaluateMachineKinematics(
    { equipmentId: 'ROBOT-01', stage: 'CNC_TRIM', state: 'RUNNING', cycleStartMin: 0, cycleDurationMin: 20 },
    15,
  );
  assert.equal(robPick.phase, 'PICK');
  assert.equal(robPick.gripperClosed, true);
  assert.equal(robPlace.phase, 'PLACE');
  assert.equal(robPlace.gripperClosed, false);
  assert.equal(robPick.jointAnglesDeg.length, 6);
});

test('strict zero-motion invariant when DES state is IDLE, DOWN, or PAUSED across advancing ticks', () => {
  const archetypes = [
    { equipmentId: 'AUTOCLAVE-1', stage: 'AUTOCLAVE' },
    { equipmentId: 'MACHINING-1', stage: 'CNC_TRIM' },
    { equipmentId: 'FORK_MOULDING-1', stage: 'LAYUP' },
    { equipmentId: 'ROBOT-01', stage: 'CNC_TRIM' },
    { equipmentId: 'PAINTING-1', stage: 'PAINT' },
    { equipmentId: 'PLY_CUTTING-1', stage: 'PREPREG' },
    { equipmentId: 'INSPECTION-1', stage: 'QC' },
  ];

  for (const state of ['IDLE', 'DOWN', 'PAUSED']) {
    for (const eq of archetypes) {
      const desc = {
        ...eq,
        state,
        cycleStartMin: 0,
        cycleDurationMin: 60,
        frozenProgress: state === 'IDLE' ? 0 : 0.42,
      };
      const k1 = evaluateMachineKinematics(desc, 25);
      const k2 = evaluateMachineKinematics(desc, 40);
      const k3 = evaluateMachineKinematics(desc, 95);

      assert.equal(k1.moving, false, `${eq.equipmentId} must not move in ${state}`);
      assert.equal(k1.velocity, 0, `${eq.equipmentId} must have zero velocity in ${state}`);
      if (k1.spindleRpm !== undefined) {
        assert.equal(k1.spindleRpm, 0, 'CNC spindle must be 0 RPM when not RUNNING');
      }
      assert.deepEqual(k1, k2, `${eq.equipmentId} pose must stay frozen across ticks in ${state}`);
      assert.deepEqual(k2, k3, `${eq.equipmentId} pose must stay frozen across ticks in ${state}`);
    }
  }
});

test('STAGE_PAUSE freezes kinematics with zero motion and STAGE_RESUME continues without jump', () => {
  const events = [
    { kind: 'JOB_RELEASE', timeMin: 0, jobId: 'J-1' },
    { kind: 'STAGE_START', timeMin: 10, equipmentId: 'MACHINING-1', jobId: 'J-1', durationMin: 40 },
    { kind: 'STAGE_PAUSE', timeMin: 20, equipmentId: 'MACHINING-1', jobId: 'J-1' },
    { kind: 'STAGE_RESUME', timeMin: 35, equipmentId: 'MACHINING-1', jobId: 'J-1' },
    { kind: 'STAGE_COMPLETE', timeMin: 65, equipmentId: 'MACHINING-1', jobId: 'J-1' },
  ];

  const binding = createDesMotionBinding(events);
  const beforePause = binding.evaluateAt(20);
  const midPause = binding.evaluateAt(28);
  const endPause = binding.evaluateAt(34.9);
  const afterResume = binding.evaluateAt(45);
  const afterComplete = binding.evaluateAt(65);

  assert.equal(beforePause.machines['MACHINING-1'].state, 'PAUSED');
  assert.equal(beforePause.machines['MACHINING-1'].moving, false);
  assert.equal(beforePause.machines['MACHINING-1'].velocity, 0);
  assert.equal(beforePause.machines['MACHINING-1'].progress, 0.25);

  // Frozen identically throughout the pause window
  assert.deepEqual(midPause.machines['MACHINING-1'], beforePause.machines['MACHINING-1']);
  assert.deepEqual(endPause.machines['MACHINING-1'], beforePause.machines['MACHINING-1']);

  // 10 min after resuming at t=35 => active elapsed = 10 + 10 = 20 of 40 => progress = 0.5
  assert.equal(afterResume.machines['MACHINING-1'].state, 'RUNNING');
  assert.equal(afterResume.machines['MACHINING-1'].moving, true);
  assert.equal(afterResume.machines['MACHINING-1'].progress, 0.5);

  assert.equal(afterComplete.machines['MACHINING-1'].state, 'IDLE');
  assert.equal(afterComplete.machines['MACHINING-1'].moving, false);
  assert.equal(afterComplete.machines['MACHINING-1'].velocity, 0);
});

test('trolleys follow canonical 44x28m facility waypoints bound to DES transfers with zero decorative loops', () => {
  // No transfer events => zero trolleys
  const emptyBinding = createDesMotionBinding([
    { kind: 'JOB_RELEASE', timeMin: 0, jobId: 'J-1' },
    { kind: 'STAGE_START', timeMin: 0, equipmentId: 'PLY_CUTTING-1', jobId: 'J-1', durationMin: 20 },
  ]);
  assert.equal(emptyBinding.evaluateAt(10).trolleys.length, 0);

  // Canonical route stays strictly inside 44x28m bounds
  const route = buildTransferRoute('AUTOCLAVE', 'PAINT');
  assert.ok(route.waypoints.length >= 2);
  assert.ok(route.totalDistanceM > 0);
  for (const wp of route.waypoints) {
    assert.ok(wp.x >= FACILITY_BOUNDS.minX && wp.x <= FACILITY_BOUNDS.maxX);
    assert.ok(wp.z >= FACILITY_BOUNDS.minZ && wp.z <= FACILITY_BOUNDS.maxZ);
  }

  const transfer = {
    transferId: 'TR-100',
    jobId: 'J-100',
    fromStage: 'AUTOCLAVE',
    toStage: 'PAINT',
    startMin: 100,
    endMin: 110,
  };

  const pre = evaluateTrolleyPosition(transfer, 99);
  const start = evaluateTrolleyPosition(transfer, 100);
  const mid = evaluateTrolleyPosition(transfer, 105);
  const pausedMid = evaluateTrolleyPosition(transfer, 105, { clockPaused: true });
  const done = evaluateTrolleyPosition(transfer, 110);

  assert.equal(pre.status, 'SCHEDULED');
  assert.equal(pre.moving, false);
  assert.equal(start.status, 'IN_TRANSIT');
  assert.equal(start.progress, 0);
  assert.equal(start.x, STAGE_WAYPOINTS.AUTOCLAVE.x);
  assert.equal(start.z, STAGE_WAYPOINTS.AUTOCLAVE.z);

  assert.equal(mid.status, 'IN_TRANSIT');
  assert.equal(mid.moving, true);
  assert.ok(mid.speedMpm > 0);
  assert.equal(mid.progress, 0.5);
  assert.ok(mid.x >= FACILITY_BOUNDS.minX && mid.x <= FACILITY_BOUNDS.maxX);
  assert.ok(mid.z >= FACILITY_BOUNDS.minZ && mid.z <= FACILITY_BOUNDS.maxZ);

  assert.equal(pausedMid.status, 'PAUSED_IN_TRANSIT');
  assert.equal(pausedMid.moving, false);
  assert.equal(pausedMid.speedMpm, 0);
  assert.equal(pausedMid.x, mid.x);
  assert.equal(pausedMid.z, mid.z);

  assert.equal(done.status, 'ARRIVED');
  assert.equal(done.moving, false);
  assert.equal(done.speedMpm, 0);
  assert.equal(done.x, STAGE_WAYPOINTS.PAINT.x);
  assert.equal(done.z, STAGE_WAYPOINTS.PAINT.z);
});

test('verifyWipConservation detects conserved and violated WIP states accurately', () => {
  const ok = verifyWipConservation({
    inTransit: 2,
    queued: 5,
    inProcess: 3,
    activeWip: 10,
    released: 15,
    completed: 4,
    scrapped: 1,
    inTransitJobIds: ['J1', 'J2'],
    queuedJobIds: ['J3', 'J4', 'J5', 'J6', 'J7'],
    inProcessJobIds: ['J8', 'J9', 'J10'],
  });
  assert.equal(ok.conserved, true);
  assert.equal(ok.delta, 0);
  assert.equal(ok.materialBalanceConserved, true);
  assert.deepEqual(ok.violations, []);

  const mismatch = verifyWipConservation({
    inTransit: 2,
    queued: 4,
    inProcess: 3,
    activeWip: 10,
  });
  assert.equal(mismatch.conserved, false);
  assert.equal(mismatch.delta, -1);
  assert.ok(mismatch.violations.some((v) => v.startsWith('WIP_CONSERVATION_MISMATCH')));

  const duplicate = verifyWipConservation({
    inTransit: 1,
    queued: 1,
    inProcess: 0,
    activeWip: 2,
    inTransitJobIds: ['J1'],
    queuedJobIds: ['J1'],
    inProcessJobIds: [],
  });
  assert.equal(duplicate.conserved, false);
  assert.ok(duplicate.violations.includes('DUPLICATE_ACTIVE_JOB:J1'));
});

test('end-to-end 6-stage DES timeline preserves WIP conservation and determinism at every tick', () => {
  const events = [
    { kind: 'JOB_RELEASE', timeMin: 0, jobId: 'FRAME-01' },
    { kind: 'JOB_RELEASE', timeMin: 0, jobId: 'FRAME-02' },
    { kind: 'STAGE_START', timeMin: 0, equipmentId: 'PLY_CUTTING-1', stage: 'PREPREG', jobId: 'FRAME-01', durationMin: 20 },
    { kind: 'STAGE_COMPLETE', timeMin: 20, equipmentId: 'PLY_CUTTING-1', stage: 'PREPREG', jobId: 'FRAME-01' },
    { kind: 'TRANSFER_START', timeMin: 20, transferId: 'T1', jobId: 'FRAME-01', fromStage: 'PREPREG', toStage: 'LAYUP', endMin: 25 },
    { kind: 'STAGE_START', timeMin: 20, equipmentId: 'PLY_CUTTING-1', stage: 'PREPREG', jobId: 'FRAME-02', durationMin: 20 },
    { kind: 'STAGE_START', timeMin: 25, equipmentId: 'FRAME_LAYUP-1', stage: 'LAYUP', jobId: 'FRAME-01', durationMin: 30 },
    { kind: 'STAGE_COMPLETE', timeMin: 40, equipmentId: 'PLY_CUTTING-1', stage: 'PREPREG', jobId: 'FRAME-02' },
    { kind: 'MACHINE_FAILURE', timeMin: 42, equipmentId: 'FRAME_LAYUP-1' },
    { kind: 'REPAIR_COMPLETE', timeMin: 50, equipmentId: 'FRAME_LAYUP-1' },
    { kind: 'STAGE_START', timeMin: 50, equipmentId: 'AUTOCLAVE-1', stage: 'AUTOCLAVE', jobId: 'FRAME-01', durationMin: 40 },
    { kind: 'STAGE_COMPLETE', timeMin: 90, equipmentId: 'AUTOCLAVE-1', stage: 'AUTOCLAVE', jobId: 'FRAME-01' },
    { kind: 'TRANSFER_START', timeMin: 90, transferId: 'T2', jobId: 'FRAME-01', fromStage: 'AUTOCLAVE', toStage: 'CNC_TRIM', endMin: 96 },
    { kind: 'STAGE_START', timeMin: 96, equipmentId: 'MACHINING-1', stage: 'CNC_TRIM', jobId: 'FRAME-01', durationMin: 14 },
    { kind: 'STAGE_COMPLETE', timeMin: 110, equipmentId: 'MACHINING-1', stage: 'CNC_TRIM', jobId: 'FRAME-01' },
    { kind: 'STAGE_START', timeMin: 110, equipmentId: 'INSPECTION-1', stage: 'QC', jobId: 'FRAME-01', durationMin: 10 },
    { kind: 'STAGE_COMPLETE', timeMin: 120, equipmentId: 'INSPECTION-1', stage: 'QC', jobId: 'FRAME-01' },
    { kind: 'TRANSFER_START', timeMin: 120, transferId: 'T3', jobId: 'FRAME-01', fromStage: 'QC', toStage: 'PAINT', endMin: 125 },
    { kind: 'STAGE_START', timeMin: 125, equipmentId: 'PAINTING-1', stage: 'PAINT', jobId: 'FRAME-01', durationMin: 25 },
    { kind: 'STAGE_COMPLETE', timeMin: 150, equipmentId: 'PAINTING-1', stage: 'PAINT', jobId: 'FRAME-01' },
    { kind: 'JOB_COMPLETE', timeMin: 150, jobId: 'FRAME-01' },
    { kind: 'JOB_SCRAP', timeMin: 155, jobId: 'FRAME-02' },
  ];

  const ticks = Array.from({ length: 33 }, (_, i) => i * 5); // 0, 5, 10, ..., 160
  const runA = sampleDesMotionTimeline(events, ticks);
  const runB = sampleDesMotionTimeline(events, ticks);

  // Strict determinism across repeated evaluations
  assert.deepEqual(runA, runB);

  for (const frame of runA) {
    assert.equal(frame.wip.conserved, true, `WIP conservation failed at t=${frame.clockMin}`);
    assert.equal(frame.wip.materialBalanceConserved, true, `Material balance failed at t=${frame.clockMin}`);
    assert.equal(
      frame.wip.inTransit + frame.wip.queued + frame.wip.inProcess,
      frame.wip.activeWip,
    );
    // Active trolley count must match in-transit WIP count
    assert.equal(frame.trolleys.length, frame.wip.inTransit);
  }

  // Spot check t=22.5 (FRAME-01 in transit, FRAME-02 in PREPREG)
  const binding = createDesMotionBinding(events);
  const t22 = binding.evaluateAt(22.5);
  assert.equal(t22.wip.inTransit, 1);
  assert.equal(t22.wip.inProcess, 1);
  assert.equal(t22.wip.queued, 0);
  assert.equal(t22.wip.activeWip, 2);
  assert.equal(t22.trolleys.length, 1);
  assert.equal(t22.trolleys[0].jobId, 'FRAME-01');

  // Spot check t=45 (FRAME_LAYUP-1 is DOWN => zero motion)
  const t45 = binding.evaluateAt(45);
  assert.equal(t45.machines['FRAME_LAYUP-1'].state, 'DOWN');
  assert.equal(t45.machines['FRAME_LAYUP-1'].moving, false);
  assert.equal(t45.machines['FRAME_LAYUP-1'].velocity, 0);

  // Spot check t=160 (all jobs finished: 1 completed, 1 scrapped, 0 active WIP)
  const t160 = binding.evaluateAt(160);
  assert.equal(t160.wip.activeWip, 0);
  assert.equal(t160.wip.completed, 1);
  assert.equal(t160.wip.scrapped, 1);
  assert.equal(t160.trolleys.length, 0);
});

test('rejects out-of-order DES events and invalid clock inputs', () => {
  assert.throws(
    () =>
      createDesMotionBinding([
        { kind: 'JOB_RELEASE', timeMin: 10, jobId: 'J1' },
        { kind: 'JOB_RELEASE', timeMin: 5, jobId: 'J2' },
      ]),
    RangeError,
  );
  const binding = createDesMotionBinding([]);
  assert.throws(() => binding.evaluateAt(-1), RangeError);
  assert.throws(() => binding.evaluateAt(Number.NaN), RangeError);
});
