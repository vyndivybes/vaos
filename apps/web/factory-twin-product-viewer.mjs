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


// Synthetic reference mesh data, shared-canvas renderer; not released CAD. Section is an open cut, not a solver result.
export function buildReferenceProductGeometry({component='all',section=null,ply=null}={}){
 const J={rear:[-.44,.34,0],bb:[0,.28,0],seat:[-.18,.86,0],head:[.50,.94,0],headBottom:[.56,.76,0],front:[.64,.34,0],crown:[.59,.64,0]};
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>mul(a,1/Math.hypot(...a)),z=(a,v)=>[a[0],a[1],v];
 const out=[];
 const offset=Number.isFinite(section)?section:null;
 function surface(name,kind,triangles){
  const positions=[],indices=[];
  for(const tri of triangles){
   let p=tri;
   if(offset!==null){
    p=[];
    for(let i=0;i<3;i++){
     const a=tri[i],b=tri[(i+1)%3],inside=a[0]<=offset,next=b[0]<=offset;
     if(inside)p.push(a);
     if(inside!==next)p.push(add(a,mul(sub(b,a),(offset-a[0])/(b[0]-a[0]))));
    }
   }
   for(let i=1;i+1<p.length;i++){
    const n=positions.length/3;positions.push(...p[0],...p[i],...p[i+1]);indices.push(n,n+1,n+2);
   }
  }
  if(indices.length)out.push({name,kind,positions,indices});
 }
 function tube(name,kind,a,b,r){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0])),v=cross(axis,u);
  const ring=(p,i)=>add(p,add(mul(u,r*Math.cos(i*Math.PI/10)),mul(v,r*Math.sin(i*Math.PI/10))));
  const t=[];
  for(let i=0;i<20;i++){const p=ring(a,i),q=ring(a,i+1),r1=ring(b,i),s=ring(b,i+1);t.push([p,q,r1],[q,s,r1],[a,q,p],[b,r1,s]);}
  surface(name,kind,t);
 }
 if(component!=='fork'){
  tube('down-tube','frame',J.bb,J.headBottom,.021);tube('top-tube','frame',J.seat,J.head,.019);tube('seat-tube','frame',J.bb,J.seat,.020);tube('head-tube','frame',J.headBottom,J.head,.026);
  for(const s of [-1,1]){tube('seat-stay-'+s,'frame',z(J.seat,.02*s),z(J.rear,.045*s),.009);tube('chain-stay-'+s,'frame',z(J.bb,.025*s),z(J.rear,.045*s),.011);}
  if(Number.isInteger(ply)&&ply>=0&&ply<=3)for(let i=0;i<=ply;i++){tube('down-ply-'+i,'ply-'+i,J.bb,J.headBottom,.024+i*.0035);tube('top-ply-'+i,'ply-'+i,J.seat,J.head,.024+i*.0035);}
 }
 if(component!=='frame'){
  tube('steerer','fork',J.crown,J.head,.016);
  for(const s of [-1,1])tube('fork-blade-'+s,'fork',z(J.crown,.035*s),z(J.front,.05*s),.013);
 }
 if(component==='all'){
  for(const [name,c] of [['rear-wheel',J.rear],['front-wheel',J.front]]){
   const p=(i,j)=>{const a=i*Math.PI/24,b=j*Math.PI/6;return [c[0]+(.34+.012*Math.cos(b))*Math.cos(a),c[1]+(.34+.012*Math.cos(b))*Math.sin(a),.012*Math.sin(b)]};
   const t=[];for(let i=0;i<48;i++)for(let j=0;j<12;j++)t.push([p(i,j),p(i+1,j),p(i,j+1)],[p(i+1,j),p(i+1,j+1),p(i,j+1)]);
   surface(name,'wheel',t);
  }
 }
 return out;
}
