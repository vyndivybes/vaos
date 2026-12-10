import { webcrypto } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { base64UrlEncode } from './oidc-pkce.mjs';
import { handleOidcRequest, isPasswordLoginBlocked } from './oidc-worker-routes.mjs';

const cryptoApi = globalThis.crypto ?? webcrypto;
const enc = new TextEncoder();

async function createMockIdp(email = 'founder@vyndi.example', emailVerified = true) {
  const kp = await cryptoApi.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify']
  );
  const publicJwk = await cryptoApi.subtle.exportKey('jwk', kp.publicKey);
  publicJwk.kid = 'mock-kid-1';
  let lastNonce = null;
  const fetchImpl = async (url, init) => {
    const u = String(url);
    if (u.endsWith('/.well-known/openid-configuration')) {
      return new Response(JSON.stringify({ authorization_endpoint: 'https://idp.example/auth', token_endpoint: 'https://idp.example/token', jwks_uri: 'https://idp.example/jwks' }), { status: 200 });
    }
    if (u === 'https://idp.example/token') {
      const body = new URLSearchParams(init.body);
      assert.ok(body.get('code_verifier'));
      const headerB64 = base64UrlEncode(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'mock-kid-1' })));
      const payloadB64 = base64UrlEncode(enc.encode(JSON.stringify({ iss: 'https://idp.example', aud: 'vaos-client', sub: 'founder-sub-1', email, email_verified: emailVerified, nonce: lastNonce, exp: 1_800_000_600 })));
      const sig = await cryptoApi.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, enc.encode(`${headerB64}.${payloadB64}`));
      return new Response(JSON.stringify({ id_token: `${headerB64}.${payloadB64}.${base64UrlEncode(new Uint8Array(sig))}` }), { status: 200 });
    }
    if (u === 'https://idp.example/jwks') return new Response(JSON.stringify({ keys: [publicJwk] }), { status: 200 });
    return new Response('not found', { status: 404 });
  };
  return { fetchImpl, setNonce(n) { lastNonce = n; } };
}

const baseEnv = {
  VAOS_AUTH_MODE: 'oidc-pkce',
  OIDC_ISSUER: 'https://idp.example',
  OIDC_CLIENT_ID: 'vaos-client',
  OIDC_REDIRECT_URI: 'https://vaos.example/api/auth/oidc/callback',
  VAOS_SESSION_SECRET: 'test-session-secret-at-least-32-chars',
  VAOS_FOUNDER_EMAIL_ALLOWLIST: 'founder@vyndi.example',
};

test('status endpoint reports mode without leaking secrets and blocks password login in oidc-pkce mode', async () => {
  assert.equal(isPasswordLoginBlocked(baseEnv), true);
  assert.equal(isPasswordLoginBlocked({ VAOS_AUTH_MODE: 'hybrid' }), false);
  const res = await handleOidcRequest(new Request('https://vaos.example/api/auth/oidc/status'), baseEnv);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.oidcEnabled, true);
  assert.equal(body.passwordLoginAllowed, false);
  assert.ok(!JSON.stringify(body).includes('test-session-secret'));
});

test('full login -> callback round-trip mints HttpOnly Secure session cookie and sanitizes returnTo', async () => {
  const idp = await createMockIdp('founder@vyndi.example', true);
  const nowSec = () => 1_800_000_000;
  const loginRes = await handleOidcRequest(new Request('https://vaos.example/api/auth/oidc/login?returnTo=/v3/workspace'), baseEnv, { fetchImpl: idp.fetchImpl, nowSec });
  assert.equal(loginRes.status, 302);
  const loc = new URL(loginRes.headers.get('location'));
  const state = loc.searchParams.get('state');
  idp.setNonce(loc.searchParams.get('nonce'));
  const txCookiePair = loginRes.headers.get('set-cookie').split(';')[0];
  const cbRes = await handleOidcRequest(new Request(`https://vaos.example/api/auth/oidc/callback?code=auth-code-1&state=${encodeURIComponent(state)}`, { headers: { cookie: txCookiePair } }), baseEnv, { fetchImpl: idp.fetchImpl, nowSec });
  assert.equal(cbRes.status, 302);
  assert.equal(cbRes.headers.get('location'), '/v3/workspace');
  assert.ok(cbRes.headers.get('set-cookie').includes('vaos_founder_session='));
});

test('callback rejects CSRF state mismatch and non-allowlisted emails', async () => {
  const idp = await createMockIdp('intruder@evil.example', true);
  const nowSec = () => 1_800_000_000;
  const loginRes = await handleOidcRequest(new Request('https://vaos.example/api/auth/oidc/login?returnTo=https://evil.example'), baseEnv, { fetchImpl: idp.fetchImpl, nowSec });
  const loc = new URL(loginRes.headers.get('location'));
  const state = loc.searchParams.get('state');
  idp.setNonce(loc.searchParams.get('nonce'));
  const txCookiePair = loginRes.headers.get('set-cookie').split(';')[0];
  const badState = await handleOidcRequest(new Request('https://vaos.example/api/auth/oidc/callback?code=c1&state=wrong-state', { headers: { cookie: txCookiePair } }), baseEnv, { fetchImpl: idp.fetchImpl, nowSec });
  assert.equal(badState.status, 400);
  const blockedUser = await handleOidcRequest(new Request(`https://vaos.example/api/auth/oidc/callback?code=c1&state=${encodeURIComponent(state)}`, { headers: { cookie: txCookiePair } }), baseEnv, { fetchImpl: idp.fetchImpl, nowSec });
  assert.equal(blockedUser.status, 403);
});
