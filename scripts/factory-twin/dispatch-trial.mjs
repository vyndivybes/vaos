import assert from 'node:assert/strict';
import enhanced from '../../apps/web/factory-twin-enhanced-des.mjs';
import {buildEnhancedParams} from '../../apps/web/factory-twin-enhanced-scenarios.mjs';

const rows = [];
for (const scenario of ['NOMINAL_300', 'QUALITY_STRESS_300']) {
  for (const waitMin of [60, 90, 120]) {
    for (const seed of [101, 102, 103, 104, 105]) {
      const params = buildEnhancedParams(scenario + '_CONSTRAINED', seed);
      params.stages.find(s => s.stage === 'AUTOCLAVE').maxBatchWaitMin = waitMin;
      const run = enhanced.runEventDrivenSimulation({...params, recordEvents: true});
      assert.equal(run.conserved, true);
      assert.equal(run.grossStarts, params.dailyRelease.reduce((a, b) => a + b, 0));
      const admissions = new Map(), completions = new Map();
      let cycles = 0;
      for (const event of run.eventLog) {
        if (event.kind === 'ORDER_ADMIT') {
          for (const id of event.items) admissions.set(id, event.timeMin);
        }
        if (event.kind === 'STAGE_COMPLETE' && event.stage === 'DISPATCH') {
          for (const id of event.items) completions.set(id, event.timeMin);
        }
        if (event.kind === 'STAGE_START' && event.stage === 'AUTOCLAVE') cycles++;
      }
      const leadTimes = run.finishedGenealogy.map(bike => {
        const firstAdmission = Math.min(...bike.components.map(id => admissions.get(id)));
        const lead = completions.get(bike.serial) - firstAdmission;
        assert.ok(Number.isFinite(lead) && lead >= 0);
        return lead;
      });
      assert.equal(leadTimes.length, run.completedSaleableBicycles);
      rows.push({scenario, waitMin, seed, starts: run.grossStarts, good: leadTimes.length,
        cycles, meanLeadMin: leadTimes.length ? leadTimes.reduce((a,b) => a+b, 0) / leadTimes.length : null});
    }
  }
}
console.log(JSON.stringify({target: 300, status: 'SIMULATED', rows}, null, 2));
