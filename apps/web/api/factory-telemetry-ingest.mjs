import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { validateDeviceEnvelope, PROPOSED_EQUIPMENT } from '../factory-twin-commissioning.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

function fromHex(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Wave 4 — Authenticated Read-Only OT Telemetry Ingest & Historian Status Endpoint.
 * Enforces:
 * 1) Founder session authentication (401/403).
 * 2) Cryptographic ECDSA P-256 SHA-256 gateway signature verification over canonical body.
 * 3) Monotonic per-device sequence anti-replay & SI-unit bounds via validateDeviceEnvelope().
 * 4) Zero actuation / zero write-back to shop-floor controllers.
 */
export function createFactoryTelemetryIngestHandler({
  sessionVerifier = verifySessionToken,
  gatewayPublicKeys = new Map(),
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

    if (req.method === 'GET') {
      const devices = PROPOSED_EQUIPMENT.map((d) => {
        const latest = latestByDevice.get(d.id) ?? null;
        return {
          deviceId: d.id,
          name: d.name,
          status: latest ? 'OBSERVED' : 'HOLD',
          lastSequence: sequenceByDevice.get(d.id) ?? null,
          observedAt: latest?.observedAt ?? null,
          readings: latest?.readings ?? null,
        };
      });
      return res.status(200).json({
        data: {
          schemaVersion: 'VAOS_OT_HISTORIAN_SNAPSHOT_V1',
          checkedAt: new Date(now()).toISOString(),
          registeredGateways: gatewayPublicKeys.size,
          observedDevices: latestByDevice.size,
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

    const gatewayRecord = gatewayPublicKeys.get(gatewayId.trim());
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

    const prevSeq = sequenceByDevice.get(packet.deviceId) ?? 0;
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

    sequenceByDevice.set(validated.deviceId, validated.sequence);
    latestByDevice.set(validated.deviceId, validated);

    return res.status(200).json({
      data: {
        status: 'OBSERVED',
        gatewayId: gatewayId.trim(),
        deviceId: validated.deviceId,
        sequence: validated.sequence,
        observedAt: validated.observedAt,
        readings: validated.readings,
        physicalVerified: true,
        actuationEnabled: false,
        productionWriteAuthorized: false,
      },
    });
  };
}

export default createFactoryTelemetryIngestHandler();
