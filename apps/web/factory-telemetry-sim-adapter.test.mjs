import test from 'node:test';
import assert from 'node:assert/strict';
import {
 buildSimulatedTelemetryEnvelope,
 createSimulatedTelemetryStream
} from './factory-telemetry-sim-adapter.mjs';

test('builds strictly tagged SIMULATED telemetry envelopes for DES/OpenModelica/CalculiX', () => {
 const env = buildSimulatedTelemetryEnvelope({
  deviceId: 'CURE-01',
  source: 'openmodelica',
  sequence: 4,
  observedAt: '2026-12-20T18:00:00.000Z',
  readings: {tempC: 135.2, pressureBar: 6.0, badValue: NaN}
 });
 assert.equal(env.deviceId, 'CURE-01');
 assert.equal(env.source, 'OPENMODELICA');
 assert.equal(env.sequence, 4);
 assert.equal(env.provenance, 'SIMULATED');
 assert.equal(env.physicalControl, false);
 assert.deepEqual(env.readings, {tempC: 135.2, pressureBar: 6.0});
});

test('simulated stream increments sequence numbers monotonically', () => {
 const stream = createSimulatedTelemetryStream({deviceId: 'TRIM-01', source: 'DES', startSequence: 10});
 const a = stream.emit({rpm: 12000}, '2026-12-20T18:00:00.000Z');
 const b = stream.emit({rpm: 12500}, '2026-12-20T18:00:05.000Z');
 assert.equal(a.sequence, 10);
 assert.equal(b.sequence, 11);
 assert.equal(stream.currentSequence(), 12);
});

test('rejects invalid device IDs, unsupported sources, bad sequences, and invalid timestamps', () => {
 assert.throws(() => buildSimulatedTelemetryEnvelope({deviceId: '', sequence: 0}), /INVALID_DEVICE_ID/);
 assert.throws(() => buildSimulatedTelemetryEnvelope({deviceId: 'CURE-01', source: 'LIVE_PLC', sequence: 0}), /UNSUPPORTED_SIM_SOURCE/);
 assert.throws(() => buildSimulatedTelemetryEnvelope({deviceId: 'CURE-01', sequence: -1}), /INVALID_SEQUENCE/);
 assert.throws(() => buildSimulatedTelemetryEnvelope({deviceId: 'CURE-01', sequence: 0, observedAt: 'not-a-date'}), /INVALID_TIMESTAMP/);
});
