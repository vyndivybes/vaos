import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DISPOSITION,
  DATUM_STATUS,
  classifyPairDisposition,
  evaluateDatumAlignment,
  computeSwapMassBomDelta,
  evaluateComponentMating,
} from '../component-mating.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const v28ReceiptPath = resolve(root, 'digital-thread/reviews/r56-v28/V28_ASSEMBLY_QUALIFICATION_RECEIPT.json');

function loadV28Receipt() {
  return JSON.parse(readFileSync(v28ReceiptPath, 'utf8'));
}

function makeCleanReceipt(overrides = {}) {
  return {
    worker_ok: true,
    productionAuthorized: false,
    component_count: 3,
    components: [
      {
        role: 'frame',
        sha256: 'a'.repeat(64),
        solids: 1,
        volume_mm3: 2400000,
        bbox_mm: [-420, -75, -30, 450, 75, 560],
      },
      {
        role: 'fork',
        sha256: 'b'.repeat(64),
        solids: 1,
        volume_mm3: 480000,
        bbox_mm: [360, -60, 60, 610, 60, 600],
      },
      {
        role: 'seatpost',
        sha256: 'c'.repeat(64),
        solids: 1,
        volume_mm3: 140000,
        bbox_mm: [-210, -12, 350, -90, 12, 690],
      },
    ],
    shape_valid: true,
    finite: true,
    solids: 3,
    volume_mm3: 3020000,
    roundtrip_valid: true,
    roundtrip_solids: 3,
    roundtrip_volume_mm3: 3020000,
    interference_screening: [
      { roles: ['frame', 'fork'], status: 'NO_POSITIVE_VOLUME_ABOVE_SCREENING_TOLERANCE', overlap_volume_mm3: 0 },
      { roles: ['frame', 'seatpost'], status: 'NO_POSITIVE_VOLUME_ABOVE_SCREENING_TOLERANCE', overlap_volume_mm3: 0.0004 },
      { roles: ['fork', 'seatpost'], status: 'BOUNDING_BOX_SEPARATED_OR_TOUCHING', overlap_volume_mm3: 0 },
    ],
    ...overrides,
  };
}

test('R56 V28 assembly receipt honestly surfaces real frame/fork and frame/seatpost overlaps as MATING_REVIEW_REQUIRED', () => {
  const receipt = loadV28Receipt();
  const result = evaluateComponentMating(receipt);

  assert.equal(result.status, 'DEVELOPMENT_CANDIDATE');
  assert.equal(result.assemblyDisposition, DISPOSITION.MATING_REVIEW_REQUIRED);
  assert.equal(result.productionAuthorized, false);
  assert.equal(result.clearanceCertified, false);
  assert.equal(result.clearanceAuthorized, false);

  assert.deepEqual(result.counts, {
    totalPairs: 3,
    passClearance: 1,
    matingReviewRequired: 2,
    blockedUnsolved: 0,
  });

  const byPair = new Map(result.pairDispositions.map((p) => [p.roles.join('/'), p]));

  const frameFork = byPair.get('frame/fork');
  assert.equal(frameFork.disposition, DISPOSITION.MATING_REVIEW_REQUIRED);
  assert.equal(frameFork.reviewRequired, true);
  assert.ok(frameFork.overlapVolumeMm3 > 4200);

  const frameSeatpost = byPair.get('frame/seatpost');
  assert.equal(frameSeatpost.disposition, DISPOSITION.MATING_REVIEW_REQUIRED);
  assert.equal(frameSeatpost.reviewRequired, true);
  assert.ok(frameSeatpost.overlapVolumeMm3 > 250);

  const forkSeatpost = byPair.get('fork/seatpost');
  assert.equal(forkSeatpost.disposition, DISPOSITION.PASS_CLEARANCE);
  assert.equal(forkSeatpost.reviewRequired, false);
  assert.equal(forkSeatpost.overlapVolumeMm3, 0);

  assert.deepEqual(result.reviewRequiredPairs, [
    ['frame', 'fork'],
    ['frame', 'seatpost'],
  ]);
  assert.deepEqual(result.blockedPairs, []);

  // Datum bounding-box envelopes on V28 align even though solid overlaps require mating review
  assert.equal(result.datumAlignment.allAligned, true);
  const headTubeCheck = result.datumAlignment.checks.find((c) => c.interface === 'head_tube_steerer_axis');
  const seatTubeCheck = result.datumAlignment.checks.find((c) => c.interface === 'seat_tube_seatpost_engagement');
  assert.equal(headTubeCheck.status, DATUM_STATUS.ALIGNED);
  assert.ok(headTubeCheck.metrics.overlapX_mm > 90);
  assert.ok(headTubeCheck.metrics.lateralCenterOffsetY_mm < 0.01);
  assert.equal(seatTubeCheck.status, DATUM_STATUS.ALIGNED);
  assert.ok(seatTubeCheck.metrics.engagementZ_mm > 210);
  assert.ok(seatTubeCheck.metrics.lateralCenterOffsetY_mm < 0.01);
});

test('clean clearance assembly returns PASS_CLEARANCE while keeping productionAuthorized and clearanceCertified strictly false', () => {
  const result = evaluateComponentMating(makeCleanReceipt());
  assert.equal(result.assemblyDisposition, DISPOSITION.PASS_CLEARANCE);
  assert.equal(result.counts.passClearance, 3);
  assert.equal(result.counts.matingReviewRequired, 0);
  assert.equal(result.counts.blockedUnsolved, 0);
  assert.equal(result.productionAuthorized, false);
  assert.equal(result.clearanceCertified, false);
  assert.equal(result.clearanceAuthorized, false);
});

test('UNSOLVED pairs, missing pairs, and tampered positive-volume clearance claims fail closed', () => {
  const unsolvedReceipt = makeCleanReceipt({
    interference_screening: [
      { roles: ['frame', 'fork'], status: 'UNSOLVED', overlap_volume_mm3: null },
      { roles: ['frame', 'seatpost'], status: 'OVERLAP_REVIEW', overlap_volume_mm3: 12.5 },
      { roles: ['fork', 'seatpost'], status: 'BOUNDING_BOX_SEPARATED_OR_TOUCHING', overlap_volume_mm3: 0 },
    ],
  });
  const unsolvedResult = evaluateComponentMating(unsolvedReceipt);
  assert.equal(unsolvedResult.assemblyDisposition, DISPOSITION.BLOCKED_UNSOLVED);
  assert.equal(unsolvedResult.counts.blockedUnsolved, 1);
  assert.deepEqual(unsolvedResult.blockedPairs, [['frame', 'fork']]);

  // Tampered clearance claim with overlap > 0.001 mm^3 must escalate to MATING_REVIEW_REQUIRED
  const tampered = classifyPairDisposition({
    roles: ['frame', 'fork'],
    status: 'NO_POSITIVE_VOLUME_ABOVE_SCREENING_TOLERANCE',
    overlap_volume_mm3: 0.5,
  });
  assert.equal(tampered.disposition, DISPOSITION.MATING_REVIEW_REQUIRED);

  // Missing pair from interference_screening must fail closed as BLOCKED_UNSOLVED
  const missingPairReceipt = makeCleanReceipt({
    interference_screening: [
      { roles: ['frame', 'fork'], status: 'NO_POSITIVE_VOLUME_ABOVE_SCREENING_TOLERANCE', overlap_volume_mm3: 0 },
    ],
  });
  const missingPairResult = evaluateComponentMating(missingPairReceipt);
  assert.equal(missingPairResult.assemblyDisposition, DISPOSITION.BLOCKED_UNSOLVED);
  assert.equal(missingPairResult.counts.blockedUnsolved, 2);

  // Invalid native receipt is rejected
  assert.throws(() => evaluateComponentMating({ worker_ok: false }), /ASSEMBLY_NATIVE_RECEIPT_INVALID/);
});

test('bounding-box datum checks catch lateral offset, separated head-tube, and shallow seatpost engagement', () => {
  const misaligned = makeCleanReceipt();
  // Shift fork laterally by +25 mm off centerline
  misaligned.components[1].bbox_mm = [360, -35, 60, 610, 85, 600];
  // Pull seatpost up so only 30 mm engages below frame Zmax (560)
  misaligned.components[2].bbox_mm = [-210, -12, 530, -90, 12, 870];

  const alignment = evaluateDatumAlignment(misaligned.components);
  assert.equal(alignment.allAligned, false);
  const headCheck = alignment.checks.find((c) => c.interface === 'head_tube_steerer_axis');
  const seatCheck = alignment.checks.find((c) => c.interface === 'seat_tube_seatpost_engagement');
  assert.equal(headCheck.status, DATUM_STATUS.DATUM_MISALIGNED);
  assert.equal(headCheck.metrics.lateralCenterOffsetY_mm, 25);
  assert.equal(seatCheck.status, DATUM_STATUS.DATUM_MISALIGNED);
  assert.equal(seatCheck.metrics.engagementZ_mm, 30);

  // Even with clean interference screening, datum misalignment blocks PASS_CLEARANCE
  const evaluated = evaluateComponentMating(misaligned);
  assert.equal(evaluated.assemblyDisposition, DISPOSITION.MATING_REVIEW_REQUIRED);
});

test('deterministic mass and BOM delta calculation for component swaps is order-independent', () => {
  const baselineA = [
    { role: 'frame', partNumber: 'V28-FRM-01', variant: 'R56-Carbon', mass_g: 980.5, unitCostUsd: 820 },
    { role: 'fork', partNumber: 'V28-FRK-01', variant: 'Aero-Std', mass_g: 410.0, unitCostUsd: 240 },
    { role: 'seatpost', partNumber: 'V28-STP-01', variant: 'D-Shape-350', mass_g: 195.2, unitCostUsd: 110 },
  ];
  const swapsA = [
    { role: 'fork', partNumber: 'V28-FRK-02', variant: 'Aero-SL', mass_g: 355.0, unitCostUsd: 310 },
    { role: 'stem', partNumber: 'V28-STM-100', variant: 'Integrated-100', mass_g: 125.0, unitCostUsd: 65 },
  ];

  const deltaA = computeSwapMassBomDelta({ baselineComponents: baselineA, swaps: swapsA });
  const deltaB = computeSwapMassBomDelta({
    baselineComponents: [...baselineA].reverse(),
    swaps: [...swapsA].reverse(),
  });

  assert.deepEqual(deltaA, deltaB);
  assert.equal(deltaA.baselineTotalMass_g, 1585.7);
  assert.equal(deltaA.candidateTotalMass_g, 1655.7);
  assert.equal(deltaA.netMassDelta_g, 70);
  assert.equal(deltaA.netMassDeltaPct, 4.414);
  assert.equal(deltaA.baselineTotalCostUsd, 1170);
  assert.equal(deltaA.candidateTotalCostUsd, 1305);
  assert.equal(deltaA.netCostDeltaUsd, 135);
  assert.deepEqual(deltaA.swappedRoles, ['fork']);
  assert.deepEqual(deltaA.addedRoles, ['stem']);
  assert.deepEqual(deltaA.removedRoles, []);
  assert.match(deltaA.bomFingerprint, /^[a-f0-9]{64}$/);

  // Integrated into evaluateComponentMating with V28 receipt
  const combined = evaluateComponentMating(loadV28Receipt(), {
    bom: { baselineComponents: baselineA, swaps: swapsA },
  });
  assert.equal(combined.bomDelta.netMassDelta_g, 70);
  assert.equal(combined.productionAuthorized, false);
  assert.equal(combined.clearanceCertified, false);

  // Invalid mass throws deterministically
  assert.throws(
    () =>
      computeSwapMassBomDelta({
        baselineComponents: [{ role: 'frame', mass_g: -10 }],
        swaps: [],
      }),
    /BOM_ENTRY_MASS_INVALID/,
  );
});
