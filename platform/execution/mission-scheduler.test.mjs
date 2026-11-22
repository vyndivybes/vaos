import test from 'node:test';
import assert from 'node:assert/strict';
import { runScheduledMissionSweep } from './mission-scheduler.mjs';

test('scheduler discovers bounded active missions and runs maker then independent reviewer', async () => {
  const steps = [];
  const service = {
    async listRunnableMissions(input) { steps.push(['list', input.limit]); return { missionIds: ['m-1', 'm-2'] }; },
    async dispatchMission(id, options) { steps.push(['dispatch', id, options.maxAssignments]); return { count: 0 }; },
  };
  const result = await runScheduledMissionSweep({
    service,
    maxMissions: 2,
    maxHandoffs: 3,
    createConsumer: () => ({
      async consume(id, opts) { steps.push(['consume', id, opts.maxHandoffs]); return { submitted: 1, unsupported: 0, returned: 1 }; },
      async review(id, opts) { steps.push(['review', id, opts.maxHandoffs]); return { verified: 1, returned: 0 }; },
    }),
  });
  assert.equal(result.processed, 2);
  assert.equal(result.verified, 2);
  assert.equal(result.returned, 2);
  assert.deepEqual(steps.slice(0,4), [
    ['list', 2], ['consume', 'm-1', 3], ['review', 'm-1', 3], ['dispatch', 'm-1', 3],
  ]);
});

test('one mission failure does not abort other missions or suppress its error', async () => {
  const service = {
    async listRunnableMissions() { return { missionIds: ['m-1', 'm-2'] }; },
    async dispatchMission() { return { count: 0 }; },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume(id) { if (id === 'm-1') throw new Error('FAIL_CLOSED'); return { submitted: 1 }; },
      async review() { return { verified: 0, returned: 0 }; },
    }),
  });
  assert.equal(result.processed, 1);
  assert.equal(result.failures.length, 1);
  assert.equal(result.failures[0].missionId, 'm-1');
  assert.equal(result.failures[0].code, 'FAIL_CLOSED');
});

test('scheduler rejects unsupported mission discovery payload and unbounded requests', async () => {
  const service = { async listRunnableMissions() { return { missionIds: ['m-1', 'm-1'] }; }, async dispatchMission() { return { count: 0 }; } };
  await assert.rejects(runScheduledMissionSweep({ service }), /MISSION_QUEUE_DUPLICATE/);
  await assert.rejects(runScheduledMissionSweep({ service, maxMissions: 500 }), /MISSION_SWEEP_LIMIT_INVALID/);
});


test('Cloudflare schedules bounded worker execution without exposing a public runner route', async () => {
  const { readFile } = await import('node:fs/promises');
  const wrangler = JSON.parse(await readFile(new URL('../../wrangler.jsonc', import.meta.url), 'utf8'));
  assert.deepEqual(wrangler.triggers.crons, ['0 * * * *','5,15,25,35,45,55 * * * *','7,22,37,52 * * * *','*/5 * * * *']);
  const worker = await readFile(new URL('../../apps/web/cloudflare-worker.mjs', import.meta.url), 'utf8');
  assert.match(worker, /async scheduled\(/);
  assert.match(worker, /runScheduledMissionSweep/);
  assert.match(worker,/maxMissions:\s*2,\s*maxHandoffs:\s*2/,'two independent missions and handoffs in bounded hourly sweep');
  assert.match(worker,/runHourlyJarvisWatch/,'watch runs without granting business writes');
  assert.doesNotMatch(worker, /'\/api\/run-agent'/);
});


test('scheduler prepares a fully verified mission for human closure without marking it complete', async () => {
  const events = [];
  const service = {
    async listRunnableMissions() { return { missionIds: ['mission-001'] }; },
    async dispatchMission() { events.push('dispatch'); return { count: 0 }; },
    async snapshot() { events.push('snapshot'); return { mission: { status: 'ACTIVE' }, metrics: { readyForClosure: true } }; },
    async prepareMissionClosure(id) { events.push('prepare:' + id); return { outcome: 'PREPARED', status: 'READY_FOR_CLOSURE' }; },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume() { return { submitted: 1 }; },
      async review() { return { verified: 1 }; },
    }),
  });
  assert.deepEqual(events, ['dispatch', 'snapshot', 'prepare:mission-001']);
  assert.equal(result.preparedForClosure, 1);
});

test('scheduler does not prepare a mission with incomplete verification', async () => {
  let prepared = 0;
  const service = {
    async listRunnableMissions() { return { missionIds: ['mission-002'] }; },
    async dispatchMission() { return { count: 0 }; },
    async snapshot() { return { mission: { status: 'ACTIVE' }, metrics: { readyForClosure: false } }; },
    async prepareMissionClosure() { prepared++; },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume() { return { submitted: 0 }; },
      async review() { return { verified: 0 }; },
    }),
  });
  assert.equal(result.preparedForClosure, 0);
  assert.equal(prepared, 0);
});

test('manual RUN_SAFE completion is recovered by scheduled closure preparation without resubmitting work', async () => {
  const events = [];
  const service = {
    async listRunnableMissions() { return { missionIds: ['risk-qual'] }; },
    async dispatchMission() { events.push('dispatch'); return { outcome: 'NO_READY_WORK', count: 0 }; },
    async snapshot() {
      events.push('snapshot');
      return { mission: { status: 'ACTIVE' }, metrics: { readyForClosure: true } };
    },
    async prepareMissionClosure(missionId) {
      events.push('prepare:' + missionId);
      return { outcome: 'PREPARED', status: 'READY_FOR_CLOSURE' };
    },
  };
  const result = await runScheduledMissionSweep({
    service,
    createConsumer: () => ({
      async consume() { events.push('consume'); return { submitted: 0, unsupported: 0 }; },
      async review() { events.push('review'); return { verified: 0, returned: 0 }; },
    }),
  });
  assert.deepEqual(events, ['consume','review','dispatch','snapshot','prepare:risk-qual']);
  assert.equal(result.processed, 1);
  assert.equal(result.preparedForClosure, 1);
  assert.equal(result.submitted, 0);
  assert.equal(result.verified, 0);
});
