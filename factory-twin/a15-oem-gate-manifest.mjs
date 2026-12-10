export const A15_OEM_CATEGORIES = Object.freeze([
  { id: 'A15-01', category: 'Conveyor & Material Handling', vendor: 'Interroll', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-02', category: 'Autoclave Cure Vessel', vendor: 'ASCO EC1.5mx3m', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-03', category: 'Prepreg Ply Conveyor Cutter', vendor: 'Eastman Conveyor Cutter', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-04', category: 'Compression Moulding Press', vendor: 'Wabash Vantage/Genesis', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-05', category: 'PBR Environment & HDRI Library', vendor: 'Poly Haven', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-06', category: 'Industrial Surface PBR Materials', vendor: 'ambientCG', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-07', category: 'Standard Mechanical CAD Components', vendor: 'TraceParts', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-08', category: 'OEM Electro-Mechanical Parts', vendor: '3Dfindit', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-09', category: 'glTF 2.0 Reference Validation Assets', vendor: 'Khronos glTF-Sample-Assets', status: 'MISSING', license: null, sha256: null },
  { id: 'A15-10', category: 'Cleanroom Layup Tables', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
  { id: 'A15-11', category: 'CNC 5-Axis Trimming Cell', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
  { id: 'A15-12', category: 'Paint & Clearcoat Booth', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
  { id: 'A15-13', category: 'NDT Ultrasonic / CMM Inspection Rig', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
  { id: 'A15-14', category: 'Cold Storage Freezer (-18C Prepreg)', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
  { id: 'A15-15', category: 'Vacuum Bagging & Cure Manifold', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
  { id: 'A15-16', category: 'Frame Assembly & Alignment Jigs', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
  { id: 'A15-17', category: 'Safety Perimeter, HVAC & Dust Extraction', vendor: 'Internal Parametric Placeholder', status: 'PARTIAL', license: 'INTERNAL', sha256: null },
]);

export const DEFAULT_AUDIT_BUNDLE = Object.freeze({
  filename: 'vaos-correction-audit.zip',
  present: false,
  applied: false,
  sha256: null,
});

export const DEFAULT_GEOMETRY_SURVEY = Object.freeze({
  surveyCertified: false,
  bayReconciled44x28m: false,
  metricScaleMPerUnit: 1.5,
  declaredHeaderScaleMPerUnit: 1.5,
});

const SHA256_RE = /^[a-f0-9]{64}$/i;

export function evaluateA15Gate({
  categories = A15_OEM_CATEGORIES,
  auditBundle = DEFAULT_AUDIT_BUNDLE,
  geometrySurvey = DEFAULT_GEOMETRY_SURVEY,
} = {}) {
  const blockers = [];
  const missingCategories = [];
  let verifiedCount = 0;

  if (!Array.isArray(categories) || categories.length !== 17) {
    blockers.push(`EXPECTED_17_OEM_CATEGORIES_GOT_${Array.isArray(categories) ? categories.length : 0}`);
  }

  for (const item of categories || []) {
    const validSha = typeof item.sha256 === 'string' && SHA256_RE.test(item.sha256);
    const validLicense = typeof item.license === 'string' && item.license.trim().length > 0;
    if (item.status === 'VERIFIED' && validSha && validLicense) {
      verifiedCount += 1;
    } else {
      missingCategories.push(`${item.id}:${item.vendor} (${item.status})`);
    }
  }

  if (missingCategories.length > 0) {
    blockers.push(`OEM_LIBRARY_INCOMPLETE:${missingCategories.length}_OF_17_UNVERIFIED`);
  }

  if (!auditBundle?.present || !auditBundle?.applied || !SHA256_RE.test(auditBundle?.sha256 || '')) {
    blockers.push('CORRECTION_AUDIT_BUNDLE_MISSING_OR_UNAPPLIED:vaos-correction-audit.zip');
  }

  if (geometrySurvey?.surveyCertified !== true) {
    blockers.push('PHYSICAL_SURVEY_NOT_CERTIFIED');
  }

  if (geometrySurvey?.bayReconciled44x28m !== true) {
    blockers.push('BAY_GEOMETRY_44X28M_NOT_RECONCILED');
  }

  if (
    typeof geometrySurvey?.metricScaleMPerUnit !== 'number' ||
    typeof geometrySurvey?.declaredHeaderScaleMPerUnit !== 'number' ||
    Math.abs(geometrySurvey.metricScaleMPerUnit - geometrySurvey.declaredHeaderScaleMPerUnit) > 1e-6
  ) {
    blockers.push('METRIC_SCALE_HEADER_MISMATCH');
  }

  return {
    gate: 'A15',
    status: blockers.length === 0 ? 'READY_FOR_REVIEW' : 'HOLD',
    productionWriteAuthorized: false,
    actuationEnabled: false,
    verifiedCount,
    totalCount: 17,
    missingCategories,
    blockers,
  };
}
