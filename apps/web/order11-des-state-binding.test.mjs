/**
 * Order 11 P4 — DES machinery-state binding and determinism.
 *
 * Every modeled machine must be bound to the DES lifecycle
 * (Idle -> Running -> {Paused|Down|Idle(Completed)}) with completion counts
 * and modeled dwell time, and the enhanced scenario engines must be
 * deterministic for a fixed seed. Scenario only; not measured telemetry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import engine from './factory-twin-enhanced-des.mjs';
import { buildEnhancedScenarioParams } from './factory-twin-enhanced-scenario.mjs';
import { buildDesMotionFrames, summarizeMachineryStates, DES_MOTION_ASSETS, MACHINERY_LIFECYCLE_STATES } from './factory-command-v5-des-motion.mjs';
import { runManufacturingWorkflow } from './factory-command-v5-workflow.mjs';

const scenarios = ['NOMINAL_300_CONSTRAINED', 'QUALITY_STRESS_300_CONSTRAINED'];
const horizon = (scenario) => buildEnhancedScenarioParams(scenario).workingDays * 1440;

test('every modeled machine is bound to DES transitions with completions and dwell time', () => {
  for (const scenario of scenarios) {
    const params = buildEnhancedScenarioParams(scenario);
    const result = engine.runEventDrivenSimulation({ ...params, recordEvents: true });
    const frames = buildDesMotionFrames(result.eventLog, params.workingDays * 1440);
    const summary = summarizeMachineryStates(frames, result.eventLog);
    assert.deepEqual(summary.lifecycleStates, MACHINERY_LIFECYCLE_STATES);
    const ids = Object.keys(DES_MOTION_ASSETS);
    assert.deepEqual(Object.keys(summary.machines).sort(), ids.sort());
    const stageComplete = result.eventLog.filter((e) => e.kind === 'STAGE_COMPLETE');
    for (const id of ids) {
      const m = summary.machines[id];
      assert.ok(m.transitions > 0, `${scenario} ${id} has no DES transitions`);
      assert.ok(m.completions > 0, `${scenario} ${id} never completed a job`);
      assert.ok(m.statesSeen.includes('running'), `${scenario} ${id} never ran`);
      assert.ok(m.statesSeen.includes('idle'), `${scenario} ${id} never returned to idle`);
      const dwell = m.runningMinutes + m.pausedMinutes + m.downMinutes + m.idleMinutes;
      assert.ok(Math.abs(dwell - horizon(scenario)) < 1e-6, `${scenario} ${id} dwell does not cover the horizon`);
      assert.equal(m.completions, stageComplete.filter((e) => e.equipmentId === id).length);
    }
    assert.equal(summary.totalCompletions, stageComplete.length);
  }
});

test('machinery ledger renders paused, down, repaired and idle(completed) states', () => {
  const id = 'PLY_CUTTING-1';
  const events = [
    [1, 'STAGE_START'], [2, 'STAGE_PAUSE'], [3, 'MACHINE_FAILURE'],
    [4, 'REPAIR_COMPLETE'], [5, 'STAGE_RESUME'], [6, 'STAGE_COMPLETE'],
  ].map(([timeMin, kind]) => ({ timeMin, kind, equipmentId: id }));
  const frames = buildDesMotionFrames(events, 10);
  const summary = summarizeMachineryStates(frames, events);
  const m = summary.machines[id];
  assert.deepEqual(m.statesSeen, ['running', 'paused', 'down', 'idle']);
  assert.equal(m.completions, 1);
  assert.equal(m.transitions, 6);
  assert.equal(m.runningMinutes + m.pausedMinutes + m.downMinutes + m.idleMinutes, 10);
  assert.ok(m.runningMinutes > 0 && m.pausedMinutes > 0 && m.downMinutes > 0 && m.idleMinutes > 0);
});

test('fixed seed reproduces identical DES events, frames and machinery states', () => {
  for (const scenario of scenarios) {
    const a = runManufacturingWorkflow(scenario);
    const b = runManufacturingWorkflow(scenario);
    assert.equal(a.seed, b.seed);
    assert.equal(a.admitted, b.admitted);
    assert.equal(a.dispatch.saleable, b.dispatch.saleable);
    assert.deepEqual(a.motionFrames, b.motionFrames);
    assert.deepEqual(a.machineryStates, b.machineryStates);
  }
});

test('workflow exposes machinery completions reconciled with stage job counts', () => {
  for (const scenario of scenarios) {
    const e = runManufacturingWorkflow(scenario);
    assert.equal(typeof e.machineryStates, 'object');
    assert.equal(e.machineryStates.totalCompletions, e.stages.reduce((n, s) => n + s.jobs, 0));
  }
});
