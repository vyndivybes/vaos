/**
 * Adapter converting simulated physics/DES snapshots (OpenModelica, CalculiX,
 * DES motion) into typed telemetry envelopes matching the ingest contract.
 *
 * Strictly tagged `provenance: 'SIMULATED'` and `physicalControl: false`.
 * Never claims physical sensor authority or writes to production databases.
 */
const ALLOWED_SOURCES = Object.freeze(['DES', 'OPENMODELICA', 'CALCULIX', 'VIRTUAL_PLC']);

export function buildSimulatedTelemetryEnvelope({
 deviceId,
 source = 'DES',
 sequence,
 observedAt = new Date().toISOString(),
 readings = {}
} = {}) {
 if (typeof deviceId !== 'string' || !deviceId.trim()) {
  throw new Error('INVALID_DEVICE_ID');
 }
 const normalizedSource = String(source || '').toUpperCase();
 if (!ALLOWED_SOURCES.includes(normalizedSource)) {
  throw new Error('UNSUPPORTED_SIM_SOURCE');
 }
 if (!Number.isSafeInteger(sequence) || sequence < 0) {
  throw new Error('INVALID_SEQUENCE');
 }
 const ts = typeof observedAt === 'string' ? Date.parse(observedAt) : NaN;
 if (!Number.isFinite(ts)) {
  throw new Error('INVALID_TIMESTAMP');
 }
 if (!readings || typeof readings !== 'object' || Array.isArray(readings)) {
  throw new Error('INVALID_READINGS');
 }

 const sanitizedReadings = {};
 for (const [key, value] of Object.entries(readings)) {
  if (typeof value === 'number' && Number.isFinite(value)) {
   sanitizedReadings[key] = value;
  } else if (typeof value === 'boolean' || typeof value === 'string') {
   sanitizedReadings[key] = value;
  }
 }

 return Object.freeze({
  deviceId: deviceId.trim(),
  sequence,
  observedAt: new Date(ts).toISOString(),
  source: normalizedSource,
  provenance: 'SIMULATED',
  physicalControl: false,
  readings: Object.freeze(sanitizedReadings)
 });
}

/**
 * Creates a monotonic sequence emitter for a single simulated device.
 */
export function createSimulatedTelemetryStream({deviceId, source = 'DES', startSequence = 0} = {}) {
 let nextSeq = startSequence;
 return Object.freeze({
  emit(readings, observedAt = new Date().toISOString()) {
   const envelope = buildSimulatedTelemetryEnvelope({
    deviceId,
    source,
    sequence: nextSeq,
    observedAt,
    readings
   });
   nextSeq += 1;
   return envelope;
  },
  currentSequence: () => nextSeq
 });
}
