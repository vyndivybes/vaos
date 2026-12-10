/**
 * Transport resource model (Order 08B P4). Wrapper-level planning model:
 * transfer legs between canonical departments, transporter fleet sizing.
 * Scenario assumptions are labelled; frozen DES engine is not modified.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CANONICAL_FACILITY_PLAN } from './factory-twin-facility-canonical-44x28.mjs';
import {
  STAGE_DEPARTMENT_MAP,
  transferLeg,
  buildTransportModel,
  validateTransportCapacity,
} from './factory-twin-transport.mjs';

const centre = (id) => CANONICAL_FACILITY_PLAN.departments.find(d => d.id === id);

test('every DES stage maps to a real canonical department', () => {
  for (const [stage, dept] of Object.entries(STAGE_DEPARTMENT_MAP)) {
    assert.ok(centre(dept), `${stage} -> ${dept} must exist`);
  }
  assert.ok(STAGE_DEPARTMENT_MAP.AUTOCLAVE === 'curing');
  assert.ok(STAGE_DEPARTMENT_MAP.PLY_CUTTING === 'prepreg-laser');
});

test('transfer legs use canonical centre distances, symmetric, zero self-leg', () => {
  const a = centre('prepreg-laser'), b = centre('curing');
  const expected = Math.hypot(b.centerXM - a.centerXM, b.centerZM - a.centerZM);
  const leg = transferLeg('prepreg-laser', 'curing', {});
  assert.ok(Math.abs(leg.distanceM - expected) < 1e-6, `${leg.distanceM} vs ${expected}`);
  const rev = transferLeg('curing', 'prepreg-laser', {});
  assert.equal(leg.distanceM, rev.distanceM);
  assert.equal(transferLeg('curing', 'curing', {}).distanceM, 0);
  assert.ok(leg.timeMin > 0);
  assert.equal(transferLeg('nope', 'curing', {}), null);
});

test('fleet sizing: required transporters from workload at 316 gross/month rate', () => {
  const model = buildTransportModel({ unitsPerDay: 16, grossStartsPerMonth: 316 });
  assert.equal(model.legs.length, 9); // 16 stages -> 9 distinct inter-department transfers
  assert.ok(model.totalTransferMinPerUnit > 0);
  // 316 gross / 22 days = 14.36 units/day; workload = per-unit transfer minutes x units/day
  assert.ok(Math.abs(model.transfersPerDay - 316 / 22) < 1e-9);
  assert.ok(model.requiredTransporters >= 1);
  const okCheck = validateTransportCapacity(model, model.requiredTransporters);
  assert.equal(okCheck.ok, true);
  const under = validateTransportCapacity(model, model.requiredTransporters - 1);
  if (model.requiredTransporters > 1) assert.equal(under.ok, false);
  assert.equal(model.status, 'SCENARIO');
  assert.equal(model.inEngineTransportReservation, false);
});

test('fail-closed: invalid fleet inputs rejected', () => {
  assert.throws(() => buildTransportModel({ unitsPerDay: 0 }));
  assert.throws(() => buildTransportModel({ transporterSpeedMps: 0 }));
  assert.equal(validateTransportCapacity(null, 2).ok, false);
});
