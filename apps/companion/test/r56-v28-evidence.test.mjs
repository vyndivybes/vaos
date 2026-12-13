import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateAssemblyReceipt } from '../freecad-assembly.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const v28Dir = resolve(root, 'digital-thread/reviews/r56-v28');

test('R56 V28 approved frameset manifest records 52/52 valid closed solids and Rev 5.3.8/5.4 governance', () => {
  const manifest = JSON.parse(readFileSync(resolve(v28Dir, 'V28_configuration_manifest.json'), 'utf8'));
  assert.equal(manifest.status, 'FOUNDER_APPROVED_FRAMESET_BASELINE');
  assert.equal(manifest.productionAuthorized, false);
  assert.equal(manifest.iso4210Certified, false);
  assert.equal(manifest.master_step.solids, 52);
  assert.equal(manifest.master_step.shells, 52);
  assert.equal(manifest.master_step.all_solids_valid, true);
  assert.equal(manifest.master_step.all_solids_closed, true);
  assert.equal(manifest.master_step.roundtrip_solids, 52);
  assert.ok(manifest.master_step.roundtrip_volume_deviation_pct < 0.1);
  assert.match(manifest.master_step.sha256, /^[a-f0-9]{64}$/);
});

test('R56 V28 modular assembly receipt passes companion validateAssemblyReceipt contract', () => {
  const receipt = JSON.parse(readFileSync(resolve(v28Dir, 'V28_ASSEMBLY_QUALIFICATION_RECEIPT.json'), 'utf8'));
  const result = validateAssemblyReceipt(receipt);
  assert.equal(result.status, 'DEVELOPMENT_CANDIDATE');
  assert.equal(result.productionAuthorized, false);
  assert.equal(receipt.solids, 4);
  assert.equal(receipt.roundtrip_solids, 4);
});

test('R56 V28 CalculiX screening FEA receipt records genuine 3D C3D4 meshes and honest non-certified status', () => {
  const fea = JSON.parse(readFileSync(resolve(v28Dir, 'V28_CALCULIX_SCREENING_FEA_RECEIPT.json'), 'utf8'));
  for (const key of ['frame', 'fork']) {
    const entry = fea[key];
    assert.equal(entry.solver, 'CalculiX');
    assert.equal(entry.mesher, 'Gmsh');
    assert.equal(entry.element_type, 'C3D4');
    assert.ok(entry.nodes > 10000);
    assert.ok(entry.elements > 50000);
    assert.ok(entry.peak_von_mises_mpa > 0);
    assert.ok(entry.max_displacement_mm > 0);
    assert.match(entry.inp_sha256, /^[a-f0-9]{64}$/);
    assert.match(entry.frd_sha256, /^[a-f0-9]{64}$/);
    assert.equal(entry.status, 'SCREENING_SOLVED_NOT_ISO4210_CERTIFIED');
  }
});

test('companion server includes FreeCAD 26.3 bundled ccx.exe and freecadcmd.exe lookup paths', () => {
  const src = readFileSync(resolve(root, 'apps/companion/server.mjs'), 'utf8');
  assert.match(src, /FreeCAD 26\.3\\\\bin\\\\ccx\.exe/);
  assert.match(src, /FreeCAD 26\.3\\\\bin\\\\freecadcmd\.exe/);
});
