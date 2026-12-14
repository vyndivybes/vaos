import {runFiniteCapacityEnergyScenario as simulate} from '../../apps/web/lib/finite-capacity-energy.mjs';

// Emit only simulated inputs and outcomes. Never query the live plant.
export function scenario(starts, staff) {
  if (![316, 330].includes(starts) || ![14, 15, 16, 18].includes(staff)) throw RangeError('Unqualified scenario');
  const {operations, production, energy, feasible, horizon, constraints} =
    simulate({requestedGrossStarts: starts, shiftLaborHeadcount: staff});
  const machines = [...new Set(operations.map(op => op.machineId))].sort();
  const assets = machines.map(id => ({
    thingId: 'vaos.scenario:' + id,
    attributes: {source: 'simulation', productionAuthorized: false},
    features: {schedule: {properties: {
      operations: operations.filter(op => op.machineId === id).length,
      horizonHours: horizon.totalHours
    }}}
  }));
  return {starts, staff, feasible, horizon, constraints, production, energy, assets, operations};
}
