/**
 * Canonical 44 x 28 m facility plan (Execution Order 08, items C1-C3).
 *
 * This module converts the existing 17-department V5 room set
 * (COMMAND_FACILITIES, visual units) into ONE canonical metre plan:
 * a 44 m x 28 m hall, a 2 m main-aisle ring, department usable rects,
 * per-department maintenance envelopes, and dock doors. Placement
 * validation is dimensional and fail-closed.
 *
 * Honesty: this is proposed planning geometry (SCENARIO). It is not a
 * survey, not civil/MEP design, and not equipment certification.
 * No department is invented or dropped: ids come only from
 * COMMAND_FACILITIES. Machine footprints validated here are caller
 * supplied scenario values; productionWriteAuthorized stays false.
 */
import { COMMAND_FACILITIES } from './factory-command-v5-facilities.mjs';
import { MIN_EQUIPMENT_CLEARANCE_M, MIN_MAIN_AISLE_WIDTH_M } from './factory-twin-metric-cad.mjs';

const AUTHORITY = Object.freeze({
  physicalFactoryVerified: false,
  productionWriteAuthorized: false,
  actuationEnabled: false,
  surveyCertified: false,
});

export const CANONICAL_HALL_M = Object.freeze({
  lengthM: 44,
  widthM: 28,
  clearHeightM: 4.2, // matches METRIC_FACILITY_PLAN_V1 room clear height; planning assumption, not surveyed
});

const AISLE_M = MIN_MAIN_AISLE_WIDTH_M; // 2.0 m main aisle ring inside the walls
const GAP_M = 0.9; // inter-cell maintenance/circulation gap
const CELL_INSET_M = 0.45; // usable rect inset from cell (maintenance envelope remains)

const r4 = (n) => Number(n.toFixed(4));
const rect = (xMinM, xMaxM, zMinM, zMaxM) => Object.freeze({
  xMinM: r4(xMinM), xMaxM: r4(xMaxM), zMinM: r4(zMinM), zMaxM: r4(zMaxM),
  widthM: r4(xMaxM - xMinM), depthM: r4(zMaxM - zMinM),
  centerXM: r4((xMinM + xMaxM) / 2), centerZM: r4((zMinM + zMaxM) / 2),
});

/**
 * Derive canonical department rects from COMMAND_FACILITIES.
 * Row order: source z ascending mapped north-to-south (first source row at +z).
 * Column order: rank of source x centre among all distinct source x centres,
 * which preserves the spine gap (column of x=0) in rows without a spine room.
 */
export function projectCanonicalDepartments() {
  const inner = {
    xMin: -CANONICAL_HALL_M.lengthM / 2 + AISLE_M,
    xMax: CANONICAL_HALL_M.lengthM / 2 - AISLE_M,
    zMin: -CANONICAL_HALL_M.widthM / 2 + AISLE_M,
    zMax: CANONICAL_HALL_M.widthM / 2 - AISLE_M,
  };
  const xRanks = [...new Set(COMMAND_FACILITIES.map(r => r.x))].sort((a, b) => a - b);
  const zRows = [...new Set(COMMAND_FACILITIES.map(r => r.z))].sort((a, b) => a - b);
  const cols = xRanks.length;
  const rows = zRows.length;
  const cellW = (inner.xMax - inner.xMin - (cols - 1) * GAP_M) / cols;
  const cellD = (inner.zMax - inner.zMin - (rows - 1) * GAP_M) / rows;

  const departments = COMMAND_FACILITIES.map((room) => {
    const col = xRanks.indexOf(room.x);
    const rowFromNorth = zRows.indexOf(room.z); // 0 = smallest source z -> north (+z)
    const cellXMin = inner.xMin + col * (cellW + GAP_M);
    const cellZMax = inner.zMax - rowFromNorth * (cellD + GAP_M);
    const cellRect = rect(cellXMin, cellXMin + cellW, cellZMax - cellD, cellZMax);
    const usableRect = rect(
      cellRect.xMinM + CELL_INSET_M, cellRect.xMaxM - CELL_INSET_M,
      cellRect.zMinM + CELL_INSET_M, cellRect.zMaxM - CELL_INSET_M,
    );
    return Object.freeze({
      id: room.id,
      name: room.name,
      wing: room.wing,
      centerXM: usableRect.centerXM,
      centerZM: usableRect.centerZM,
      usableRect,
      maintenanceEnvelopeRect: cellRect,
      sourceVisual: Object.freeze({ x: room.x, z: room.z, w: room.w, d: room.d }),
    });
  });
  return Object.freeze(departments);
}

function buildPlan() {
  const departments = projectCanonicalDepartments();
  const hx = CANONICAL_HALL_M.lengthM / 2;
  const hz = CANONICAL_HALL_M.widthM / 2;
  const byId = new Map(departments.map(d => [d.id, d]));
  const docks = ['dispatch', 'receiving'].map((departmentId) => {
    const u = byId.get(departmentId).usableRect;
    return Object.freeze({
      departmentId,
      wall: 'south',
      doorRect: rect(u.xMinM, u.xMaxM, -hz, -hz + AISLE_M),
      note: 'Canonical planning assumption: goods-in/out doors on the south wall over the main aisle.',
    });
  });
  return Object.freeze({
    kind: 'CANONICAL_FACILITY_44X28_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    unit: 'metres',
    hall: Object.freeze({ ...CANONICAL_HALL_M }),
    innerPlateM: Object.freeze({ xMinM: -hx + AISLE_M, xMaxM: hx - AISLE_M, zMinM: -hz + AISLE_M, zMaxM: hz - AISLE_M }),
    mainAisle: Object.freeze({
      widthM: AISLE_M,
      ringRects: Object.freeze([
        rect(-hx, hx, hz - AISLE_M, hz),
        rect(-hx, hx, -hz, -hz + AISLE_M),
        rect(-hx, -hx + AISLE_M, -hz + AISLE_M, hz - AISLE_M),
        rect(hx - AISLE_M, hx, -hz + AISLE_M, hz - AISLE_M),
      ]),
    }),
    departments: Object.freeze(departments),
    docks: Object.freeze(docks),
    caveat: 'Proposed canonical planning geometry derived from COMMAND_FACILITIES; requires licensed survey, fire-egress and civil/MEP sign-off. Not OEM layout approval.',
  });
}

export const CANONICAL_FACILITY_PLAN = buildPlan();

const finite = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * Validate axis-aligned machine placements inside canonical departments.
 * Rules: known department; footprint inside department usable rect;
 * footprint grown by MIN_EQUIPMENT_CLEARANCE_M inside the maintenance
 * envelope; no footprint overlaps. Rotation is rejected (fail-closed).
 */
export function validateCanonicalPlacement(placements, plan = CANONICAL_FACILITY_PLAN) {
  const violations = [];
  const fail = (code, id, detail) => violations.push(Object.freeze({ code, id: id ?? null, detail }));
  if (!Array.isArray(placements)) {
    return Object.freeze({ ok: false, violations: Object.freeze([Object.freeze({ code: 'MISSING_FIELD', id: null, detail: 'placements must be an array' })]), checkedCount: 0, ...AUTHORITY });
  }
  const byId = new Map(plan.departments.map(d => [d.id, d]));
  const seen = new Set();
  const footprints = [];
  for (const p of placements) {
    const id = p && typeof p.id === 'string' && p.id ? p.id : null;
    if (!p || !id || !finite(p.xM) || !finite(p.zM) || !finite(p.widthM) || !finite(p.depthM) || typeof p.departmentId !== 'string') {
      fail('MISSING_FIELD', id, 'placement requires id, departmentId, finite xM/zM/widthM/depthM');
      continue;
    }
    if (seen.has(id)) fail('DUPLICATE_ID', id, 'duplicate placement id');
    seen.add(id);
    if (p.rotationDeg !== undefined && p.rotationDeg !== 0) {
      fail('ROTATION_UNSUPPORTED', id, 'only axis-aligned placements are validated; rotation rejected fail-closed');
      continue;
    }
    if (p.widthM <= 0 || p.depthM <= 0) {
      fail('NON_POSITIVE_DIMENSION', id, 'widthM and depthM must be positive');
      continue;
    }
    const dept = byId.get(p.departmentId);
    if (!dept) {
      fail('UNKNOWN_DEPARTMENT', id, `unknown department ${p.departmentId}`);
      continue;
    }
    const fp = {
      id,
      xMin: p.xM - p.widthM / 2, xMax: p.xM + p.widthM / 2,
      zMin: p.zM - p.depthM / 2, zMax: p.zM + p.depthM / 2,
    };
    footprints.push(fp);
    const u = dept.usableRect;
    if (fp.xMin < u.xMinM || fp.xMax > u.xMaxM || fp.zMin < u.zMinM || fp.zMax > u.zMaxM) {
      fail('OUTSIDE_DEPARTMENT', id, `footprint not inside usable rect of ${dept.id}`);
      continue;
    }
    const c = dept.maintenanceEnvelopeRect;
    const g = MIN_EQUIPMENT_CLEARANCE_M;
    if (fp.xMin - g < c.xMinM || fp.xMax + g > c.xMaxM || fp.zMin - g < c.zMinM || fp.zMax + g > c.zMaxM) {
      fail('CLEARANCE_BREACH', id, `0.9 m clearance envelope leaves maintenance envelope of ${dept.id}`);
    }
  }
  for (let i = 0; i < footprints.length; i++) for (let j = i + 1; j < footprints.length; j++) {
    const a = footprints[i], b = footprints[j];
    if (a.xMin < b.xMax && b.xMin < a.xMax && a.zMin < b.zMax && b.zMin < a.zMax) {
      fail('OVERLAP', b.id, `footprint overlaps ${a.id}`);
    }
  }
  return Object.freeze({
    ok: violations.length === 0,
    violations: Object.freeze(violations),
    checkedCount: placements.length,
    ...AUTHORITY,
  });
}
