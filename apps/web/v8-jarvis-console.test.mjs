import test from 'node:test';
import assert from 'node:assert/strict';
import { askJarvis, verifyDurableMemoryRoundtrip } from './v8-jarvis-console.mjs';

test('askJarvis sequences founder-conversation then founder-chat and returns reply', async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    if (url === '/api/founder-conversation') {
      return { ok: true, status: 201, async json() { return { data: { ok: true } }; } };
    }
    return {
      ok: true,
      status: 200,
      async json() { return { data: { reply: { content: 'All 15 read bridge routes are healthy.', model: 'gemini-3.6-flash' } } }; },
    };
  };
  const out = await askJarvis({ instruction: 'Check VYNDI bridge status', fetcher });
  assert.equal(out.ok, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, '/api/founder-conversation');
  assert.equal(calls[1].url, '/api/founder-chat');
  assert.equal(calls[0].body.messageId, calls[1].body.messageId);
  assert.match(out.reply, /15 read bridge/);
});

test('verifyDurableMemoryRoundtrip writes then reads back durable memory', async () => {
  const fetcher = async (url, init) => {
    if (init.method === 'POST') {
      return { ok: true, status: 201, async json() { return { data: { stored: true, memoryId: 'mem-123' } }; } };
    }
    return {
      ok: true,
      status: 200,
      async json() { return { data: { hits: [{ memoryId: 'mem-123' }], runtime: { supabasePersistenceEnabled: true } } }; },
    };
  };
  const out = await verifyDurableMemoryRoundtrip({ fetcher, note: 'Test D01 memory' });
  assert.equal(out.ok, true);
  assert.equal(out.memoryId, 'mem-123');
  assert.equal(out.hitsCount, 1);
  assert.equal(out.runtime.supabasePersistenceEnabled, true);
});
