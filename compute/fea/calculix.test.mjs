import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeWithCalculiX } from '../../packages/calculix-solver/index.mjs';
import { parseCouponStress } from '../../packages/calculix-solver/runner.mjs';
import { createDefinition, sealDefinition } from '../../apps/web/engineering-thread.mjs';
import { analyzeEngineeringThread } from './engineering-thread.mjs';

const request = {
  jobId: 'frame-hload-001',
  loadCaseId: 'ISO4210_HORIZONTAL_LOADING_SCREEN',
  definitionSha256: 'a'.repeat(64),
  cadSha256: 'b'.repeat(64),
  plyBookRevision: 'Rev-1',
  forceDryRun: true,
  mesh: { nx: 2, ny: 1, lengthMm: 200, widthMm: 40 },
  plies: [{ angleDeg: 0, thicknessMm: 0.2, material: 'T700' }],
  materials: { T700: { E1: 135000, E2: 10000, E3: 10000, nu12: 0.3, nu13: 0.3, nu23: 0.3, G12: 5000, G13: 5000, G23: 3500 } }
};

test('dry coupon produces a sealed receipt and conforming S8R elements without product stresses', async () => {
  const result = await analyzeWithCalculiX(request);
  const elements = result.inpText.split('*ELEMENT, TYPE=S8R, ELSET=EALL\n')[1]
    .split('\n*')[0].split('\n').map(line => line.split(', ').slice(1));
  assert.equal(elements.length, 2);
  assert.equal(elements[0].filter(id => elements[1].includes(id)).length, 3);
  assert.equal(result.receipt.status, 'DRY_RUN');
  assert.match(result.receipt.receiptSha256, /^[a-f0-9]{64}$/);
  assert.equal(result.receipt.physicalReleaseAuthorized, false);
  assert.equal(result.productTwinOverlay.overlayStatus, 'NO_APPROVED_SOLVER_DATA');
});

test('reads fixed-width FRD stress and rejects incomplete output', () => {
  const row = ' -1' + String(1).padStart(10) +
    [100, -50, 0, 0, 0, 0].map(value => value.toExponential(5).padStart(12)).join('');
  const field = '    2C  1\n' + row.slice(0, 49) + '\n -3\n -4  STRESS      6    1\n' + row;
  assert.equal(parseCouponStress(field, [1]), null);
  assert.ok(Math.abs(parseCouponStress(field + '\n -3', [1])[0][3] - Math.sqrt(17500)) < 1e-10);
  assert.equal(parseCouponStress(field + '\n -3', [1, 2]), null);
  const expanded = row.slice(0, 3) + String(2).padStart(10) + row.slice(13);
  const expandedField = '    2C  2\n' + row.slice(0, 49) + '\n' + expanded.slice(0, 49) +
    '\n -3\n -4  STRESS      6    1\n' + row + '\n' + expanded + '\n -3';
  assert.equal(parseCouponStress(expandedField, [1]).length, 2);
});

test('thread adapter verifies snapshot and uses the explicitly selected patch and side', async () => {
  const ply = { materialId: 'T700', patchId: 'tube', side: 'BOTH', thicknessMm: 0.2, quantity: 1 };
  const definition = createDefinition({
    configurationId: 'frame', revision: 'Rev-1', size: 'M', cadSha256: request.cadSha256,
    plyBook: { schema: 'VYNDI_PLY_BOOK_V1', configurationId: 'frame', revision: 'Rev-1', plies: [
      { ...ply, id: 'outer', orientationDeg: 0, layupOrder: 1, surface: 'OML' },
      { ...ply, id: 'inner', orientationDeg: 45, layupOrder: 2, surface: 'IML' }
    ] },
    materialCards: { T700: { E1MPa: 135000, E2MPa: 10000, G12MPa: 5000, nu12: 0.3 } }
  });
  const packet = await sealDefinition(definition);
  const input = { ...request, packet, patchId: 'tube', side: 'LEFT', outOfPlaneByMaterial: request.materials };
  const result = await analyzeEngineeringThread(input);
  assert.equal(result.receipt.definitionSha256, packet.sha256);
  assert.match(result.inpText, /ORI_1/);
  await assert.rejects(analyzeEngineeringThread({ ...input, packet: { ...packet, sha256: '0'.repeat(64) } }), /digest/);
});
