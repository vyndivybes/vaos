// packages/calculix-solver/deck.mjs
// Composite shell deck generator for CalculiX.
// Uses S8R elements with *SHELL SECTION, COMPOSITE and per-angle *ORIENTATION.

const DECK_UNITS_NOTE =
  '** Units: mm, N, MPa.  Coordinates in mm. Modulus in MPa.';

function angleToOrientationLine(angleDeg, idx) {
  // Rectangular orientation: local x along global x, rotated by angle about z.
  const r = (angleDeg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return `*ORIENTATION, NAME=ORI_${idx}, SYSTEM=RECTANGULAR
${c.toFixed(8)}, ${s.toFixed(8)}, 0.0, ${(-s).toFixed(8)}, ${c.toFixed(8)}, 0.0`;
}

function fmt(n) {
  return Number(n).toFixed(6);
}

/**
 * @param {object} opts
 * @param {string} opts.jobId
 * @param {object} opts.loadCase
 * @param {Array<{angleDeg:number, material:string}>} opts.plies  ordered OML -> IML
 * @param {object<string, object>} opts.materials  materialName -> { E1, E2, nu12, G12, G13, G23, density? }
 * @param {{nx:number, ny:number, lengthMm:number, widthMm:number}} [opts.mesh]
 * @param {{x:number,y:number}} [opts.origin]
 */
export function buildDeck(opts) {
  const {
    jobId,
    loadCase,
    plies,
    materials,
    mesh = { nx: 8, ny: 2, lengthMm: 200, widthMm: 40 },
    origin = { x: 0, y: 0 }
  } = opts;

  if (!plies || plies.length === 0) throw new Error('plies required');
  if (!loadCase) throw new Error('loadCase required');
  if (!materials) throw new Error('materials required');

  // Validate materials referenced by plies exist
  for (const ply of plies) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(ply.material) || !Object.hasOwn(materials, ply.material)) {
      throw new Error(`Material missing: ${ply.material}`);
    }
    const m = materials[ply.material];
    if (!Number.isFinite(ply.angleDeg) || !(ply.thicknessMm > 0) || !Number.isFinite(ply.thicknessMm)) throw new Error('Invalid ply');
    for (const k of ['E1', 'E2', 'E3', 'nu12', 'nu13', 'nu23', 'G12', 'G13', 'G23']) {
      if (typeof m[k] !== 'number' || !Number.isFinite(m[k]) || (k.startsWith('nu') ? Math.abs(m[k]) >= 1 : m[k] <= 0)) {
        throw new Error(`Material ${ply.material} missing/NaN field: ${k}`);
      }
    }
  }

  const { nx, ny, lengthMm, widthMm } = mesh;
  if (![nx, ny].every(n => Number.isInteger(n) && n >= 1 && n <= 100) ||
      ![lengthMm, widthMm].every(n => Number.isFinite(n) && n >= 0.01) ||
      ![origin.x, origin.y].every(Number.isFinite)) throw new Error('Invalid coupon dimensions');
  const dx = lengthMm / nx;
  const dy = widthMm / ny;

  // Node grid: (nx+1) x (ny+1)
  const nodes = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = origin.x + i * dx;
      const y = origin.y + j * dy;
      const z = 0;
      nodes.push({ id: j * (nx + 1) + i + 1, x, y, z });
    }
  }

  // S8R elements: each quad = 8 nodes (4 corners + 4 mid-edge).
  // For a rectangular grid, mid-edge nodes are the grid edge midpoints.
  // We build a simple scheme: corners at (i,j),(i+1,j),(i+1,j+1),(i,j+1);
  // mid-edge nodes are new interior nodes at edge midpoints.
  // To keep the deck honest we insert mid-edge nodes as extra nodes.
  let nextNodeId = nodes.length + 1;
  const elements = [];
  const midsides = new Map();
  function midpoint(a, b, x, y) {
    const key = [a, b].sort((left, right) => left - right).join(':');
    if (!midsides.has(key)) {
      midsides.set(key, nextNodeId);
      nodes.push({ id: nextNodeId++, x, y, z: 0 });
    }
    return midsides.get(key);
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const n1 = j * (nx + 1) + i + 1;             // (i, j)
      const n2 = j * (nx + 1) + (i + 1) + 1;       // (i+1, j)
      const n3 = (j + 1) * (nx + 1) + (i + 1) + 1; // (i+1, j+1)
      const n4 = (j + 1) * (nx + 1) + i + 1;       // (i, j+1)

      const x1 = origin.x + i * dx;
      const y1 = origin.y + j * dy;
      const x2 = origin.x + (i + 1) * dx;
      const y2 = origin.y + (j + 1) * dy;

      const m12 = midpoint(n1, n2, (x1 + x2) / 2, y1);
      const m23 = midpoint(n2, n3, x2, (y1 + y2) / 2);
      const m34 = midpoint(n3, n4, (x1 + x2) / 2, y2);
      const m41 = midpoint(n4, n1, x1, (y1 + y2) / 2);

      elements.push({
        id: elements.length + 1,
        nodes: [n1, n2, n3, n4, m12, m23, m34, m41]
      });
    }
  }

  // Unique materials referenced
  const usedMaterials = [...new Set(plies.map((p) => p.material))];

  // Unique angles
  const uniqueAngles = [...new Set(plies.map((p) => p.angleDeg))];
  const angleIndex = new Map(uniqueAngles.map((a, idx) => [a, idx]));

  // Build deck
  const lines = [];
  lines.push('*HEADING');
  lines.push(`VAOS ${jobId} â€” ${loadCase.id}`);
  lines.push(DECK_UNITS_NOTE);

  lines.push('*NODE');
  for (const n of nodes) {
    lines.push(`${n.id}, ${fmt(n.x)}, ${fmt(n.y)}, ${fmt(n.z)}`);
  }

  lines.push('*ELEMENT, TYPE=S8R, ELSET=EALL');
  for (const el of elements) {
    lines.push(`${el.id}, ${el.nodes.join(', ')}`);
  }

  // Materials
  for (const matName of usedMaterials) {
    const m = materials[matName];
    lines.push(`*MATERIAL, NAME=${matName}`);
    lines.push('*ELASTIC, TYPE=ENGINEERING CONSTANTS');
    // E1, E2, E3, nu12, nu13, nu23, G12, G13
    const E3 = m.E3;
    const nu13 = m.nu13;
    const nu23 = m.nu23;
    lines.push(
      `${fmt(m.E1)}, ${fmt(m.E2)}, ${fmt(E3)}, ${fmt(m.nu12)}, ${fmt(nu13)}, ${fmt(nu23)}, ${fmt(m.G12)}, ${fmt(m.G13)}`
    );
    lines.push(`${fmt(m.G23)}`);

  }

  // Orientations
  uniqueAngles.forEach((angle, idx) => {
    lines.push(angleToOrientationLine(angle, idx));
  });

  // Shell section, composite
  lines.push('*SHELL SECTION, ELSET=EALL, COMPOSITE');
  for (const ply of plies) {
    const oriIdx = angleIndex.get(ply.angleDeg);
    const t = ply.thicknessMm;
    lines.push(`${fmt(t)}, , ${ply.material}, ORI_${oriIdx}`);
  }

  // Boundary conditions
  lines.push('*BOUNDARY');
  // Clamp the left coupon edge.
  for (const n of nodes) {
    if (Math.abs(n.x - origin.x) < 1e-6) {
      lines.push(`${n.id}, 1, 6, 0.0`);
    }
  }

  // Load
  lines.push('*STEP');
  lines.push('*STATIC');
  const rightEdge = nodes.filter(
    (n) => Math.abs(n.x - (origin.x + lengthMm)) < 1e-6
  );
  lines.push('*CLOAD');
  const perNode = loadCase.magnitude_N / rightEdge.length;
  for (const n of rightEdge) lines.push(`${n.id}, 1, ${fmt(perNode)}`);

  lines.push('*NODE FILE, OUTPUT=2D');
  lines.push('U', '*EL FILE, OUTPUT=2D', 'S');
  lines.push('*END STEP');

  return {
    inpText: lines.join('\n') + '\n',
    meta: {
      jobId,
      loadCaseId: loadCase.id,
      nodeCount: nodes.length,
      elementCount: elements.length,
      plyCount: plies.length,
      nodes: nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, z: n.z })),
      elements,
      elementSets: { EALL: elements.map((e) => e.id) }
    }
  };
}
