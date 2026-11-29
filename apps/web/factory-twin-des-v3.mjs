/**
 * Wave 1 — Multi-shift Stochastic Discrete-Event Simulation (DES) kernel for VAOS Factory Twin.
 * Models empirical cycle-time variance, inter-shift WIP carryover, finite mould-pool blocking,
 * batch curing, setup/changeover penalties, and probabilistic QA rework/scrap loops.
 * Strictly scenario-only: never claims physical plant telemetry or production write authority.
 */

const AUTHORITY = Object.freeze({
  physicalFactoryVerified: false,
  productionWriteAuthorized: false,
  actionAuthorized: false,
  calibratedToPlant: false,
});

const hold = (reason) => Object.freeze({
  kind: 'STOCHASTIC_DES_V3',
  status: 'HOLD',
  reason,
  ...AUTHORITY,
});

export const DEFAULT_DES_STAGES = Object.freeze([
  Object.freeze({ id: 'cutting', name: 'Laser ply cutting', meanMinutes: 20, cv: 0.12, servers: 1, setupMinutes: 8 }),
  Object.freeze({ id: 'layup', name: 'Composite layup (mould-bound)', meanMinutes: 65, cv: 0.18, servers: 3, setupMinutes: 12, usesMould: true }),
  Object.freeze({ id: 'curing', name: 'Autoclave batch cure', meanMinutes: 165, cv: 0.06, servers: 1, batchSize: 6, usesMould: true }),
  Object.freeze({ id: 'dressing', name: 'Demould, CNC trim & dress', meanMinutes: 35, cv: 0.15, servers: 2, releasesMould: true }),
  Object.freeze({ id: 'paint', name: 'Surface prep & paint', meanMinutes: 45, cv: 0.14, servers: 2, setupMinutes: 15 }),
  Object.freeze({ id: 'assembly', name: 'Final bicycle assembly', meanMinutes: 90, cv: 0.16, servers: 4 }),
  Object.freeze({ id: 'finalQA', name: 'Final inspection & torque QA', meanMinutes: 25, cv: 0.12, servers: 1 }),
]);

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleLognormal(mean, cv, rng) {
  if (cv <= 0) return mean;
  const u1 = Math.max(1e-9, rng());
  const u2 = Math.max(1e-9, rng());
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const sigma2 = Math.log(1 + cv * cv);
  const sigma = Math.sqrt(sigma2);
  const mu = Math.log(mean) - 0.5 * sigma2;
  return Math.max(1, Math.min(mean * 6, Math.exp(mu + sigma * z)));
}

function validInt(v, min, max) {
  return Number.isSafeInteger(v) && v >= min && v <= max;
}

function validNum(v, min, max) {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

function runSingleReplication(config, rng) {
  const {
    shifts,
    warmupShifts,
    shiftMinutes,
    kitsPerShift,
    mouldCount,
    mouldTurnaroundMinutes,
    firstPassYield,
    reworkRecoveryProb,
    maxReworkPasses,
    productMixAlternation,
    stages,
  } = config;

  const horizon = shifts * shiftMinutes;
  const warmupEnd = warmupShifts * shiftMinutes;

  const serverFreeAt = stages.map((s) => Array(s.servers).fill(0));
  const lastModelByServer = stages.map((s) => Array(s.servers).fill(null));
  const stageBusyTime = stages.map(() => 0);
  const stageCompleted = stages.map(() => 0);
  const stageBlockedWait = stages.map(() => 0);

  const mouldFreeAt = Array(mouldCount).fill(0);
  let mouldWaitTotal = 0;

  const totalJobs = shifts * kitsPerShift;
  const jobs = [];
  for (let s = 0; s < shifts; s++) {
    const releaseTime = s * shiftMinutes;
    for (let k = 0; k < kitsPerShift; k++) {
      const idx = s * kitsPerShift + k;
      const model = productMixAlternation && idx % 3 === 2 ? 'Gravel' : 'Road';
      jobs.push({
        id: idx + 1,
        model,
        releaseTime,
        readyAt: releaseTime,
        mouldIndex: -1,
        reworkCount: 0,
        status: 'ACTIVE',
        completedAt: null,
      });
    }
  }

  // Stage-by-stage event progression with mould-pool locking across layup -> curing -> dressing
  // and batch formation at autoclave curing.
  let pendingQueue = jobs.slice();
  let goodFinished = 0;
  let postWarmupGood = 0;
  let scrapped = 0;
  let reworkedEvents = 0;
  const shiftOutputs = Array(shifts).fill(0);

  const runStageForJob = (job, stageIndex) => {
    const stage = stages[stageIndex];
    const servers = serverFreeAt[stageIndex];
    let bestIdx = 0;
    for (let i = 1; i < servers.length; i++) {
      if (servers[i] < servers[bestIdx]) bestIdx = i;
    }

    let earliestStart = Math.max(job.readyAt, servers[bestIdx]);
    if (stage.usesMould && job.mouldIndex === -1) {
      let bestMould = 0;
      for (let m = 1; m < mouldFreeAt.length; m++) {
        if (mouldFreeAt[m] < mouldFreeAt[bestMould]) bestMould = m;
      }
      if (mouldFreeAt[bestMould] > earliestStart) {
        mouldWaitTotal += mouldFreeAt[bestMould] - earliestStart;
        earliestStart = mouldFreeAt[bestMould];
      }
      job.mouldIndex = bestMould;
      mouldFreeAt[bestMould] = Infinity; // Held until dressing completes
    }

    if (earliestStart > job.readyAt) {
      stageBlockedWait[stageIndex] += earliestStart - job.readyAt;
    }

    const prevModel = lastModelByServer[stageIndex][bestIdx];
    const setup = stage.setupMinutes && prevModel && prevModel !== job.model ? stage.setupMinutes : 0;
    const service = sampleLognormal(stage.meanMinutes, stage.cv, rng);
    const finish = earliestStart + setup + service;

    servers[bestIdx] = finish;
    lastModelByServer[stageIndex][bestIdx] = job.model;

    if (earliestStart < horizon) {
      const clippedFinish = Math.min(horizon, finish);
      if (clippedFinish > earliestStart) {
        stageBusyTime[stageIndex] += clippedFinish - earliestStart;
      }
    }
    if (finish <= horizon) stageCompleted[stageIndex]++;

    if (stage.releasesMould && job.mouldIndex !== -1) {
      mouldFreeAt[job.mouldIndex] = finish + mouldTurnaroundMinutes;
      job.mouldIndex = -1;
    }
    job.readyAt = finish;
  };

  // Stage 0 (cutting) runs independently of moulds for all released kits.
  const orderedJobs = jobs.slice().sort((a, b) => a.readyAt - b.readyAt);
  for (const job of orderedJobs) {
    runStageForJob(job, 0);
  }

  // Mould-coupled wave execution across layup (1) -> batch curing (2) -> demould/dressing (3):
  // An autoclave batch cannot exceed total physical moulds owned (`effectiveBatchSize`).
  const cureStage = stages[2];
  const effectiveBatchSize = Math.max(1, Math.min(cureStage.batchSize || 6, mouldCount));
  orderedJobs.sort((a, b) => a.readyAt - b.readyAt);

  for (let i = 0; i < orderedJobs.length; i += effectiveBatchSize) {
    const batch = orderedJobs.slice(i, i + effectiveBatchSize);

    // Acquire moulds & complete layup (stage 1) for every frame in this batch
    for (const job of batch) {
      runStageForJob(job, 1);
    }

    // Consolidate batch in earliest available autoclave (stage 2)
    const lastArrival = Math.max(...batch.map((j) => j.readyAt));
    const servers = serverFreeAt[2];
    let bestAutoclave = 0;
    for (let a = 1; a < servers.length; a++) {
      if (servers[a] < servers[bestAutoclave]) bestAutoclave = a;
    }
    const start = Math.max(lastArrival, servers[bestAutoclave]);
    const cureDuration = sampleLognormal(cureStage.meanMinutes, cureStage.cv, rng);
    const finish = start + cureDuration;
    servers[bestAutoclave] = finish;

    if (start < horizon) {
      stageBusyTime[2] += Math.max(0, Math.min(horizon, finish) - start);
    }
    for (const job of batch) {
      stageBlockedWait[2] += Math.max(0, start - job.readyAt);
      job.readyAt = finish;
      if (finish <= horizon) stageCompleted[2]++;
    }

    // Demould & dress (stage 3) immediately releases each mould + turnaround back to the pool
    batch.sort((a, b) => a.readyAt - b.readyAt);
    for (const job of batch) {
      runStageForJob(job, 3);
    }
  }

  // Downstream stages 4..6 (paint, assembly, finalQA) with probabilistic QA rework loop
  orderedJobs.sort((a, b) => a.readyAt - b.readyAt);
  for (const job of orderedJobs) {
    runStageForJob(job, 4); // paint
    runStageForJob(job, 5); // assembly
    runStageForJob(job, 6); // finalQA

    while (job.readyAt <= horizon && rng() > firstPassYield) {
      if (job.reworkCount < maxReworkPasses && rng() <= reworkRecoveryProb) {
        job.reworkCount++;
        reworkedEvents++;
        const reworkDuration = sampleLognormal(35, 0.2, rng);
        job.readyAt += reworkDuration;
        runStageForJob(job, 6);
      } else {
        job.status = 'SCRAPPED';
        if (job.readyAt <= horizon) scrapped++;
        break;
      }
    }

    if (job.status === 'ACTIVE' && job.readyAt <= horizon) {
      job.status = 'COMPLETED';
      job.completedAt = job.readyAt;
      goodFinished++;
      const shiftIdx = Math.min(shifts - 1, Math.floor((job.completedAt - 1e-9) / shiftMinutes));
      shiftOutputs[shiftIdx]++;
      if (job.completedAt > warmupEnd) postWarmupGood++;
    }
  }

  const wipCarryoverAtEnd = jobs.filter(
    (j) => j.releaseTime < horizon && j.status === 'ACTIVE' && (j.completedAt === null || j.completedAt > horizon),
  ).length;

  const utilizations = stages.map((s, idx) => {
    const denom = horizon * s.servers;
    return denom > 0 ? Math.min(100, Number(((stageBusyTime[idx] / denom) * 100).toFixed(2))) : 0;
  });

  let bottleneckIdx = 0;
  for (let i = 1; i < utilizations.length; i++) {
    if (utilizations[i] > utilizations[bottleneckIdx]) bottleneckIdx = i;
  }

  const steadyShifts = Math.max(1, shifts - warmupShifts);
  return {
    goodFinished,
    releasedKits: totalJobs,
    goodPerSteadyShift: postWarmupGood / steadyShifts,
    scrapped,
    reworkedEvents,
    wipCarryoverAtEnd,
    mouldWaitMeanMinutes: totalJobs > 0 ? mouldWaitTotal / totalJobs : 0,
    utilizations,
    stageCompleted,
    stageBlockedWait,
    bottleneckStageId: stages[bottleneckIdx].id,
    bottleneckStageName: stages[bottleneckIdx].name,
    shiftOutputs,
  };
}

export function simulateStochasticFactoryDes(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return hold('INVALID_DES_INPUT');

  const shifts = raw.shifts ?? 10;
  const warmupShifts = raw.warmupShifts ?? 1;
  const shiftHours = raw.shiftHours ?? 8;
  const utilizationPercent = raw.utilizationPercent ?? 85;
  const kitsPerShift = raw.kitsPerShift ?? 12;
  const mouldCount = raw.mouldCount ?? 10;
  const mouldTurnaroundMinutes = raw.mouldTurnaroundMinutes ?? 20;
  const autoclaves = raw.autoclaves ?? 1;
  const cureBatchSize = raw.cureBatchSize ?? 6;
  const assemblyStations = raw.assemblyStations ?? 4;
  const firstPassYield = raw.firstPassYield ?? 0.94;
  const reworkRecoveryProb = raw.reworkRecoveryProb ?? 0.8;
  const maxReworkPasses = raw.maxReworkPasses ?? 1;
  const replications = raw.replications ?? 50;
  const seed = raw.seed ?? 20261128;
  const productMixAlternation = raw.productMixAlternation !== false;
  const varianceScale = raw.varianceScale ?? 1;

  if (
    !validInt(shifts, 1, 60) ||
    !validInt(warmupShifts, 0, shifts - 1) ||
    !validNum(shiftHours, 1, 24) ||
    !validNum(utilizationPercent, 10, 100) ||
    !validInt(kitsPerShift, 0, 200) ||
    !validInt(mouldCount, 1, 200) ||
    !validNum(mouldTurnaroundMinutes, 0, 480) ||
    !validInt(autoclaves, 1, 20) ||
    !validInt(cureBatchSize, 1, 50) ||
    !validInt(assemblyStations, 1, 60) ||
    !validNum(firstPassYield, 0, 1) ||
    !validNum(reworkRecoveryProb, 0, 1) ||
    !validInt(maxReworkPasses, 0, 5) ||
    !validInt(replications, 1, 500) ||
    !validInt(seed, 1, 2147483647) ||
    !validNum(varianceScale, 0, 3)
  ) {
    return hold('INVALID_DES_PARAMETERS');
  }

  const shiftMinutes = shiftHours * 60 * (utilizationPercent / 100);
  const stages = DEFAULT_DES_STAGES.map((s) => {
    const cv = Number((s.cv * varianceScale).toFixed(4));
    if (s.id === 'curing') return { ...s, servers: autoclaves, batchSize: cureBatchSize, cv };
    if (s.id === 'assembly') return { ...s, servers: assemblyStations, cv };
    return { ...s, cv };
  });

  const rng = mulberry32(seed);
  const runs = [];
  for (let r = 0; r < replications; r++) {
    runs.push(runSingleReplication({
      shifts,
      warmupShifts,
      shiftMinutes,
      kitsPerShift,
      mouldCount,
      mouldTurnaroundMinutes,
      firstPassYield,
      reworkRecoveryProb,
      maxReworkPasses,
      productMixAlternation,
      stages,
    }, rng));
  }

  const steadyRates = runs.map((r) => r.goodPerSteadyShift).sort((a, b) => a - b);
  const totals = runs.map((r) => r.goodFinished).sort((a, b) => a - b);
  const pct = (arr, p) => Number(arr[Math.min(arr.length - 1, Math.max(0, Math.ceil(p * arr.length) - 1))].toFixed(2));
  const mean = (fn) => Number((runs.reduce((acc, r) => acc + fn(r), 0) / runs.length).toFixed(2));

  const stageSummary = stages.map((s, idx) => Object.freeze({
    id: s.id,
    name: s.name,
    servers: s.servers,
    meanMinutes: s.meanMinutes,
    cv: s.cv,
    meanUtilizationPercent: mean((r) => r.utilizations[idx]),
    meanCompleted: mean((r) => r.stageCompleted[idx]),
  }));

  let topStage = stageSummary[0];
  for (const s of stageSummary) {
    if (s.meanUtilizationPercent > topStage.meanUtilizationPercent) topStage = s;
  }

  const mouldWaitMean = mean((r) => r.mouldWaitMeanMinutes);
  const primaryConstraint = mouldWaitMean > 45 && mouldWaitMean > topStage.meanMinutes * 0.5
    ? `Mould pool (${mouldCount} moulds)`
    : topStage.name;

  return Object.freeze({
    kind: 'STOCHASTIC_DES_V3',
    status: 'SCENARIO',
    ...AUTHORITY,
    seed,
    replications,
    shifts,
    warmupShifts,
    shiftMinutes: Number(shiftMinutes.toFixed(1)),
    mouldCount,
    autoclaves,
    cureBatchSize,
    assemblyStations,
    releasedKits: shifts * kitsPerShift,
    materialBalanceVerified: runs.every(r => r.goodFinished + r.scrapped + r.wipCarryoverAtEnd === r.releasedKits),
    steadyGoodPerShift: Object.freeze({
      p10: pct(steadyRates, 0.1),
      p50: pct(steadyRates, 0.5),
      p90: pct(steadyRates, 0.9),
      mean: mean((r) => r.goodPerSteadyShift),
    }),
    totalGoodOutput: Object.freeze({
      p10: pct(totals, 0.1),
      p50: pct(totals, 0.5),
      p90: pct(totals, 0.9),
      mean: mean((r) => r.goodFinished),
    }),
    projectedMonthlyGoodP50: Math.round(pct(steadyRates, 0.5) * 22),
    meanScrapped: mean((r) => r.scrapped),
    meanReworkLoops: mean((r) => r.reworkedEvents),
    meanEndWipCarryover: mean((r) => r.wipCarryoverAtEnd),
    meanMouldWaitMinutes: mouldWaitMean,
    primaryConstraint,
    stages: Object.freeze(stageSummary),
    sampleShiftTrajectory: Object.freeze(runs[0].shiftOutputs),
    provenance: 'SEEDED_STOCHASTIC_DES_HYPOTHETICAL_DISTRIBUTIONS',
    caveat: 'Multi-shift lognormal discrete-event scenario with mould locking and QA rework loops; cycle-time distributions require stopwatch/MES calibration before production commitment.',
  });
}
