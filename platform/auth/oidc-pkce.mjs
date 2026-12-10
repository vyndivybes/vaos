import { webcrypto } from 'node:crypto';
const cryptoApi = globalThis.crypto ?? webcrypto;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function base64UrlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function randomToken(byteLength = 32) {
  const buf = new Uint8Array(byteLength);
  cryptoApi.getRandomValues(buf);
  return base64UrlEncode(buf);
}

export async function generatePkcePair() {
  const codeVerifier = randomToken(32);
  const digest = await cryptoApi.subtle.digest('SHA-256', textEncoder.encode(codeVerifier));
  const codeChallenge = base64UrlEncode(new Uint8Array(digest));
  return { codeVerifier, codeChallenge, codeChallengeMethod: 'S256' };
}

export function sanitizeReturnTo(raw, fallback = '/') {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\') || /[\r\n\0]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function parseAllowlist(raw) {
  if (Array.isArray(raw)) return raw.map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  if (typeof raw !== 'string') return [];
  return raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
}

export function validateOidcConfig(env = {}) {
  const mode = String(env.VAOS_AUTH_MODE || 'password').toLowerCase();
  if (mode !== 'oidc-pkce' && mode !== 'hybrid') return { ok: true, mode, oidcEnabled: false, missing: [] };
  const required = ['OIDC_ISSUER', 'OIDC_CLIENT_ID', 'OIDC_REDIRECT_URI', 'VAOS_SESSION_SECRET', 'VAOS_FOUNDER_EMAIL_ALLOWLIST'];
  const missing = required.filter((k) => !env[k] || String(env[k]).trim().length === 0);
  if (missing.length > 0) return { ok: false, mode, oidcEnabled: false, reason: 'OIDC_CONFIG_INCOMPLETE', missing };
  if (parseAllowlist(env.VAOS_FOUNDER_EMAIL_ALLOWLIST).length === 0) {
    return { ok: false, mode, oidcEnabled: false, reason: 'FOUNDER_ALLOWLIST_EMPTY', missing: ['VAOS_FOUNDER_EMAIL_ALLOWLIST'] };
  }
  return { ok: true, mode, oidcEnabled: true, missing: [] };
}

async function importHmacKey(secret) {
  if (typeof secret !== 'string' || secret.length < 16) throw new Error('VAOS_SESSION_SECRET_TOO_SHORT');
  return cryptoApi.subtle.importKey('raw', textEncoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signTransactionCookie(payload, secret) {
  const key = await importHmacKey(secret);
  const body = base64UrlEncode(textEncoder.encode(JSON.stringify(payload)));
  const sig = await cryptoApi.subtle.sign('HMAC', key, textEncoder.encode(body));
  return `${body}.${base64UrlEncode(new Uint8Array(sig))}`;
}

export async function verifyTransactionCookie(token, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (typeof token !== 'string' || !token.includes('.')) return { ok: false, reason: 'INVALID_TRANSACTION_COOKIE' };
  const [body, sigPart] = token.split('.');
  if (!body || !sigPart) return { ok: false, reason: 'INVALID_TRANSACTION_COOKIE' };
  const key = await importHmacKey(secret);
  const valid = await cryptoApi.subtle.verify('HMAC', key, base64UrlDecode(sigPart), textEncoder.encode(body));
  if (!valid) return { ok: false, reason: 'TRANSACTION_SIGNATURE_INVALID' };
  let payload;
  try { payload = JSON.parse(textDecoder.decode(base64UrlDecode(body))); } catch { return { ok: false, reason: 'TRANSACTION_PAYLOAD_CORRUPT' }; }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return { ok: false, reason: 'TRANSACTION_EXPIRED' };
  return { ok: true, payload };
}

export function buildAuthorizationUrl({ authorizationEndpoint, clientId, redirectUri, state, nonce, codeChallenge, scope = 'openid email profile' }) {
  const url = new URL(authorizationEndpoint);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', scope);
  url.searchParams.set('state', state);
  url.searchParams.set('nonce', nonce);
  url.searchParams.set('code_challenge', codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return url.toString();
}

export async function verifyIdToken({ idToken, jwks, issuer, audience, nonce, founderAllowlist, nowSec = Math.floor(Date.now() / 1000) }) {
  const allowlist = parseAllowlist(founderAllowlist);
  if (allowlist.length === 0) return { ok: false, reason: 'FOUNDER_ALLOWLIST_EMPTY' };
  if (typeof idToken !== 'string') return { ok: false, reason: 'INVALID_JWT_FORMAT' };
  const parts = idToken.split('.');
  if (parts.length !== 3) return { ok: false, reason: 'INVALID_JWT_FORMAT' };
  const [headerB64, payloadB64, sigB64] = parts;
  let header;
  let claims;
  try {
    header = JSON.parse(textDecoder.decode(base64UrlDecode(headerB64)));
    claims = JSON.parse(textDecoder.decode(base64UrlDecode(payloadB64)));
  } catch {
    return { ok: false, reason: 'MALFORMED_JWT_JSON' };
  }
  if (header.alg !== 'RS256' && header.alg !== 'ES256') return { ok: false, reason: 'UNSUPPORTED_JWT_ALG' };
  const keys = Array.isArray(jwks?.keys) ? jwks.keys : [];
  const jwk = keys.find((k) => (!header.kid || k.kid === header.kid));
  if (!jwk) return { ok: false, reason: 'JWKS_KEY_NOT_FOUND' };
  const importParams = header.alg === 'RS256' ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } : { name: 'ECDSA', namedCurve: 'P-256' };
  const verifyParams = header.alg === 'RS256' ? { name: 'RSASSA-PKCS1-v1_5' } : { name: 'ECDSA', hash: 'SHA-256' };
  let publicKey;
  try { publicKey = await cryptoApi.subtle.importKey('jwk', jwk, importParams, false, ['verify']); } catch { return { ok: false, reason: 'INVALID_JWK' }; }
  const sigValid = await cryptoApi.subtle.verify(verifyParams, publicKey, base64UrlDecode(sigB64), textEncoder.encode(`${headerB64}.${payloadB64}`));
  if (!sigValid) return { ok: false, reason: 'JWT_SIGNATURE_INVALID' };
  if (claims.iss !== issuer) return { ok: false, reason: 'ISSUER_MISMATCH' };
  const audOk = Array.isArray(claims.aud) ? claims.aud.includes(audience) : claims.aud === audience;
  if (!audOk) return { ok: false, reason: 'AUDIENCE_MISMATCH' };
  if (typeof claims.exp !== 'number' || claims.exp <= nowSec) return { ok: false, reason: 'TOKEN_EXPIRED' };
  if (typeof claims.nbf === 'number' && claims.nbf > nowSec + 60) return { ok: false, reason: 'TOKEN_NOT_YET_VALID' };
  if (!nonce || claims.nonce !== nonce) return { ok: false, reason: 'NONCE_MISMATCH' };
  if (claims.email_verified !== true) return { ok: false, reason: 'EMAIL_NOT_VERIFIED' };
  const email = String(claims.email || '').trim().toLowerCase();
  if (!email || !allowlist.includes(email)) return { ok: false, reason: 'EMAIL_NOT_ALLOWLISTED' };
  return { ok: true, subject: claims.sub, email, name: claims.name || email, expiresAt: claims.exp };
}
