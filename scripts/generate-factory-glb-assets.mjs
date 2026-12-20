#!/usr/bin/env node
/**
 * Generates detailed, lightweight binary glTF 2.0 (.glb) industrial machine
 * and robot assets for VAOS Factory Twin (`apps/web/assets/factory-studio/`)
 * using pure Node.js (zero external dependencies, zero cost).
 *
 * Includes smooth cylindrical vessels, bolted flange rings, saddle cradles,
 * overhead exhaust stacks, glass cleanroom panels, and articulated robot arms.
 */
import {mkdirSync, writeFileSync, statSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'web', 'assets', 'factory-studio');
mkdirSync(OUT_DIR, {recursive: true});

function computeBounds(positions) {
 let minX = Infinity, minY = Infinity, minZ = Infinity;
 let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
 for (let i = 0; i < positions.length; i += 3) {
  const x = positions[i], y = positions[i + 1], z = positions[i + 2];
  if (x < minX) minX = x; if (x > maxX) maxX = x;
  if (y < minY) minY = y; if (y > maxY) maxY = y;
  if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
 }
 return {min: [minX, minY, minZ], max: [maxX, maxY, maxZ]};
}

function boxGeometry(w, h, d, cx = 0, cy = 0, cz = 0) {
 const x0 = cx - w / 2, x1 = cx + w / 2;
 const y0 = cy, y1 = cy + h;
 const z0 = cz - d / 2, z1 = cz + d / 2;
 const positions = new Float32Array([
  x0,y0,z1, x1,y0,z1, x1,y1,z1, x0,y1,z1,
  x1,y0,z0, x0,y0,z0, x0,y1,z0, x1,y1,z0,
  x1,y0,z1, x1,y0,z0, x1,y1,z0, x1,y1,z1,
  x0,y0,z0, x0,y0,z1, x0,y1,z1, x0,y1,z0,
  x0,y1,z1, x1,y1,z1, x1,y1,z0, x0,y1,z0,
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
 return {positions, normals, indices, ...computeBounds(positions)};
}

/**
 * Generates a smooth cylinder along axis 'x' or 'y' with end caps.
 */
function cylinderGeometry(radius, length, segs = 24, axis = 'y', cx = 0, cy = 0, cz = 0) {
 const pos = [];
 const nrm = [];
 const idx = [];
 const half = length / 2;

 // Side ring vertices
 for (let i = 0; i <= segs; i++) {
  const a = (i / segs) * Math.PI * 2;
  const c = Math.cos(a), s = Math.sin(a);
  if (axis === 'x') {
   pos.push(cx - half, cy + c * radius, cz + s * radius);
   nrm.push(0, c, s);
   pos.push(cx + half, cy + c * radius, cz + s * radius);
   nrm.push(0, c, s);
  } else {
   pos.push(cx + c * radius, cy, cz + s * radius);
   nrm.push(c, 0, s);
   pos.push(cx + c * radius, cy + length, cz + s * radius);
   nrm.push(c, 0, s);
  }
 }
 for (let i = 0; i < segs; i++) {
  const a = i * 2;
  idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
 }

 // End caps
 for (const end of [-1, 1]) {
  const base = pos.length / 3;
  if (axis === 'x') {
   pos.push(cx + end * half, cy, cz);
   nrm.push(end, 0, 0);
  } else {
   pos.push(cx, cy + (end < 0 ? 0 : length), cz);
   nrm.push(0, end, 0);
  }
  for (let i = 0; i <= segs; i++) {
   const a = (i / segs) * Math.PI * 2;
   const c = Math.cos(a), s = Math.sin(a);
   if (axis === 'x') {
    pos.push(cx + end * half, cy + c * radius, cz + s * radius);
    nrm.push(end, 0, 0);
   } else {
    pos.push(cx + c * radius, cy + (end < 0 ? 0 : length), cz + s * radius);
    nrm.push(0, end, 0);
   }
  }
  for (let i = 0; i < segs; i++) {
   if (end > 0) idx.push(base, base + i + 1, base + i + 2);
   else idx.push(base, base + i + 2, base + i + 1);
  }
 }

 const positions = new Float32Array(pos);
 const normals = new Float32Array(nrm);
 const indices = new Uint16Array(idx);
 return {positions, normals, indices, ...computeBounds(positions)};
}

function buildGlb(name, parts) {
 const chunks = [];
 let byteOffset = 0;
 const bufferViews = [], accessors = [], materials = [], meshes = [], nodes = [];

 for (const p of parts) {
  const g = p.shape === 'cyl'
   ? cylinderGeometry(p.r, p.len, p.segs ?? 24, p.axis ?? 'y', p.x || 0, p.y || 0, p.z || 0)
   : boxGeometry(p.w, p.h, p.d, p.x || 0, p.y || 0, p.z || 0);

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
  accessors.push({bufferView: posView, componentType: 5126, count: g.positions.length / 3, type: 'VEC3', min: g.min, max: g.max});
  const nrmAcc = accessors.length;
  accessors.push({bufferView: nrmView, componentType: 5126, count: g.normals.length / 3, type: 'VEC3'});
  const idxAcc = accessors.length;
  accessors.push({bufferView: idxView, componentType: 5123, count: g.indices.length, type: 'SCALAR'});

  const matIdx = materials.length;
  materials.push({
   name: p.mat || p.name,
   pbrMetallicRoughness: {
    baseColorFactor: p.color,
    metallicFactor: p.metallic ?? 0.65,
    roughnessFactor: p.roughness ?? 0.32
   },
   ...(p.color[3] < 1 ? {alphaMode: 'BLEND'} : {})
  });

  const meshIdx = meshes.length;
  meshes.push({name: p.name, primitives: [{attributes: {POSITION: posAcc, NORMAL: nrmAcc}, indices: idxAcc, material: matIdx}]});
  nodes.push({name: p.name, mesh: meshIdx});
 }

 const binBuffer = Buffer.concat(chunks);
 const gltf = {
  asset: {version: '2.0', generator: 'VAOS generate-factory-glb-assets.mjs v2'},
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
 header.writeUInt32LE(0x46546c67, 0);
 header.writeUInt32LE(2, 4);
 header.writeUInt32LE(totalLength, 8);
 const jsonHeader = Buffer.alloc(8);
 jsonHeader.writeUInt32LE(jsonBuf.byteLength, 0);
 jsonHeader.writeUInt32LE(0x4e4f534a, 4);
 const binHeader = Buffer.alloc(8);
 binHeader.writeUInt32LE(binBuffer.byteLength, 0);
 binHeader.writeUInt32LE(0x004e4942, 4);

 return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binBuffer]);
}

const STEEL = [0.78, 0.81, 0.85, 1];
const DARK = [0.14, 0.17, 0.22, 1];
const CHASSIS = [0.24, 0.28, 0.34, 1];
const AMBER = [0.96, 0.62, 0.04, 1];
const CYAN = [0.05, 0.65, 0.91, 1];
const GREEN = [0.13, 0.77, 0.37, 1];
const PURPLE = [0.58, 0.25, 0.85, 1];
const ORANGE = [0.95, 0.38, 0.08, 1];
const GLASS = [0.55, 0.82, 0.95, 0.35];

const ASSETS = {
 'cure-01.glb': [
  {name: 'vessel-cylinder', shape: 'cyl', r: 1.15, len: 4.8, axis: 'x', segs: 32, y: 1.45, color: STEEL, metallic: 0.92, roughness: 0.18},
  {name: 'door-flange', shape: 'cyl', r: 1.28, len: 0.24, axis: 'x', segs: 32, x: 2.45, y: 1.45, color: AMBER, metallic: 0.78, roughness: 0.28},
  {name: 'rear-cap', shape: 'cyl', r: 1.22, len: 0.22, axis: 'x', segs: 32, x: -2.45, y: 1.45, color: CHASSIS, metallic: 0.8, roughness: 0.3},
  {name: 'saddle-l', w: 0.55, h: 0.65, d: 2.3, x: -1.6, y: 0, color: DARK},
  {name: 'saddle-r', w: 0.55, h: 0.65, d: 2.3, x: 1.6, y: 0, color: DARK},
  {name: 'plc-cabinet', w: 1.05, h: 2.2, d: 1.15, x: 3.35, y: 0, color: CHASSIS, metallic: 0.45, roughness: 0.45},
  {name: 'vac-header', shape: 'cyl', r: 0.14, len: 2.6, axis: 'y', segs: 16, x: 3.35, y: 0, z: -1.0, color: CYAN, metallic: 0.75, roughness: 0.25}
 ],
 'cut-01.glb': [
  {name: 'table-bed', w: 5.0, h: 0.75, d: 3.0, y: 0, color: DARK, metallic: 0.55, roughness: 0.42},
  {name: 'rail-front', w: 5.0, h: 0.18, d: 0.18, y: 0.75, z: 1.42, color: STEEL, metallic: 0.85, roughness: 0.2},
  {name: 'rail-back', w: 5.0, h: 0.18, d: 0.18, y: 0.75, z: -1.42, color: STEEL, metallic: 0.85, roughness: 0.2},
  {name: 'gantry-bridge', w: 0.42, h: 0.85, d: 3.1, x: -0.5, y: 0.75, color: CYAN, metallic: 0.68, roughness: 0.25},
  {name: 'laser-head', shape: 'cyl', r: 0.16, len: 0.55, axis: 'y', segs: 16, x: -0.5, y: 0.95, z: 0.15, color: AMBER, metallic: 0.82, roughness: 0.22},
  {name: 'fume-filter', w: 1.6, h: 2.2, d: 1.1, x: -1.7, y: 0, z: 2.2, color: CHASSIS, metallic: 0.5, roughness: 0.45},
  {name: 'duct-riser', shape: 'cyl', r: 0.18, len: 1.4, axis: 'y', segs: 16, x: -1.7, y: 2.2, z: 2.2, color: AMBER, metallic: 0.55, roughness: 0.35}
 ],
 'trim-01.glb': [
  {name: 'cnc-enclosure', w: 3.2, h: 2.4, d: 2.6, y: 0, color: STEEL, metallic: 0.68, roughness: 0.32},
  {name: 'cnc-window', w: 1.85, h: 1.15, d: 0.08, y: 1.0, z: 1.32, color: GLASS, metallic: 0.1, roughness: 0.08},
  {name: 'dust-collector', shape: 'cyl', r: 0.68, len: 2.7, axis: 'y', segs: 24, x: 2.45, y: 0, color: DARK, metallic: 0.55, roughness: 0.45},
  {name: 'extraction-duct', shape: 'cyl', r: 0.2, len: 1.8, axis: 'x', segs: 16, x: 1.6, y: 2.25, color: AMBER, metallic: 0.5, roughness: 0.38}
 ],
 'paint-01.glb': [
  {name: 'booth-shell', w: 4.8, h: 3.0, d: 3.6, y: 0, color: STEEL, metallic: 0.55, roughness: 0.38},
  {name: 'booth-front', w: 3.2, h: 2.2, d: 0.08, y: 0.2, z: 1.82, color: GLASS, metallic: 0.1, roughness: 0.08},
  {name: 'exhaust-stack-l', shape: 'cyl', r: 0.36, len: 1.8, axis: 'y', segs: 20, x: -1.2, y: 3.0, color: CHASSIS, metallic: 0.72, roughness: 0.3},
  {name: 'exhaust-stack-r', shape: 'cyl', r: 0.36, len: 1.8, axis: 'y', segs: 20, x: 1.2, y: 3.0, color: CHASSIS, metallic: 0.72, roughness: 0.3},
  {name: 'scrubber', w: 1.8, h: 2.1, d: 1.1, x: -1.4, y: 0, z: 2.5, color: PURPLE, metallic: 0.45, roughness: 0.42}
 ],
 'qc-01.glb': [
  {name: 'granite-base', w: 2.6, h: 0.7, d: 2.2, y: 0, color: DARK, metallic: 0.18, roughness: 0.22},
  {name: 'cmm-bridge', w: 0.32, h: 1.6, d: 2.2, y: 0.7, color: GREEN, metallic: 0.65, roughness: 0.28},
  {name: 'probe-quill', shape: 'cyl', r: 0.09, len: 0.7, axis: 'y', segs: 16, y: 1.25, z: 0.15, color: STEEL, metallic: 0.9, roughness: 0.15}
 ],
 'rob-01.glb': [
  {name: 'base-flange', shape: 'cyl', r: 0.38, len: 0.2, axis: 'y', segs: 20, y: 0, color: DARK, metallic: 0.7, roughness: 0.35},
  {name: 'turret', shape: 'cyl', r: 0.26, len: 0.48, axis: 'y', segs: 20, y: 0.2, color: GREEN, metallic: 0.62, roughness: 0.28},
  {name: 'lower-arm', w: 0.22, h: 1.05, d: 0.22, y: 0.68, color: GREEN, metallic: 0.62, roughness: 0.28},
  {name: 'elbow-joint', shape: 'cyl', r: 0.18, len: 0.34, axis: 'x', segs: 18, y: 1.65, color: DARK, metallic: 0.75, roughness: 0.3},
  {name: 'upper-arm', w: 0.98, h: 0.2, d: 0.2, x: 0.46, y: 1.56, color: GREEN, metallic: 0.62, roughness: 0.28},
  {name: 'wrist-end', shape: 'cyl', r: 0.1, len: 0.25, axis: 'y', segs: 16, x: 0.92, y: 1.4, color: STEEL, metallic: 0.9, roughness: 0.15}
 ],
 'rob-02.glb': [
  {name: 'base-flange', shape: 'cyl', r: 0.38, len: 0.2, axis: 'y', segs: 20, y: 0, color: DARK, metallic: 0.7, roughness: 0.35},
  {name: 'turret', shape: 'cyl', r: 0.26, len: 0.48, axis: 'y', segs: 20, y: 0.2, color: ORANGE, metallic: 0.65, roughness: 0.25},
  {name: 'lower-arm', w: 0.22, h: 1.1, d: 0.22, y: 0.68, color: ORANGE, metallic: 0.65, roughness: 0.25},
  {name: 'elbow-joint', shape: 'cyl', r: 0.18, len: 0.34, axis: 'x', segs: 18, y: 1.7, color: DARK, metallic: 0.75, roughness: 0.3},
  {name: 'upper-arm', w: 1.04, h: 0.2, d: 0.2, x: 0.48, y: 1.6, color: ORANGE, metallic: 0.65, roughness: 0.25},
  {name: 'wrist-end', shape: 'cyl', r: 0.1, len: 0.25, axis: 'y', segs: 16, x: 0.98, y: 1.44, color: STEEL, metallic: 0.9, roughness: 0.15}
 ],
 'rob-03.glb': [
  {name: 'base-flange', shape: 'cyl', r: 0.38, len: 0.2, axis: 'y', segs: 20, y: 0, color: DARK, metallic: 0.7, roughness: 0.35},
  {name: 'turret', shape: 'cyl', r: 0.26, len: 0.48, axis: 'y', segs: 20, y: 0.2, color: PURPLE, metallic: 0.62, roughness: 0.28},
  {name: 'lower-arm', w: 0.22, h: 1.1, d: 0.22, y: 0.68, color: PURPLE, metallic: 0.62, roughness: 0.28},
  {name: 'elbow-joint', shape: 'cyl', r: 0.18, len: 0.34, axis: 'x', segs: 18, y: 1.7, color: DARK, metallic: 0.75, roughness: 0.3},
  {name: 'upper-arm', w: 1.08, h: 0.18, d: 0.18, x: 0.5, y: 1.62, color: PURPLE, metallic: 0.62, roughness: 0.28},
  {name: 'spray-nozzle', shape: 'cyl', r: 0.08, len: 0.28, axis: 'x', segs: 16, x: 1.1, y: 1.68, color: STEEL, metallic: 0.9, roughness: 0.15}
 ],
 'lay-01.glb': [
  {name: 'jig-table-1', w: 2.6, h: 0.85, d: 1.5, x: -1.5, y: 0, color: CHASSIS, metallic: 0.6, roughness: 0.4},
  {name: 'mould-form-1', w: 1.9, h: 0.38, d: 0.7, x: -1.5, y: 0.85, color: AMBER, metallic: 0.72, roughness: 0.26},
  {name: 'jig-table-2', w: 2.6, h: 0.85, d: 1.5, x: 1.5, y: 0, color: CHASSIS, metallic: 0.6, roughness: 0.4},
  {name: 'mould-form-2', w: 1.9, h: 0.38, d: 0.7, x: 1.5, y: 0.85, color: AMBER, metallic: 0.72, roughness: 0.26}
 ],
 'bond-01.glb': [
  {name: 'bond-bench', w: 3.6, h: 0.9, d: 1.4, y: 0, color: DARK, metallic: 0.5, roughness: 0.45},
  {name: 'alignment-rail', shape: 'cyl', r: 0.08, len: 3.2, axis: 'x', segs: 16, y: 1.05, z: -0.35, color: STEEL, metallic: 0.9, roughness: 0.18},
  {name: 'clamp-post-l', shape: 'cyl', r: 0.07, len: 0.55, axis: 'y', segs: 14, x: -1.2, y: 0.9, color: ORANGE, metallic: 0.7, roughness: 0.3},
  {name: 'clamp-post-r', shape: 'cyl', r: 0.07, len: 0.55, axis: 'y', segs: 14, x: 1.2, y: 0.9, color: ORANGE, metallic: 0.7, roughness: 0.3}
 ],
 'ndt-01.glb': [
  {name: 'ndt-bench', w: 2.4, h: 0.92, d: 1.6, y: 0, color: CHASSIS, metallic: 0.45, roughness: 0.42},
  {name: 'scanner-arm', shape: 'cyl', r: 0.09, len: 1.1, axis: 'y', segs: 16, x: 0.7, y: 0.92, color: CYAN, metallic: 0.75, roughness: 0.25},
  {name: 'probe-head', shape: 'cyl', r: 0.14, len: 0.18, axis: 'y', segs: 16, x: 0.35, y: 1.65, color: STEEL, metallic: 0.9, roughness: 0.16},
  {name: 'display-hood', w: 0.9, h: 0.6, d: 0.12, x: -0.5, y: 1.05, z: -0.55, color: GLASS, metallic: 0.15, roughness: 0.1}
 ],
 'assy-01.glb': [
  {name: 'stand-base-a', shape: 'cyl', r: 0.45, len: 0.1, axis: 'y', segs: 20, x: -1.8, y: 0, color: DARK},
  {name: 'stand-post-a', shape: 'cyl', r: 0.07, len: 1.35, axis: 'y', segs: 16, x: -1.8, y: 0.1, color: GREEN, metallic: 0.65, roughness: 0.3},
  {name: 'stand-base-b', shape: 'cyl', r: 0.45, len: 0.1, axis: 'y', segs: 20, y: 0, color: DARK},
  {name: 'stand-post-b', shape: 'cyl', r: 0.07, len: 1.35, axis: 'y', segs: 16, y: 0.1, color: GREEN, metallic: 0.65, roughness: 0.3},
  {name: 'stand-base-c', shape: 'cyl', r: 0.45, len: 0.1, axis: 'y', segs: 20, x: 1.8, y: 0, color: DARK},
  {name: 'stand-post-c', shape: 'cyl', r: 0.07, len: 1.35, axis: 'y', segs: 16, x: 1.8, y: 0.1, color: GREEN, metallic: 0.65, roughness: 0.3},
  {name: 'torque-bench', w: 4.8, h: 0.92, d: 1.1, y: 0, z: 1.9, color: CHASSIS, metallic: 0.5, roughness: 0.42}
 ],
 'test-01.glb': [
  {name: 'rig-bed-4210', w: 4.6, h: 0.45, d: 2.2, y: 0, color: DARK, metallic: 0.5, roughness: 0.45},
  {name: 'frame-pillar-l', shape: 'cyl', r: 0.1, len: 1.95, axis: 'y', segs: 16, x: -1.5, y: 0.45, color: STEEL, metallic: 0.85, roughness: 0.22},
  {name: 'frame-pillar-r', shape: 'cyl', r: 0.1, len: 1.95, axis: 'y', segs: 16, x: -0.3, y: 0.45, color: STEEL, metallic: 0.85, roughness: 0.22},
  {name: 'actuator-cyl', shape: 'cyl', r: 0.14, len: 0.75, axis: 'y', segs: 18, x: -0.9, y: 1.75, color: GREEN, metallic: 0.75, roughness: 0.25},
  {name: 'impact-rig', w: 1.4, h: 2.1, d: 1.4, x: 1.4, y: 0, color: CHASSIS, metallic: 0.6, roughness: 0.35}
 ],
 'fg-01.glb': [
  {name: 'rack-base-a', w: 5.2, h: 0.18, d: 1.2, y: 0, z: -0.9, color: DARK},
  {name: 'rack-mid-a', w: 5.2, h: 0.12, d: 1.2, y: 1.0, z: -0.9, color: GREEN, metallic: 0.6, roughness: 0.32},
  {name: 'rack-top-a', w: 5.2, h: 0.12, d: 1.2, y: 1.95, z: -0.9, color: GREEN, metallic: 0.6, roughness: 0.32},
  {name: 'rack-base-b', w: 5.2, h: 0.18, d: 1.2, y: 0, z: 0.9, color: DARK},
  {name: 'rack-mid-b', w: 5.2, h: 0.12, d: 1.2, y: 1.0, z: 0.9, color: GREEN, metallic: 0.6, roughness: 0.32}
 ],
 'env-01.glb': [
  {name: 'env-cabinet', w: 1.1, h: 2.1, d: 0.9, y: 0, color: CHASSIS, metallic: 0.55, roughness: 0.38},
  {name: 'sensor-mast', shape: 'cyl', r: 0.06, len: 0.8, axis: 'y', segs: 14, y: 2.1, color: CYAN, metallic: 0.8, roughness: 0.2},
  {name: 'status-beacon', shape: 'cyl', r: 0.1, len: 0.18, axis: 'y', segs: 14, y: 2.9, color: GREEN, metallic: 0.3, roughness: 0.2}
 ],
 'cold-store-rack.glb': [
  {name: 'shelf-0', w: 1.8, h: 0.14, d: 4.4, y: 0, color: STEEL, metallic: 0.78, roughness: 0.28},
  {name: 'shelf-1', w: 1.8, h: 0.14, d: 4.4, y: 0.95, color: STEEL, metallic: 0.78, roughness: 0.28},
  {name: 'shelf-2', w: 1.8, h: 0.14, d: 4.4, y: 1.9, color: STEEL, metallic: 0.78, roughness: 0.28},
  {name: 'prepreg-roll-1', shape: 'cyl', r: 0.22, len: 1.5, axis: 'x', segs: 20, y: 1.3, z: -1.1, color: DARK, metallic: 0.2, roughness: 0.6},
  {name: 'prepreg-roll-2', shape: 'cyl', r: 0.22, len: 1.5, axis: 'x', segs: 20, y: 1.3, z: 0.9, color: DARK, metallic: 0.2, roughness: 0.6}
 ],
 'dock-pallet.glb': [
  {name: 'dock-frame', w: 0.45, h: 2.8, d: 3.0, x: -1.5, y: 0, color: AMBER, metallic: 0.55, roughness: 0.4},
  {name: 'pallet-1', w: 1.4, h: 0.18, d: 1.2, x: 0.4, y: 0, z: -0.7, color: CHASSIS, metallic: 0.2, roughness: 0.75},
  {name: 'crate-1', w: 1.2, h: 0.85, d: 1.0, x: 0.4, y: 0.18, z: -0.7, color: AMBER, metallic: 0.15, roughness: 0.65},
  {name: 'pallet-2', w: 1.4, h: 0.18, d: 1.2, x: 0.4, y: 0, z: 0.8, color: CHASSIS, metallic: 0.2, roughness: 0.75}
 ],
 'prep-bench.glb': [
  {name: 'bench-top-1', w: 2.6, h: 0.1, d: 1.4, y: 0.85, z: -1.0, color: STEEL, metallic: 0.72, roughness: 0.28},
  {name: 'bench-base-1', w: 2.4, h: 0.85, d: 1.2, y: 0, z: -1.0, color: DARK},
  {name: 'bench-top-2', w: 2.6, h: 0.1, d: 1.4, y: 0.85, z: 1.0, color: STEEL, metallic: 0.72, roughness: 0.28},
  {name: 'bench-base-2', w: 2.4, h: 0.85, d: 1.2, y: 0, z: 1.0, color: DARK}
 ],
 'store-rack.glb': [
  {name: 'tier-0', w: 5.8, h: 0.16, d: 1.2, y: 0.1, color: CHASSIS, metallic: 0.6, roughness: 0.4},
  {name: 'tier-1', w: 5.8, h: 0.16, d: 1.2, y: 1.1, color: CHASSIS, metallic: 0.6, roughness: 0.4},
  {name: 'tier-2', w: 5.8, h: 0.16, d: 1.2, y: 2.1, color: CHASSIS, metallic: 0.6, roughness: 0.4},
  {name: 'upright-l', w: 0.14, h: 2.8, d: 1.2, x: -2.85, y: 0, color: AMBER, metallic: 0.55, roughness: 0.4},
  {name: 'upright-r', w: 0.14, h: 2.8, d: 1.2, x: 2.85, y: 0, color: AMBER, metallic: 0.55, roughness: 0.4}
 ],
 'office-desk.glb': [
  {name: 'desk-a', w: 2.6, h: 0.76, d: 1.2, x: -1.6, y: 0, color: CHASSIS, metallic: 0.3, roughness: 0.55},
  {name: 'desk-b', w: 2.6, h: 0.76, d: 1.2, x: 1.6, y: 0, color: CHASSIS, metallic: 0.3, roughness: 0.55},
  {name: 'monitor-a', w: 0.75, h: 0.45, d: 0.06, x: -1.6, y: 0.86, z: -0.3, color: GLASS, metallic: 0.2, roughness: 0.12},
  {name: 'monitor-b', w: 0.75, h: 0.45, d: 0.06, x: 1.6, y: 0.86, z: -0.3, color: GLASS, metallic: 0.2, roughness: 0.12}
 ],
 'mcc-tool-booth.glb': [
  {name: 'mcc-panel', w: 2.4, h: 2.35, d: 1.0, x: -1.5, y: 0, color: AMBER, metallic: 0.62, roughness: 0.32},
  {name: 'tool-cabinet', w: 2.6, h: 2.0, d: 0.9, x: 1.5, y: 0, color: DARK, metallic: 0.55, roughness: 0.42},
  {name: 'service-bench', w: 4.4, h: 0.92, d: 1.2, y: 0, z: 1.9, color: CHASSIS, metallic: 0.5, roughness: 0.4}
 ]
};

const results = {};
for (const [filename, parts] of Object.entries(ASSETS)) {
 const outPath = join(OUT_DIR, filename);
 writeFileSync(outPath, buildGlb(filename.replace('.glb', ''), parts));
 results[filename] = statSync(outPath).size;
}
console.log(JSON.stringify(results, null, 2));
