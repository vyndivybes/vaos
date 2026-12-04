import test from 'node:test';
import assert from 'node:assert/strict';
import { ENHANCED_DES_VERSION, FROZEN_ENGINE_SHA256, simulateEnhanced, reconcileEnhancedVsFrozen, operatorCalendarToEngine, NOMINAL_300_CORRECTED, QUALITY_STRESS_300_CORRECTED } from './factory-twin-des-enhanced.mjs';

test('ENHANCED_DES_V1 versioned; frozen engine preserved unmodified + not duplicated', () => {
  const r = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 12345 });
  assert.equal(r.version, 'ENHANCED_DES_V1'); assert.equal(ENHANCED_DES_VERSION, 'ENHANCED_DES_V1');
  assert.equal(r.frozenEngineSha256, FROZEN_ENGINE_SHA256); assert.equal(r.frozenEngineModified, false); assert.equal(r.frozenEngineDuplicated, false);
  assert.equal(r.status, 'SCENARIO'); assert.equal(r.productionWriteAuthorized, false); assert.equal(r.accepted, false); assert.equal(r.operationalAcceptanceGranted, false); assert.equal(r.calibratedToPlant, false);
  assert.equal(r.noCycleTimeReduction, true); assert.equal(r.conserved, true);
});

test('daily release events connected to actual execution (integer gross starts; no cycle-time change)', () => {
  const r = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1 }); assert.equal(r.dailyReleaseConnected, true); assert.equal(Number.isInteger(r.grossStarts), true); assert.ok(r.release.dailyRelease.length === 22);
  const q = simulateEnhanced(QUALITY_STRESS_300_CORRECTED, { baseSeed: 1 }); assert.equal(q.dailyReleaseConnected, true);
});

test('operator calendars connected to frozen availableAtMin + skills; cross-skilling; no unskilled', () => {
  const ops = [{ operatorId: 'A', skills: ['ASSEMBLY', 'PAINTING'], availableAtMin: 0, calendarShifts: [{ day: 0, startMin: 0, endMin: 540 }] }];
  const r = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1, operatorCalendars: ops }); assert.equal(r.operatorCalendarsConnected, true); assert.equal(r.crossSkilled, true);
  const conv = operatorCalendarToEngine(ops, 540, 22); assert.equal(conv[0].calendarConnected, true); assert.ok(conv[0].skills.includes('ASSEMBLY')); assert.equal(conv[0].availableAtMin, 0);
});

test('production BOM + kitting connected; no phantom output; not certified VYNDI BOM', () => {
  const r = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1 }); assert.equal(r.bomKittingConnected, true); assert.equal(r.kitting.kitted, true); assert.equal(r.bomCertified, false);
  const blocked = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1, requireKitting: true, availableComponents: { FRAME: 0 } }); assert.equal(blocked.kitting.kitted, false); assert.equal(blocked.completedSaleableBicycles, 0); assert.equal(blocked.conserved, true);
});

test('variant-compatible pairing connected-partial', () => { const r = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1, frameVariant: 'Road', forkVariant: 'Road' }); assert.equal(r.variantCompatiblePairing, true); const bad = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1, frameVariant: 'Gravel', forkVariant: 'Road' }); assert.equal(bad.variantCompatiblePairing, false); });

test('maintenance/breakdown + configurable quality sampling connected', () => {
  const a = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1, adverseMaintenance: true }); assert.equal(a.adverseMaintenance, true); assert.equal(a.calibratedMaintenanceModel, false); assert.equal(a.conserved, true);
  const s = simulateEnhanced(QUALITY_STRESS_300_CORRECTED, { baseSeed: 1, destructiveSampleEveryN: 25 }); assert.equal(s.destructiveSampleEveryN, 25); assert.ok(s.destructiveSamplesTaken >= 1); assert.equal(s.validatedQualitySampling, false); assert.equal(s.conserved, true);
});

test('finite WIP + transport honest: recorded scenario, NOT inside frozen engine', () => {
  const r = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1, wipCapacity: 4, transportTimeMin: 2, transportCapacityPerMin: 5 });
  assert.equal(r.wipCapacity, 4); assert.equal(r.finiteWipConnectedToEngine, false); assert.equal(r.finiteWipScenarioRecorded, true); assert.equal(r.transport.transportReservationRealized, false); assert.equal(r.transport.transportTimeMin, 2); assert.equal(r.conserved, true);
});

test('utility linked to actual simulated states; not quantified; no measured rates', () => { const r = simulateEnhanced(NOMINAL_300_CORRECTED, { baseSeed: 1 }); assert.ok(typeof r.utility.totalSimulatedBusyMinutes === 'number'); assert.equal(r.utility.quantified, false); });

test('controlled reconciliation enhanced vs frozen; frozen preserved; historical refs; not certified', () => {
  const rec = reconcileEnhancedVsFrozen(NOMINAL_300_CORRECTED, 12345); assert.equal(rec.frozenEngineModified, false); assert.equal(rec.frozenEngineSha256, FROZEN_ENGINE_SHA256); assert.equal(rec.frozenConserved, true); assert.equal(rec.enhancedConserved, true); assert.ok(rec.historicalRegressionReferences.length >= 4); assert.equal(rec.noCycleTimeReduction, true); assert.equal(rec.notCertified, true);
});
