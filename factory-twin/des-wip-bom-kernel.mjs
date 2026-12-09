export const SAFETY_LOCKS = Object.freeze({
  surveyCertified: false,
  productionWriteAuthorized: false,
  actuationEnabled: false,
});

export const DEFAULT_VARIANTS = Object.freeze([
  { sku: 'ROAD-S', mouldFamily: 'ROAD', mixWeight: 0.2, cycleMultiplier: 0.95 },
  { sku: 'ROAD-M', mouldFamily: 'ROAD', mixWeight: 0.3, cycleMultiplier: 1.0 },
  { sku: 'ROAD-L', mouldFamily: 'ROAD', mixWeight: 0.15, cycleMultiplier: 1.05 },
  { sku: 'GRAVEL-M', mouldFamily: 'GRAVEL', mixWeight: 0.2, cycleMultiplier: 1.08 },
  { sku: 'GRAVEL-L', mouldFamily: 'GRAVEL', mixWeight: 0.15, cycleMultiplier: 1.12 },
]);

export const BASELINE_CONFIG = Object.freeze({
  seed: 20261210,
  replications: 25,
  operatingHoursPerMonth: 416,
  yieldRate: 0.94,
  calibrationStatus: 'ASSUMED',
  servers: {
    layup: 8,
    mouldPool: 10,
    curePress: 6,
    cncTrim: 4,
    paintFinish: 6,
    qcAssembly: 5,
  },
  stageCycleHours: {
    layup: 10.0,
    mouldPool: 22.5,
    curePress: 9.0,
    cncTrim: 5.5,
    paintFinish: 8.0,
    qcAssembly: 4.5,
  },
  wipCaps: {
    preMould: Infinity,
    preCure: Infinity,
    preCnc: Infinity,
    prePaint: Infinity,
    preQc: Infinity,
  },
  bomKitInventory: null,
  maintenance: {
    plannedPmHoursPerMonth: 0,
    mtbfHours: Infinity,
    mttrHours: 0,
  },
  variants: DEFAULT_VARIANTS,
});

function createPrng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleNormal(rng, mean, cv = 0.06) {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.max(mean * 0.65, mean * (1 + cv * z));
}

function pickVariant(rng, variants) {
  const total = variants.reduce((s, v) => s + (v.mixWeight || 0), 0);
  if (total <= 0) return variants[0];
  let r = rng() * total;
  for (const v of variants) {
    r -= v.mixWeight || 0;
    if (r <= 0) return v;
  }
  return variants[variants.length - 1];
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

function runSingleMonth(config, rng) {
  const stages = ['layup', 'mouldPool', 'curePress', 'cncTrim', 'paintFinish', 'qcAssembly'];
  const capKeys = [null, 'preMould', 'preCure', 'preCnc', 'prePaint', 'preQc'];

  const plannedPm = Math.max(0, config.maintenance?.plannedPmHoursPerMonth || 0);
  const mtbf = config.maintenance?.mtbfHours ?? Infinity;
  const mttr = Math.max(0, config.maintenance?.mttrHours || 0);
  const unplannedRatio = Number.isFinite(mtbf) && mtbf > 0 ? mttr / (mtbf + mttr) : 0;
  const effectiveHours = Math.max(1, (config.operatingHoursPerMonth - plannedPm) * (1 - unplannedRatio));

  const kits = config.bomKitInventory
    ? {
        prepregPlyKits: Math.max(0, config.bomKitInventory.prepregPlyKits ?? 0),
        resinConsumables: Math.max(0, config.bomKitInventory.resinConsumables ?? 0),
        hardwareInserts: Math.max(0, config.bomKitInventory.hardwareInserts ?? 0),
        frameForkSubKits: Math.max(0, config.bomKitInventory.frameForkSubKits ?? 0),
      }
    : null;

  const serverFreeAt = {};
  const busyHours = {};
  const blockedUnits = {};
  const peakWip = {};
  const queues = {};

  for (const st of stages) {
    const count = Math.max(1, Math.floor(config.servers[st] || 1));
    serverFreeAt[st] = Array(count).fill(0);
    busyHours[st] = 0;
    blockedUnits[st] = 0;
    peakWip[st] = 0;
    queues[st] = 0;
  }

  let kitStockouts = 0;
  let startedOrders = 0;
  let completedUnits = 0;
  let saleableUnits = 0;
  const skuCompletions = {};
  const mouldFamilyStarts = {};

  const maxOrders = 2000;
  for (let i = 0; i < maxOrders; i++) {
    let layupIdx = 0;
    for (let s = 1; s < serverFreeAt.layup.length; s++) {
      if (serverFreeAt.layup[s] < serverFreeAt.layup[layupIdx]) layupIdx = s;
    }
    const releaseTime = serverFreeAt.layup[layupIdx];
    const earliestMould = Math.min(...serverFreeAt.mouldPool);
    if (releaseTime >= effectiveHours || earliestMould + config.stageCycleHours.mouldPool >= effectiveHours) break;

    if (kits) {
      if (
        kits.prepregPlyKits <= 0 ||
        kits.resinConsumables <= 0 ||
        kits.hardwareInserts <= 0 ||
        kits.frameForkSubKits <= 0
      ) {
        kitStockouts += 1;
        break;
      }
      kits.prepregPlyKits -= 1;
      kits.resinConsumables -= 1;
      kits.hardwareInserts -= 1;
      kits.frameForkSubKits -= 1;
    }

    const variant = pickVariant(rng, config.variants);
    startedOrders += 1;
    mouldFamilyStarts[variant.mouldFamily] = (mouldFamilyStarts[variant.mouldFamily] || 0) + 1;

    let currentTime = releaseTime;
    let finishedMonth = true;

    for (let sIdx = 0; sIdx < stages.length; sIdx++) {
      const st = stages[sIdx];
      const capKey = capKeys[sIdx];
      const wipCap = capKey ? (config.wipCaps?.[capKey] ?? Infinity) : Infinity;

      const pool = serverFreeAt[st];
      let chosen = 0;
      for (let k = 1; k < pool.length; k++) {
        if (pool[k] < pool[chosen]) chosen = k;
      }

      if (pool[chosen] > currentTime) {
        queues[st] += 1;
        if (queues[st] > peakWip[st]) peakWip[st] = queues[st];
        if (Number.isFinite(wipCap) && queues[st] > wipCap) {
          const prevStage = stages[sIdx - 1];
          blockedUnits[prevStage] += 1;
          const blockPenalty = (pool[chosen] - currentTime) * 0.5;
          currentTime = pool[chosen] + blockPenalty;
          queues[st] = wipCap;
        }
      } else if (queues[st] > 0) {
        queues[st] = Math.max(0, queues[st] - 1);
      }

      const start = Math.max(currentTime, pool[chosen]);
      const baseCycle = config.stageCycleHours[st] * (variant.cycleMultiplier || 1.0);
      const duration = sampleNormal(rng, baseCycle, 0.05);
      const end = start + duration;

      if (end > effectiveHours) {
        finishedMonth = false;
        break;
      }

      pool[chosen] = end;
      busyHours[st] += duration;
      currentTime = end;
    }

    if (finishedMonth) {
      completedUnits += 1;
      skuCompletions[variant.sku] = (skuCompletions[variant.sku] || 0) + 1;
      if (rng() <= (config.yieldRate ?? 0.94)) {
        saleableUnits += 1;
      }
    }
  }

  const utilization = {};
  let bottleneckStage = stages[0];
  let maxUtil = -1;
  for (const st of stages) {
    const cap = Math.max(1, Math.floor(config.servers[st] || 1)) * effectiveHours;
    const util = Number(Math.min(1, busyHours[st] / cap).toFixed(4));
    utilization[st] = util;
    if (util > maxUtil) {
      maxUtil = util;
      bottleneckStage = st;
    }
  }

  return {
    startedOrders,
    completedUnits,
    saleableUnits,
    kitStockouts,
    bottleneckStage,
    utilization,
    blockedUnits,
    peakWip,
    skuCompletions,
    mouldFamilyStarts,
  };
}

export function runFactoryDes(overrides = {}) {
  const config = {
    ...BASELINE_CONFIG,
    ...overrides,
    servers: { ...BASELINE_CONFIG.servers, ...(overrides.servers || {}) },
    stageCycleHours: { ...BASELINE_CONFIG.stageCycleHours, ...(overrides.stageCycleHours || {}) },
    wipCaps: { ...BASELINE_CONFIG.wipCaps, ...(overrides.wipCaps || {}) },
    maintenance: { ...BASELINE_CONFIG.maintenance, ...(overrides.maintenance || {}) },
    variants: overrides.variants || BASELINE_CONFIG.variants,
  };

  const rng = createPrng(config.seed);
  const runs = [];
  for (let r = 0; r < config.replications; r++) {
    runs.push(runSingleMonth(config, rng));
  }

  const saleableSorted = runs.map((r) => r.saleableUnits).sort((a, b) => a - b);
  const p10 = percentile(saleableSorted, 0.1);
  const p50 = percentile(saleableSorted, 0.5);
  const p90 = percentile(saleableSorted, 0.9);
  const pAtLeast300 = Number(
    (runs.filter((r) => r.saleableUnits >= 300).length / Math.max(1, runs.length)).toFixed(4)
  );

  const stages = Object.keys(config.servers);
  const meanUtilization = {};
  const totalBlockedUnits = {};
  const maxPeakWip = {};
  for (const st of stages) {
    meanUtilization[st] = Number(
      (runs.reduce((s, r) => s + r.utilization[st], 0) / Math.max(1, runs.length)).toFixed(4)
    );
    totalBlockedUnits[st] = runs.reduce((s, r) => s + r.blockedUnits[st], 0);
    maxPeakWip[st] = Math.max(...runs.map((r) => r.peakWip[st]));
  }

  const bottleneckStage = Object.entries(meanUtilization).sort((a, b) => b[1] - a[1])[0][0];
  const totalKitStockouts = runs.reduce((s, r) => s + r.kitStockouts, 0);

  return {
    ...SAFETY_LOCKS,
    dataLabel: config.calibrationStatus === 'CALIBRATED' ? 'CALIBRATED_SCENARIO' : 'UNVERIFIED_SCENARIO',
    calibrationStatus: config.calibrationStatus,
    seed: config.seed,
    replications: config.replications,
    p10SaleablePerMonth: p10,
    p50SaleablePerMonth: p50,
    p90SaleablePerMonth: p90,
    pAtLeast300,
    bottleneckStage,
    meanUtilization,
    totalBlockedUnits,
    maxPeakWip,
    totalKitStockouts,
    sampleRunSkuCompletions: runs[0]?.skuCompletions || {},
    sampleRunMouldFamilyStarts: runs[0]?.mouldFamilyStarts || {},
  };
}

export function solveCapacityForTarget({
  targetMonthlyUnits = 300,
  seed = BASELINE_CONFIG.seed,
  replications = 15,
  wipCaps = BASELINE_CONFIG.wipCaps,
  mouldPoolRange = [10, 14, 18, 22, 26],
  layupRange = [8, 12, 16],
  curePressRange = [6, 8, 10],
} = {}) {
  const candidates = [];

  for (const mouldPool of mouldPoolRange) {
    for (const layup of layupRange) {
      for (const curePress of curePressRange) {
        const servers = {
          ...BASELINE_CONFIG.servers,
          layup,
          mouldPool,
          curePress,
          cncTrim: Math.max(4, Math.ceil(mouldPool / 4)),
          paintFinish: Math.max(6, Math.ceil(mouldPool / 3)),
          qcAssembly: Math.max(5, Math.ceil(mouldPool / 4)),
        };
        const res = runFactoryDes({ seed, replications, wipCaps, servers });
        const totalServers = Object.values(servers).reduce((a, b) => a + b, 0);
        const pAtTarget =
          targetMonthlyUnits === 300
            ? res.pAtLeast300
            : res.p50SaleablePerMonth >= targetMonthlyUnits
              ? 0.5
              : 0;

        candidates.push({
          servers,
          totalServers,
          p50SaleablePerMonth: res.p50SaleablePerMonth,
          p90SaleablePerMonth: res.p90SaleablePerMonth,
          pAtTarget,
          bottleneckStage: res.bottleneckStage,
          maxPeakWip: res.maxPeakWip,
        });
      }
    }
  }

  candidates.sort((a, b) => a.totalServers - b.totalServers || b.p50SaleablePerMonth - a.p50SaleablePerMonth);
  return {
    ...SAFETY_LOCKS,
    targetMonthlyUnits,
    evaluatedCount: candidates.length,
    minFeasibleP50: candidates.find((c) => c.pAtTarget >= 0.5) || null,
    minFeasibleP90: candidates.find((c) => c.pAtTarget >= 0.9) || null,
  };
}
