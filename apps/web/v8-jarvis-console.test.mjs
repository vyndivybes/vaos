import test from 'node:test';
import assert from 'node:assert/strict';
import { askJarvis, verifyDurableMemoryRoundtrip, pickJarvisVoice, shapeJarvisReply, normalizeRecognizedTranscript, toSpeakableText } from './v8-jarvis-console.mjs';

test('askJarvis handles greeting in character and recovers from 409 thread conflict', async () => {
  const greet = await askJarvis({ instruction: 'Hi Jarvis' });
  assert.equal(greet.ok, true);
  assert.match(greet.reply, /Shyam|service/i);

  const calls = [];
  const fetcher = async (url, opts) => {
    calls.push({ url, body: opts?.body ? JSON.parse(opts.body) : null });
    if (url.startsWith('/api/voice-insight')) return new Response('', { status: 404 });
    if (url === '/api/founder-conversation' && calls.filter(c => c.url === '/api/founder-conversation').length === 1) {
      return new Response(JSON.stringify({ error: { code: 'PREVIOUS_REPLY_PENDING', message: 'reconcile' } }), { status: 409 });
    }
    if (url === '/api/founder-conversation') {
      return new Response(JSON.stringify({ data: { outcome: 'LINKED' } }), { status: 201 });
    }
    return new Response(JSON.stringify({
      data: { reply: { content: 'Mission X has recorded status READY. This model-assisted read-only draft does not approve execution or change mission status.', model: 'gemini-3.6-flash' } },
    }), { status: 200 });
  };

  const out = await askJarvis({ instruction: 'Inspect mission readiness', threadId: '11111111-1111-4111-8111-111111111111', fetcher });
  assert.equal(out.ok, true);
  assert.notEqual(out.threadId, '11111111-1111-4111-8111-111111111111');
  assert.equal(out.reply, 'Mission X has recorded status READY. This model-assisted read-only draft does not approve execution or change mission status.');
});

test('verifyDurableMemoryRoundtrip includes provenance.sourceAuthority and reads back', async () => {
  let seenPost = null;
  const fetcher = async (url, opts) => {
    if (opts?.method === 'POST') {
      seenPost = JSON.parse(opts.body);
      return new Response(JSON.stringify({ data: { stored: true, memoryId: 'mem-1' } }), { status: 201 });
    }
    return new Response(JSON.stringify({ data: { hits: [{ memoryId: 'mem-1' }], runtime: { supabasePersistenceEnabled: true } } }), { status: 200 });
  };
  const out = await verifyDurableMemoryRoundtrip({ fetcher, note: 'D01 check' });
  assert.equal(out.ok, true);
  assert.equal(seenPost.provenance.sourceAuthority, 'founder-v8-console');
  assert.equal(out.hitsCount, 1);
});

test('pickJarvisVoice prefers natural UK male voices and shapeJarvisReply preserves authority caveats', () => {
  const voices = [
    { name: 'Microsoft Zira', lang: 'en-US' },
    { name: 'Google UK English Male', lang: 'en-GB' },
  ];
  assert.equal(pickJarvisVoice(voices)?.name, 'Google UK English Male');
  assert.equal(shapeJarvisReply('Status green. This model-assisted read-only draft does not approve execution or change mission status.'), 'Status green. This model-assisted read-only draft does not approve execution or change mission status.');
});

test('normalizeRecognizedTranscript catches fuzzy production status alternatives', () => {
  assert.equal(normalizeRecognizedTranscript(['products and status', 'production status']), 'production status');
  assert.equal(normalizeRecognizedTranscript(['protection status']), 'production status');
  assert.equal(normalizeRecognizedTranscript(['hey jarvis']), 'Hi Jarvis');
});

test('toSpeakableText preserves synthetic evidence qualification in speech', () => {
  const full = 'Authorized VYNDI OS source: 30 personnel records observed. Records may include synthetic entries. These are bounded observations.';
  assert.match(toSpeakableText(full), /Records may include synthetic entries/);
  assert.match(toSpeakableText(full), /These are bounded observations/);
});
