import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVyndiEventHook } from './vyndi-event-hook.mjs';

const SECRET = 'vyndi-event-test-secret-2027';
const NOW_MS = 1_798_880_000_000;
const NOW_SEC = Math.floor(NOW_MS / 1000);

async function sign(secret, ts, body) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(`${ts}.${body}`));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeRequest({ method = 'POST', ts = String(NOW_SEC), sig, body = '' } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (ts !== null) headers.set('x-vyndi-event-timestamp', ts);
  if (sig !== undefined) headers.set('x-vyndi-event-signature', sig);
  return new Request('https://vaos.example.test/api/vyndi-event-hook', {
    method,
    headers,
    ...(method === 'GET' ? {} : { body }),
  });
}

test('rejects non-POST methods with 405', async () => {
  const res = await handleVyndiEventHook(makeRequest({ method: 'GET' }), {
    VAOS_VYNDI_EVENT_WEBHOOK_SECRET: SECRET,
  });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('cache-control'), 'no-store');
});

test('returns 503 HOLD when webhook secret is not commissioned', async () => {
  const res = await handleVyndiEventHook(makeRequest({ body: '{}' }), {});
  assert.equal(res.status, 503);
  const json = await res.json();
  assert.equal(json.reason, 'EVENT_HOOK_NOT_COMMISSIONED');
});

test('rejects missing, invalid signature, and expired timestamp with 401', async () => {
  const body = JSON.stringify({
    schemaVersion: 'vyndi.operational.event.v1',
    eventType: 'SALES_ORDER_SAVED',
    entityId: 'SO-1',
    readOnlyAdvisory: true,
  });
  const env = { VAOS_VYNDI_EVENT_WEBHOOK_SECRET: SECRET };

  const missing = await handleVyndiEventHook(makeRequest({ body }), env, { now: () => NOW_MS });
  assert.equal(missing.status, 401);

  const badSig = await handleVyndiEventHook(
    makeRequest({ body, sig: '0'.repeat(64) }),
    env,
    { now: () => NOW_MS },
  );
  assert.equal(badSig.status, 401);

  const oldTs = String(NOW_SEC - 301);
  const oldSig = await sign(SECRET, oldTs, body);
  const expired = await handleVyndiEventHook(
    makeRequest({ body, ts: oldTs, sig: oldSig }),
    env,
    { now: () => NOW_MS },
  );
  assert.equal(expired.status, 401);
});

test('rejects invalid schema, eventType, entityId, or non-advisory flag with 422', async () => {
  const env = { VAOS_VYNDI_EVENT_WEBHOOK_SECRET: SECRET };
  const badPayloads = [
    { schemaVersion: 'wrong.v0', eventType: 'SALES_ORDER_SAVED', entityId: 'SO-1', readOnlyAdvisory: true },
    { schemaVersion: 'vyndi.operational.event.v1', eventType: 'DELETE_ALL', entityId: 'SO-1', readOnlyAdvisory: true },
    { schemaVersion: 'vyndi.operational.event.v1', eventType: 'SALES_ORDER_SAVED', entityId: '../evil', readOnlyAdvisory: true },
    { schemaVersion: 'vyndi.operational.event.v1', eventType: 'SALES_ORDER_SAVED', entityId: 'SO-1', readOnlyAdvisory: false },
  ];
  for (const obj of badPayloads) {
    const body = JSON.stringify(obj);
    const sig = await sign(SECRET, String(NOW_SEC), body);
    const res = await handleVyndiEventHook(makeRequest({ body, sig }), env, { now: () => NOW_MS });
    assert.equal(res.status, 422);
  }
});

test('accepts valid signed advisory event with 202 and writes bounded R2 receipt', async () => {
  const stored = [];
  const env = {
    VAOS_VYNDI_EVENT_WEBHOOK_SECRET: SECRET,
    VAOS_ARTIFACTS: {
      async put(key, value, options) {
        stored.push({ key, value: JSON.parse(value), options });
      },
    },
  };
  const body = JSON.stringify({
    schemaVersion: 'vyndi.operational.event.v1',
    eventType: 'SALES_ORDER_SAVED',
    entityId: 'SO-2027-01',
    revision: 4,
    readOnlyAdvisory: true,
  });
  const sig = await sign(SECRET, String(NOW_SEC), body);
  const res = await handleVyndiEventHook(makeRequest({ body, sig }), env, { now: () => NOW_MS });
  assert.equal(res.status, 202);
  const json = await res.json();
  assert.deepEqual(json, {
    ok: true,
    status: 'RECEIVED_ADVISORY',
    eventType: 'SALES_ORDER_SAVED',
    entityId: 'SO-2027-01',
    revision: 4,
    executionAuthorized: false,
    productionWriteAuthorized: false,
  });
  assert.equal(stored.length, 1);
  assert.equal(stored[0].key, 'runtime/events/last-vyndi-event.json');
  assert.equal(stored[0].value.executionAuthorized, false);
  assert.equal(stored[0].value.productionWriteAuthorized, false);
});
