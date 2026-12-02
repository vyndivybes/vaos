import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TWIN_DATA_LAYERS,
  createLayoutStore,
  compareFactoryScenarios,
  createAdaptiveQualityGovernor,
  buildTraceabilityPassportView,
  issueEquipmentCommand,
} from './lib/factory-twin-next.mjs';

test('createLayoutStore enforces bounds/collision detection, supports undo/redo, and round-trips JSON persistence', () => {
  const mem = new Map();
  const storage = { setItem: (k, v) => mem.set(k, v), getItem: (k) => mem.get(k) };
  const store = createLayoutStore({
    initialStations: [
      { id: 'layup', name: 'Layup', x: 0, z: 0, width: 4, depth: 4 },
      { id: 'cure', name: 'Autoclave', x: 10, z: 0, width: 4, depth: 4 },
    ],
    storage,
  });

  assert.throws(() => store.moveStation('cure', 1, 0), /LAYOUT_COLLISION_DETECTED/);
  assert.throws(() => store.moveStation('cure', 30, 0), /LAYOUT_OUT_OF_BOUNDS/);

  const moved = store.moveStation('cure', 12, 4);
  assert.equal(moved.stations.find((s) => s.id === 'cure').x, 12);
  assert.equal(moved.canUndo, true);
  assert.equal(moved.physicalActuationEnabled, false);

  const undone = store.undo();
  assert.equal(undone.stations.find((s) => s.id === 'cure').x, 10);
  const redone = store.redo();
  assert.equal(redone.stations.find((s) => s.id === 'cure').x, 12);

  const imported = store.importLayout(mem.get('vaos.factory.layout.v1'));
  assert.equal(imported.stations.find((s) => s.id === 'cure').z, 4);
});

test('scenario comparator, adaptive 60 FPS governor, 5 data layers, and physical actuation denial work deterministically', () => {
  assert.equal(TWIN_DATA_LAYERS.length, 5);
  const cmp = compareFactoryScenarios(
    { throughputPerShift: 400, wipUnits: 120, utilizationPct: 80, curingWaitMinutes: 20, unitCostInr: 45000 },
    { throughputPerShift: 450, wipUnits: 100, utilizationPct: 88, curingWaitMinutes: 10, unitCostInr: 42000 },
  );
  assert.equal(cmp.throughputDelta, 50);
  assert.equal(cmp.unitCostInrDelta, -3000);
  assert.equal(cmp.physicalFactoryVerified, false);

  const gov = createAdaptiveQualityGovernor({ targetFps: 60, hardwareConcurrency: 8, devicePixelRatio: 2 });
  assert.equal(gov.current().tier, 'ultra');
  for (let i = 0; i < 6; i++) gov.recordFrameMs(30); // > 24.1ms steps down
  assert.equal(gov.current().tier, 'balanced');

  const unverifiedLive = buildTraceabilityPassportView({ lotId: 'L1', serialId: 'S1', dataLayer: 'LIVE_OT', signedGatewayVerified: false });
  assert.equal(unverifiedLive.status, 'HOLD_UNVERIFIED_OT_GATEWAY');
  assert.equal(unverifiedLive.liveVerified, false);

  const cmd = issueEquipmentCommand();
  assert.equal(cmd.status, 'DENIED');
  assert.equal(cmd.executed, false);
});
