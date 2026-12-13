/**
 * Unit & integration tests for geometry-driven ply zone mapping & draping
 * screening against the real V28 EK75 frame / FK75 fork nodal stress field.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TORAY_TECHNICAL_DATASHEETS,
  REV1_PLY_MATERIALS,
  REV1_FRAME_AND_FORK_ZONES,
} from '../../../apps/web/factory-twin-laminate-test-data.mjs';
import { LaminateError } from '../laminate.mjs';
import { EVIDENCE_CLASS } from '../toray-rev1-reconciliation.mjs';
import {
  GEOMETRY_DRAPING_STATUS,
  REV1_ZONE_IDS,
  FRAME_ZONE_IDS,
  FORK_ZONE_IDS,
  validateStressField,
  validateZonePlyDefinitions,
  estimateComponentSurfaceCurvature,
  mapGeometryPlyZonesAndDraping,
} from '../geometry-ply-mapping.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../..');
const v28StressFieldPath = resolve(
  repoRoot,
  'digital-thread/reviews/r56-v28/V28_FRAME_FORK_NODAL_STRESS_FIELD.json',
);
const v28StressField = JSON.parse(readFileSync(v28StressFieldPath, 'utf8'));

function cloneJson(obj) {
  return JSON.parse(JSON.stringify(obj));
}

test('maps all 10 Rev-1 structural zones onto real V28 EK75 frame & FK75 fork with 100% node coverage and governance stamps', () => {
  const report = mapGeometryPlyZonesAndDraping({
    stressField: v28StressField,
    zones: REV1_FRAME_AND_FORK_ZONES,
    plyMaterials: REV1_PLY_MATERIALS,
    datasheets: TORAY_TECHNICAL_DATASHEETS,
  });

  // Governance & non-release stamps
  assert.equal(report.status, GEOMETRY_DRAPING_STATUS);
  assert.equal(report.status, 'GEOMETRY_DRAPING_SCREENING_NOT_MANUFACTURING_RELEASE');
  assert.equal(report.manufacturingAuthorized, false);
  assert.equal(report.evidenceClass, EVIDENCE_CLASS.CALCULATED_CLT_SCREENING);
  assert.equal(report.allowablesStatus, EVIDENCE_CLASS.UNVERIFIED_COUPON_ALLOWABLES_HOLD);
  assert.equal(report.bounds.manufacturingAuthorized, false);
  assert.equal(report.bounds.physicalReleaseAuthorized, false);
  assert.equal(report.bounds.productionWriteAuthorized, false);
  assert.equal(report.bounds.complianceCertified, false);
  assert.equal(report.bounds.productCertification, false);
  assert.equal(report.bounds.couponAllowablesVerified, false);

  // Complete node coverage across frame (1600) and fork (1600)
  assert.equal(report.sourceStressField.frame.completeCoverage, true);
  assert.equal(report.sourceStressField.fork.completeCoverage, true);
  assert.equal(report.sourceStressField.frame.totalSurfaceNodesMapped, v28StressField.frame.nodes.length);
  assert.equal(report.sourceStressField.fork.totalSurfaceNodesMapped, v28StressField.fork.nodes.length);
  assert.equal(report.summary.zonesMapped, 10);
  assert.equal(report.summary.frameZonesMapped, 7);
  assert.equal(report.summary.forkZonesMapped, 3);
  assert.equal(report.summary.totalNodesMapped, v28StressField.frame.nodes.length + v28StressField.fork.nodes.length);
  assert.equal(report.summary.allCltInvariantsPassed, true);

  // Every Rev-1 zone is populated with valid stress, curvature/draping, and CLT metrics
  assert.deepEqual(Object.keys(report.zones), [...REV1_ZONE_IDS]);
  for (const zoneId of REV1_ZONE_IDS) {
    const z = report.zones[zoneId];
    assert.ok(z.nodeCount > 0, `${zoneId} must have at least 1 mapped surface node`);
    assert.equal(z.invariants.allInvariantsPassed, true, `${zoneId} CLT invariants must pass`);
    assert.equal(z.gates.manufacturingAuthorized, false);
    assert.equal(z.gates.physicalReleaseAuthorized, false);
    assert.equal(z.gates.couponAllowablesVerified, false);

    // Stress ordering
    assert.ok(z.stressScreening.peakVonMisesMPa >= z.stressScreening.p95VonMisesMPa);
    assert.ok(z.stressScreening.p95VonMisesMPa >= z.stressScreening.p50VonMisesMPa);
    assert.ok(z.stressScreening.p50VonMisesMPa >= 0);

    // Draping shear indicator bounds
    assert.ok(z.drapingScreening.p50DrapingShearAngleDeg >= 0);
    assert.ok(z.drapingScreening.p95DrapingShearAngleDeg >= z.drapingScreening.p50DrapingShearAngleDeg);
    assert.ok(z.drapingScreening.peakDrapingShearAngleDeg >= z.drapingScreening.p95DrapingShearAngleDeg);
    assert.ok(z.drapingScreening.peakDrapingShearAngleDeg <= 85);
    assert.ok(
      ['LOW', 'MODERATE_DARTS_RECOMMENDED', 'HIGH_SHEAR_LOCK_RISK'].includes(z.drapingScreening.drapingRiskLevel),
    );

    if (z.stressScreening.peakVonMisesMPa > 0) {
      assert.equal(z.cltScreening.unloadedBoundaryRegion, false);
      assert.ok(Number.isFinite(z.cltScreening.peakScreeningReserveFactor) && z.cltScreening.peakScreeningReserveFactor > 0);
      assert.ok(z.cltScreening.p95ScreeningReserveFactor >= z.cltScreening.peakScreeningReserveFactor);
    } else {
      assert.equal(z.cltScreening.unloadedBoundaryRegion, true);
      assert.equal(z.cltScreening.peakScreeningReserveFactor, null);
    }
  }

  // Global peak hotspots are preserved in their anatomical zones:
  // Frame peak (7.423 MPa near rear NDS brake mount) -> CSL; Fork peak (40.526 MPa) -> FB
  assert.equal(report.zones.CSL.stressScreening.peakVonMisesMPa, v28StressField.frame.peak_von_mises_mpa);
  assert.equal(report.zones.FB.stressScreening.peakVonMisesMPa, v28StressField.fork.peak_von_mises_mpa);
  assert.equal(report.summary.lowestPeakScreeningReserveFactor.zoneId, 'FB');

  // Frame peak hotspot zone (CSL) has the lowest CLT screening RF among frame zones
  const minFrameZone = FRAME_ZONE_IDS.reduce((best, id) => (
    report.zones[id].cltScreening.peakScreeningReserveFactor < report.zones[best].cltScreening.peakScreeningReserveFactor
      ? id
      : best
  ), FRAME_ZONE_IDS[0]);
  assert.equal(minFrameZone, 'CSL');
});

test('detects spatial ply drop-off transitions and steep drop-off flags from real V28 zone adjacency', () => {
  const report = mapGeometryPlyZonesAndDraping({
    stressField: v28StressField,
    zones: REV1_FRAME_AND_FORK_ZONES,
    plyMaterials: REV1_PLY_MATERIALS,
    datasheets: TORAY_TECHNICAL_DATASHEETS,
  });

  const findTransition = (a, b) => {
    const [z1, z2] = a < b ? [a, b] : [b, a];
    return report.plyDropOffTransitions.find((t) => t.zoneA === z1 && t.zoneB === z2);
  };

  // BB (10 plies w/ woven) <-> CSL (6 plies): 4-ply drop-off -> steepDropOffRisk
  const bbCsl = findTransition('BB', 'CSL');
  assert.ok(bbCsl, 'Expected spatial adjacency between BB and CSL');
  assert.equal(bbCsl.plyCountDelta, 4);
  assert.equal(bbCsl.plyDropOffRequired, true);
  assert.equal(bbCsl.steepDropOffRisk, true);
  assert.equal(bbCsl.wovenTransition, true);
  assert.ok(bbCsl.minRampLengthMm > 15);

  // SS (5 plies UD-T700S) <-> ST (9 plies UD-T700S): 4-ply drop-off -> steepDropOffRisk
  const ssSt = findTransition('SS', 'ST');
  assert.ok(ssSt, 'Expected spatial adjacency between SS and ST');
  assert.equal(ssSt.plyCountDelta, 4);
  assert.equal(ssSt.plyDropOffRequired, true);
  assert.equal(ssSt.steepDropOffRisk, true);

  // DT (9 plies UD-T800S) <-> TT (9 plies UD-T800S): identical stack -> no drop-off required
  const dtTt = findTransition('DT', 'TT');
  assert.ok(dtTt, 'Expected spatial adjacency between DT and TT');
  assert.equal(dtTt.plyCountDelta, 0);
  assert.equal(dtTt.plyDropOffRequired, false);
  assert.equal(dtTt.minRampLengthMm, 0);

  // Fork transitions: FB (7) <-> FC (5) <-> FS (7)
  const fbFc = findTransition('FB', 'FC');
  const fcFs = findTransition('FC', 'FS');
  assert.ok(fbFc && fbFc.plyDropOffRequired && fbFc.plyCountDelta === 2);
  assert.ok(fcFs && fcFs.plyDropOffRequired && fcFs.plyCountDelta === 2);

  // Per-zone summary flags match transition edges
  assert.equal(report.zones.BB.plyDropOffFlags.hasSteepDropOffRisk, true);
  assert.equal(report.zones.TT.plyDropOffFlags.hasPlyDropOffTransition, false);
  assert.ok(FORK_ZONE_IDS.every((id) => report.zones[id].plyDropOffFlags.hasPlyDropOffTransition));
});

test('surface curvature & draping shear indicator distinguishes flat plane, developable cylinder, and doubly-curved sphere', () => {
  // 1. Flat plane grid (z = 0)
  const planeNodes = [];
  for (let i = -4; i <= 4; i += 1) {
    for (let j = -4; j <= 4; j += 1) {
      planeNodes.push([i * 5, j * 5, 0, 1]);
    }
  }
  const planeCurv = estimateComponentSurfaceCurvature(planeNodes, { kNeighbors: 8, gaugeLengthMm: 15 });
  const planeMaxShear = Math.max(...planeCurv.map((c) => c.drapingShearAngleDeg));
  assert.ok(planeMaxShear < 1e-6, `Flat plane should have ~0 draping shear, got ${planeMaxShear}`);

  // 2. Developable cylinder patch (R = 25 mm, K = 0, H = 1/(2R) = 0.02)
  const cylNodes = [];
  const R = 25;
  for (let iz = -4; iz <= 4; iz += 1) {
    for (let ia = -4; ia <= 4; ia += 1) {
      const a = ia * 0.2;
      cylNodes.push([R * Math.cos(a), R * Math.sin(a), iz * 5, 1]);
    }
  }
  const cylCurv = estimateComponentSurfaceCurvature(cylNodes, { kNeighbors: 8, gaugeLengthMm: 15 });
  const cylCenter = cylCurv[Math.floor(cylCurv.length / 2)];

  // 3. Doubly-curved sphere patch (R = 25 mm, K = 1/R^2 = 0.0016, H = 1/R = 0.04)
  const sphereNodes = [];
  for (let it = -4; it <= 4; it += 1) {
    for (let ip = -4; ip <= 4; ip += 1) {
      const theta = it * 0.2;
      const phi = ip * 0.2;
      sphereNodes.push([
        R * Math.cos(phi) * Math.cos(theta),
        R * Math.cos(phi) * Math.sin(theta),
        R * Math.sin(phi),
        1,
      ]);
    }
  }
  const sphereCurv = estimateComponentSurfaceCurvature(sphereNodes, { kNeighbors: 8, gaugeLengthMm: 15 });
  const sphereCenter = sphereCurv[Math.floor(sphereCurv.length / 2)];

  assert.ok(cylCenter.gaussianCurvatureMagPerMm2 < 1e-4, 'Cylinder Gaussian curvature should be near 0');
  assert.ok(sphereCenter.gaussianCurvatureMagPerMm2 > 0.001, 'Sphere Gaussian curvature should be ~1/R^2');
  assert.ok(
    sphereCenter.drapingShearAngleDeg > cylCenter.drapingShearAngleDeg,
    `Doubly-curved sphere (${sphereCenter.drapingShearAngleDeg} deg) must exceed cylinder (${cylCenter.drapingShearAngleDeg} deg)`,
  );
  assert.ok(cylCenter.drapingShearAngleDeg > planeMaxShear);
});

test('produces strictly deterministic output across repeated invocations', () => {
  const first = mapGeometryPlyZonesAndDraping({
    stressField: v28StressField,
    zones: REV1_FRAME_AND_FORK_ZONES,
    plyMaterials: REV1_PLY_MATERIALS,
    datasheets: TORAY_TECHNICAL_DATASHEETS,
  });
  const second = mapGeometryPlyZonesAndDraping({
    stressField: v28StressField,
    zones: REV1_FRAME_AND_FORK_ZONES,
    plyMaterials: REV1_PLY_MATERIALS,
    datasheets: TORAY_TECHNICAL_DATASHEETS,
  });
  assert.equal(JSON.stringify(first), JSON.stringify(second));
});

test('fails closed on missing, unverified, or malformed stress fields', () => {
  assert.throws(
    () => validateStressField(null),
    (e) => e instanceof LaminateError && e.code === 'MISSING_STRESS_FIELD',
  );

  const badSchema = cloneJson(v28StressField);
  badSchema.schema_version = 'unverified-draft/v0';
  assert.throws(
    () => validateStressField(badSchema),
    (e) => e instanceof LaminateError && e.code === 'UNVERIFIED_STRESS_FIELD',
  );

  const badBanner = cloneJson(v28StressField);
  badBanner.scope_banner = 'UNVERIFIED_PLACEHOLDER';
  assert.throws(
    () => validateStressField(badBanner),
    (e) => e instanceof LaminateError && e.code === 'UNVERIFIED_STRESS_FIELD',
  );

  const badPartStatus = cloneJson(v28StressField);
  badPartStatus.frame.status = 'DRAFT';
  assert.throws(
    () => validateStressField(badPartStatus),
    (e) => e instanceof LaminateError && e.code === 'UNVERIFIED_STRESS_FIELD',
  );

  const missingHash = cloneJson(v28StressField);
  missingHash.fork.frd_sha256 = '';
  assert.throws(
    () => validateStressField(missingHash),
    (e) => e instanceof LaminateError && e.code === 'UNVERIFIED_STRESS_FIELD_PROVENANCE',
  );

  const emptyNodes = cloneJson(v28StressField);
  emptyNodes.frame.nodes = [];
  assert.throws(
    () => validateStressField(emptyNodes),
    (e) => e instanceof LaminateError && e.code === 'INVALID_STRESS_FIELD_NODES',
  );

  const negativeStress = cloneJson(v28StressField);
  negativeStress.frame.nodes[0][3] = -0.5;
  assert.throws(
    () => validateStressField(negativeStress),
    (e) => e instanceof LaminateError && e.code === 'INVALID_STRESS_FIELD_NODES',
  );
});

test('fails closed on invalid Rev-1 zone definitions, ply materials, transverse overrides, or draping config', () => {
  const missingZone = cloneJson(REV1_FRAME_AND_FORK_ZONES);
  delete missingZone.BB;
  assert.throws(
    () => validateZonePlyDefinitions({
      zones: missingZone,
      plyMaterials: REV1_PLY_MATERIALS,
      datasheets: TORAY_TECHNICAL_DATASHEETS,
    }),
    (e) => e instanceof LaminateError && e.code === 'MISSING_REV1_ZONE',
  );

  const wrongComponent = cloneJson(REV1_FRAME_AND_FORK_ZONES);
  wrongComponent.DT.component = 'fork';
  assert.throws(
    () => validateZonePlyDefinitions({
      zones: wrongComponent,
      plyMaterials: REV1_PLY_MATERIALS,
      datasheets: TORAY_TECHNICAL_DATASHEETS,
    }),
    (e) => e instanceof LaminateError && e.code === 'INVALID_ZONE_COMPONENT',
  );

  const emptyAngles = cloneJson(REV1_FRAME_AND_FORK_ZONES);
  emptyAngles.TT.anglesDeg = [];
  assert.throws(
    () => validateZonePlyDefinitions({
      zones: emptyAngles,
      plyMaterials: REV1_PLY_MATERIALS,
      datasheets: TORAY_TECHNICAL_DATASHEETS,
    }),
    (e) => e instanceof LaminateError && e.code === 'INVALID_ZONE_LAYUP',
  );

  const badWovenIdx = cloneJson(REV1_FRAME_AND_FORK_ZONES);
  badWovenIdx.BB.wovenPlies = [99];
  assert.throws(
    () => validateZonePlyDefinitions({
      zones: badWovenIdx,
      plyMaterials: REV1_PLY_MATERIALS,
      datasheets: TORAY_TECHNICAL_DATASHEETS,
    }),
    (e) => e instanceof LaminateError && e.code === 'INVALID_WOVEN_PLIES',
  );

  const badThickness = cloneJson(REV1_PLY_MATERIALS);
  badThickness['UD-T800S'].thicknessMm = 0;
  assert.throws(
    () => validateZonePlyDefinitions({
      zones: REV1_FRAME_AND_FORK_ZONES,
      plyMaterials: badThickness,
      datasheets: TORAY_TECHNICAL_DATASHEETS,
    }),
    (e) => e instanceof LaminateError && e.code === 'INVALID_PLY_SPEC',
  );

  assert.throws(
    () => validateZonePlyDefinitions({
      zones: REV1_FRAME_AND_FORK_ZONES,
      plyMaterials: REV1_PLY_MATERIALS,
      datasheets: TORAY_TECHNICAL_DATASHEETS,
      screeningTransverseOverrides: { E2Pa: -1, G12Pa: 5e9, nu12: 0.3 },
    }),
    (e) => e instanceof LaminateError && e.code === 'INVALID_TRANSVERSE_OVERRIDES',
  );

  assert.throws(
    () => validateZonePlyDefinitions({
      zones: REV1_FRAME_AND_FORK_ZONES,
      plyMaterials: REV1_PLY_MATERIALS,
      datasheets: TORAY_TECHNICAL_DATASHEETS,
      drapingConfig: { warningShearDeg: 40, lockAngleDeg: 35 },
    }),
    (e) => e instanceof LaminateError && e.code === 'INVALID_DRAPING_CONFIG',
  );
});
