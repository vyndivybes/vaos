import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspectExternalSolvers, findOpenModelicaCmd } from '../external-solvers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

test('V28 hollow-shell orthotropic composite FEA receipt records real S3 orthotropic solves and honest non-certified status', () => {
  const receipt = JSON.parse(
    readFileSync(resolve(root, 'digital-thread/reviews/r56-v28/V28_COMPOSITE_SHELL_ORTHOTROPIC_FEA_RECEIPT.json'), 'utf8')
  );
  for (const key of ['frame', 'fork']) {
    const entry = receipt[key];
    assert.equal(entry.solver, 'CalculiX');
    assert.equal(entry.mesher, 'Gmsh');
    assert.equal(entry.element_type, 'S3_HOLLOW_ORTHOTROPIC_SHELL');
    assert.equal(entry.status, 'HOLLOW_ORTHOTROPIC_SHELL_SOLVED_NOT_ISO4210_CERTIFIED');
    assert.ok(entry.nodes > 5000);
    assert.ok(entry.elements > 10000);
    assert.ok(entry.total_wall_thickness_mm >= 0.8 && entry.total_wall_thickness_mm <= 3.0);
    assert.ok(entry.max_displacement_mm > 0.1);
    assert.ok(entry.peak_von_mises_mpa > 10);
    assert.ok(entry.worst_p99_reserve_factor > 1.0);
    assert.match(entry.inp_sha256, /^[a-f0-9]{64}$/);
    assert.match(entry.frd_sha256, /^[a-f0-9]{64}$/);
  }
});

test('external-solvers fails closed when binaries and WSL distros are absent', async () => {
  const health = await inspectExternalSolvers({
    env: {},
    exists: () => false,
    run: async () => ({ stdout: '' }),
    platform: 'win32',
    findFreecad: () => null,
    findCalculix: () => null,
  });
  assert.equal(health.ok, true);
  assert.equal(health.productionAuthorized, false);
  assert.equal(health.failClosed, true);
  assert.equal(health.native.openmodelica.available, false);
  assert.equal(health.wsl.solvers.openfoam.available, false);
  assert.equal(health.wsl.solvers.ros2.available, false);
  assert.equal(health.wsl.solvers.gazebo.available, false);
  assert.equal(health.wsl.solvers.openplc.available, false);
});

test('external-solvers detects OpenModelica and WSL2 solvers when present', async () => {
  const omcPath = 'C:\\Program Files\\OpenModelica1.26.3-64bit\\bin\\omc.exe';
  assert.equal(findOpenModelicaCmd({}, p => p === omcPath), omcPath);
  const health = await inspectExternalSolvers({
    env: {},
    platform: 'win32',
    exists: p => p === omcPath,
    run: async (_cmd, args) => {
      if (args.includes('-l')) return { stdout: 'Ubuntu-24.04\r\n' };
      if (args.includes('simpleFoam')) return { stdout: '/usr/bin/simpleFoam\n' };
      throw new Error('not found');
    },
    findFreecad: () => 'C:\\Program Files\\FreeCAD 26.3\\bin\\freecadcmd.exe',
    findCalculix: () => 'C:\\Program Files\\FreeCAD 26.3\\bin\\ccx.exe',
  });
  assert.equal(health.native.openmodelica.available, true);
  assert.equal(health.native.calculix.available, true);
  assert.equal(health.wsl.distro, 'Ubuntu-24.04');
  assert.equal(health.wsl.solvers.openfoam.available, true);
  assert.equal(health.wsl.solvers.ros2.available, false);
});
