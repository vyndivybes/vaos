import { buildDeck } from './deck.mjs';
import { runDeck, sha256 } from './runner.mjs';

const loadCases = new Map([
  ['ISO4210_HORIZONTAL_LOADING_SCREEN', 1200],
  ['UNI_AXIAL_STRETCH_CALIBRATION', 1000]
]);

export async function analyzeWithCalculiX({
  jobId, loadCaseId, plies, materials, definitionSha256, cadSha256,
  plyBookRevision, forceDryRun = false, mesh
}) {
  if (typeof jobId !== 'string' || !/^[\w-]{1,80}$/.test(jobId) ||
      ![definitionSha256, cadSha256].every(value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)) ||
      typeof plyBookRevision !== 'string' || !plyBookRevision.trim()) {
    throw new Error('Job ID and sealed definition, CAD and ply provenance required');
  }
  const magnitude_N = loadCases.get(loadCaseId);
  if (!magnitude_N) throw new Error('Unsupported coupon load case');
  if (!Array.isArray(plies) || plies.length > 256) throw new Error('Invalid coupon ply stack');
  const { inpText, meta } = buildDeck({ jobId, loadCase: { id: loadCaseId, magnitude_N }, plies, materials, mesh });
  const run = await runDeck(inpText, meta.nodes, forceDryRun);
  const body = {
    schema_version: 'VAOS_SOLVER_RECEIPT_V1',
    solver: 'CalculiX', model: 'RECT_S8R_COUPON', jobId, loadCaseId,
    definitionSha256, cadSha256, plyBookRevision,
    inpSha256: sha256(inpText), frdSha256: run.frdSha256 ?? null,
    status: run.status, reason: run.reason ?? null,
    productionWriteAuthorized: false, physicalReleaseAuthorized: false, actuationAuthorized: false
  };
  const receipt = { ...body, receiptSha256: sha256(JSON.stringify(body)) };
  return {
    receipt, inpText, frd: run.frd ?? null,
    productTwinOverlay: {
      overlayStatus: 'NO_APPROVED_SOLVER_DATA',
      reason: 'RECT_S8R_COUPON_HAS_NO_PRODUCT_MESH_MAPPING',
      jobId, scalars: null
    },
    couponStress: run.stress
      ? meta.nodes.map(({ id, x, y, z }) => [x, y, z, run.stress.get(id)])
      : null
  };
}
