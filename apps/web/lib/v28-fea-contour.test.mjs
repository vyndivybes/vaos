import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  SCOPE_BANNER,
  computeVonMises,
  parseCalculixFrd,
  decimateNodalStressField,
  validateNodalStressField,
  vonMisesToRgba,
  buildStressLegend,
  mapNodalStressToMeshColors,
  applyContourToBabylonMesh
} from './v28-fea-contour.mjs';

const RECEIPT_URL = new URL('../../../digital-thread/reviews/r56-v28/V28_CALCULIX_SCREENING_FEA_RECEIPT.json', import.meta.url);
const FIELD_URL = new URL('../../../digital-thread/reviews/r56-v28/V28_FRAME_FORK_NODAL_STRESS_FIELD.json', import.meta.url);

test('computeVonMises matches analytical uniaxial, hydrostatic, and pure-shear stress states', () => {
  assert.ok(Math.abs(computeVonMises(100, 0, 0, 0, 0, 0) - 100) < 1e-9);
  assert.ok(Math.abs(computeVonMises(50, 50, 50, 0, 0, 0) - 0) < 1e-9);
  assert.ok(Math.abs(computeVonMises(0, 0, 0, 10, 0, 0) - Math.sqrt(300)) < 1e-9);
});

test('parseCalculixFrd extracts nodes, C3D4 surface nodes, Von Mises stress, and displacement deterministically', () => {
  const fmt = n => n.toExponential(5).toUpperCase().padStart(12, ' ');
  const frd = [
    '    1C',
    '    2C                             4                                     1',
    ` -1         1${fmt(0)}${fmt(0)}${fmt(0)}`,
    ` -1         2${fmt(10)}${fmt(0)}${fmt(0)}`,
    ` -1         3${fmt(0)}${fmt(10)}${fmt(0)}`,
    ` -1         4${fmt(0)}${fmt(0)}${fmt(10)}`,
    ' -3',
    '    3C                             1                                     1',
    ' -1         1    3    0    1',
    ' -2         1         2         3         4',
    ' -3',
    '  100CL  101 1.000000000           4                     0    1           1',
    ' -4  DISP        4    1',
    ` -1         1${fmt(0)}${fmt(0)}${fmt(0)}`,
    ` -1         2${fmt(0.3)}${fmt(0.4)}${fmt(0)}`,
    ` -1         3${fmt(0)}${fmt(0)}${fmt(0)}`,
    ` -1         4${fmt(0)}${fmt(0)}${fmt(0)}`,
    ' -3',
    '  100CL  101 1.000000000           4                     0    1           1',
    ' -4  STRESS      6    1',
    ` -1         1${fmt(10)}${fmt(0)}${fmt(0)}${fmt(0)}${fmt(0)}${fmt(0)}`,
    ` -1         2${fmt(25)}${fmt(0)}${fmt(0)}${fmt(0)}${fmt(0)}${fmt(0)}`,
    ` -1         3${fmt(5)}${fmt(5)}${fmt(5)}${fmt(0)}${fmt(0)}${fmt(0)}`,
    ` -1         4${fmt(0)}${fmt(0)}${fmt(0)}${fmt(10)}${fmt(0)}${fmt(0)}`,
    ' -3'
  ].join('\n');

  const parsed = parseCalculixFrd(frd);
  assert.equal(parsed.nodeCount, 4);
  assert.equal(parsed.elementCount, 1);
  assert.equal(parsed.surfaceNodeCount, 4);
  assert.ok(Math.abs(parsed.peakVonMisesMpa - 25) < 1e-6);
  assert.ok(Math.abs(parsed.maxDisplacementMm - 0.5) < 1e-6);
  assert.deepEqual(parsed.peakStressLocationMm, [10, 0, 0]);

  const dec1 = decimateNodalStressField(parsed, { targetCount: 16 });
  const dec2 = decimateNodalStressField(parsed, { targetCount: 16 });
  assert.deepEqual(dec1, dec2);
  assert.equal(dec1.length, 4);
});

test('validateNodalStressField fails closed on synthetic, coupon-only, non-CalculiX, and malformed fields', () => {
  const validSha = 'a'.repeat(64);
  const validBase = {
    component: 'v28_ek75_frame',
    solver: 'CalculiX',
    frd_sha256: validSha,
    status: SCOPE_BANNER,
    peak_von_mises_mpa: 12.5,
    nodes: [
      [0, 0, 0, 1.0],
      [10, 0, 0, 4.0],
      [0, 10, 0, 8.0],
      [0, 0, 10, 12.5]
    ]
  };
  assert.equal(validateNodalStressField(validBase).valid, true);

  const badCases = [
    null,
    {},
    { ...validBase, solver: 'SyntheticFEM' },
    { ...validBase, frd_sha256: 'not-a-sha256' },
    { ...validBase, frd_sha256: '' },
    { ...validBase, synthetic: true },
    { ...validBase, couponOnly: true },
    { ...validBase, source: 'synthetic' },
    { ...validBase, source: 'coupon' },
    { ...validBase, contourScope: 'COUPON_ONLY' },
    { ...validBase, status: 'HOLD' },
    { ...validBase, status: 'COUPON_PREVIEW' },
    { ...validBase, nodes: [[0, 0, 0, 1]] },
    { ...validBase, nodes: [[0, 0, 0, -0.5], [1, 0, 0, 1], [0, 1, 0, 2], [0, 0, 1, 3]] },
    { ...validBase, nodes: [[0, 0, NaN, 1], [1, 0, 0, 1], [0, 1, 0, 2], [0, 0, 1, 3]] },
    { ...validBase, peak_von_mises_mpa: 2.0 }
  ];

  for (const bad of badCases) {
    const res = validateNodalStressField(bad);
    assert.equal(res.valid, false, 'Expected rejection for: ' + JSON.stringify(bad));
    assert.match(res.holdMessage, /^HOLD — .*No product contour available\.$/);
  }

  // Provenance mismatch
  assert.equal(validateNodalStressField(validBase, { frd_sha256: 'b'.repeat(64) }).valid, false);
  assert.equal(validateNodalStressField(validBase, { component: 'v28_fk75_fork' }).valid, false);
});

test('committed V28_FRAME_FORK_NODAL_STRESS_FIELD.json matches CalculiX receipt provenance and <200 KB budget', () => {
  const rawField = fs.readFileSync(FIELD_URL, 'utf8');
  const byteSize = Buffer.byteLength(rawField, 'utf8');
  assert.ok(byteSize < 200_000, `Expected <200 KB JSON, got ${byteSize} bytes`);

  const receipt = JSON.parse(fs.readFileSync(RECEIPT_URL, 'utf8'));
  const artifact = JSON.parse(rawField);
  assert.equal(artifact.scope_banner, SCOPE_BANNER);

  for (const key of ['frame', 'fork']) {
    const rec = receipt[key];
    const field = artifact[key];
    assert.ok(field, `Missing ${key} field`);
    assert.equal(field.solver, 'CalculiX');
    assert.equal(field.frd_sha256, rec.frd_sha256);
    assert.equal(field.status, SCOPE_BANNER);
    assert.equal(field.total_mesh_nodes, rec.nodes);
    assert.equal(field.total_mesh_elements, rec.elements);
    assert.equal(field.peak_von_mises_mpa, rec.peak_von_mises_mpa);
    assert.equal(field.p99_von_mises_mpa, rec.p99_von_mises_mpa);
    assert.equal(field.p95_von_mises_mpa, rec.p95_von_mises_mpa);
    assert.equal(field.max_displacement_mm, rec.max_displacement_mm);
    assert.ok(field.nodes.length >= 1500 && field.nodes.length <= 2000, `Expected 1500-2000 nodes for ${key}, got ${field.nodes.length}`);

    const check = validateNodalStressField(field, { frd_sha256: rec.frd_sha256, component: rec.component });
    assert.equal(check.valid, true, check.reason ?? '');
    assert.equal(check.scopeBanner, SCOPE_BANNER);
    // Peak node must be preserved in decimated set
    assert.ok(Math.abs(check.normalized.maxVm - rec.peak_von_mises_mpa) < 0.01);
  }
});

test('mapNodalStressToMeshColors produces deterministic RGBA vertex colors, legend bands, and scope banner', () => {
  const artifact = JSON.parse(fs.readFileSync(FIELD_URL, 'utf8'));
  const frame = artifact.frame;

  // Query exact peak location + midpoint + two surface nodes
  const p0 = frame.nodes[0];
  const pPeak = frame.nodes.reduce((best, n) => (n[3] > best[3] ? n : best), frame.nodes[0]);
  const positions = new Float32Array([
    p0[0], p0[1], p0[2],
    pPeak[0], pPeak[1], pPeak[2],
    (p0[0] + pPeak[0]) * 0.5, (p0[1] + pPeak[1]) * 0.5, (p0[2] + pPeak[2]) * 0.5
  ]);

  const mappedIdw = mapNodalStressToMeshColors(positions, frame, { method: 'idw', k: 4 });
  assert.equal(mappedIdw.ok, true);
  assert.equal(mappedIdw.scopeBanner, SCOPE_BANNER);
  assert.equal(mappedIdw.colors.length, 12);
  assert.equal(mappedIdw.vertexStressMpa.length, 3);
  assert.ok(Math.abs(mappedIdw.vertexStressMpa[0] - p0[3]) < 1e-4);
  assert.ok(Math.abs(mappedIdw.vertexStressMpa[1] - pPeak[3]) < 1e-4);
  assert.ok(mappedIdw.colors.every(c => Number.isFinite(c) && c >= 0 && c <= 1));
  assert.equal(mappedIdw.legend.length, 5);
  assert.equal(mappedIdw.legend[0].minMpa, 0);
  assert.equal(mappedIdw.legend[4].maxMpa, frame.peak_von_mises_mpa);
  assert.equal(mappedIdw.provenance.frd_sha256, frame.frd_sha256);

  // Nearest-node mode
  const mappedNearest = mapNodalStressToMeshColors(positions, frame, { method: 'nearest' });
  assert.equal(mappedNearest.ok, true);
  assert.ok(Math.abs(mappedNearest.vertexStressMpa[1] - pPeak[3]) < 1e-4);

  // Low stress maps to cool blue/navy; peak stress maps to high crimson
  const lowRgba = vonMisesToRgba(0, 0, 10);
  const highRgba = vonMisesToRgba(10, 0, 10);
  assert.ok(lowRgba[2] > lowRgba[0]);
  assert.ok(highRgba[0] > highRgba[2]);

  const legend = buildStressLegend(0, 40.526, 5);
  assert.equal(legend.length, 5);
  assert.match(legend[4].label, /40\.53 MPa$/);
});

test('applyContourToBabylonMesh writes vertex colors for verified fields and never mutates mesh on invalid fields', () => {
  const artifact = JSON.parse(fs.readFileSync(FIELD_URL, 'utf8'));
  const fork = artifact.fork;
  const n0 = fork.nodes[0];
  const n1 = fork.nodes[10];
  const n2 = fork.nodes[20];
  const positions = new Float32Array([n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]]);

  const written = new Map();
  let albedo = [0.2, 0.3, 0.4];
  const mockMesh = {
    useVertexColors: false,
    material: { albedoColor: { set(r, g, b) { albedo = [r, g, b]; } } },
    getVerticesData(kind) { return kind === 'position' ? positions : written.get(kind) ?? null; },
    setVerticesData(kind, data) { written.set(kind, data); }
  };

  // Fail-closed on synthetic field: mesh stays untouched
  const rejected = applyContourToBabylonMesh(mockMesh, { ...fork, synthetic: true });
  assert.equal(rejected.ok, false);
  assert.equal(mockMesh.useVertexColors, false);
  assert.equal(written.has('color'), false);
  assert.deepEqual(albedo, [0.2, 0.3, 0.4]);

  // Succeeds on verified CalculiX fork field
  const applied = applyContourToBabylonMesh(mockMesh, fork);
  assert.equal(applied.ok, true);
  assert.equal(applied.scopeBanner, SCOPE_BANNER);
  assert.equal(mockMesh.useVertexColors, true);
  assert.equal(written.get('color').length, 12);
  assert.deepEqual(albedo, [1, 1, 1]);
});

test('V28 local viewer verifies both component fields across checkout line endings and refuses edits', async () => {
  const {readScreeningField} = await import('../v28-review.mjs');
  const file = new URL('../../../digital-thread/reviews/r56-v28/V28_FRAME_FORK_NODAL_STRESS_FIELD.json', import.meta.url);
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const input of [text, text.replace(/\n/g, '\r\n')]) {
    const field = await readScreeningField(input);
    assert.equal(field.frame.component, 'v28_ek75_frame');
    assert.match(field.fork.component, /fk75/);
  }
  await assert.rejects(readScreeningField(text.replace('CalculiX', 'unknown')), /hash mismatch/);
});
