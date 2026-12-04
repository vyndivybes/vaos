import {mkdir, writeFile} from 'node:fs/promises';
import engine from '../../apps/web/factory-twin-enhanced-des.cjs';
import {buildEnhancedScenarioParams} from '../../apps/web/factory-twin-enhanced-scenario.mjs';

const directory = new URL('../../apps/web/assets/factory-replay/', import.meta.url);
const kinds = ['STAGE_START', 'STAGE_RESUME', 'STAGE_PAUSE', 'STAGE_COMPLETE',
  'MACHINE_FAILURE', 'REPAIR_COMPLETE', 'PM_START', 'PM_COMPLETE'];
await mkdir(directory, {recursive: true});
for (const [name, scenario] of [['nominal', 'NOMINAL_300_CONSTRAINED'],
  ['quality-stress', 'QUALITY_STRESS_300_CONSTRAINED']]) {
  const params = buildEnhancedScenarioParams(scenario);
  const result = engine.runEventDrivenSimulation({...params, recordEvents: true});
  if (!result.conserved) throw new Error('Replay conservation failed');
  const byEquipment = Map.groupBy(result.eventLog, event => event.equipmentId);
  const equipment = params.equipment.map(({equipmentId, stage}) => ({
    id: equipmentId,
    stage,
    events: (byEquipment.get(equipmentId) ?? []).map(event => [
      event.timeMin, kinds.indexOf(event.kind), event.operatorId ?? null, event.jobId ?? null,
      event.kind === 'STAGE_PAUSE' ? event.detail : null
    ])
  }));
  if (equipment.some(machine => machine.events.some(event => event[1] < 0))) {
    throw new Error('Unsupported equipment event');
  }
  const content = {
    scenario, seed: params.seed, horizon: params.workingDays * 1440, kinds, equipment,
    grossStarts: result.grossStarts, saleable: result.completedSaleableBicycles,
    samples: result.destructiveSamplesTaken, conserved: result.conserved
  };
  await writeFile(new URL(name + '.json', directory), JSON.stringify(content) + '\n');
}
