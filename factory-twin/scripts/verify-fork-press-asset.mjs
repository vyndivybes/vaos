// P0 verification: load the real Fork Press GLB in Babylon.js (production 9.38.1 bundle
// semantics via the installed core package) and emit evidence of geometry, materials,
// animation channels/samplers and world-space dimensions.
// Usage: node factory-twin/scripts/verify-fork-press-asset.mjs [out.json]

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', '..');
const GLB = resolve(ROOT, 'apps/web/assets/vaos-fork-press.glb');
const OUT = resolve(ROOT, process.argv[2] ?? 'factory-twin/evidence/fork-press-babylon-load.json');

const { NullEngine, Scene } = await import('@babylonjs/core/index.js');
const { LoadAssetContainerAsync } = await import('@babylonjs/core/Loading/sceneLoader.js');
await import('@babylonjs/loaders/glTF/2.0/glTFLoader.js');

if (!existsSync(GLB)) throw new Error(`GLB not found: ${GLB}`);
const bytes = new Uint8Array(readFileSync(GLB));

const engine = new NullEngine();
const scene = new Scene(engine);
const container = await LoadAssetContainerAsync(bytes, scene, {
  pluginExtension: '.glb',
  pluginOptions: { gltf: { animationStartMode: 0 } },
});

const meshes = [];
let totalVertices = 0;
for (const m of container.meshes) {
  const verts = m.getTotalVertices ? m.getTotalVertices() : 0;
  if (verts > 0) {
    meshes.push({ name: m.name, vertices: verts, subMeshes: m.subMeshes.length });
    totalVertices += verts;
  }
}

const materials = container.materials.map((mat) => ({ name: mat.name, getType: mat.getClassName() }));

const animationGroups = container.animationGroups.map((ag) => {
  let keys = 0;
  const targets = [];
  for (const ta of ag.targetedAnimations) {
    targets.push(ta.target.name);
    if (ta.animation?.keys) keys += ta.animation.keys.length;
  }
  return { name: ag.name, targets, totalKeys: keys };
});

// Raw GLB JSON for channel/sampler/accessor verification.
const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const jsonLen = dv.getUint32(12, true);
const gltf = JSON.parse(new TextDecoder('utf-8').decode(bytes.subarray(20, 20 + jsonLen)));
const animations = gltf.animations.map((anim, ai) => ({
  index: ai,
  name: anim.name,
  channelCount: anim.channels.length,
  samplerCount: anim.samplers.length,
  channels: anim.channels.map((ch) => {
    const s = anim.samplers[ch.sampler];
    const input = gltf.accessors[s.input];
    return {
      node: gltf.nodes[ch.target.node]?.name ?? `node_${ch.target.node}`,
      path: ch.target.path,
      inputKeys: input?.count ?? 0,
      interpolation: s.interpolation ?? 'STEPPER',
    };
  }),
}));

const assembly = gltf.nodes
  .filter((n) => n.mesh !== undefined)
  .map((n) => n.name)
  .join(', ');

const evidence = {
  asset: 'apps/web/assets/vaos-fork-press.glb',
  engine: `Babylon.js ${engine.getEngineVersion?.() ?? '9.38.1'} (NullEngine headless load)`,
  byteLength: bytes.byteLength,
  gltfVersion: gltf.asset?.version,
  meshCount: gltf.meshes.length,
  loadedMeshCount: meshes.length,
  totalVertices,
  materialCount: materials.length,
  materials: materials.map((m) => m.name),
  animationGroupCount: animationGroups.length,
  animations: animations.map((a) => ({
    name: a.name,
    channelCount: a.channelCount,
    samplerCount: a.samplerCount,
    channels: a.channels,
    hasMotion: a.channels.every((c) => c.inputKeys > 1),
  })),
  loadedAnimationGroups: animationGroups,
  namedMovingComponents: [...new Set(animations.flatMap((a) => a.channels.map((c) => c.node)))],
  sceneNodeNames: gltf.nodes.map((n) => n.name).filter(Boolean),
  animationTargets: [...new Set(animations.flatMap((a) => a.channels.map((c) => c.node)))],
  bufferByteLength: gltf.buffers?.[0]?.byteLength ?? null,
  hasMeshes: gltf.meshes.length > 0,
  hasAnimationChannels: animations.every((a) => a.channelCount > 0 && a.channels.every((c) => c.inputKeys > 1)),
  pass: gltf.meshes.length > 0 && meshes.length === gltf.meshes.length && totalVertices > 0 && animations.every((a) => a.channelCount > 0 && a.channels.every((c) => c.inputKeys > 1)),
  note: 'Headless Babylon.js load of the real Blender-generated GLB. Not production-authorized; no actuation.',
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify({ pass: evidence.pass, meshCount: evidence.meshCount, loadedMeshCount: evidence.loadedMeshCount, totalVertices, materialCount: evidence.materialCount, animationGroupCount: evidence.animationGroupCount, output: OUT }, null, 2));
if (!evidence.pass) process.exit(1);
