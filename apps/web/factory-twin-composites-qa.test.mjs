import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateToolingLifecycle, evaluateCmmAndNdtGate, verifyPlyBookSequence } from './factory-twin-composites-qa.mjs';

test('evaluateToolingLifecycle enforces cycle limit, release agent, and drift fail-closed', () => {
  const ok = evaluateToolingLifecycle({ toolId: 'MOULD-R56-M-01', totalCycles: 42, cyclesSinceReleaseAgent: 2, dimensionalDriftMm: 0.04, bladderLeakTestPassed: true });
  assert.equal(ok.status, 'READY');
  assert.equal(ok.remainingCycles, 208);
  assert.equal(ok.productionWriteAuthorized, false);

  const due = evaluateToolingLifecycle({ toolId: 'MOULD-R56-M-01', totalCycles: 250, cyclesSinceReleaseAgent: 5, dimensionalDriftMm: 0.2, bladderLeakTestPassed: false });
  assert.equal(due.status, 'HOLD');
  assert.deepEqual(due.reasons, ['MOULD_REFURBISHMENT_DUE', 'RELEASE_AGENT_REAPPLICATION_REQUIRED', 'DIMENSIONAL_DRIFT_EXCEEDED', 'BLADDER_LEAK_TEST_FAILED']);

  assert.equal(evaluateToolingLifecycle({ toolId: 'MOULD-R56-M-01', totalCycles: Number.NaN }).status, 'HOLD');
});

test('evaluateCmmAndNdtGate validates ISO-4210-6 tolerances and void fraction without certifying', () => {
  const pass = evaluateCmmAndNdtGate({ frameSerial: 'R56-2026-001', bbConcentricityMm: 0.05, headTubeCoaxialityMm: 0.07, dropoutSymmetryMm: 0.25, ultrasonicVoidPct: 0.9 });
  assert.equal(pass.status, 'PASS');
  assert.equal(pass.certified, false);
  assert.equal(pass.productionWriteAuthorized, false);

  const hold = evaluateCmmAndNdtGate({ frameSerial: 'R56-2026-002', bbConcentricityMm: 0.12, headTubeCoaxialityMm: 0.07, dropoutSymmetryMm: 0.25, ultrasonicVoidPct: 2.1 });
  assert.equal(hold.status, 'HOLD');
  assert.deepEqual(hold.findings, ['BB_CONCENTRICITY_OUT_OF_TOLERANCE', 'ULTRASONIC_VOID_FRACTION_EXCEEDED']);
});

test('verifyPlyBookSequence detects angle mismatch, missing debulk, and out-of-order plies', () => {
  const book = [
    { plyId: 'BB-01', angleDeg: 0, debulkRequired: false, fodSignoffRequired: false },
    { plyId: 'BB-02', angleDeg: 45, debulkRequired: true, fodSignoffRequired: true },
  ];
  const good = verifyPlyBookSequence(book, [
    { plyId: 'BB-01', angleDeg: 0 },
    { plyId: 'BB-02', angleDeg: 45, debulkCompleted: true, fodSignoff: true },
  ]);
  assert.equal(good.status, 'COMPLETE');
  assert.equal(good.verifiedCount, 2);

  const bad = verifyPlyBookSequence(book, [
    { plyId: 'BB-01', angleDeg: 90 },
    { plyId: 'BB-02', angleDeg: 45, debulkCompleted: false, fodSignoff: false },
  ]);
  assert.equal(bad.status, 'HOLD');
  assert.deepEqual(bad.issues, ['ANGLE_MISMATCH_BB-01', 'DEBULK_MISSING_BB-02', 'FOD_SIGNOFF_MISSING_BB-02']);
});
