// Carbon-bike composite QA gates: tooling lifecycle, CMM/NDT metrology, and ply-book verification.
// Scenario/engineering evaluation only; never authorizes physical production writes or ISO certification.

const DEFAULT_TOOL_LIMITS = Object.freeze({
  maxCyclesBeforeRefurb: 250,
  maxCyclesSinceReleaseAgent: 5,
  maxDimensionalDriftMm: 0.15,
});

const DEFAULT_METROLOGY_LIMITS = Object.freeze({
  bbConcentricityMm: 0.08,
  headTubeCoaxialityMm: 0.10,
  dropoutSymmetryMm: 0.50,
  ultrasonicVoidPct: 1.5,
});

function finiteNonNeg(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

export function evaluateToolingLifecycle(tool, limits = DEFAULT_TOOL_LIMITS) {
  const maxCycles = limits?.maxCyclesBeforeRefurb ?? DEFAULT_TOOL_LIMITS.maxCyclesBeforeRefurb;
  const maxRelease = limits?.maxCyclesSinceReleaseAgent ?? DEFAULT_TOOL_LIMITS.maxCyclesSinceReleaseAgent;
  const maxDrift = limits?.maxDimensionalDriftMm ?? DEFAULT_TOOL_LIMITS.maxDimensionalDriftMm;

  if (!tool || typeof tool !== 'object' || typeof tool.toolId !== 'string' || !tool.toolId.trim()
    || !Number.isInteger(tool.totalCycles) || tool.totalCycles < 0
    || !Number.isInteger(tool.cyclesSinceReleaseAgent) || tool.cyclesSinceReleaseAgent < 0
    || !finiteNonNeg(tool.dimensionalDriftMm)) {
    return {
      status: 'HOLD',
      toolId: tool?.toolId ?? null,
      reasons: ['TOOLING_TELEMETRY_INVALID'],
      remainingCycles: 0,
      productionWriteAuthorized: false,
    };
  }

  const reasons = [];
  if (tool.totalCycles >= maxCycles) reasons.push('MOULD_REFURBISHMENT_DUE');
  if (tool.cyclesSinceReleaseAgent >= maxRelease) reasons.push('RELEASE_AGENT_REAPPLICATION_REQUIRED');
  if (tool.dimensionalDriftMm > maxDrift) reasons.push('DIMENSIONAL_DRIFT_EXCEEDED');
  if (tool.bladderLeakTestPassed === false) reasons.push('BLADDER_LEAK_TEST_FAILED');

  return {
    status: reasons.length ? 'HOLD' : 'READY',
    toolId: tool.toolId,
    totalCycles: tool.totalCycles,
    remainingCycles: Math.max(0, maxCycles - tool.totalCycles),
    reasons,
    productionWriteAuthorized: false,
  };
}

export function evaluateCmmAndNdtGate(measurement, { standard = 'ISO-4210-6', limits = DEFAULT_METROLOGY_LIMITS } = {}) {
  const reqKeys = ['bbConcentricityMm', 'headTubeCoaxialityMm', 'dropoutSymmetryMm', 'ultrasonicVoidPct'];
  if (!measurement || typeof measurement !== 'object' || typeof measurement.frameSerial !== 'string' || !measurement.frameSerial.trim()
    || reqKeys.some(k => !finiteNonNeg(measurement[k]))) {
    return {
      status: 'HOLD',
      frameSerial: measurement?.frameSerial ?? null,
      standard,
      certified: false,
      findings: ['INCOMPLETE_OR_INVALID_METROLOGY'],
      productionWriteAuthorized: false,
    };
  }

  const findings = [];
  if (measurement.bbConcentricityMm > limits.bbConcentricityMm) findings.push('BB_CONCENTRICITY_OUT_OF_TOLERANCE');
  if (measurement.headTubeCoaxialityMm > limits.headTubeCoaxialityMm) findings.push('HEAD_TUBE_COAXIALITY_OUT_OF_TOLERANCE');
  if (measurement.dropoutSymmetryMm > limits.dropoutSymmetryMm) findings.push('DROPOUT_SYMMETRY_OUT_OF_TOLERANCE');
  if (measurement.ultrasonicVoidPct > limits.ultrasonicVoidPct) findings.push('ULTRASONIC_VOID_FRACTION_EXCEEDED');

  return {
    status: findings.length ? 'HOLD' : 'PASS',
    frameSerial: measurement.frameSerial,
    standard,
    certified: false,
    findings,
    productionWriteAuthorized: false,
  };
}

export function verifyPlyBookSequence(plyBook, recordedSteps) {
  if (!Array.isArray(plyBook) || plyBook.length === 0 || !Array.isArray(recordedSteps)) {
    return { status: 'HOLD', verifiedCount: 0, expectedCount: Array.isArray(plyBook) ? plyBook.length : 0, issues: ['PLY_BOOK_OR_STEPS_INVALID'], productionWriteAuthorized: false };
  }

  const issues = [];
  if (recordedSteps.length !== plyBook.length) {
    issues.push('STEP_COUNT_MISMATCH');
  }
  const count = Math.min(plyBook.length, recordedSteps.length);
  for (let i = 0; i < count; i++) {
    const exp = plyBook[i];
    const act = recordedSteps[i];
    if (!exp || !act || act.plyId !== exp.plyId) {
      issues.push(`PLY_SEQUENCE_MISMATCH_AT_${i}`);
      continue;
    }
    if (act.angleDeg !== exp.angleDeg) issues.push(`ANGLE_MISMATCH_${exp.plyId}`);
    if (exp.debulkRequired && act.debulkCompleted !== true) issues.push(`DEBULK_MISSING_${exp.plyId}`);
    if (exp.fodSignoffRequired && act.fodSignoff !== true) issues.push(`FOD_SIGNOFF_MISSING_${exp.plyId}`);
  }

  return {
    status: issues.length ? 'HOLD' : 'COMPLETE',
    verifiedCount: issues.length ? 0 : plyBook.length,
    expectedCount: plyBook.length,
    issues,
    productionWriteAuthorized: false,
  };
}
