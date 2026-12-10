/**
 * Canonical 44 x 28 m facility (Order 08, C1-C3). TDD contract:
 * exact hall envelope, all 17 existing departments preserved, main aisle >= 2 m,
 * dimensionally consistent placement validation, fail-closed on bad input.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMMAND_FACILITIES } from './factory-command-v5-facilities.mjs';
import {
  CANONICAL_HALL_M,
  CANONICAL_FACILITY_PLAN,
  validateCanonicalPlacement,
} from './factory-twin-facility-canonical-44x28.mjs';

test('hall is exactly canonical 44 x 28 m', () => {
  assert.equal(CANONICAL_HALL_M.lengthM, 44);
  assert.equal(CANONICAL_HALL_M.widthM, 28);
  assert.equal(CANONICAL_FACILITY_PLAN.hall.lengthM, 44);
  assert.equal(CANONICAL_FACILITY_PLAN.hall.widthM, 28);
  assert.equal(CANONICAL_FACILITY_PLAN.status, 'SCENARIO');
  assert.equal(CANONICAL_FACILITY_PLAN.physicalFactoryVerified, false);
});

test('all 17 existing departments are preserved, no invented or dropped departments', () => {
  const planIds = CANONICAL_FACILITY_PLAN.departments.map(d => d.id).sort();
  const sourceIds = COMMAND_FACILITIES.map(r => r.id).sort();
  assert.deepEqual(planIds, sourceIds);
  assert.equal(planIds.length, 17);
});

test('department usable rects sit inside hall, inside inner plate, and never overlap', () => {
  const ds = CANONICAL_FACILITY_PLAN.departments;
  for (const d of ds) {
    assert.ok(d.usableRect.xMinM >= -22 && d.usableRect.xMaxM <= 22, `${d.id} x in hall`);
    assert.ok(d.usableRect.zMinM >= -14 && d.usableRect.zMaxM <= 14, `${d.id} z in hall`);
    // inner plate excludes the 2 m main-aisle ring
    assert.ok(d.usableRect.xMinM >= -20 - 1e-9 && d.usableRect.xMaxM <= 20 + 1e-9, `${d.id} x in inner plate`);
    assert.ok(d.usableRect.zMinM >= -12 - 1e-9 && d.usableRect.zMaxM <= 12 + 1e-9, `${d.id} z in inner plate`);
    assert.ok(d.usableRect.widthM > 0 && d.usableRect.depthM > 0, `${d.id} positive size`);
  }
  for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
    const a = ds[i].usableRect, b = ds[j].usableRect;
    const overlap = a.xMinM < b.xMaxM && b.xMinM < a.xMaxM && a.zMinM < b.zMaxM && b.zMinM < a.zMaxM;
    assert.equal(overlap, false, `${ds[i].id} overlaps ${ds[j].id}`);
  }
});

test('main aisle ring width is at least 2 m and docks exist on dispatch/receiving', () => {
  assert.ok(CANONICAL_FACILITY_PLAN.mainAisle.widthM >= 2.0);
  const dockDepts = CANONICAL_FACILITY_PLAN.docks.map(d => d.departmentId).sort();
  assert.deepEqual(dockDepts, ['dispatch', 'receiving']);
});

function centreOf(id) {
  const d = CANONICAL_FACILITY_PLAN.departments.find(x => x.id === id);
  return { xM: d.centerXM, zM: d.centerZM, dept: d };
}

test('valid placements pass: centred machine with clearance inside two departments', () => {
  const a = centreOf('curing');
  const b = centreOf('production');
  const r = validateCanonicalPlacement([
    { id: 'AUTOCLAVE-01', departmentId: 'curing', xM: a.xM, zM: a.zM, widthM: 3, depthM: 3 },
    { id: 'ASSEMBLY-01', departmentId: 'production', xM: b.xM, zM: b.zM, widthM: 2, depthM: 2 },
  ]);
  assert.equal(r.ok, true, JSON.stringify(r.violations));
  assert.equal(r.physicalFactoryVerified, false);
});

test('fail-closed violations: outside department, overlap, clearance, rotation, unknown dept, bad fields', () => {
  const a = centreOf('curing');
  const cases = [
    [{ id: 'X1', departmentId: 'curing', xM: a.dept.usableRect.xMaxM + 5, zM: a.zM, widthM: 1, depthM: 1 }, 'OUTSIDE_DEPARTMENT'],
    [{ id: 'X2', departmentId: 'no-such-dept', xM: 0, zM: 0, widthM: 1, depthM: 1 }, 'UNKNOWN_DEPARTMENT'],
    [{ id: 'X3', departmentId: 'curing', xM: a.xM, zM: a.zM, widthM: 1, depthM: 1, rotationDeg: 15 }, 'ROTATION_UNSUPPORTED'],
    [{ id: 'X4', departmentId: 'curing', xM: a.xM, zM: a.zM, widthM: 0, depthM: 1 }, 'NON_POSITIVE_DIMENSION'],
    [{ departmentId: 'curing', xM: a.xM, zM: a.zM, widthM: 1, depthM: 1 }, 'MISSING_FIELD'],
    // footprint fits usable rect but 0.9 m clearance envelope breaches the department cell
    [{ id: 'X6', departmentId: 'curing', xM: a.dept.usableRect.xMaxM - 0.6, zM: a.zM, widthM: 1, depthM: 1 }, 'CLEARANCE_BREACH'],
  ];
  for (const [placement, code] of cases) {
    const r = validateCanonicalPlacement([placement]);
    assert.equal(r.ok, false, code);
    assert.ok(r.violations.some(v => v.code === code), `${code} in ${JSON.stringify(r.violations)}`);
  }
  const dup = validateCanonicalPlacement([
    { id: 'SAME', departmentId: 'curing', xM: a.xM, zM: a.zM, widthM: 1, depthM: 1 },
    { id: 'SAME', departmentId: 'curing', xM: a.xM, zM: a.zM, widthM: 1, depthM: 1 },
  ]);
  assert.equal(dup.ok, false);
  assert.ok(dup.violations.some(v => v.code === 'DUPLICATE_ID' || v.code === 'OVERLAP'));
  const overlap = validateCanonicalPlacement([
    { id: 'O1', departmentId: 'curing', xM: a.xM, zM: a.zM, widthM: 2, depthM: 2 },
    { id: 'O2', departmentId: 'curing', xM: a.xM + 0.5, zM: a.zM, widthM: 2, depthM: 2 },
  ]);
  assert.equal(overlap.ok, false);
  assert.ok(overlap.violations.some(v => v.code === 'OVERLAP'));
  assert.equal(validateCanonicalPlacement(null).ok, false);
  assert.equal(validateCanonicalPlacement([]).ok, true);
});
