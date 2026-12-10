/** FINAL EXECUTION ORDER closure: verify all 19 industrial GLBs load (Babylon). */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const { NullEngine, Scene } = await import('@babylonjs/core/index.js');
await import('@babylonjs/loaders/glTF/2.0/glTFLoader.js');
const { LoadAssetContainerAsync } = await import('@babylonjs/core/Loading/sceneLoader.js');

const dir = 'factory-twin/assets/industrial';
const files = readdirSync(dir).filter((f) => f.endsWith('.glb')).sort();
const out = [];
let pass = 0;
for (const f of files) {
  const path = join(dir, f);
  try {
    const bytes = new Uint8Array(readFileSync(path));
    const engine = new NullEngine();
    const scene = new Scene(engine);
    const t0 = performance.now();
    const c = await LoadAssetContainerAsync(bytes, scene, { pluginExtension: '.glb' });
    const loadMs = Math.round(performance.now() - t0);
    let verts = 0;
    for (const m of c.meshes) verts += m.getTotalVertices ? m.getTotalVertices() : 0;
    const ok = c.meshes.length > 0 && verts > 0;
    if (ok) pass++;
    out.push({ file: f, bytes: bytes.length, loadMs, meshes: c.meshes.length,
      vertices: verts, materials: c.materials.length,
      animationGroups: c.animationGroups.map((g) => g.name), loaded: ok });
    engine.dispose();
  } catch (e) {
    out.push({ file: f, loaded: false, error: String(e).slice(0, 200) });
  }
}
console.log(JSON.stringify({ total: files.length, pass, results: out }, null, 1));
process.exit(pass === files.length && files.length === 19 ? 0 : 1);
