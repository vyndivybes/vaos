/**
 * Order 11 P7 — VAOS <-> VYNDI OS exchange boundary.
 *
 * Qualifies the exchange path honestly: without a signer or service binding
 * the read bridge refuses to construct; a signer that cannot produce the
 * expected signature fails closed; no path weakens auth or fabricates a
 * live integration. Academy/workforce evidence stays scenario/local.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createVyndiReadBridgeClient, VYNDI_BRIDGE_KEY_ID } from './vyndi-read-bridge-client.mjs';

test('read bridge refuses to construct without a signer or service binding', () => {
  assert.throws(() => createVyndiReadBridgeClient({}), /VYNDI_BRIDGE_SIGNER_REQUIRED/);
  assert.throws(() => createVyndiReadBridgeClient({ signer: { signVyndiBridgeRequest: async () => null } }), /VYNDI_SERVICE_BINDING_REQUIRED/);
});

test('an unavailable signature fails closed instead of sending an unsigned request', async () => {
  let fetched = false;
  const client = createVyndiReadBridgeClient({
    signer: { signVyndiBridgeRequest: async () => null },
    serviceBinding: { fetch: async () => { fetched = true; return new Response('{}'); } },
  });
  await assert.rejects(
    () => client.execute({ actionType: 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI', id: 'j1', intentId: 'i1', payload: {} }),
    /VYNDI_BRIDGE_SIGNATURE_UNAVAILABLE/,
  );
  assert.equal(fetched, false, 'no unsigned request may leave VAOS');
});

test('a wrong signing key id is rejected before transport', async () => {
  let fetched = false;
  const client = createVyndiReadBridgeClient({
    signer: { signVyndiBridgeRequest: async () => ({ keyId: 'attacker-key', signature: 'x' }) },
    serviceBinding: { fetch: async () => { fetched = true; return new Response('{}'); } },
  });
  await assert.rejects(
    () => client.execute({ actionType: 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI', id: 'j1', intentId: 'i1', payload: {} }),
    /VYNDI_BRIDGE_SIGNATURE_UNAVAILABLE/,
  );
  assert.equal(fetched, false);
});

test('an uncommissioned route never reaches the transport', async () => {
  let fetched = false;
  const client = createVyndiReadBridgeClient({
    signer: { signVyndiBridgeRequest: async () => ({ keyId: VYNDI_BRIDGE_KEY_ID, signature: 'sig' }) },
    serviceBinding: { fetch: async () => { fetched = true; return new Response('{}'); } },
  });
  await assert.rejects(
    () => client.execute({ actionType: 'FINANCE.APPROVE_PAYMENT', id: 'j1', intentId: 'i1', payload: {} }),
    /VYNDI_READ_ROUTE_NOT_COMMISSIONED/,
  );
  assert.equal(fetched, false);
});
