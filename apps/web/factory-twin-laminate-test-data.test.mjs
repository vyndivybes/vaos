import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOVERNANCE_STATUS,
  TEMPORARY_STEP_REFERENCE,
  TORAY_TECHNICAL_DATASHEETS,
  REV1_FRAME_AND_FORK_ZONES,
  buildTestLaminateSchedule
} from './factory-twin-laminate-test-data.mjs';
import { createProductViewerState } from './factory-twin-product-viewer.mjs';
import { analyzeLaminate } from './factory-twin-clt-engine.mjs';

test('temporary STEP reference is explicitly flagged for post-upgrade replacement', () => {
  assert.equal(TEMPORARY_STEP_REFERENCE.filename, 'VYNDI_R56_VAEA_M_v16_SHIMANO_FLATMOUNT_TARMAC_CLAMP.step');
  assert.equal(TEMPORARY_STEP_REFERENCE.replaceAfterUpgrade, true);
  assert.equal(TEMPORARY_STEP_REFERENCE.sha256.length, 64);
  assert.equal(TEMPORARY_STEP_REFERENCE.frameAndForkEntities.length, 9);
});

test('all four Toray datasheets capture verified E1 lot averages and flag unverified CLT transverse inputs', () => {
  assert.equal(TORAY_TECHNICAL_DATASHEETS.T700S.composite.E1Pa, 134e9);
  assert.equal(TORAY_TECHNICAL_DATASHEETS.T800H.composite.E1Pa, 168e9);
  assert.equal(TORAY_TECHNICAL_DATASHEETS.T300.composite.E1Pa, 140e9);
  assert.equal(TORAY_TECHNICAL_DATASHEETS.M40J.composite.E1Pa, 226e9);
  for (const grade of ['T700S', 'T800H', 'T300', 'M40J']) {
    assert.equal(TORAY_TECHNICAL_DATASHEETS[grade].lotAverageOnly, true);
    assert.ok(TORAY_TECHNICAL_DATASHEETS[grade].unverifiedCltInputs.includes('E2'));
    assert.ok(TORAY_TECHNICAL_DATASHEETS[grade].unverifiedCltInputs.includes('G12'));
    assert.ok(TORAY_TECHNICAL_DATASHEETS[grade].unverifiedCltInputs.includes('nu12'));
  }
});

test('Rev-1 frame and fork zones build valid CLT test schedules under MATERIAL-01 OPEN governance', () => {
  assert.deepEqual(Object.keys(REV1_FRAME_AND_FORK_ZONES), ['DT', 'TT', 'ST', 'CSR', 'CSL', 'SS', 'BB', 'FS', 'FC', 'FB']);
  const schedule = buildTestLaminateSchedule({ zone: 'DT', grade: 'T800H' });
  assert.equal(schedule.governance.materialGate, GOVERNANCE_STATUS.materialGate);
  assert.equal(schedule.governance.releaseState, 'NOT_PRODUCTION_RELEASE');
  assert.equal(schedule.plies.length, 9);
  const viewer = createProductViewerState({
    components: [{ id: 'frame' }, { id: 'fork' }],
    schedule,
    laminateEngine: { analyzeLaminate },
    evidenceState: 'SYNTHETIC'
  });
  const res = viewer.computeLaminate(schedule, { Nx: 1000, Ny: 0, Nxy: 0, Mx: 0, My: 0, Mxy: 0 });
  assert.equal(res.status, 'OK');
  assert.ok(res.abd.A[0][0] > 0);
  assert.ok(res.abd.D[0][0] > 0);
});
