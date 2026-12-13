import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { checkDeviceReadings, validateDeviceEnvelope, PROPOSED_EQUIPMENT } from '../factory-twin-commissioning.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function fromHex(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function callVaosControl(env, signal, operation, payload = {}) {
  const { SUPABASE_URL, VAOS_DB_RPC_SECRET } = env ?? {};
  if (!SUPABASE_URL || !VAOS_DB_RPC_SECRET) return null;
  const url = new URL('/functions/v1/vaos-control', SUPABASE_URL);
  if (url.protocol !== 'https:') throw new Error('INSECURE_SUPABASE_URL');
  const signals = signal ? [signal, AbortSignal.timeout(8000)] : [AbortSignal.timeout(8000)];
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.any(signals),
    headers: { 'Content-Type': 'application/json', 'x-vaos-server-key': VAOS_DB_RPC_SECRET },
    body: JSON.stringify({ operation, payload }),
  });
  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    const err = new Error(errBody?.error?.code || 'STORAGE_UNAVAILABLE');
    err.code = errBody?.error?.code || 'STORAGE_UNAVAILABLE';
    throw err;
  }
  return response.json();
}

function projectCurrentObservation(device, latest, sequence, checkedAt) {
  const timestamp = typeof latest?.observedAt === 'string' ? Date.parse(latest.observedAt) : NaN;
  const validSequence = Number.isSafeInteger(sequence) && sequence >= 0;
  const sample = checkDeviceReadings(device, latest?.readings);
  let reason = null;
  if (!latest) reason = 'NO_OBSERVATION';
  else if (!Number.isFinite(timestamp) || timestamp > checkedAt + 30000 || checkedAt - timestamp > 120000) reason = 'STALE_FRAME';
  else if (!validSequence) reason = 'INVALID_SEQUENCE';
  else if (sample.reason) reason = sample.reason;
  return {
    deviceId: device.id,
    name: device.name,
    status: reason ? 'HOLD' : 'OBSERVED',
    reason,
    lastSequence: validSequence ? sequence : null,
    observedAt: Number.isFinite(timestamp) ? latest.observedAt : null,
    readings: reason ? null : sample.readings,
  };
}

function hasDurableBackend(env) {
  return Boolean(env?.SUPABASE_URL && env?.VAOS_DB_RPC_SECRET);
}

/**
 * Wave 4 + Wave 4.5 — Authenticated Read-Only OT Telemetry Ingest & Durable Historian Endpoint.
 * Enforces:
 * 1) Founder session authentication (401/403).
 * 2) Enrolled ECDSA P-256 SHA-256 gateway lookup (via durable Supabase RPC or injected test keys).
 * 3) Monotonic per-device sequence anti-replay & SI-unit bounds via validateDeviceEnvelope()
 *    plus advisory-locked PostgreSQL anti-replay across Worker isolates.
 * 4) Zero actuation / zero write-back to shop-floor controllers.
 */
export function createFactoryTelemetryIngestHandler({
  sessionVerifier = verifySessionToken,
  gatewayPublicKeys = new Map(),
  controlRpc = callVaosControl,
  now = () => Date.now(),
} = {}) {
  const sequenceByDevice = new Map();
  const latestByDevice = new Map();

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const durable = gatewayPublicKeys.size === 0 && hasDurableBackend(req.env);

    if (req.method === 'GET') {
      if (durable) {
        try {
          const snap = await controlRpc(req.env, req.signal, 'factoryOtHistorianSnapshot', {});
          if (!Array.isArray(snap?.states)) throw Error('Missing historian states');
          const byDevice = new Map();
          for (const state of snap.states) {
            if (!state?.deviceId || byDevice.has(state.deviceId)) throw Error('Ambiguous historian snapshot');
            byDevice.set(state.deviceId, state);
          }
          const checkedAt = now();
          const devices = PROPOSED_EQUIPMENT.map((d) => {
            const latest = byDevice.get(d.id) ?? null;
            return projectCurrentObservation(d, latest, latest?.lastSequence, checkedAt);
          });
          return res.status(200).json({
            data: {
              schemaVersion: 'VAOS_OT_HISTORIAN_SNAPSHOT_V1',
              checkedAt: new Date(checkedAt).toISOString(),
              persistenceMode: 'DURABLE_SUPABASE',
              registeredGateways: Number.isInteger(snap?.registeredGateways) ? snap.registeredGateways : 0,
              observedDevices: devices.filter(d => d.status === 'OBSERVED').length,
              totalProposedDevices: PROPOSED_EQUIPMENT.length,
              actuationEnabled: false,
              productionWriteAuthorized: false,
              devices,
            },
          });
        } catch {
          return res.status(503).json(apiError('OT_HISTORIAN_UNAVAILABLE', 'Durable OT historian is unavailable'));
        }
      }

      const checkedAt = now();
      const devices = PROPOSED_EQUIPMENT.map((d) => projectCurrentObservation(
        d, latestByDevice.get(d.id) ?? null, sequenceByDevice.get(d.id), checkedAt,
      ));
      return res.status(200).json({
        data: {
          schemaVersion: 'VAOS_OT_HISTORIAN_SNAPSHOT_V1',
          checkedAt: new Date(checkedAt).toISOString(),
          persistenceMode: 'ISOLATE_MEMORY',
          registeredGateways: gatewayPublicKeys.size,
          observedDevices: devices.filter(d => d.status === 'OBSERVED').length,
          totalProposedDevices: PROPOSED_EQUIPMENT.length,
          actuationEnabled: false,
          productionWriteAuthorized: false,
          devices,
        },
      });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET or POST required'));
    }

    const gatewayId = req.headers?.['x-vaos-gateway-id'];
    const signatureHex = req.headers?.['x-vaos-gateway-signature'];
    if (typeof gatewayId !== 'string' || !gatewayId.trim() || typeof signatureHex !== 'string') {
      return res.status(403).json(apiError('GATEWAY_NOT_QUALIFIED', 'Signed OT gateway headers required'));
    }
    const cleanGatewayId = gatewayId.trim();

    let gatewayRecord = gatewayPublicKeys.get(cleanGatewayId) ?? null;
    let durablePrevSeqMap = null;
    if (!gatewayRecord && durable) {
      try {
        const stored = await controlRpc(req.env, req.signal, 'factoryOtGatewayGet', { gatewayId: cleanGatewayId });
        if (stored?.enabled && stored.publicKeyJwk && Array.isArray(stored.allowedDevices)) {
          const publicKey = await crypto.subtle.importKey(
            'jwk',
            stored.publicKeyJwk,
            { name: 'ECDSA', namedCurve: 'P-256' },
            false,
            ['verify'],
          );
          gatewayRecord = {
            publicKey,
            allowedDevices: new Set(stored.allowedDevices),
          };
          durablePrevSeqMap = stored.previousSequences && typeof stored.previousSequences === 'object'
            ? stored.previousSequences
            : {};
        }
      } catch {
        return res.status(503).json(apiError('OT_HISTORIAN_UNAVAILABLE', 'OT gateway registry unavailable'));
      }
    }

    if (!gatewayRecord?.publicKey || !(gatewayRecord.allowedDevices instanceof Set)) {
      return res.status(403).json(apiError('GATEWAY_UNREGISTERED', 'OT edge gateway is not enrolled'));
    }

    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
    if (rawBody.length > 16384) {
      return res.status(413).json(apiError('PAYLOAD_TOO_LARGE', 'Telemetry envelope exceeds 16 KB bound'));
    }

    let packet;
    try {
      packet = typeof req.body === 'object' && req.body !== null ? req.body : JSON.parse(rawBody);
    } catch {
      return res.status(422).json(apiError('INVALID_JSON', 'Valid JSON telemetry envelope required'));
    }

    if (!gatewayRecord.allowedDevices.has(packet?.deviceId)) {
      return res.status(403).json(apiError('DEVICE_NOT_AUTHORIZED_FOR_GATEWAY', 'Gateway is not authorized for this device'));
    }

    const sigBytes = fromHex(signatureHex);
    if (!sigBytes) {
      return res.status(403).json(apiError('GATEWAY_SIGNATURE_MALFORMED', 'Hex ECDSA signature required'));
    }

    const canonicalBytes = new TextEncoder().encode(rawBody);
    let signatureVerified = false;
    try {
      signatureVerified = await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        gatewayRecord.publicKey,
        sigBytes,
        canonicalBytes,
      );
    } catch {
      signatureVerified = false;
    }

    if (!signatureVerified) {
      return res.status(403).json(apiError('GATEWAY_SIGNATURE_INVALID', 'Cryptographic gateway signature check failed'));
    }

    const prevSeq = durablePrevSeqMap
      ? Number(durablePrevSeqMap[packet.deviceId] ?? 0)
      : (sequenceByDevice.get(packet.deviceId) ?? 0);

    const validated = validateDeviceEnvelope(packet, {
      now: now(),
      previousSequence: prevSeq,
      trust: {
        qualifiedGateway: true,
        verifiedTransport: true,
        signatureVerified: true,
        deviceId: packet.deviceId,
      },
    });

    if (validated.status !== 'OBSERVED') {
      return res.status(422).json(apiError('TELEMETRY_ENVELOPE_REJECTED', validated.reason || 'Envelope rejected'));
    }

    if (durablePrevSeqMap) {
      const payloadSha256 = toHex(await crypto.subtle.digest('SHA-256', canonicalBytes));
      try {
        await controlRpc(req.env, req.signal, 'factoryOtTelemetryRecord', {
          gatewayId: cleanGatewayId,
          deviceId: validated.deviceId,
          sequence: validated.sequence,
          observedAt: validated.observedAt,
          readings: validated.readings,
          payloadSha256,
        });
      } catch (err) {
        const msg = String(err?.message || err?.code || '');
        if (msg.includes('OT_SEQUENCE_REPLAY')) {
          return res.status(422).json(apiError('TELEMETRY_ENVELOPE_REJECTED', 'SEQUENCE_REPLAY_DETECTED'));
        }
        return res.status(503).json(apiError('OT_HISTORIAN_WRITE_FAILED', 'Durable historian write failed'));
      }
    } else {
      sequenceByDevice.set(validated.deviceId, validated.sequence);
      latestByDevice.set(validated.deviceId, validated);
    }

    return res.status(200).json({
      data: {
        status: 'OBSERVED',
        gatewayId: cleanGatewayId,
        deviceId: validated.deviceId,
        sequence: validated.sequence,
        observedAt: validated.observedAt,
        readings: validated.readings,
        durablePersisted: Boolean(durablePrevSeqMap),
        physicalVerified: true,
        actuationEnabled: false,
        productionWriteAuthorized: false,
      },
    });
  };
}

export default createFactoryTelemetryIngestHandler();
