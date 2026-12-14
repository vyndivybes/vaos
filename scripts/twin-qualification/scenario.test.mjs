import test from 'node:test';
import assert from 'node:assert/strict';
import {scenario} from './scenario.mjs';

test('scenario registry covers every scheduled machine exactly once with no plant authority', () => {
  const {assets, operations, production, energy} = scenario(316, 16);
  const counts = new Map();
  for (const op of operations) counts.set(op.machineId, (counts.get(op.machineId) ?? 0) + 1);
  for (const asset of assets) {
    assert.match(asset.thingId, /^vaos\.scenario:[A-Z0-9_-]+$/);
    assert.deepEqual(asset.attributes, {source: 'simulation', productionAuthorized: false});
    const id = asset.thingId.split(':')[1];
    assert.equal(asset.features.schedule.properties.operations, counts.get(id));
    assert.ok(counts.delete(id));
  }
  assert.equal(counts.size, 0);
  assert.equal(production.completedGrossStarts, 316);
  const sum = energy.processElectricalKwh + energy.compressedAirElectricalKwh +
    energy.hvacElectricalKwh + energy.dustExtractionElectricalKwh;
  assert.ok(Math.abs(sum - energy.totalElectricalKwh) < 0.005);
  assert.throws(() => scenario(350, 16), RangeError);
});
