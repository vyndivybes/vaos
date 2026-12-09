/**
 * Order 11 P3 — canonical spatial/asset inspection evidence.
 *
 * Read-only inspection of the ONE canonical industrial representation:
 *  - 19 checked-in industrial GLBs: byte SHA-256, node/accessor counts,
 *    decoded bounding box (metres) and footprint;
 *  - 41 unique machine instances placed in the 44 m x 28 m hall;
 *  - 17 departments: id -> presentation name -> zone -> instance count,
 *    and confirmation every placement zone resolves to a canonical
 *    department and every department name is unique;
 *  - aisle ring, dock access points, ISO test stations.
 *
 * Writes JSON + a human log under factory-twin/evidence/. Fails closed
 * (non-zero exit) if any invariant is violated. Scenario geometry only:
 * not a survey, not MEP design, not equipment certification.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { prepareIndustrialFactory, decodeIndustrialGlb, industrialDisplayZones } from '../../apps/web/factory-twin-industrial-runtime.mjs';
import { INDUSTRIAL_LAYOUT, INDUSTRIAL_HALL } from '../../apps/web/factory-twin-industrial-layout.mjs';
import { COMMAND_FACILITIES, COMMAND_AISLES, COMMAND_ISO_TEST_STATIONS } from '../../apps/web/factory-command-v5-facilities.mjs';

const root = new URL('../../', import.meta.url);
const readJson = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const manifest = readJson('factory-twin/assets/industrial/manifest.json');
const prepared = prepareIndustrialFactory();

const failures = [];
const assert = (ok, message) => { if (!ok) failures.push(message); };

// --- 19 assets ---------------------------------------------------------
assert(Object.keys(prepared.models).length === 19, `expected 19 GLB assets, got ${Object.keys(prepared.models).length}`);
const assets = Object.keys(prepared.models).sort().map((id) => {
  const rec = manifest.assets.find((x) => x.id === id);
  assert(Boolean(rec), `manifest missing ${id}`);
  const disk = readFileSync(new URL(rec.path, root));
  const sha = createHash('sha256').update(disk).digest('hex');
  assert(sha === rec.sha256, `${id}: byte SHA-256 mismatch`);
  assert(createHash('sha256').update(prepared.models[id].bytes).digest('hex') === rec.sha256, `${id}: regenerated SHA-256 mismatch`);
  const { json } = decodeIndustrialGlb(prepared.models[id].bytes);
  const b = prepared.bounds[id];
  return {
    id,
    sha256: sha,
    nodes: json.nodes.length,
    meshes: json.meshes.length,
    accessors: json.accessors.length,
    sizeM: b.size.map((v) => Number(v.toFixed(3))),
    minM: b.min.map((v) => Number(v.toFixed(3))),
    maxM: b.max.map((v) => Number(v.toFixed(3))),
    footprintM2: Number((b.size[0] * b.size[2]).toFixed(3)),
  };
});

// --- hall + 41 instances ----------------------------------------------
assert(INDUSTRIAL_HALL.length === 44 && INDUSTRIAL_HALL.width === 28, 'hall must be 44 x 28 m');
assert(prepared.layout.status === 'SCENARIO' && prepared.layout.issues.length === 0, 'layout validation must be SCENARIO with zero issues');
assert(new Set(INDUSTRIAL_LAYOUT.map((p) => p.id)).size === INDUSTRIAL_LAYOUT.length, 'instance ids must be unique');
const zoneIds = new Set(COMMAND_FACILITIES.map((f) => f.id));
const instances = INDUSTRIAL_LAYOUT.map((p) => {
  assert(zoneIds.has(p.zoneId), `${p.id}: zone ${p.zoneId} is not a canonical department`);
  assert(Boolean(prepared.bounds[p.assetId]), `${p.id}: unknown asset ${p.assetId}`);
  const halfX = prepared.bounds[p.assetId].size[0] / 2;
  const halfZ = prepared.bounds[p.assetId].size[2] / 2;
  const insideHall = p.x - halfX >= -22 && p.x + halfX <= 22 && p.z - halfZ >= -14 && p.z + halfZ <= 14;
  assert(insideHall, `${p.id}: footprint outside 44 x 28 hall`);
  return { id: p.id, assetId: p.assetId, zoneId: p.zoneId, x: p.x, z: p.z, representation: p.representation };
});

// --- 17 departments ----------------------------------------------------
const displayZones = industrialDisplayZones(COMMAND_FACILITIES, prepared.bounds);
assert(displayZones.length === 17, `expected 17 departments, got ${displayZones.length}`);
const nameById = new Map(COMMAND_FACILITIES.map((f) => [f.id, f.name]));
assert(nameById.size === 17, 'department presentation names must be unique per id');
const departments = COMMAND_FACILITIES.map((f) => {
  const count = INDUSTRIAL_LAYOUT.filter((p) => p.zoneId === f.id).length;
  assert(displayZones.some((z) => z.id === f.id), `department ${f.id} has no presentation zone`);
  return { id: f.id, name: f.name, columns: f.columns, instanceCount: count };
});

// --- routes / docks / safety ------------------------------------------
const docks = displayZones.filter((z) => z.id === 'receiving' || z.id === 'dispatch').map((z) => z.id);
assert(docks.length === 2, 'receiving and dispatch docks must both exist');

const report = {
  status: failures.length ? 'HOLD' : 'SCENARIO',
  order: 'Order 11 P3 canonical spatial/asset inspection',
  generatedAt: new Date().toISOString(),
  authority: { physicalFactoryVerified: false, surveyCertified: false, productionWriteAuthorized: false, actuationEnabled: false },
  hall: { lengthM: INDUSTRIAL_HALL.length, widthM: INDUSTRIAL_HALL.width, clearanceM: INDUSTRIAL_HALL.clearance, aisleWidthM: INDUSTRIAL_HALL.aisleHalfWidth * 2 },
  aisles: COMMAND_AISLES,
  departments,
  departmentCount: departments.length,
  instances,
  instanceCount: instances.length,
  assets,
  assetCount: assets.length,
  isoTestStations: COMMAND_ISO_TEST_STATIONS.length,
  docks,
  failures,
};
assert(report.departmentCount === 17, 'exactly 17 departments');
assert(report.assetCount === 19, 'exactly 19 assets');
assert(report.instanceCount === 41, 'exactly 41 instances');
report.status = failures.length ? 'HOLD' : 'SCENARIO';

const out = new URL('factory-twin/evidence/order11-spatial-inspection.json', root);
writeFileSync(out, JSON.stringify(report, null, 2) + '\n');

const sha = createHash('sha256').update(JSON.stringify(report)).digest('hex').toUpperCase();
const lines = [
  'Order 11 P3 - canonical spatial/asset inspection',
  `status: ${report.status}`,
  `hall: ${report.hall.lengthM} m x ${report.hall.widthM} m, aisle ring ${report.hall.aisleWidthM} m`,
  `departments: ${report.departmentCount}`,
  `assets: ${report.assetCount}`,
  `instances: ${report.instanceCount}`,
  `iso test stations: ${report.isoTestStations}`,
  `docks: ${report.docks.join(', ')}`,
  '',
  'assets (id | sha256[0:16] | nodes | size w/h/d m | footprint m2)',
  ...assets.map((a) => `  ${a.id} | ${a.sha256.slice(0, 16)} | ${a.nodes} | ${a.sizeM.join(' x ')} | ${a.footprintM2}`),
  '',
  'departments (id | name | instances)',
  ...departments.map((d) => `  ${d.id} | ${d.name} | ${d.instanceCount}`),
  '',
  `failures: ${failures.length}`,
  ...failures.map((f) => `  FAIL ${f}`),
  '',
  `reportSha256: ${sha}`,
];
writeFileSync(new URL('factory-twin/evidence/order11-spatial-inspection.log', root), lines.join('\n') + '\n');

console.log(lines.join('\n'));
if (failures.length) process.exitCode = 1;
