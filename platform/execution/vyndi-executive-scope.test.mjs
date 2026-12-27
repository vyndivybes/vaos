import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVyndiReadBridgeClient
} from './vyndi-read-bridge-client.mjs';

test('executive scope survives signed bridge serialization', async () => {
  let captured;
  const stop = new Error('TEST_TRANSPORT_STOP');

  const client = createVyndiReadBridgeClient({
    signer: {
      async signVyndiBridgeRequest({keyId}) {
        return {keyId, signature:'test-only'};
      }
    },
    serviceBinding: {
      async fetch(url, options) {
        captured = JSON.parse(options.body);
        throw stop;
      }
    }
  });

  await assert.rejects(client.execute({
    id: crypto.randomUUID(),
    intentId: crypto.randomUUID(),
    actionType: 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI',
    payload: {
      employeeId:'all',
      executiveOnly:true,
      from:'2026-12-01',
      to:'2026-12-23',
      limit:30,
      offset:0
    }
  }), error => error === stop);

  assert.equal(captured.input.executiveOnly, true);
});