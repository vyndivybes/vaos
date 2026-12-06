import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BMS_LAYER_GROUPS,
  SANKEY_FLOW_STRANDS,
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
