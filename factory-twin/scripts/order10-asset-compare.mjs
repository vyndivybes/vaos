/** Order 10 P3: duplicate-asset comparison (Babylon NullEngine loads). */
import { readFileSync } from 'node:fs';
const { NullEngine, Scene } = await import('@babylonjs/core/index.js');
await import('@babylonjs/loaders/glTF/2.0/glTFLoader.js');
const { LoadAssetContainerAsync } = await import('@babylonjs/core/Loading/sceneLoader.js');

const PAIRS = [
  ['autoclave-library', 'factory-twin/assets/industrial/autoclave.glb'],
  ['autoclave-order08', 'factory-twin/assets/vaos_autoclave_reconstructed.glb'],
  ['forkpress-library', 'factory-twin/assets/industrial/fork_press.glb'],
  ['forkpress-781', 'apps/web/assets/vaos-fork-press.glb'],
  ['plycutter-library', 'factory-twin/assets/industrial/ply_cutter.glb'],
  ['laser-order08', 'factory-twin/assets/vaos_laser_cutter_reconstructed.glb'],
  ['paintbooth-library', 'factory-twin/assets/industrial/paint_booth.glb'],
  ['paintbooth-order08', 'factory-twin/assets/vaos_paint_booth_reconstructed.glb'],
];
const out = [];
import { existsSync } from 'node:fs';
for (const [label, path] of PAIRS) {
  const resolved = existsSync(path) ? path
    : ('C:\\Users\\shyam\\vaos-order08-integration\\' + path.replaceAll('/', '\\'));
  const bytes = new Uint8Array(readFileSync(resolved));
  const engine = new NullEngine(); const scene = new Scene(engine);
  const t0 = performance.now();
  const container = await LoadAssetContainerAsync(bytes, scene, { pluginExtension: '.glb', pluginOptions: { gltf: { animationStartMode: 0 } } });
  const loadMs = Math.round(performance.now() - t0);
  let verts = 0; for (const m of container.meshes) verts += m.getTotalVertices ? m.getTotalVertices() : 0;
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const m of container.meshes) {
    m.computeWorldMatrix(true);
    const b = m.getBoundingInfo().boundingBox;
    mn[0] = Math.min(mn[0], b.minimumWorld.x); mn[1] = Math.min(mn[1], b.minimumWorld.y); mn[2] = Math.min(mn[2], b.minimumWorld.z);
    mx[0] = Math.max(mx[0], b.maximumWorld.x); mx[1] = Math.max(mx[1], b.maximumWorld.y); mx[2] = Math.max(mx[2], b.maximumWorld.z);
  }
  const size = mn.map((v, i) => Math.round((mx[i] - v) * 100) / 100);
  const rec = {
    label, path, bytes: bytes.length, loadMs,
    meshes: container.meshes.length, vertices: verts,
    materials: container.materials.map(m => m.name),
    animationGroups: container.animationGroups.map(g => g.name),
    worldSize: size,
  };
  out.push(rec);
  console.log(`${label}: bytes=${rec.bytes} loadMs=${loadMs} meshes=${rec.meshes} verts=${verts} mats=${rec.materials.length} anims=${JSON.stringify(rec.animationGroups)} worldSize=${JSON.stringify(size)}`);
  scene.dispose(); engine.dispose();
}
console.log('COMPARE_DONE');
