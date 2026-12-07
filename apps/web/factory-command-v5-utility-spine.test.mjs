import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spineForPhase, SPINE_ITEMS, SPINE_GROUPS, DESIGN_TARGET_PER_MONTH, SPINE_TRUTH } from './factory-command-v5-utility-spine.mjs';

test('utility spine covers every required subsystem and stays a labelled design concept', () => {
  assert.equal(DESIGN_TARGET_PER_MONTH, 300);
  assert.match(SPINE_TRUTH, /not commissioned/);
  const ids = new Set(SPINE_ITEMS.map(row => row.id));
  assert.equal(ids.size, SPINE_ITEMS.length);
  for (const needed of ['el-mcc', 'el-ups', 'el-dg', 'air-comp', 'air-dryer', 'air-tank', 'vac-skid', 'th-ahu', 'th-chiller', 'ex-dust', 'ex-ir', 'pr-press', 'pr-ndt', 'pr-jig', 'ct-plc', 'ct-daq'])
    assert.ok(ids.has(needed), needed);
  for (const [group] of SPINE_GROUPS) assert.ok(SPINE_ITEMS.some(row => row.group === group), group);
});

test('progressive phases only add equipment and never claim actual output', () => {
  const [p1, p2, p3] = [1, 2, 3].map(spineForPhase);
  assert.ok(p1.required < p2.required && p2.required < p3.required);
  assert.equal(p3.designUnitsPerMonth, 300);
  assert.equal(p1.modelled + p1.missingInTwin, p1.required);
  assert.equal(spineForPhase('bogus').phase, 1);
});

test('factory page mounts the spine without innerHTML', () => {
  const html = readFileSync(new URL('./factory-command-v5.html', import.meta.url), 'utf8');
  assert.match(html, /id="command-utility-spine"/);
  assert.match(html, /factory-command-v5-utility-spine\.mjs/);
  assert.doesNotMatch(readFileSync(new URL('./factory-command-v5-utility-spine.mjs', import.meta.url), 'utf8'), /innerHTML/);
});
