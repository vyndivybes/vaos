import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { simulateCfrpCureCycle } from '../factory-twin-cure-physics.mjs';
import {
  generatePassportSigningKeyPair,
  issueSignedProductPassport,
} from '../factory-twin-verifiable-dpp.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';

const SCENARIO_FRAMES = Object.freeze({
  'DEMO-F001': Object.freeze({ serial: 'DEMO-F001', workOrder: 'WO-101', model: 'Road', lotId: 'PP-101' }),
  'DEMO-F002': Object.freeze({ serial: 'DEMO-F002', workOrder: 'WO-102', model: 'Road', lotId: 'PP-101' }),
  'DEMO-F003': Object.freeze({ serial: 'DEMO-F003', workOrder: 'WO-103', model: 'Gravel', lotId: 'PP-102' }),
  'DEMO-F004': Object.freeze({ serial: 'DEMO-F004', workOrder: 'WO-104', model: 'Road', lotId: 'PP-103' }),
});

let isolatePreviewKeyPairPromise = null;
function getIsolatePreviewKeyPair() {
  if (!isolatePreviewKeyPairPromise) {
    isolatePreviewKeyPairPromise = generatePassportSigningKeyPair();
  }
  return isolatePreviewKeyPairPromise;
}

async function defaultThreadReader(env, signal, { mode, serial }) {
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
    body: JSON.stringify({
      operation: 'factoryDigitalThreadRead',
      payload: { mode, kind: 'serial', id: serial },
    }),
  });
  if (!response.ok) throw new Error('THREAD_READ_FAILED');
  return response.json();
}

/**
 * Wave 4.5 — Server-Side Verifiable Digital Product Passport (DPP) Issuer.
 * Never accepts client-supplied QA or release evidence; derives passport claims strictly
 * from server-side Digital Thread projections and signs on the server with ECDSA P-256.
 */
export function createFactoryDppSignHandler({
  sessionVerifier = verifySessionToken,
  readThread = defaultThreadReader,
  keyPairProvider = getIsolatePreviewKeyPair,
  liveKeyPairProvider = null,
  now = () => new Date().toISOString(),
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'POST required'));
    }

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const url = URL.canParse(req.url) ? new URL(req.url) : null;
    if (!url || req.headers?.origin !== url.origin) {
      return res.status(403).json(apiError('ORIGIN_DENIED', 'Same-origin request required'));
    }
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type'] || '')) {
      return res.status(415).json(apiError('CONTENT_TYPE_DENIED', 'JSON required'));
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(422).json(apiError('VALIDATION_ERROR', 'JSON object required'));
    }
    const allowedKeys = new Set(['frameSerial', 'mode']);
    if (Object.keys(body).some((k) => !allowedKeys.has(k))) {
      return res.status(422).json(apiError('VALIDATION_ERROR', 'Only frameSerial and optional mode are permitted; client release claims are forbidden'));
    }

    const rawSerial = typeof body.frameSerial === 'string' ? body.frameSerial.trim().toUpperCase() : '';
    const mode = body.mode === undefined ? 'SCENARIO' : body.mode;
    if (!/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(rawSerial) || !['SCENARIO', 'VERIFIED_LIVE'].includes(mode)) {
      return res.status(422).json(apiError('VALIDATION_ERROR', 'Valid frameSerial and mode (SCENARIO or VERIFIED_LIVE) required'));
    }

    if (mode === 'VERIFIED_LIVE' && typeof liveKeyPairProvider !== 'function') {
      return res.status(503).json(apiError('DPP_LIVE_SIGNING_UNQUALIFIED', 'A separately qualified persistent live signing key is required'));
    }

    let frameRecord = null;
    let releaseEvidence = {};
    try {
      const projection = await readThread(req.env, req.signal, { mode, serial: rawSerial });
      if (projection && Array.isArray(projection.frames) && projection.frames.length > 0) {
        const f = projection.frames.find(frame => frame?.serial === rawSerial);
        if (!f || (mode === 'VERIFIED_LIVE' && (projection.sourceMode !== 'VERIFIED_LIVE' || projection.authority !== 'VYNDI_OS' || f.sourceMode !== 'VERIFIED_LIVE'))) {
          return res.status(422).json(apiError('DPP_SOURCE_IDENTITY_MISMATCH', 'Source identity or evidence mode does not match the requested frame'));
        }
        frameRecord = {
          serial: f.serial || rawSerial,
          workOrder: f.workOrder,
          model: f.model || f.modelName || 'Road',
          lotId: f.lotId,
          physicalFactoryVerified: Boolean(f.physicalFactoryVerified),
          frameQuality: f.frameQuality,
          finalQuality: f.finalQuality,
          sourceReceipt: f.sourceReceipt || null,
        };
        if (
          mode === 'VERIFIED_LIVE' &&
          f.physicalFactoryVerified === true &&
          f.frameQuality === 'VERIFIED_RELEASE' &&
          f.finalQuality === 'VERIFIED_RELEASE' &&
          typeof f.sourceReceipt === 'string' &&
          f.sourceReceipt.trim().length >= 4 &&
          f.releaseEvidence &&
          typeof f.releaseEvidence === 'object'
        ) {
          releaseEvidence = f.releaseEvidence;
        }
      }
    } catch {
      if (mode === 'VERIFIED_LIVE') {
        return res.status(503).json(apiError('DPP_SOURCE_UNAVAILABLE', 'Verified Digital Thread source is unavailable'));
      }
    }

    if (!frameRecord && mode === 'SCENARIO' && Object.hasOwn(SCENARIO_FRAMES, rawSerial)) {
      frameRecord = SCENARIO_FRAMES[rawSerial];
    }
    if (!frameRecord) {
      return res.status(404).json(apiError('FRAME_NOT_FOUND', 'Frame serial not found in selected source mode'));
    }

    let keys, publicKeyJwk;
    try {
      keys = mode === 'VERIFIED_LIVE' ? await liveKeyPairProvider(req.env) : await keyPairProvider(req.env);
      if (!keys?.privateKey || !keys?.publicKey || (mode === 'VERIFIED_LIVE' && (typeof keys.keyId !== 'string' || !keys.keyId.trim()))) throw new Error('KEY_UNAVAILABLE');
      publicKeyJwk = await crypto.subtle.exportKey('jwk', keys.publicKey);
    } catch {
      return res.status(503).json(apiError('DPP_SIGNING_KEY_UNAVAILABLE', 'Signing key unavailable'));
    }
    const cureSummary = mode === 'SCENARIO' ? simulateCfrpCureCycle() : null;

    const passport = await issueSignedProductPassport({
      frameSerial: frameRecord.serial,
      model: frameRecord.model,
      workOrder: frameRecord.workOrder,
      prepregLot: frameRecord.lotId,
      cureSummary,
      releaseEvidence,
      privateKey: keys.privateKey,
      keyId: mode === 'VERIFIED_LIVE' ? keys.keyId : 'vaos-server-scenario-dpp-p256-v1',
      issuedAt: now(),
    });

    if (passport.status === 'HOLD') {
      return res.status(422).json(apiError('DPP_SIGNING_HOLD', passport.reason));
    }

    return res.status(200).json({
      data: {
        serverSigned: true,
        sourceMode: mode,
        passport,
        publicKeyJwk,
        productionWriteAuthorized: false,
      },
    });
  };
}

export default createFactoryDppSignHandler();
