/**
 * Product digital-twin viewer state (Order 08 Task D; Issue #777 P4 spec 2.1-2.5).
 *
 * Pure state model for the frame/fork viewer: solid / wireframe /
 * transparent / sectional modes, component and ply selection, CLT
 * delegation, and fail-closed solver-evidence gating.
 *
 * CLT itself is NOT reimplemented here. The deterministic engine lives
 * in PR #779 (packages/composite-laminate, analyzeLaminate) and is
 * injected by the caller. Without an injected engine this module
 * returns ENGINE_UNAVAILABLE. Material data is never invented:
 * every ply must supply E1, E2, G12, nu12, angleDeg and thickness.
 * Analytical results are labelled ANALYTICAL_CLT; they are not
 * physical validation and not certification.
 */

export const VIEW_MODES = Object.freeze(['solid', 'wireframe', 'transparent', 'sectional']);
const LOAD_KEYS = ['Nx', 'Ny', 'Nxy', 'Mx', 'My', 'Mxy'];
const finite = (v) => typeof v === 'number' && Number.isFinite(v);

/** Validate a ply schedule. Returns {ok, errors[], plyCount}. No defaults are invented. */
export function validatePlySchedule(schedule) {
  const errors = [];
  if (!schedule || typeof schedule !== 'object' || !Array.isArray(schedule.plies) || schedule.plies.length === 0) {
    return { ok: false, errors: ['schedule.plies must be a non-empty array'], plyCount: 0 };
  }
  schedule.plies.forEach((ply, i) => {
    const at = `plies[${i}]`;
    if (!ply || typeof ply !== 'object') { errors.push(`${at} must be an object`); return; }
    if (!finite(ply.angleDeg)) errors.push(`${at}.angleDeg must be a finite number`);
    const t = ply.thicknessMm !== undefined ? ply.thicknessMm : (ply.thickness !== undefined ? ply.thickness * 1000 : undefined);
    if (!finite(t) || t <= 0) errors.push(`${at}.thicknessMm must be a positive finite number`);
    const m = ply.material;
    if (!m || typeof m !== 'object') { errors.push(`${at}.material is required (E1, E2, G12, nu12)`); return; }
    for (const k of ['E1', 'E2', 'G12']) if (!finite(m[k]) || m[k] <= 0) errors.push(`${at}.material.${k} must be a positive finite number`);
    if (!finite(m.nu12)) errors.push(`${at}.material.nu12 is required and must be a finite number`);
  });
  return { ok: errors.length === 0, errors, plyCount: schedule.plies.length };
}

function toEnginePly(p) {
  return {
    angleDeg: p.angleDeg,
    thickness: p.thicknessMm !== undefined ? p.thicknessMm / 1000 : p.thickness,
    E1: p.material.E1, E2: p.material.E2, G12: p.material.G12, nu12: p.material.nu12,
  };
}

/**
 * Create viewer state. Options:
 *  components: [{id, ...}] selectable product components
 *  schedule:   validated ply schedule (optional; ply overlay locks without it)
 *  laminateEngine: injected CLT engine with analyzeLaminate(input) (PR #779)
 *  solverEvidence: verified solver receipt {solver, version, loadCaseId, timestampIso, units}
 *  evidenceState: REFERENCE | SYNTHETIC | APPROVED | MEASURED (default REFERENCE)
 */
export function createProductViewerState({ components = [], schedule = null, laminateEngine = null, solverEvidence = null, evidenceState = 'REFERENCE' } = {}) {
  const componentIds = new Set(components.map(c => c && c.id).filter(Boolean));
  const scheduleCheck = schedule ? validatePlySchedule(schedule) : { ok: false, errors: ['no schedule supplied'], plyCount: 0 };
  const state = {
    mode: 'solid',
    selectedComponentId: null,
    selectedPlyIndex: null,
    clipPlane: null,
  };

  return {
    getState() {
      return Object.freeze({
        ...state,
        clipPlane: state.clipPlane ? Object.freeze({ ...state.clipPlane }) : null,
        evidenceState,
        plyOverlay: scheduleCheck.ok ? 'AVAILABLE' : 'LOCKED_NO_VALID_SCHEDULE',
        solverStatus: solverEvidence ? 'AVAILABLE' : 'NO_APPROVED_SOLVER_DATA',
        certification: false,
        productionWriteAuthorized: false,
      });
    },
    setClipPlane(clip) {
      if (!clip || !['x', 'y', 'z'].includes(clip.axis) || !finite(clip.offsetM)) {
        return { ok: false, error: 'INVALID_CLIP_PLANE' };
      }
      state.clipPlane = { axis: clip.axis, offsetM: clip.offsetM };
      return { ok: true };
    },
    setMode(mode) {
      if (!VIEW_MODES.includes(mode)) return { ok: false, error: 'INVALID_MODE' };
      if (mode === 'sectional' && !state.clipPlane) return { ok: false, error: 'SECTIONAL_REQUIRES_CLIP_PLANE' };
      state.mode = mode;
      return { ok: true };
    },
    selectComponent(id) {
      if (!componentIds.has(id)) return { ok: false, error: 'UNKNOWN_COMPONENT' };
      state.selectedComponentId = id;
      state.selectedPlyIndex = null;
      return { ok: true };
    },
    selectPly(index) {
      if (!scheduleCheck.ok) return { ok: false, error: 'PLY_OVERLAY_LOCKED' };
      if (!Number.isInteger(index) || index < 0 || index >= schedule.plies.length) return { ok: false, error: 'PLY_INDEX_OUT_OF_RANGE' };
      state.selectedPlyIndex = index;
      return { ok: true };
    },
    computeLaminate(sched, loads) {
      const check = validatePlySchedule(sched);
      if (!check.ok) return { status: 'INVALID_SCHEDULE', errors: check.errors };
      if (!loads || typeof loads !== 'object' || !LOAD_KEYS.every(k => finite(loads[k]))) {
        return { status: 'INVALID_LOADS', detail: `loads must define finite ${LOAD_KEYS.join(', ')} (SI: N/m, N)` };
      }
      if (!laminateEngine || typeof laminateEngine.analyzeLaminate !== 'function') {
        return { status: 'ENGINE_UNAVAILABLE', detail: 'no CLT engine injected (PR #779 packages/composite-laminate); no result fabricated' };
      }
      try {
        const result = laminateEngine.analyzeLaminate({ plies: sched.plies.map(toEnginePly), loads });
        // PR #779 engine returns {A, B, D, ...} at top level; tolerate {abd:{A,B,D}} doubles.
        const abd = result.abd ?? (result.A ? { A: result.A, B: result.B, D: result.D } : null);
        return {
          status: 'OK',
          analysisKind: 'ANALYTICAL_CLT',
          abd,
          plyStresses: result.plyStresses ?? null,
          certification: false,
          physicalValidation: false,
        };
      } catch (e) {
        return { status: 'ENGINE_ERROR', message: String(e && e.message ? e.message : e) };
      }
    },
    stressView() {
      const e = solverEvidence;
      const valid = e && typeof e === 'object'
        && ['solver', 'version', 'loadCaseId', 'timestampIso', 'units'].every(k => typeof e[k] === 'string' && e[k].length > 0);
      if (!valid) return { status: 'NO_APPROVED_SOLVER_DATA' };
      return {
        status: 'OK',
        solver: e.solver, version: e.version, loadCaseId: e.loadCaseId,
        timestampIso: e.timestampIso, units: e.units,
        fabricationGuard: 'receipt supplied by caller; viewer generates no stress data',
      };
    },
  };
}
