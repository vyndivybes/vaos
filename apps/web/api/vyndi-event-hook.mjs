const MAX_BODY = 8192;
const MAX_AGE_SECONDS = 300;
const SCHEMA_VERSION = 'vyndi.operational.event.v1';
const RECEIPT_KEY = 'runtime/events/last-vyndi-event.json';
const ALLOWED_EVENTS = new Set([
  'SALES_ORDER_SAVED',
  'PURCHASE_ORDER_TRANSITIONED',
  'GOODS_RECEIPT_POSTED',
  'JOB_CARD_RELEASED',
  'JOURNAL_POSTED',
]);

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function constantTimeMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function computeHmacHex(secret, timestamp, rawBody) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Signed, fail-closed, advisory-only VYNDI OS operational event webhook receiver.
 * Mirrors apps/web/api/slack-events.mjs: reads the raw Request body directly so
 * HMAC-SHA256 verification matches the exact signed bytes without modifying the
 * shared JSON-parsing adapter.
 */
export async function handleVyndiEventHook(request, env, { now = () => Date.now() } = {}) {
  if (request.method !== 'POST') {
    return jsonResponse(405, { ok: false, error: 'METHOD_NOT_ALLOWED' });
  }

  const secret = env?.VAOS_VYNDI_EVENT_WEBHOOK_SECRET;
  if (typeof secret !== 'string' || secret.length < 8) {
    return jsonResponse(503, { ok: false, status: 'HOLD', reason: 'EVENT_HOOK_NOT_COMMISSIONED' });
  }

  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) {
    return jsonResponse(401, { ok: false, error: 'SIGNATURE_INVALID' });
  }

  let rawBody;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse(401, { ok: false, error: 'SIGNATURE_INVALID' });
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY) {
    return jsonResponse(401, { ok: false, error: 'SIGNATURE_INVALID' });
  }

  const ts = request.headers.get('x-vyndi-event-timestamp');
  const sig = request.headers.get('x-vyndi-event-signature');
  if (!/^\d{10,11}$/.test(ts || '') || !/^[a-f0-9]{64}$/.test(sig || '')) {
    return jsonResponse(401, { ok: false, error: 'SIGNATURE_INVALID' });
  }
  if (Math.abs(Math.floor(now() / 1000) - Number(ts)) > MAX_AGE_SECONDS) {
    return jsonResponse(401, { ok: false, error: 'SIGNATURE_INVALID' });
  }

  const expected = await computeHmacHex(secret, ts, rawBody);
  if (!constantTimeMatch(sig, expected)) {
    return jsonResponse(401, { ok: false, error: 'SIGNATURE_INVALID' });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse(422, { ok: false, error: 'INVALID_EVENT_PAYLOAD' });
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    payload.schemaVersion !== SCHEMA_VERSION ||
    !ALLOWED_EVENTS.has(payload.eventType) ||
    typeof payload.entityId !== 'string' ||
    !/^[A-Za-z0-9._:-]{1,120}$/.test(payload.entityId) ||
    payload.readOnlyAdvisory !== true
  ) {
    return jsonResponse(422, { ok: false, error: 'INVALID_EVENT_PAYLOAD' });
  }

  const revision = payload.revision ?? null;
  const receipt = {
    schemaVersion: SCHEMA_VERSION,
    eventType: payload.eventType,
    entityId: payload.entityId,
    revision,
    receivedAt: new Date(now()).toISOString(),
    executionAuthorized: false,
    productionWriteAuthorized: false,
  };

  try {
    await env?.VAOS_ARTIFACTS?.put(RECEIPT_KEY, JSON.stringify(receipt), {
      httpMetadata: { contentType: 'application/json' },
    });
  } catch {
    // Receipt storage is best-effort and never grants execution authority.
  }

  return jsonResponse(202, {
    ok: true,
    status: 'RECEIVED_ADVISORY',
    eventType: payload.eventType,
    entityId: payload.entityId,
    revision,
    executionAuthorized: false,
    productionWriteAuthorized: false,
  });
}
