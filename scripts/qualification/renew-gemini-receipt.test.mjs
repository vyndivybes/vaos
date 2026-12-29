import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSignedGeminiReceipt, readGeminiBillingEvidence, DEFAULT_GEMINI_ACCOUNT_REF, DEFAULT_GEMINI_CREDENTIAL_SHA256 } from './renew-gemini-receipt.mjs';
import { createZeroCostAuthority } from '../../platform/qualification/zero-cost-authority.mjs';

test('buildSignedGeminiReceipt signs a 1-hour ECDSA P-256 live receipt that fails closed on expiry or tamper', async () => {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const privateJwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const publicJwk = { kty: privateJwk.kty, crv: privateJwk.crv, x: privateJwk.x, y: privateJwk.y };
  const now = new Date('2026-12-10T07:00:00.000Z');
  const billingEvidence = await readGeminiBillingEvidence({ accessToken: 'fixture-token', clock: () => now, fetchImpl: async () => new Response(JSON.stringify({ projectId: DEFAULT_GEMINI_ACCOUNT_REF, billingEnabled: false })) });
  const receipt = await buildSignedGeminiReceipt({ privateJwk, now, billingEvidence });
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

const fixtureNow = new Date('2026-12-10T07:00:00.000Z');
test('billing lookup uses exact project, read-only bearer request and no redirect', async () => {
  const evidence = await readGeminiBillingEvidence({ accessToken: 'fixture-token', clock: () => fixtureNow, fetchImpl: async (url, opts) => {
    assert.equal(url, 'https://cloudbilling.googleapis.com/v1/projects/' + DEFAULT_GEMINI_ACCOUNT_REF + '/billingInfo');
    assert.equal(opts.headers.Authorization, 'Bearer fixture-token');
    assert.equal(opts.redirect, 'error');
    return new Response(JSON.stringify({ projectId: DEFAULT_GEMINI_ACCOUNT_REF, billingEnabled: false }));
  }});
  assert.equal(evidence.billingEnabled, false);
  assert.equal(evidence.observedAt, fixtureNow.toISOString());
});
test('billing admission denies missing credentials, HTTP errors, enabled or indeterminate billing, wrong project and malformed JSON', async () => {
  await assert.rejects(readGeminiBillingEvidence(), /AUTH_REQUIRED/);
  for (const response of [
    new Response('{}', {status:403}), new Response('{}', {status:429}),
    new Response(JSON.stringify({projectId:DEFAULT_GEMINI_ACCOUNT_REF,billingEnabled:true})),
    new Response(JSON.stringify({projectId:DEFAULT_GEMINI_ACCOUNT_REF})),
    new Response(JSON.stringify({projectId:'other-project',billingEnabled:false})), new Response('invalid')
  ]) {
    await assert.rejects(readGeminiBillingEvidence({accessToken:'fixture-token',fetchImpl:async()=>response}));
  }
  await assert.rejects(readGeminiBillingEvidence({accessToken:'fixture-token',fetchImpl:async()=>{throw new Error('network failure')}}), /READ_FAILED/);
});
test('signing fails closed for missing, stale, future, wrong-project or enabled billing evidence', async () => {
  const keys = await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const privateJwk = await crypto.subtle.exportKey('jwk',keys.privateKey);
  const fresh = {accountRef:DEFAULT_GEMINI_ACCOUNT_REF,billingEnabled:false,observedAt:fixtureNow.toISOString()};
  for (const billingEvidence of [undefined,{...fresh,observedAt:new Date(fixtureNow.getTime()-60_001).toISOString()},{...fresh,observedAt:new Date(fixtureNow.getTime()+1).toISOString()},{...fresh,accountRef:'other-project'},{...fresh,billingEnabled:true}]) {
    await assert.rejects(buildSignedGeminiReceipt({privateJwk,now:fixtureNow,billingEvidence}), /FRESH_BILLING_EVIDENCE_REQUIRED/);
  }
});
