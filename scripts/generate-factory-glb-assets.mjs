#!/usr/bin/env node
/**
 * Generates lightweight, valid binary glTF 2.0 (.glb) industrial machine assets
 * for VAOS Factory Twin (`apps/web/assets/factory-studio/`) with zero external
 * dependencies and zero cost.
 *
 * All assets are conceptual/planning 3D geometry tagged simulationOnly in SSOT.
 */
import {mkdirSync, writeFileSync, statSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'web', 'assets', 'factory-studio');
mkdirSync(OUT_DIR, {recursive: true});

function boxGeometry(w, h, d, cx = 0, cy = 0, cz = 0) {
 const x0 = cx - w / 2, x1 = cx + w / 2;
 const y0 = cy, y1 = cy + h;
 const z0 = cz - d / 2, z1 = cz + d / 2;
 const positions = new Float32Array([
  // +Z
  x0,y0,z1, x1,y0,z1, x1,y1,z1, x0,y1,z1,
  // -Z
  x1,y0,z0, x0,y0,z0, x0,y1,z0, x1,y1,z0,
  // +X
  x1,y0,z1, x1,y0,z0, x1,y1,z0, x1,y1,z1,
  // -X
  x0,y0,z0, x0,y0,z1, x0,y1,z1, x0,y1,z0,
  // +Y
  x0,y1,z1, x1,y1,z1, x1,y1,z0, x0,y1,z0,
  // -Y
  x0,y0,z0, x1,y0,z0, x1,y0,z1, x0,y0,z1
 ]);
 const normals = new Float32Array([
  0,0,1, 0,0,1, 0,0,1, 0,0,1,
  0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
  1,0,0, 1,0,0, 1,0,0, 1,0,0,
  -1,0,0, -1,0,0, -1,0,0, -1,0,0,
  0,1,0, 0,1,0, 0,1,0, 0,1,0,
  0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0
 ]);
 const indices = new Uint16Array([
  0,1,2, 0,2,3, 4,5,6, 4,6,7, 8,9,10, 8,10,11,
  12,13,14, 12,14,15, 16,17,18, 16,18,19, 20,21,22, 20,22,23
 ]);
 return {positions, normals, indices, min: [x0, y0, z0], max: [x1, y1, z1]};
}

function buildGlb(name, parts) {
 const chunks = [];
 let byteOffset = 0;
 const bufferViews = [];
 const accessors = [];
 const materials = [];
 const meshes = [];
 const nodes = [];

 for (const p of parts) {
  const g = boxGeometry(p.w, p.h, p.d, p.x || 0, p.y || 0, p.z || 0);
  const posBuf = Buffer.from(g.positions.buffer);
  const nrmBuf = Buffer.from(g.normals.buffer);
  const idxBuf = Buffer.from(g.indices.buffer);

  const posView = bufferViews.length;
  bufferViews.push({buffer: 0, byteOffset, byteLength: posBuf.byteLength, target: 34962});
  chunks.push(posBuf); byteOffset += posBuf.byteLength;

  const nrmView = bufferViews.length;
  bufferViews.push({buffer: 0, byteOffset, byteLength: nrmBuf.byteLength, target: 34962});
  chunks.push(nrmBuf); byteOffset += nrmBuf.byteLength;

  const idxView = bufferViews.length;
  bufferViews.push({buffer: 0, byteOffset, byteLength: idxBuf.byteLength, target: 34963});
  chunks.push(idxBuf); byteOffset += idxBuf.byteLength;
  const pad = (4 - (idxBuf.byteLength % 4)) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); byteOffset += pad; }

  const posAcc = accessors.length;
  accessors.push({bufferView: posView, componentType: 5126, count: 24, type: 'VEC3', min: g.min, max: g.max});
  const nrmAcc = accessors.length;
  accessors.push({bufferView: nrmView, componentType: 5126, count: 24, type: 'VEC3'});
  const idxAcc = accessors.length;
  accessors.push({bufferView: idxView, componentType: 5123, count: 36, type: 'SCALAR'});

  const matIdx = materials.length;
  materials.push({
   name: p.mat || 'metal',
   pbrMetallicRoughness: {
    baseColorFactor: p.color,
    metallicFactor: p.metallic ?? 0.65,
    roughnessFactor: p.roughness ?? 0.35
   }
  });

  const meshIdx = meshes.length;
  meshes.push({name: p.name, primitives: [{attributes: {POSITION: posAcc, NORMAL: nrmAcc}, indices: idxAcc, material: matIdx}]});
  nodes.push({name: p.name, mesh: meshIdx});
 }

 const binBuffer = Buffer.concat(chunks);
 const gltf = {
  asset: {version: '2.0', generator: 'VAOS generate-factory-glb-assets.mjs'},
  scene: 0,
  scenes: [{name, nodes: nodes.map((_, i) => i)}],
  nodes, meshes, materials, accessors, bufferViews,
  buffers: [{byteLength: binBuffer.byteLength}]
 };
 let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
 const jPad = (4 - (jsonBuf.byteLength % 4)) % 4;
 if (jPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jPad, 0x20)]);

 const totalLength = 12 + 8 + jsonBuf.byteLength + 8 + binBuffer.byteLength;
 const header = Buffer.alloc(12);
 header.writeUInt32LE(0x46546c67, 0); // 'glTF'
 header.writeUInt32LE(2, 4);
 header.writeUInt32LE(totalLength, 8);

 const jsonHeader = Buffer.alloc(8);
 jsonHeader.writeUInt32LE(jsonBuf.byteLength, 0);
 jsonHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

 const binHeader = Buffer.alloc(8);
 binHeader.writeUInt32LE(binBuffer.byteLength, 0);
 binHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

 return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuffer]);
}

const STEEL = [0.76, 0.79, 0.83, 1];
const DARK = [0.16, 0.20, 0.26, 1];
const AMBER = [0.96, 0.62, 0.04, 1];
const CYAN = [0.05, 0.65, 0.91, 1];
const GREEN = [0.13, 0.77, 0.37, 1];
const PURPLE = [0.58, 0.25, 0.85, 1];
const ORANGE = [0.95, 0.38, 0.08, 1];
const GLASS = [0.55, 0.82, 0.95, 0.45];

const ASSETS = {
 'cure-01.glb': [
  {name: 'vessel-core', w: 4.8, h: 2.3, d: 2.4, y: 0.35, color: STEEL, metallic: 0.88, roughness: 0.22},
  {name: 'door-flange', w: 0.28, h: 2.5, d: 2.6, x: 2.48, y: 0.25, color: AMBER, metallic: 0.7, roughness: 0.35},
  {name: 'saddle-l', w: 0.5, h: 0.35, d: 2.6, x: -1.6, y: 0, color: DARK},
  {name: 'saddle-r', w: 0.5, h: 0.35, d: 2.6, x: 1.6, y: 0, color: DARK},
  {name: 'plc-cabinet', w: 1.1, h: 2.2, d: 1.2, x: 3.3, y: 0, color: DARK, metallic: 0.4, roughness: 0.5}
 ],
 'cut-01.glb': [
  {name: 'table-bed', w: 5.0, h: 0.75, d: 3.0, y: 0, color: DARK, metallic: 0.5, roughness: 0.5},
  {name: 'gantry-bridge', w: 0.45, h: 0.85, d: 3.1, x: -0.6, y: 0.75, color: CYAN, metallic: 0.6, roughness: 0.3},
  {name: 'laser-head', w: 0.35, h: 0.4, d: 0.35, x: -0.6, y: 1.0, z: 0.2, color: AMBER, metallic: 0.8, roughness: 0.25},
  {name: 'fume-filter', w: 1.6, h: 2.2, d: 1.1, x: -1.7, y: 0, z: 2.2, color: STEEL, metallic: 0.55, roughness: 0.45}
 ],
 'trim-01.glb': [
  {name: 'cnc-enclosure', w: 3.2, h: 2.4, d: 2.6, y: 0, color: STEEL, metallic: 0.65, roughness: 0.35},
  {name: 'cnc-window', w: 1.8, h: 1.1, d: 0.08, y: 1.0, z: 1.32, color: GLASS, metallic: 0.1, roughness: 0.1},
  {name: 'dust-collector', w: 1.4, h: 2.7, d: 1.6, x: 2.5, y: 0, color: DARK, metallic: 0.5, roughness: 0.5},
  {name: 'extraction-duct', w: 1.6, h: 0.35, d: 0.35, x: 1.3, y: 2.1, color: AMBER, metallic: 0.4, roughness: 0.45}
 ],
 'paint-01.glb': [
  {name: 'booth-shell', w: 4.8, h: 3.0, d: 3.6, y: 0, color: STEEL, metallic: 0.55, roughness: 0.4},
  {name: 'booth-front', w: 3.2, h: 2.2, d: 0.08, y: 0.2, z: 1.82, color: GLASS, metallic: 0.1, roughness: 0.1},
  {name: 'exhaust-stack-l', w: 0.7, h: 1.6, d: 0.7, x: -1.2, y: 3.0, color: DARK},
  {name: 'exhaust-stack-r', w: 0.7, h: 1.6, d: 0.7, x: 1.2, y: 3.0, color: DARK},
  {name: 'scrubber', w: 1.8, h: 2.1, d: 1.1, x: -1.4, y: 0, z: 2.5, color: PURPLE, metallic: 0.4, roughness: 0.45}
 ],
 'qc-01.glb': [
  {name: 'granite-base', w: 2.6, h: 0.7, d: 2.2, y: 0, color: DARK, metallic: 0.2, roughness: 0.25},
  {name: 'cmm-bridge', w: 0.35, h: 1.6, d: 2.2, y: 0.7, color: GREEN, metallic: 0.6, roughness: 0.3},
  {name: 'probe-head', w: 0.25, h: 0.45, d: 0.25, y: 1.4, z: 0.2, color: STEEL, metallic: 0.85, roughness: 0.2}
 ],
 'rob-01.glb': [
  {name: 'pedestal', w: 0.65, h: 0.55, d: 0.65, y: 0, color: DARK},
  {name: 'lower-arm', w: 0.28, h: 1.1, d: 0.28, y: 0.55, color: GREEN, metallic: 0.55, roughness: 0.3},
  {name: 'upper-arm', w: 1.0, h: 0.24, d: 0.24, x: 0.45, y: 1.5, color: GREEN, metallic: 0.55, roughness: 0.3}
 ],
 'rob-02.glb': [
  {name: 'pedestal', w: 0.65, h: 0.55, d: 0.65, y: 0, color: DARK},
  {name: 'lower-arm', w: 0.28, h: 1.15, d: 0.28, y: 0.55, color: ORANGE, metallic: 0.55, roughness: 0.3},
  {name: 'upper-arm', w: 1.05, h: 0.24, d: 0.24, x: 0.48, y: 1.55, color: ORANGE, metallic: 0.55, roughness: 0.3}
 ],
 'rob-03.glb': [
  {name: 'pedestal', w: 0.65, h: 0.55, d: 0.65, y: 0, color: DARK},
  {name: 'lower-arm', w: 0.28, h: 1.15, d: 0.28, y: 0.55, color: PURPLE, metallic: 0.55, roughness: 0.3},
  {name: 'upper-arm', w: 1.1, h: 0.22, d: 0.22, x: 0.5, y: 1.55, color: PURPLE, metallic: 0.55, roughness: 0.3}
 ]
};

const results = {};
for (const [filename, parts] of Object.entries(ASSETS)) {
 const outPath = join(OUT_DIR, filename);
 writeFileSync(outPath, buildGlb(filename.replace('.glb', ''), parts));
 results[filename] = statSync(outPath).size;
}
console.log(JSON.stringify(results, null, 2));
