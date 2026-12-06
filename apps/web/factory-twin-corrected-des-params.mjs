/** Scenario-only stage/equipment definitions (from package opt.cjs; NOT OEM-qualified; no cycle-time changes). */
export const SCENARIO_STAGE_DEFINITIONS = Object.freeze([
  ['COLD_STORAGE', 1, 2, 2, 0, false], ['PLY_CUTTING', 1, 2, 20, 0, false], ['KITTING', 1, 2, 10, 0, false],
  ['FRAME_LAYUP', 4, 1, 90, 10, false], ['FORK_LAYUP', 2, 1, 45, 5, false], ['FRAME_MOULDING', 2, 1, 42, 8, false], ['FORK_MOULDING', 1, 1, 22, 3, false], ['DEMOULDING', 2, 1, 6, 1, false], ['AUTOCLAVE', 1, 12, 150, 15, true], ['MACHINING', 1, 2, 20, 4, false], ['INSPECTION', 1, 2, 18, 2, false], ['SURFACE_PREP', 1, 2, 10, 0, false], ['PAINTING', 1, 8, 80, 16, false], ['DRYING', 1, 8, 60, 0, true], ['ASSEMBLY', 4, 1, 85, 5, false], ['DISPATCH', 1, 1, 15, 0, false],
].map((d) => Object.freeze(d)));

export const NOMINAL_300_CORRECTED = 'NOMINAL_300';
export const QUALITY_STRESS_300_CORRECTED = 'QUALITY_STRESS_300';

/** Build corrected-engine params for a scenario. Scenario-only; no cycle-time reduction; no paid; no OEM claim. */
export function buildCorrectedScenarioParams(scenario, seed = 12345) {
  const equipment = SCENARIO_STAGE_DEFINITIONS.flatMap(([stage, n, , , , continuous]) =>
    Array.from({ length: n }, (_, i) => ({ equipmentId: `${stage}-${i + 1}`, stage, requiredSkill: stage, continuousCycleException: continuous, mtbfHours: 500, mttrMinutes: 30, pmIntervalMinutes: 10000, pmDurationMinutes: 30 })));
  const stages = SCENARIO_STAGE_DEFINITIONS.map(([stage, , b, t, c]) => ({ stage, batchSize: b, maxBatchWaitMin: 60, baseDurationMin: t, setupDurationMin: c, scrapRate: stage === 'DISPATCH' ? 0.05 : 0, reworkRate: 0 }));
  const p = {
    seed, targetSaleable: 300, yieldRate: 0.95, workingDays: 22, shiftHours: 8, effectiveAvailability: 0.75, autoclaveRate: 0.3,
    failurePolicy: 'RESUME', explicitDowntime: false, equipment, stages,
    operators: equipment.map((e) => ({ operatorId: `OP-${e.equipmentId}`, skills: [e.stage], availableAtMin: 0 })),
    frameMouldCount: 4, forkMouldCount: 2, recordEvents: false, // scenario defaults (not measured)
  };
  if (scenario === NOMINAL_300_CORRECTED) { p.shiftHours = 9; p.grossStarts = 336; p.frameMouldCount = 5; p.forkMouldCount = 3; p.explicitDowntime = true; p.adverse = true; }
  else if (scenario === QUALITY_STRESS_300_CORRECTED) { p.shiftHours = 9.5; p.grossStarts = 350; p.frameMouldCount = 5; p.forkMouldCount = 3; p.explicitDowntime = true; p.adverse = true; p.destructiveSampleEveryN = 25; }
  // adverse reliability stress: MTBF x0.75, MTTR x1.25 (scenario; not measured)
  if (p.adverse) for (const e of p.equipment) { e.mtbfHours *= 0.75; e.mttrMinutes *= 1.25; }
  // scenario batch-wait tuning (not a stage cycle reduction)
  if (scenario === NOMINAL_300_CORRECTED || scenario === QUALITY_STRESS_300_CORRECTED) {
    for (const st of p.stages) { if (st.stage === 'AUTOCLAVE') st.maxBatchWaitMin = 45; if (st.stage === 'PAINTING' || st.stage === 'DRYING') st.maxBatchWaitMin = 30; }
  }
  if (p.destructiveSampleEveryN) p.stages.find((st) => st.stage === 'DISPATCH').destructiveSampleEveryN = p.destructiveSampleEveryN;
  delete p.adverse;
  return p;
}
