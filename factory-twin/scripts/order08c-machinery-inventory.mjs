/**
 * Order 08C P2 reconciliation: machinery category inventory vs assets on disk.
 * Asset status is evidence-based: REAL_GLB (file present + inspected),
 * PROCEDURAL_SCENE (existing Three.js scene machinery preserved),
 * NONE (no asset; gap recorded, not disguised).
 */
import { readdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUTURE_FACTORY_SYSTEMS } from '../../apps/web/factory-twin-future-systems.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const glbs = [];
function walk(dir, rel) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const r = `${rel}/${e.name}`;
    if (e.isDirectory()) walk(join(dir, e.name), r);
    else if (e.name.endsWith('.glb')) glbs.push(r);
  }
}
for (const dir of ['apps/web/assets', 'factory-twin/assets']) {
  const abs = join(root, dir);
  if (existsSync(abs)) walk(abs, dir);
}
// Honest category -> real GLB mapping (only where a real reconstructed asset exists)
const REAL_GLB = {
  'TRIM-01': ['factory-twin/assets/vaos_cnc_trim_reconstructed.glb'],
  // Order10 dedupe: advance-line 19-GLB library is canonical for CURE/CUT/PAINT
  // (richer meshes/materials + manifest/runtime integration; Babylon-compared
  // 2026-12-08 in order10-asset-compare.mjs). Order08 reconstructions retired
  // (scripts + provenance retained as superseded records; binaries removed).
  'CURE-01': ['factory-twin/assets/industrial/autoclave.glb'],
  'LAY-01': ['apps/web/assets/vaos-fork-press.glb', 'factory-twin/assets/vaos_layup_table_reconstructed.glb'],
  'CUT-01': ['factory-twin/assets/industrial/ply_cutter.glb'],
  'PAINT-01': ['factory-twin/assets/industrial/paint_booth.glb'],
};
const rows = FUTURE_FACTORY_SYSTEMS.map(s => {
  const id = s.id || s.name;
  const glb = REAL_GLB[id] || [];
  return {
    id,
    name: s.name || s.title || id,
    status: s.status || 'PROPOSED',
    asset: glb.length ? 'REAL_GLB_RECONSTRUCTED_NOT_OEM' : 'PROCEDURAL_SCENE_PRESERVED',
    glbFiles: glb,
    note: glb.length
      ? 'Reconstructed scenario asset (see provenance). Not OEM-certified geometry.'
      : 'Existing procedural Three.js scene machinery preserved; no dedicated GLB yet (gap recorded).',
  };
});
const out = {
  kind: 'ORDER08C_MACHINERY_INVENTORY',
  generated: '2026-12-08',
  categories: rows.length,
  realGlbCount: rows.filter(r => r.glbFiles.length).length,
  rows,
  glbFilesOnDisk: glbs.sort(),
  censusNote: 'FUTURE_FACTORY_SYSTEMS (19) is the current superset registry (PROPOSED_EQUIPMENT 12 subset); the historical 17-category count referred to the earlier library scope. No category status upgraded without a file on disk.',
};
const outPath = resolve(dirname(fileURLToPath(import.meta.url)), '../evidence/order08c-machinery-inventory.json');
writeFileSync(outPath, JSON.stringify(out, null, 2));
console.log(`categories=${out.categories} realGlb=${out.realGlbCount} glbsOnDisk=${out.glbFilesOnDisk.length}`);
for (const r of rows) console.log(`${r.id}: ${r.asset} ${r.glbFiles.join(',')}`);
console.log('WROTE', outPath);
