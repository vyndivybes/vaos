import test from 'node:test';
import assert from 'node:assert/strict';
import { groupWorkbenchAssets } from '../factory-command-v5-ops-panel.mjs';
import { RegisterRay, Scene } from '../vendor/babylon-factory-9.38.1.mjs';
import {
  buildIntegratedFactorySnapshot,
  normalizeTelemetryState,
  OFACT_INDEPENDENT_BENCHMARK,
  V28_PRODUCT_ENGINEERING_LINKS,
} from './factory-twin-ops-view.mjs';

test('buildIntegratedFactorySnapshot maps all 41 canonical machines and 17 zones with honest simulated provenance', () => {
  const snap = buildIntegratedFactorySnapshot({
    requestedGrossStarts: 316,
    shiftLaborHeadcount: 16,
    simMinute: 600,
    selectedMachineId: 'AUTOCLAVE-1',
    trackedKitId: 'KIT-001',
  });
  assert.equal(snap.provenance.mode, 'SIMULATED_SCENARIO');
  assert.equal(snap.provenance.physicalFactoryVerified, false);
  assert.equal(snap.provenance.measuredPlantData, false);
  assert.equal(snap.provenance.productionAuthorized, false);
  assert.equal(snap.hall.lengthM, 44);
  assert.equal(snap.hall.widthM, 28);
  assert.equal(snap.zones.length, 17);
  assert.equal(snap.machines.length, 41);
  assert.ok(Array.isArray(snap.flowPaths) && snap.flowPaths.length >= 10);
  assert.ok(snap.flowPaths.every(p => Array.isArray(p.points) && p.points.length >= 2));
  assert.equal(snap.selectedMachine.id, 'AUTOCLAVE-1');
  assert.deepEqual(snap.selectedMachine.upstream, ['FRAME_MOULDING', 'FORK_MOULDING']);
  assert.deepEqual(snap.selectedMachine.downstream, ['DEMOULDING']);
  assert.ok(snap.selectedMachine.engineeringEvidence.length >= 2);
});

test('staffing comparison covers 14, 15, 16 operators at 316 starts and 330 ceiling with OFacT benchmark match', () => {
  const s16 = buildIntegratedFactorySnapshot({ requestedGrossStarts: 316, shiftLaborHeadcount: 16, simMinute: 1200 });
  const s15 = buildIntegratedFactorySnapshot({ requestedGrossStarts: 316, shiftLaborHeadcount: 15, simMinute: 1200 });
  const s14 = buildIntegratedFactorySnapshot({ requestedGrossStarts: 316, shiftLaborHeadcount: 14, simMinute: 1200 });
  const s330 = buildIntegratedFactorySnapshot({ requestedGrossStarts: 330, shiftLaborHeadcount: 16, simMinute: 1200 });

  assert.equal(s16.scenario.production.projectedSaleableFrames, 300);
  assert.equal(s16.ofactComparison.ofactSaleable, 300);
  assert.equal(s15.scenario.production.projectedSaleableFrames, 300);
  assert.equal(s14.scenario.production.projectedSaleableFrames, 281);
  assert.equal(s14.ofactComparison.ofactSaleable, 300);
  assert.equal(s330.scenario.production.projectedSaleableFrames, 313);
  assert.equal(s330.ofactComparison.ofactSaleable, 313);
  assert.equal(OFACT_INDEPENDENT_BENCHMARK.length, 4);
  assert.equal(s16.scenario.energy.measuredPlantData, false);
});

test('kit trace only places a kit when scheduled operations support its position', () => {
  const early = buildIntegratedFactorySnapshot({ simMinute: 100, trackedKitId: 'KIT-001' });
  assert.equal(early.kitTrace.status, 'NOT_RELEASED');
  assert.equal(early.kitTrace.position, null);

  const active = buildIntegratedFactorySnapshot({ simMinute: 481, trackedKitId: 'KIT-001' });
  assert.ok(active.kitTrace.position !== null);
  assert.match(active.kitTrace.status, /COLD_STORAGE|PLY_CUTTING|QUEUED/);

  const done = buildIntegratedFactorySnapshot({ simMinute: 32000, trackedKitId: 'KIT-001' });
  assert.equal(done.kitTrace.status, 'COMPLETED_IN_SCENARIO');
});

test('queues exclude unreleased kits and expose every kit in the selected release schedule', () => {
  const atRelease = buildIntegratedFactorySnapshot({ requestedGrossStarts: 316, simMinute: 480 });
  assert.equal(atRelease.scheduledKitIds.length, 316);
  const plyCutter = atRelease.machines.find(machine => machine.stage === 'PLY_CUTTING');
  assert.ok(plyCutter);
  assert.equal(plyCutter.stageQueueKits, 0);

  const expanded = buildIntegratedFactorySnapshot({ requestedGrossStarts: 330, simMinute: 480 });
  assert.equal(expanded.scheduledKitIds.length, 330);
  assert.equal(expanded.scheduledKitIds.at(-1), 'KIT-330');
});

const observedAtMs = Date.parse('2026-12-14T10:05:00Z');
const telemetryFeed = { enabledGateways: 2, recentEvents: 15, source: 'Fixture historian' };

test('telemetry stays offline by default and requires a gateway and recent events', () => {
  const offline = normalizeTelemetryState(null, observedAtMs);
  assert.equal(offline.connectionState, 'OFFLINE_SIMULATION');
  assert.equal(offline.enabledGateways, 0);
  assert.match(offline.label, /Offline/i);

  for (const counts of [{ enabledGateways: 0 }, { recentEvents: 0 }, { recentEvents: Infinity }]) {
    const state = normalizeTelemetryState({
      ...telemetryFeed, ...counts, lastTimestamp: '2026-12-14T10:05:00Z',
    }, observedAtMs);
    assert.equal(state.connectionState, 'OFFLINE_SIMULATION');
    assert.equal(state.freshness, 'No live plant feed');
  }
});

test('telemetry checks source timestamps against the injected clock and inclusive five-minute window', () => {
  const cases = [
    [undefined, 'Missing timestamp'],
    ['', 'Missing timestamp'],
    ['bad timestamp', 'Invalid timestamp'],
    ['2026-12-14T10:04:00', 'Invalid timestamp'],
    ['2026-02-30T10:04:00Z', 'Invalid timestamp'],
    ['2026-12-14T10:05:00.001Z', 'Future timestamp'],
    ['2026-12-14T09:59:59.999Z', 'Stale'],
    ['2026-12-14T10:00:00Z', 'Fresh'],
    ['2026-12-14T15:34:00+05:30', 'Fresh'],
    ['2026-12-14T10:05:00Z', 'Fresh'],
  ];
  for (const [lastTimestamp, freshness] of cases) {
    const state = normalizeTelemetryState({ ...telemetryFeed, lastTimestamp }, observedAtMs);
    assert.equal(state.freshness, freshness, String(lastTimestamp));
    assert.equal(state.connectionState, 'OFFLINE_SIMULATION', String(lastTimestamp));
    assert.match(state.label, /Unverified telemetry metadata/);
  }
  const invalidClock = normalizeTelemetryState({ ...telemetryFeed, lastTimestamp: '2026-12-14T10:05:00Z' }, NaN);
  assert.equal(invalidClock.freshness, 'Invalid observation clock');
  assert.equal(invalidClock.connectionState, 'OFFLINE_SIMULATION');

  const claimedLive = normalizeTelemetryState({
    ...telemetryFeed, source: 'Authenticated plant feed', authenticated: true, lastTimestamp: '2026-12-14T10:05:00Z',
  }, observedAtMs);
  assert.equal(claimedLive.freshness, 'Fresh');
  assert.equal(claimedLive.connectionState, 'OFFLINE_SIMULATION');
  assert.equal(claimedLive.source, 'Unverified gateway metadata');
});

test('telemetry freshness cannot alter the simulated snapshot or kit trace', () => {
  const options = { simMinute: 481, trackedKitId: 'KIT-001', observedAtMs };
  const offline = buildIntegratedFactorySnapshot(options);
  const telemetrySource = { ...telemetryFeed, lastTimestamp: '2026-12-14T10:04:00Z' };
  const fresh = buildIntegratedFactorySnapshot({ ...options, telemetrySource });
  const stale = buildIntegratedFactorySnapshot({ ...options, telemetrySource, observedAtMs: observedAtMs + 300_000 });

  assert.equal(offline.telemetry.connectionState, 'OFFLINE_SIMULATION');
  assert.equal(fresh.telemetry.freshness, 'Fresh');
  assert.equal(fresh.telemetry.connectionState, 'OFFLINE_SIMULATION');
  assert.equal(stale.telemetry.freshness, 'Stale');
  assert.equal(stale.telemetry.connectionState, 'OFFLINE_SIMULATION');
  assert.deepEqual(fresh, { ...offline, telemetry: fresh.telemetry });
  assert.deepEqual(stale, { ...offline, telemetry: stale.telemetry });
});

test('the pinned Babylon renderer registers ray picking without initializing WebXR', () => {
  const inactivePick = Scene.prototype.pick;
  RegisterRay();
  const activePick = Scene.prototype.pick;
  assert.notEqual(activePick, inactivePick);
  RegisterRay();
  assert.equal(Scene.prototype.pick, activePick);
});

test('the asset hierarchy retains canonical zones and searches asset, zone and process terms', () => {
  const { zones, machines } = buildIntegratedFactorySnapshot();
  const hierarchy = groupWorkbenchAssets(zones, machines);
  assert.deepEqual(hierarchy.flatMap(group => group.machines.map(machine => machine.id)).sort(),
    machines.map(machine => machine.id).sort());

  const autoclave = machines.find(machine => machine.id === 'AUTOCLAVE-1');
  const match = groupWorkbenchAssets(zones, machines, ` ${autoclave.zoneId.toLowerCase()}   AUTOCLAVE-1 `);
  assert.deepEqual(match, [{ id: autoclave.zoneId, machines: [autoclave] }]);
  const stageMatches = groupWorkbenchAssets(zones, machines, 'frame_moulding');
  assert.ok(stageMatches.some(group => group.machines.some(machine => machine.stage === 'FRAME_MOULDING')));
  assert.deepEqual(groupWorkbenchAssets(zones, machines, 'no-such-asset'), []);
});

test('V28 product engineering links distinguish solid-OML screening from hollow orthotropic shell FEA', () => {
  assert.equal(V28_PRODUCT_ENGINEERING_LINKS.solidScreeningFea.validationLevel, 'SCREENING_SOLVED_NOT_ISO4210_CERTIFIED');
  assert.equal(V28_PRODUCT_ENGINEERING_LINKS.hollowOrthotropicFea.validationLevel, 'HOLLOW_ORTHOTROPIC_SHELL_SOLVED_NOT_ISO4210_CERTIFIED');
  assert.notEqual(
    V28_PRODUCT_ENGINEERING_LINKS.solidScreeningFea.validationLevel,
    V28_PRODUCT_ENGINEERING_LINKS.hollowOrthotropicFea.validationLevel
  );
});
