import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BMS_LAYER_GROUPS,
  SANKEY_FLOW_STRANDS,
  EQUIPMENT_CATALOG,
  AGV_FLEET_UNITS,
} from '../apps/web/lib/factory-twin-spatial-overlays.mjs';

test('BMS_LAYER_GROUPS exposes Layers and Utilities with valid Factory Twin modes', () => {
  assert.equal(BMS_LAYER_GROUPS.length, 2);
  const modes = BMS_LAYER_GROUPS.flatMap((g) => g.items.map((i) => i.mode));
  assert.deepEqual(modes, ['flow', 'xray', 'cutaway', 'bottleneck', 'quality', 'ehs']);
});

test('SANKEY_FLOW_STRANDS preserves SCENARIO and HOLD governance honesty', () => {
  assert.ok(SANKEY_FLOW_STRANDS.length >= 4);
  for (const strand of SANKEY_FLOW_STRANDS) {
    assert.ok(['SCENARIO', 'HOLD'].includes(strand.status), `Unexpected status: ${strand.status}`);
    assert.ok(strand.value > 0);
  }
  const held = SANKEY_FLOW_STRANDS.find((s) => s.status === 'HOLD');
  assert.ok(held, 'Expected at least one HOLD strand for NCR quarantine');
});

test('EQUIPMENT_CATALOG provides scenario-only What-If assets', () => {
  assert.ok(EQUIPMENT_CATALOG.length >= 3);
  for (const asset of EQUIPMENT_CATALOG) {
    assert.equal(asset.status, 'SCENARIO');
    assert.ok(asset.powerKw > 0);
  }
});

test('AGV_FLEET_UNITS includes path splines and exception-first HOLD alerting', () => {
  assert.ok(AGV_FLEET_UNITS.length >= 3);
  const heldUnit = AGV_FLEET_UNITS.find((u) => u.state === 'HOLD');
  assert.ok(heldUnit && heldUnit.alert, 'Expected at least one HOLD AGV with diagnostic alert code');
});
