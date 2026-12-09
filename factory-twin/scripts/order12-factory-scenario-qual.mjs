/**
 * Order 12 — factory scenario functional qualification.
 *
 * Exercises the real Factory Command V5 scenario stack (no mocks, no live OT):
 *   engineering/BOM + opening inventory (PLANNED)
 *     -> enhanced event-driven DES (SIMULATED, deterministic seed)
 *       -> V5 stage/workstation projection + machinery motion frames
 *         -> quality / genealogy / dispatch
 *           -> BI + layout / passport views
 *
 * Also asserts the three coexisting taxonomies stay distinct (17 spatial rooms,
 * 10 operational departments, 10 cutaway sections), that physical actuation is
 * always denied, and that the cure/carbon models are deterministic and bounded.
 *
 * Nominal and stress scenarios must both conserve material and remain labelled
 * SCENARIO_ONLY with physical factory verification false.
 */
import { COMMAND_FACILITIES, COMMAND_MATERIAL_FLOW, COMMAND_OPERATIONAL_PLAN, COMMAND_WINGS } from '../../apps/web/factory-command-v5-facilities.mjs';
import { FACTORY_COMMAND_V5_DEPARTMENTS } from '../../apps/web/factory-command-v5-model.mjs';
import { FACTORY_TWO_LINE_SECTIONS, getIsolatedSectionDashboard } from '../../apps/web/lib/factory-equipment-twin.mjs';
import { runManufacturingWorkflow } from '../../apps/web/factory-command-v5-workbench.mjs';
import { buildEnhancedScenarioParams } from '../../apps/web/factory-twin-enhanced-scenario.mjs';
import engine from '../../apps/web/factory-twin-enhanced-des.mjs';
import { simulateStochasticFactoryDes } from '../../apps/web/factory-twin-des-v3.mjs';
import {
  DES_MOTION_ASSETS, buildDesMotionFrames, summarizeMachineryStates,
  MACHINERY_LIFECYCLE_STATES, desAnimationDirective,
} from '../../apps/web/factory-command-v5-des-motion.mjs';
import {
  createLayoutStore, compareFactoryScenarios, createAdaptiveQualityGovernor,
  buildTraceabilityPassportView, issueEquipmentCommand,
} from '../../apps/web/lib/factory-twin-next.mjs';
import { simulateCfrpCureCycle, evaluatePrepregOutTime, DEFAULT_CURE_SEGMENTS } from '../../apps/web/factory-twin-cure-physics.mjs';
import { simulateCarbonFactory, compareCarbonScenarios } from '../../apps/web/factory-twin-carbon-sim-v2.mjs';

let failures = 0;
const check = (label, ok, extra = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${extra ? ' ' + extra : ''}`);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fine = (value) => typeof value === 'number' && Number.isFinite(value);

// ------------------------------------------------------- taxonomy separation
const roomIds = COMMAND_FACILITIES.map((r) => r.id);
const deptIds = FACTORY_COMMAND_V5_DEPARTMENTS.map((d) => d.id);
const sectionIds = FACTORY_TWO_LINE_SECTIONS.map((s) => s.id);
check('17 canonical spatial rooms are unique and fully bound', roomIds.length === 17
  && new Set(roomIds).size === 17
  && new Set(COMMAND_FACILITIES.map((r) => r.name)).size === 17);
check('the operational room plan mirrors the spatial taxonomy exactly',
  same([...roomIds].sort(), COMMAND_OPERATIONAL_PLAN.departments.map((d) => d.id).sort()));
check('10 operational departments resolve to real rooms and stay unverified demos',
  deptIds.length === 10 && new Set(deptIds).size === 10
  && FACTORY_COMMAND_V5_DEPARTMENTS.every((d) => roomIds.includes(d.zoneId)
    && d.demo === true && d.sourceStatus === 'UNVERIFIED'));
check('10 cutaway sections stay a distinct taxonomy with scenario dashboards',
  sectionIds.length === 10 && new Set(sectionIds).size === 10
  && sectionIds.every((id) => !roomIds.includes(id))
  && FACTORY_TWO_LINE_SECTIONS.every((s) => {
    const { section } = getIsolatedSectionDashboard(s.id);
    return section.id === s.id && section.equipment.length > 0 && section.status.endsWith('_SCENARIO');
  }));
check('the material route traverses canonical rooms exactly once, receiving -> dispatch',
  COMMAND_MATERIAL_FLOW.every((id) => roomIds.includes(id))
  && new Set(COMMAND_MATERIAL_FLOW).size === COMMAND_MATERIAL_FLOW.length
  && COMMAND_MATERIAL_FLOW[0] === 'receiving' && COMMAND_MATERIAL_FLOW.at(-1) === 'dispatch'
  && COMMAND_WINGS.length === 3);

// ------------------------------------------------------ scenario determinism
for (const scenario of ['NOMINAL_300_CONSTRAINED', 'QUALITY_STRESS_300_CONSTRAINED']) {
  const params = buildEnhancedScenarioParams(scenario);
  const workflow = runManufacturingWorkflow(scenario);
  const des = engine.runEventDrivenSimulation({ ...params, recordEvents: true });
  const again = runManufacturingWorkflow(scenario);
  const desAgain = engine.runEventDrivenSimulation({ ...params, recordEvents: true });

  check(`${scenario}: workflow and DES are deterministic under a fixed seed`,
    same(workflow, again) && same(des, desAgain));
  check(`${scenario}: labelled SCENARIO_ONLY and never physically verified`,
    workflow.status === 'SCENARIO_ONLY' && des.assumptions.provenance === 'SCENARIO'
    && workflow.dispatch.saleable === des.completedSaleableBicycles);
  check(`${scenario}: material and mould count is conserved`, des.conserved === true && workflow.conserved === true);
  check(`${scenario}: inventory only depletes within planned bounds`,
    Object.entries(des.remainingInventory).every(([kit, n]) => n >= 0 && n <= params.openingInventory[kit]));
  check(`${scenario}: dispatch reconciles to saleable + sampled + scrapped`,
    workflow.dispatch.completed === workflow.dispatch.saleable
      + workflow.dispatch.sampled + workflow.dispatch.scrapped
    && workflow.dispatch.saleable === des.completedSaleableBicycles
    && des.finishedGenealogy.length === des.completedSaleableBicycles);
  check(`${scenario}: every finished unit has complete genealogy`,
    des.finishedGenealogy.every((g) => Array.isArray(g.components) && g.components.length > 0
      && typeof g.serial === 'string' && g.serial.length > 0));

  const assets = Object.keys(DES_MOTION_ASSETS);
  const frameStages = new Set(workflow.motionFrames.flatMap((f) => Object.keys(f.states || {})));
  check(`${scenario}: motion frames cover every commissioned DES asset`,
    workflow.motionFrames.length > 0 && assets.every((id) => frameStages.has(id)),
    `assets=${assets.length} frames=${workflow.motionFrames.length}`);
  const machinery = workflow.machineryStates?.machines || {};
  const machineryValues = Object.values(machinery);
  check(`${scenario}: machinery lifecycle states stay within the frozen vocabulary`,
    machineryValues.length > 0
    && machineryValues.every((m) => Array.isArray(m.statesSeen) && m.statesSeen.length > 0
      && m.statesSeen.every((v) => MACHINERY_LIFECYCLE_STATES.includes(v))
      && Number.isFinite(m.transitions) && Number.isFinite(m.completions)));
  check(`${scenario}: animation directives never imply physical actuation`,
    assets.every((id) => {
      const directive = desAnimationDirective(id, workflow.motionFrames[0] || {}, { playing: true });
      return typeof directive === 'string' && !/ACTUAT|PHYSICAL/i.test(directive);
    }));

  const stochastic = simulateStochasticFactoryDes({ seed: 4242 });
  const stochasticAgain = simulateStochasticFactoryDes({ seed: 4242 });
  check(`${scenario}: stochastic DES is seed-deterministic, balanced and scenario-labelled`,
    same(stochastic, stochasticAgain) && stochastic.materialBalanceVerified === true
    && stochastic.status === 'SCENARIO' && stochastic.physicalFactoryVerified === false
    && stochastic.productionWriteAuthorized === false);
}

// ------------------------------------------------------ layout / BI views
const store = createLayoutStore({
  initialStations: [
    { id: 'A', name: 'A', x: -6, z: 0, width: 2, depth: 2 },
    { id: 'B', name: 'B', x: 6, z: 0, width: 2, depth: 2 },
  ],
});
check('layout store starts non-physical and collision/out-of-bounds safe',
  store.snapshot().physicalActuationEnabled === false
  && store.snapshot().surveyedGeometry === false
  && store.snapshot().stations.length === 2);
let collisionRejected = false;
try { store.moveStation('A', 6, 0); }
catch (error) { collisionRejected = /LAYOUT_COLLISION_DETECTED/.test(String(error.message)); }
check('overlapping station placement is rejected', collisionRejected);
let boundsRejected = false;
try { store.moveStation('A', 999, 0); } catch (error) { boundsRejected = /LAYOUT_OUT_OF_BOUNDS/.test(String(error.message)); }
check('out-of-bounds station placement is rejected', boundsRejected);
const moved = store.moveStation('A', 0, 3);
check('valid move is revision-tracked and reversible', moved.revision >= 2
  && moved.stations.find((s) => s.id === 'A').x === 0
  && store.undo().stations.find((s) => s.id === 'A').x === -6
  && store.redo().stations.find((s) => s.id === 'A').x === 0);

const comparison = compareFactoryScenarios(
  { throughputPerShift: 10, wipUnits: 12, utilizationPct: 70, curingWaitMinutes: 40, unitCostInr: 1000 },
  { throughputPerShift: 12, wipUnits: 9, utilizationPct: 74, curingWaitMinutes: 31, unitCostInr: 940 },
);
check('scenario comparison is SIMULATED, non-actuating and arithmetically exact',
  comparison.mode === 'SIMULATED' && comparison.physicalFactoryVerified === false
  && comparison.actionAuthorized === false
  && comparison.throughputDelta === 2 && comparison.wipDelta === -3
  && comparison.utilizationPctDelta === 4 && comparison.curingWaitMinutesDelta === -9
  && comparison.unitCostInrDelta === -60);

const governor = createAdaptiveQualityGovernor({ targetFps: 60, hardwareConcurrency: 8, devicePixelRatio: 2 });
const before = governor.current();
for (let i = 0; i < 8; i += 1) governor.recordFrameMs(40);
const after = governor.current();
check('quality governor degrades under frame-budget pressure',
  before.tier === 'ultra' && after.tier !== 'ultra', `${before.tier}->${after.tier}`);

const passport = buildTraceabilityPassportView({ lotId: 'PP-101', serialId: 'SIM-1', dataLayer: 'SIMULATED' });
check('passport for simulated material denies physical action',
  passport.liveVerified === false && passport.physicalActuationEnabled === false
  && passport.actionAuthorized === false && passport.status === 'LAYER_LABELED');
check('equipment command is hard-denied regardless of input',
  issueEquipmentCommand({ equipmentId: 'autoclave-1', action: 'START' }).status === 'DENIED'
  && issueEquipmentCommand().executed === false);

// --------------------------------------------------------- physics / carbon
const cureA = simulateCfrpCureCycle();
const cureB = simulateCfrpCureCycle();
check('cure simulation is deterministic, scenario-labelled and physically bounded',
  same(cureA, cureB) && cureA.status === 'SCENARIO'
  && cureA.physicalFactoryVerified === false && cureA.productionWriteAuthorized === false
  && cureA.cureProcessCertified === false && Array.isArray(cureA.trace) && cureA.trace.length > 0
  && DEFAULT_CURE_SEGMENTS.length === 6
  && DEFAULT_CURE_SEGMENTS.every((s) => s.durationMinutes > 0 && fine(s.startTempC) && fine(s.endTempC))
  && cureA.finalDegreeOfCure > 0 && cureA.finalDegreeOfCure <= 1
  && fine(cureA.peakPartTempC) && fine(cureA.finalTgC));
const fresh = evaluatePrepregOutTime({
  lotId: 'PP-101', freezerDaysRemaining: 21, exposures: [{ hours: 3, ambientTempC: 22 }],
});
check('prepreg out-time evaluates a scenario disposition with no actuation',
  fresh.status === 'SCENARIO' && fresh.physicalFactoryVerified === false
  && ['ELIGIBLE_IN_SCENARIO', 'EXPIRING_SOON_REVIEW', 'QUARANTINE_HOLD'].includes(fresh.disposition)
  && fine(fresh.remainingEquivalentHours));

const carbon = simulateCarbonFactory({});
const carbonAgain = simulateCarbonFactory({});
check('carbon scenario is deterministic, SIMULATED and non-actuating',
  same(carbon, carbonAgain) && carbon.productionWriteAuthorized === false
  && carbon.physicalFactoryVerified === false && carbon.status === 'SCENARIO'
  && fine(carbon.goodBicyclesPerShift) && fine(carbon.qaYieldPercent));
const carbonCompare = compareCarbonScenarios({}, { stations: 6 });
check('carbon what-if comparison stays scenario-labelled', carbonCompare.status === 'SCENARIO');

console.log(failures === 0 ? 'FACTORY_SCENARIO_FUNCTIONAL_PASS' : `FACTORY_SCENARIO_FUNCTIONAL_FAIL:${failures}`);
if (failures !== 0) process.exitCode = 1;
