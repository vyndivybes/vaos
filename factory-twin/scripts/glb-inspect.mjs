// GLB inspector: parse binary glTF, report hierarchy/mesh/material/animation + real bounding box from accessor min/max.
import { readFileSync } from 'node:fs';
export function inspectGlb(path) {
  const buf = readFileSync(path);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not GLB');
  const jsonLen = buf.readUInt32LE(12); const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  const accs = json.accessors || []; const meshes = json.meshes || []; const nodes = json.nodes || []; const mats = json.materials || []; const anims = json.animations || [];
  // real bbox from POSITION accessor min/max across all meshes
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], haveBounds = false;
  for (const m of meshes) for (const prim of (m.primitives || [])) { const ai = prim.attributes?.POSITION; const a = ai != null ? accs[ai] : null; if (a?.min && a?.max) { haveBounds = true; for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], a.min[i]); mx[i] = Math.max(mx[i], a.max[i]); } } }
  const size = mx.map((v, i) => +(v - mn[i]).toFixed(4)); const center = mx.map((v, i) => +((v + mn[i]) / 2).toFixed(4));
  const meshPrimCounts = meshes.map((m) => (m.primitives || []).length);
  const totalPrimitives = meshPrimCounts.reduce((a, b) => a + b, 0);
  const nodesWithMesh = nodes.filter((n) => n.mesh != null).length; const childLinks = nodes.reduce((a, n) => a + (n.children?.length || 0), 0);
  const usedMaterials = new Set(); for (const m of meshes) for (const p of (m.primitives || [])) if (p.material != null) usedMaterials.add(p.material);
  const materialNames = mats.map((m) => m.name || null);
  const pbr = mats.map((m) => ({ name: m.name ?? null, baseColorFactor: m.pbrMetallicRoughness?.baseColorFactor ?? null, metallicFactor: m.pbrMetallicRoughness?.metallicFactor ?? null, roughnessFactor: m.pbrMetallicRoughness?.roughnessFactor ?? null, hasBaseColorTexture: !!m.pbrMetallicRoughness?.baseColorTexture, emissiveFactor: m.emissiveFactor ?? null }));
  const animationNames = anims.map((a) => a.name || null); const animationChannels = anims.map((a) => (a.channels || []).length); const animationSamplers = anims.map((a) => (a.samplers || []).length);
  const animationTargets = anims.flatMap((a) => (a.channels || []).map((c) => c.target?.path));
  // axis orientation + scale heuristics
  const floor12x12Present = size.some((s) => Math.abs(s - 12) < 0.05);
  const yup = true; // export_yup=True requested
  return { path, gltfVersion: json.asset?.version, generator: json.asset?.generator, sceneRoots: (json.scenes?.[json.scene ?? 0]?.nodes || []).length,
    nodeCount: nodes.length, meshCount: meshes.length, totalPrimitives, nodesWithMesh, childLinks, accessorCount: accs.length,
    materialCount: mats.length, usedMaterialCount: usedMaterials.size, materialNames, pbr,
    animationCount: anims.length, animationNames, animationChannels, animationSamplers, animationTargets,
    bbox: haveBounds ? { min: mn.map((v) => +v.toFixed(4)), max: mx.map((v) => +v.toFixed(4)), size, center, meters: true } : null,
    floor12x12Present, note: 'programmatic glTF inspection; NOT visual qualification; bbox from accessor min/max (node transforms not fully composed)' };
}
const a = process.argv.slice(2); if (a.length) { for (const p of a) { try { console.log(JSON.stringify(inspectGlb(p), null, 1)); } catch (e) { console.log(JSON.stringify({ path: p, error: String(e.message) })); } } }
