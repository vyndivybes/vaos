import {
  randomToken,
  generatePkcePair,
  sanitizeReturnTo,
  validateOidcConfig,
  signTransactionCookie,
  verifyTransactionCookie,
  buildAuthorizationUrl,
  verifyIdToken,
} from './oidc-pkce.mjs';

const TX_COOKIE_NAME = 'vaos_oidc_tx';
const TX_TTL_SEC = 300;

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extraHeaders },
  });
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

export function isPasswordLoginBlocked(env = {}) {
  return String(env.VAOS_AUTH_MODE || 'password').toLowerCase() === 'oidc-pkce';
}

async function discoverOidcMetadata(issuer, fetchImpl) {
  const base = String(issuer).replace(/\/+$/, '');
  const res = await fetchImpl(`${base}/.well-known/openid-configuration`);
  if (!res.ok) throw new Error(`OIDC_DISCOVERY_HTTP_${res.status}`);
  return res.json();
}

export async function handleOidcRequest(
  request,
  env = {},
  { fetchImpl = globalThis.fetch, mintSessionCookie = null, nowSec = () => Math.floor(Date.now() / 1000) } = {}
) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/api/auth/oidc/status' && request.method === 'GET') {
    const cfg = validateOidcConfig(env);
    return jsonResponse({ mode: cfg.mode, oidcEnabled: cfg.oidcEnabled, passwordLoginAllowed: !isPasswordLoginBlocked(env), configReady: cfg.ok });
  }

  if (path === '/api/auth/oidc/login' && request.method === 'GET') {
    const cfg = validateOidcConfig(env);
    if (!cfg.ok || !cfg.oidcEnabled) return jsonResponse({ ok: false, error: cfg.reason || 'OIDC_NOT_ENABLED' }, 503);
    let meta;
    try { meta = await discoverOidcMetadata(env.OIDC_ISSUER, fetchImpl); } catch { return jsonResponse({ ok: false, error: 'OIDC_DISCOVERY_FAILED' }, 502); }
    const pkce = await generatePkcePair();
    const state = randomToken(24);
    const nonce = randomToken(24);
    const returnTo = sanitizeReturnTo(url.searchParams.get('returnTo'), '/');
    const exp = nowSec() + TX_TTL_SEC;
    const txCookie = await signTransactionCookie({ state, nonce, codeVerifier: pkce.codeVerifier, returnTo, exp }, env.VAOS_SESSION_SECRET);
    const authUrl = buildAuthorizationUrl({
      authorizationEndpoint: meta.authorization_endpoint,
      clientId: env.OIDC_CLIENT_ID,
      redirectUri: env.OIDC_REDIRECT_URI,
      state,
      nonce,
      codeChallenge: pkce.codeChallenge,
    });
    return new Response(null, {
      status: 302,
      headers: {
        location: authUrl,
        'cache-control': 'no-store',
        'set-cookie': `${TX_COOKIE_NAME}=${txCookie}; HttpOnly; Secure; SameSite=Lax; Path=/api/auth/oidc; Max-Age=${TX_TTL_SEC}`,
      },
    });
  }

  if (path === '/api/auth/oidc/callback' && request.method === 'GET') {
    const cfg = validateOidcConfig(env);
    if (!cfg.ok || !cfg.oidcEnabled) return jsonResponse({ ok: false, error: cfg.reason || 'OIDC_NOT_ENABLED' }, 503);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!code || !state) return jsonResponse({ ok: false, error: 'MISSING_CODE_OR_STATE' }, 400);
    const cookies = parseCookies(request.headers.get('cookie'));
    const txCheck = await verifyTransactionCookie(cookies[TX_COOKIE_NAME], env.VAOS_SESSION_SECRET, nowSec());
    if (!txCheck.ok) return jsonResponse({ ok: false, error: txCheck.reason }, 400);
    if (txCheck.payload.state !== state) return jsonResponse({ ok: false, error: 'STATE_MISMATCH' }, 400);
    let meta;
    try { meta = await discoverOidcMetadata(env.OIDC_ISSUER, fetchImpl); } catch { return jsonResponse({ ok: false, error: 'OIDC_DISCOVERY_FAILED' }, 502); }
    const form = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: env.OIDC_REDIRECT_URI,
      client_id: env.OIDC_CLIENT_ID,
      code_verifier: txCheck.payload.codeVerifier,
    });
    if (env.OIDC_CLIENT_SECRET) form.set('client_secret', env.OIDC_CLIENT_SECRET);
    const tokenRes = await fetchImpl(meta.token_endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!tokenRes.ok) return jsonResponse({ ok: false, error: 'TOKEN_EXCHANGE_FAILED' }, 502);
    const tokenJson = await tokenRes.json();
    const jwksRes = await fetchImpl(meta.jwks_uri);
    if (!jwksRes.ok) return jsonResponse({ ok: false, error: 'JWKS_FETCH_FAILED' }, 502);
    const jwks = await jwksRes.json();
    const verified = await verifyIdToken({
      idToken: tokenJson.id_token,
      jwks,
      issuer: env.OIDC_ISSUER,
      audience: env.OIDC_CLIENT_ID,
      nonce: txCheck.payload.nonce,
      founderAllowlist: env.VAOS_FOUNDER_EMAIL_ALLOWLIST,
      nowSec: nowSec(),
    });
    if (!verified.ok) return jsonResponse({ ok: false, error: verified.reason }, 403);
    const sessionCookie = mintSessionCookie
      ? await mintSessionCookie(verified, env)
      : `vaos_founder_session=${await signTransactionCookie({ sub: verified.subject, email: verified.email, exp: nowSec() + 3600 }, env.VAOS_SESSION_SECRET)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600`;
    const headers = new Headers({ location: sanitizeReturnTo(txCheck.payload.returnTo, '/'), 'cache-control': 'no-store' });
    headers.append('set-cookie', `${TX_COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/api/auth/oidc; Max-Age=0`);
    headers.append('set-cookie', sessionCookie);
    return new Response(null, { status: 302, headers });
  }

  return null;
}
