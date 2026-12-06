import test from 'node:test';
import assert from 'node:assert/strict';
import { FLEET_VIEWS, computeFleetLayout, normalizeFleetAgents } from './agent-fleet-viz.mjs';
import { animateNumber, prefersReducedMotion } from './lib/spatial-motion.mjs';

const SAMPLE_AGENTS = [
  { id: 'finance-controller', system: 'VAOS', status: 'OBSERVED', shortcoming: 'NONE', provenance: 'SIGNED_READ' },
  { id: 'procurement-buyer', system: 'VYNDI', status: 'HOLD', shortcoming: 'MISSING_SOURCE_RECEIPT', provenance: 'UNVERIFIED' },
  { id: 'qa-inspector', system: 'VAOS', status: 'HOLD', shortcoming: 'STALE_SNAPSHOT', provenance: 'UNVERIFIED' },
];

test('agent-fleet-viz exposes all 5 Fuselab/SKOR perspectives and computes valid coordinates', () => {
  assert.deepEqual(FLEET_VIEWS, ['cloud', 'graph', 'bipartite', 'rings', 'burst']);
  for (const view of FLEET_VIEWS) {
    const layout = computeFleetLayout(SAMPLE_AGENTS, view);
    assert.equal(layout.mode, view);
    assert.equal(layout.totalCount, 3);
    assert.equal(layout.heldCount, 2);
    assert.ok(layout.nodes.length >= 3);
    for (const n of layout.nodes) {
      assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
    }
  }
});

test('heldOnly filter isolates held agents and never marks them observed', () => {
  const layout = computeFleetLayout(SAMPLE_AGENTS, 'cloud', { heldOnly: true });
  assert.equal(layout.nodes.length, 2);
  assert.ok(layout.nodes.every((n) => n.isHeld === true && n.status === 'HOLD'));
  const normalized = normalizeFleetAgents([{ id: 'unknown-agent' }]);
  assert.equal(normalized[0].status, 'HOLD');
  assert.equal(normalized[0].isHeld, true);
});

test('spatial-motion animateNumber snaps immediately when reduced motion or no RAF', () => {
  const el = { textContent: '', dataset: {} };
  animateNumber(el, 42, { suffix: '%' });
  assert.equal(el.textContent, '42%');
  assert.equal(prefersReducedMotion({ matchMedia: () => ({ matches: true }) }), true);
});
