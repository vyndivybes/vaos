/**
 * RC agreement check (Order 10 P3): the advance-line equipment layout
 * (INDUSTRIAL_LAYOUT placements) and the Order-08 canonical department
 * plan must agree on hall dimensions and zone identity. Layout zones
 * are COMMAND_FACILITIES department ids; every layout instance zone
 * must resolve to a canonical department. Placement coordinates are
 * the advance line's scene positions (metres); canonical departments
 * are envelope rects — subset agreement is asserted, not centre equality.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INDUSTRIAL_LAYOUT, INDUSTRIAL_HALL } from './factory-twin-industrial-layout.mjs';
import { CANONICAL_FACILITY_PLAN } from './factory-twin-facility-canonical-44x28.mjs';

test('hall dimensions agree: both lines are exactly 44 x 28 m', () => {
  assert.equal(INDUSTRIAL_HALL.length, 44);
  assert.equal(INDUSTRIAL_HALL.width, 28);
  assert.equal(CANONICAL_FACILITY_PLAN.hall.lengthM, 44);
  assert.equal(CANONICAL_FACILITY_PLAN.hall.widthM, 28);
});

test('every layout zoneId resolves to a canonical department', () => {
  const deptIds = new Set(CANONICAL_FACILITY_PLAN.departments.map(d => d.id));
  const zones = new Set(INDUSTRIAL_LAYOUT.map(i => i.zoneId));
  for (const z of zones) assert.ok(deptIds.has(z), `zone ${z} missing from canonical departments`);
});

test('every layout instance centre lies inside the hall envelope', () => {
  for (const i of INDUSTRIAL_LAYOUT) {
    assert.ok(Math.abs(i.x) <= 22, `${i.id} x=${i.x} outside hall`);
    assert.ok(Math.abs(i.z) <= 14, `${i.id} z=${i.z} outside hall`);
  }
});
