import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSignedGeminiReceipt, DEFAULT_GEMINI_ACCOUNT_REF, DEFAULT_GEMINI_CREDENTIAL_SHA256 } from './renew-gemini-receipt.mjs';
import { createZeroCostAuthority } from '../../platform/qualification/zero-cost-authority.mjs';

test('buildSignedGeminiReceipt signs a 1-hour ECDSA P-256 live receipt that fails closed on expiry or tamper', async () => {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const privateJwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const publicJwk = { kty: privateJwk.kty, crv: privateJwk.crv, x: privateJwk.x, y: privateJwk.y };
  const now = new Date('2026-12-10T07:00:00.000Z');
  const receipt = await buildSignedGeminiReceipt({ privateJwk, now });
  assert.match(receipt.signature, /^[a-f0-9]{128}$/);
  assert.equal(Date.parse(receipt.validUntil) - Date.parse(receipt.recordedAt), 3600000);

  const auth = createZeroCostAuthority({
    records: [receipt],
    now: () => now,
    trustedPublicJwk: publicJwk,
    trustedBillingAccounts: { 'google-gemini': DEFAULT_GEMINI_ACCOUNT_REF },
  });
  const expired = await auth.verify('google-gemini', new Date(now.getTime() + 3600001), {
    credentialSha256: DEFAULT_GEMINI_CREDENTIAL_SHA256,
    models: ['gemini-3.6-flash'],
  });
  assert.equal(Boolean(expired?.verified || expired?.authorized || expired?.allowed || expired?.ok), false);

  const tampered = { ...receipt, authorityRef: 'qualification:vaos:tampered' };
  const badAuth = createZeroCostAuthority({
    records: [tampered],
    now: () => now,
    trustedPublicJwk: publicJwk,
    trustedBillingAccounts: { 'google-gemini': DEFAULT_GEMINI_ACCOUNT_REF },
  });
  const bad = await badAuth.verify('google-gemini', now, {
    credentialSha256: DEFAULT_GEMINI_CREDENTIAL_SHA256,
    models: ['gemini-3.6-flash'],
  });
  assert.equal(Boolean(bad?.verified || bad?.authorized || bad?.allowed || bad?.ok), false);
});
