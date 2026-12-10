import test from 'node:test';
import assert from 'node:assert/strict';
import { createJarvisConverseHandler, cleanHumanizedText } from './jarvis-converse.mjs';

test('cleanHumanizedText strips greeting filler but preserves evidence qualifications', () => {
  const out = cleanHumanizedText('Certainly! Authorized VYNDI OS source: 30 personnel records observed. These counts are not verified.');
  assert.match(out, /30 personnel records observed/);
  assert.match(out, /These counts are not verified/);
});

test('jarvisConverseHandler recalls memory, includes watch context, and returns humanized reply', async () => {
  const memoryStore = {
    async recall() {
      return [{ content: 'R56 frame layup target is 300 units per month' }];
    },
  };
  const voiceInsightHandler = async (_req, res) => res.status(200).json({ data: { answer: 'That request does not match a commissioned read-only VAOS source.' } });
  const watchHandler = async (_req, res) => res.status(200).json({ data: { status: 'OPERATING_WITH_HOLDS', bridge: { routeCount: 30 } } });
  const handler = createJarvisConverseHandler({
    getSession: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    memoryStore,
    voiceInsightHandler,
    watchHandler,
  });

  let statusCode = 0;
  let body = null;
  await handler(
    {
      method: 'POST',
      url: 'https://vaos.example/api/jarvis-converse',
      headers: { origin: 'https://vaos.example', 'content-type': 'application/json' },
      env: {},
      body: { message: 'What is our monthly target again?', history: [{ role: 'user', text: 'Checking R56 plan' }] },
    },
    {
      setHeader() {},
      status(c) { statusCode = c; return this; },
      json(obj) { body = obj; return this; },
    }
  );
  assert.equal(statusCode, 200);
  assert.match(body.data.reply, /300 units per month/);
  assert.equal(body.data.memoriesUsed, 1);
  assert.equal(body.data.actionAuthorized, false);
});

test('humanizer preserves scope, risk and read-only authority caveats', () => {
  for (const caveat of ['This is not proof of no risk.', 'Records may include stale entries.', 'The source read covers one department.', 'This model-assisted read-only draft does not approve execution.']) {
    assert.ok(cleanHumanizedText('Certainly! Observation. ' + caveat).includes(caveat));
  }
});

test('unavailable watch and memory do not invent operational status or bridge counts', async () => {
  const unavailable = async (_req, res) => res.status(503).json({});
  const handler = createJarvisConverseHandler({
    getSession: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    memoryStore: { async recall() { return []; } },
    voiceInsightHandler: unavailable,
    watchHandler: unavailable,
  });
  let code, body;
  await handler({ method: 'POST', url: 'https://vaos.example/api/jarvis-converse',
    headers: { origin: 'https://vaos.example', 'content-type': 'application/json' }, env: {}, body: { message: 'Operational status?' } },
    { setHeader() {}, status(c) { code = c; return this; }, json(value) { body = value; return this; } });
  assert.equal(code, 200);
  assert.match(body.data.reply, /unavailable/i);
  assert.doesNotMatch(body.data.reply, /online|30 bridge routes/i);
  assert.equal(body.data.actionAuthorized, false);
});
