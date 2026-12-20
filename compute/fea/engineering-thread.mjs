import { patchSchedule, verifyDefinition } from '../../apps/web/engineering-thread.mjs';
import { analyzeWithCalculiX } from '../../packages/calculix-solver/index.mjs';

export async function analyzeEngineeringThread({
  packet, patchId, side, outOfPlaneByMaterial, jobId, loadCaseId, forceDryRun, mesh
}) {
  const definition = await verifyDefinition(packet);
  const schedule = patchSchedule(definition, patchId, side);
  if (schedule.status !== 'DEVELOPMENT') {
    throw new Error(schedule.reason ?? 'Engineering thread layup is on hold');
  }
  const materials = {};
  const plies = schedule.plies.map(({ angleDeg, thicknessMm, material, materialId }) => {
    const extra = Object.hasOwn(outOfPlaneByMaterial ?? {}, materialId)
      ? outOfPlaneByMaterial[materialId] : {};
    const { E3, G13, G23, nu13, nu23 } = extra;
    const { E1, E2, G12, nu12 } = material;
    const name = 'M_' + Object.keys(materials).length;
    materials[name] = { E1: E1 / 1e6, E2: E2 / 1e6, G12: G12 / 1e6, nu12, E3, G13, G23, nu13, nu23 };
    return { angleDeg, thicknessMm, material: name };
  });
  return analyzeWithCalculiX({
    jobId, loadCaseId, forceDryRun, mesh, plies, materials,
    definitionSha256: packet.sha256, cadSha256: definition.cadSha256,
    plyBookRevision: definition.plyRevision
  });
}
