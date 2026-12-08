/**
 * Gymnasium-Compatible Factory Twin RL Simulation Environment Contract.
 *
 * Exposes reset() / step(action) / observe() over a deterministic carbon-composites
 * factory scheduling & bottleneck simulation so offline RL (Stable-Baselines3 / PPO)
 * can train policies on CPU and export deterministic policy tables to R2.
 *
 * Strictly simulation-only: physicalOtActuationAuthorized is always false.
 */

export const TWIN_RL_ENV_VERSION = 'vaos.factory-twin-rl-env.v1';

export const TWIN_RL_ACTIONS = Object.freeze([
  'HOLD_SCHEDULE',
  'REBALANCE_CURING_OVEN',
  'PRIORITIZE_QA_BOTTLENECK',
  'SHIFT_LAYUP_CREW',
]);

export function createFactoryTwinRlEnv({ maxSteps = 20 } = {}) {
  let stepCount = 0;
  let state = null;

  function reset() {
    stepCount = 0;
    state = {
      curingQueue: 8,
      qaBacklog: 6,
      layupUtilization: 0.72,
      throughputUnits: 0,
      energyPenalty: 0,
    };
    return Object.freeze({
      observation: Object.freeze({ ...state }),
      info: Object.freeze({
        schemaVersion: TWIN_RL_ENV_VERSION,
        physicalOtActuationAuthorized: false,
      }),
    });
  }

  function step(action) {
    if (!state) reset();
    if (!TWIN_RL_ACTIONS.includes(action)) {
      const err = new Error(`TWIN_RL_ACTION_INVALID:${action}`);
      err.code = 'TWIN_RL_ACTION_INVALID';
      throw err;
    }

    stepCount += 1;
    let reward = 0;

    if (action === 'REBALANCE_CURING_OVEN') {
      const cleared = Math.min(state.curingQueue, 3);
      state.curingQueue -= cleared;
      state.throughputUnits += cleared;
      reward = cleared * 2.0 - 0.5;
    } else if (action === 'PRIORITIZE_QA_BOTTLENECK') {
      const cleared = Math.min(state.qaBacklog, 3);
      state.qaBacklog -= cleared;
      state.throughputUnits += cleared;
      reward = cleared * 2.2 - 0.4;
    } else if (action === 'SHIFT_LAYUP_CREW') {
      state.layupUtilization = Math.min(0.95, Math.round((state.layupUtilization + 0.08) * 100) / 100);
      state.curingQueue += 1;
      reward = 1.0;
    } else {
      reward = -0.2;
    }

    const terminated = state.curingQueue === 0 && state.qaBacklog === 0;
    const truncated = stepCount >= maxSteps;

    return Object.freeze({
      observation: Object.freeze({ ...state }),
      reward: Math.round(reward * 100) / 100,
      terminated,
      truncated,
      info: Object.freeze({
        stepCount,
        action,
        physicalOtActuationAuthorized: false,
      }),
    });
  }

  return Object.freeze({
    actionSpace: TWIN_RL_ACTIONS,
    reset,
    step,
  });
}
