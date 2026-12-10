import { webcrypto } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  base64UrlEncode,
  generatePkcePair,
  sanitizeReturnTo,
  validateOidcConfig,
  signTransactionCookie,
  verifyTransactionCookie,
  buildAuthorizationUrl,
  verifyIdToken,
} from './oidc-pkce.mjs';

const cryptoApi = globalThis.crypto ?? webcrypto;
const enc = new TextEncoder();

async function makeRsaKeyAndSign(claims, kid = 'vaos-test-key-1') {
  const kp = await cryptoApi.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify']
  );
  const publicJwk = await cryptoApi.subtle.exportKey('jwk', kp.publicKey);
  publicJwk.kid = kid;
  const headerB64 = base64UrlEncode(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid })));
  const payloadB64 = base64UrlEncode(enc.encode(JSON.stringify(claims)));
  const sig = await cryptoApi.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, enc.encode(`${headerB64}.${payloadB64}`));
  return { idToken: `${headerB64}.${payloadB64}.${base64UrlEncode(new Uint8Array(sig))}`, jwks: { keys: [publicJwk] } };
}

test('PKCE S256 pair and authorization URL are standards-compliant', async () => {
  const pkce = await generatePkcePair();
  assert.equal(pkce.codeChallengeMethod, 'S256');
  assert.ok(pkce.codeVerifier.length >= 43);
  const url = new URL(buildAuthorizationUrl({
    authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientId: 'test-client-id',
    redirectUri: 'https://vaos.example/api/auth/oidc/callback',
    state: 'state-123',
    nonce: 'nonce-456',
    codeChallenge: pkce.codeChallenge,
  }));
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(url.searchParams.get('code_challenge'), pkce.codeChallenge);
});

test('sanitizeReturnTo blocks open redirects and preserves safe relative paths', () => {
  assert.equal(sanitizeReturnTo('/v3/workspace'), '/v3/workspace');
  assert.equal(sanitizeReturnTo('https://evil.example/phish'), '/');
  assert.equal(sanitizeReturnTo('//evil.example/phish'), '/');
  assert.equal(sanitizeReturnTo('/\\evil.example'), '/');
});

test('signed transaction cookie verifies round-trip and rejects tampering or expiry', async () => {
  const secret = 'super-secret-signing-key-32-chars-minimum';
  const now = 1_800_000_000;
  const cookie = await signTransactionCookie({ state: 's1', nonce: 'n1', codeVerifier: 'v1', returnTo: '/', exp: now + 300 }, secret);
  assert.equal((await verifyTransactionCookie(cookie, secret, now + 10)).ok, true);
  assert.equal((await verifyTransactionCookie(cookie.slice(0, -2) + 'aa', secret, now + 10)).reason, 'TRANSACTION_SIGNATURE_INVALID');
  assert.equal((await verifyTransactionCookie(cookie, secret, now + 301)).reason, 'TRANSACTION_EXPIRED');
});

test('validateOidcConfig fails closed when oidc-pkce mode is missing required env vars', () => {
  assert.equal(validateOidcConfig({ VAOS_AUTH_MODE: 'oidc-pkce', OIDC_ISSUER: 'https://accounts.google.com' }).reason, 'OIDC_CONFIG_INCOMPLETE');
  assert.equal(validateOidcConfig({
    VAOS_AUTH_MODE: 'oidc-pkce',
    OIDC_ISSUER: 'https://accounts.google.com',
    OIDC_CLIENT_ID: 'cid',
    OIDC_REDIRECT_URI: 'https://vaos.example/api/auth/oidc/callback',
    VAOS_SESSION_SECRET: 'secret-value-long-enough',
    VAOS_FOUNDER_EMAIL_ALLOWLIST: 'founder@vyndi.example',
  }).oidcEnabled, true);
});

test('verifyIdToken validates RS256 JWKS offline and rejects bad claims, unverified email, and non-allowlisted users', async () => {
  const now = 1_800_000_000;
  const baseClaims = {
    iss: 'https://accounts.google.com', aud: 'vaos-client', sub: 'sub-founder-1',
    email: 'founder@vyndi.example', email_verified: true, nonce: 'nonce-ok', exp: now + 600, nbf: now - 10,
  };
  const { idToken, jwks } = await makeRsaKeyAndSign(baseClaims);
  const common = { idToken, jwks, issuer: 'https://accounts.google.com', audience: 'vaos-client', nonce: 'nonce-ok', founderAllowlist: 'founder@vyndi.example', nowSec: now };
  assert.equal((await verifyIdToken(common)).ok, true);
  assert.equal((await verifyIdToken({ ...common, nonce: 'wrong' })).reason, 'NONCE_MISMATCH');
  assert.equal((await verifyIdToken({ ...common, issuer: 'https://wrong.issuer' })).reason, 'ISSUER_MISMATCH');
  assert.equal((await verifyIdToken({ ...common, audience: 'wrong-aud' })).reason, 'AUDIENCE_MISMATCH');
  assert.equal((await verifyIdToken({ ...common, nowSec: now + 601 })).reason, 'TOKEN_EXPIRED');
  assert.equal((await verifyIdToken({ ...common, founderAllowlist: 'other@vyndi.example' })).reason, 'EMAIL_NOT_ALLOWLISTED');
  assert.equal((await verifyIdToken({ ...common, founderAllowlist: '' })).reason, 'FOUNDER_ALLOWLIST_EMPTY');
  const unverified = await makeRsaKeyAndSign({ ...baseClaims, email_verified: false });
  assert.equal((await verifyIdToken({ ...common, idToken: unverified.idToken, jwks: unverified.jwks })).reason, 'EMAIL_NOT_VERIFIED');
});
