import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');

test('Factory Command V5 exposes 3D X-Ray BIM, Cutaway shell, and shared spatial system', () => {
  const html = load('./factory-command-v5.html');
  assert.match(html, /href="\/vaos-spatial-system\.css"/);
  assert.match(html, /<option value="xray">X-Ray BIM \(3D\)<\/option>/);
  assert.match(html, /<option value="cutaway">Cutaway shell<\/option>/);

  const scene = load('./factory-command-v5-scene.mjs');
  assert.match(scene, /function applySpatialInspection\(mode\)/);
  assert.match(scene, /activeMode==='xray'/);
  assert.match(scene, /activeMode==='cutaway'/);

  const main = load('./factory-command-v5.mjs');
  assert.match(main, /spatial-kpi-card/);
  assert.match(main, /data-spatial-enter/);
});
