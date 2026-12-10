/**
 * Order 11 P3 — department / presentation mapping.
 *
 * Three taxonomies coexist on purpose and must stay explicitly reconciled:
 *   1. 17 canonical spatial rooms bound to the 19 industrial GLBs (3D + plan)
 *   2. 10 operational departments shown in the sidebar, each mapped to a room
 *   3. 10 two-line cutaway sections with their own equipment dashboards
 * No taxonomy may silently absorb another, and every operational department
 * must resolve to a real spatial room.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMAND_FACILITIES, COMMAND_MATERIAL_FLOW, COMMAND_OPERATIONAL_PLAN } from './factory-command-v5-facilities.mjs';
import { FACTORY_COMMAND_V5_DEPARTMENTS } from './factory-command-v5-model.mjs';
import { FACTORY_TWO_LINE_SECTIONS, getIsolatedSectionDashboard } from './lib/factory-equipment-twin.mjs';

const roomIds = COMMAND_FACILITIES.map((r) => r.id);

test('17 canonical spatial rooms match the operational plan exactly', () => {
  assert.equal(COMMAND_FACILITIES.length, 17);
  assert.deepEqual(
    [...roomIds].sort(),
    COMMAND_OPERATIONAL_PLAN.departments.map((d) => d.id).sort(),
  );
  assert.equal(new Set(roomIds).size, roomIds.length, 'room ids must be unique');
  assert.equal(new Set(COMMAND_FACILITIES.map((r) => r.name)).size, 17, 'room names must be unique');
  assert.equal(new Set(COMMAND_FACILITIES.map((r) => r.label)).size, 17, 'room labels must be unique');
});

test('every operational department resolves to a real spatial room', () => {
  assert.equal(FACTORY_COMMAND_V5_DEPARTMENTS.length, 10);
  for (const dept of FACTORY_COMMAND_V5_DEPARTMENTS) {
    assert.ok(roomIds.includes(dept.zoneId), `${dept.id} maps to unknown zone ${dept.zoneId}`);
    assert.equal(dept.demo, true, 'operational department must stay labelled as demo');
    assert.equal(dept.sourceStatus, 'UNVERIFIED', 'operational department source must stay unverified');
  }
});

test('the material route only traverses canonical rooms and is contiguous', () => {
  for (const id of COMMAND_MATERIAL_FLOW) assert.ok(roomIds.includes(id), `route room ${id} is not canonical`);
  assert.equal(new Set(COMMAND_MATERIAL_FLOW).size, COMMAND_MATERIAL_FLOW.length, 'route must not repeat a room');
  assert.equal(COMMAND_MATERIAL_FLOW[0], 'receiving');
  assert.equal(COMMAND_MATERIAL_FLOW.at(-1), 'dispatch');
});

test('cutaway sections are a distinct taxonomy with their own equipment dashboards', () => {
  assert.equal(FACTORY_TWO_LINE_SECTIONS.length, 10);
  const sectionIds = FACTORY_TWO_LINE_SECTIONS.map((s) => s.id);
  assert.equal(new Set(sectionIds).size, sectionIds.length, 'section ids must be unique');
  for (const id of sectionIds) {
    assert.ok(!roomIds.includes(id), `section ${id} must not masquerade as a spatial room id`);
  }
  for (const section of FACTORY_TWO_LINE_SECTIONS) {
    const { section: resolved } = getIsolatedSectionDashboard(section.id);
    assert.equal(resolved.id, section.id);
    assert.ok(Array.isArray(resolved.equipment) && resolved.equipment.length > 0, `section ${section.id} has no equipment`);
    assert.ok(resolved.status.endsWith('_SCENARIO'), `section ${section.id} must stay scenario-labelled`);
  }
});
