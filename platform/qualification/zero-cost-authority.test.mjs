import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createZeroCostAuthority,
  parseZeroCostEvidence,
  validateZeroCostEvidence,
} from './zero-cost-authority.mjs';

const now = () => new Date('2026-11-30T00:00:00.000Z');

function record(overrides = {}) {
  return {
    schemaVersion: 'vaos.provider-qualification.zero-cost.v1',
    providerId: 'free-a',
    capability: 'ai.inference',
    checkId: 'ai-zero-cost-billing',
    outcome: 'pass',
    evidenceClass: 'live',
    billing: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0, paidFallback: false },
    authorityRef: 'qualification:provider-wave-1',
    evidenceRefs: ['qualification:run-1:free-a:zero-cost'],
    recordedAt: '2026-11-01T00:00:00.000Z',
    validUntil: '2027-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('H3 signed live evidence and tamper rejection', async () => {
  const { zeroCostSigningBytes } =
    await import('./zero-cost-authority.mjs');

  const keys = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const publicJwk = await crypto.subtle.exportKey(
    'jwk', keys.publicKey
  );

  const unsigned = record({
    billing: {
      ...record().billing,
      billingEnabled: false,
      accountRef: 'account:synthetic-test',
      credentialSha256: 'a'.repeat(64),
      allowedModels: ['free-model'],
      hardStopEnforced: true,
      hardStopEvidenceRef:
        'qualification:run-1:free-a:zero-cost'
    }
  });

  const normalized = validateZeroCostEvidence(
    [unsigned], { now: now() }
  ).get('free-a');

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    keys.privateKey,
    zeroCostSigningBytes(normalized)
  );

  const signed = {
    ...unsigned,
    signature: Buffer.from(signature).toString('hex')
  };

  const verify = async (
    candidate,
    trustedPublicJwk,
    trustedBillingAccounts = {
      'free-a': 'account:synthetic-test'
    },
    binding = {
      credentialSha256: 'a'.repeat(64),
      models: ['free-model']
    },
    at = now()
  ) =>
    createZeroCostAuthority({
      records: [candidate],
      now,
      trustedPublicJwk,
      trustedBillingAccounts
    }).verify('free-a', at, binding);

  const valid = await verify(signed, publicJwk);
  // P3-4: valid signatures do not authorize retrospective or expired admissions.
  const early = await verify(signed, publicJwk, undefined, undefined, new Date('2026-10-31T23:59:59.999Z'));
  assert.equal(early.verified, false);
  assert.equal(early.liveVerified, false);
  assert.equal(early.reason, 'EVIDENCE_NOT_YET_VALID');
  assert.equal((await verify(signed, publicJwk, undefined, undefined, new Date(unsigned.recordedAt))).verified, true);
  assert.equal((await verify(signed, publicJwk, undefined, undefined, new Date(unsigned.validUntil))).verified, false);

  // H8C: a rotated or substituted credential is denied.
  assert.equal(
    (await verify(signed, publicJwk, undefined, {
      credentialSha256: 'b'.repeat(64),
      models: ['free-model']
    })).verified,
    false
  );

  // Unqualified models are denied.
  assert.equal(
    (await verify(signed, publicJwk, undefined, {
      credentialSha256: 'a'.repeat(64),
      models: ['unqualified-model']
    })).verified,
    false
  );

  // Missing runtime identity is denied.
  assert.equal(
    (await verify(
      signed, publicJwk, undefined, null
    )).verified,
    false
  );

  assert.equal(valid.verified, true);
  assert.equal(valid.liveVerified, true);

  assert.equal(
    (await verify(signed, publicJwk, {})).verified,
    false
  );

  assert.equal(
    (await verify(signed, publicJwk, {
      'free-a': 'account:wrong-project'
    })).verified,
    false
  );

  assert.equal(
    (await verify({
      ...signed,
      billing: {
        ...signed.billing,
        hardStopEnforced: false
      }
    }, publicJwk)).verified,
    false
  );

  assert.equal(
    (await verify(signed, null)).verified,
    false
  );

  assert.equal(
    (await verify({
      ...signed,
      validUntil: '2027-02-01T00:00:00.000Z'
    }, publicJwk)).verified,
    false
  );

  assert.equal(
    (await verify({
      ...signed,
      authorityRef: 'qualification:forged-review'
    }, publicJwk)).verified,
    false
  );

  assert.equal(
    (await verify({
      ...signed,
      billing: { ...signed.billing, billingEnabled: undefined }
    }, publicJwk)).verified,
    false
  );

  const otherKeys = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const wrongKey = await crypto.subtle.exportKey(
    'jwk', otherKeys.publicKey
  );

  assert.equal(
    (await verify(signed, wrongKey)).verified,
    false
  );
});

test('a declared free tier without independent evidence is never verified', async () => {
  const authority = createZeroCostAuthority({ records: [], now });
  const status = await authority.verify('free-a');
  assert.equal(status.verified, false);
  assert.equal(status.reason, 'MISSING_EVIDENCE');
});

test('missing, expired and invalid evidence are rejected', async () => {
  const authority = createZeroCostAuthority({
    records: [record({ providerId: 'expired', validUntil: '2026-11-29T00:00:00.000Z' })],
    now,
  });
  assert.equal((await authority.verify('expired')).verified, false);
  assert.equal((await authority.verify('expired')).reason, 'EXPIRED_EVIDENCE');

  for (const bad of [
    record({ outcome: 'fail' }),
    record({ checkId: 'some-other-check' }),
    record({ evidenceClass: 'manual' }),
    record({ authorityRef: '' }),
    record({ evidenceRefs: [] }),
    record({ billing: { tier: 'paid', inputPerMillionUsd: 1, outputPerMillionUsd: 1, paidFallback: true } }),
    record({ billing: { tier: 'free', inputPerMillionUsd: 0.5, outputPerMillionUsd: 0, paidFallback: false } }),
    record({ recordedAt: '2027-01-01T00:00:00.000Z' }),
  ]) {
    assert.throws(() => validateZeroCostEvidence([bad], { now: now() }));
  }
});

test('synthetic evidence is rejected by default and labelled when explicitly allowed', async () => {
  assert.throws(
    () => createZeroCostAuthority({ records: [record({ evidenceClass: 'synthetic' })], now }),
    /ZERO_COST_EVIDENCE_NOT_LIVE/,
  );
  const authority = createZeroCostAuthority({
    records: [record({ evidenceClass: 'synthetic' })],
    now,
    allowSyntheticEvidence: true,
  });
  const status = await authority.verify('free-a');
  assert.equal(status.verified, true);
  assert.equal(status.liveVerified, false);
  assert.equal(status.evidenceClass, 'synthetic');
});

test('duplicate provider evidence fails closed', () => {
  assert.throws(
    () => validateZeroCostEvidence([record(), record()], { now: now() }),
    /ZERO_COST_EVIDENCE_DUPLICATE/,
  );
});

test('evidence can be parsed from the bounded environment format only', () => {
  assert.deepEqual(parseZeroCostEvidence(''), []);
  assert.equal(parseZeroCostEvidence(JSON.stringify([record()])).length, 1);
  assert.equal(parseZeroCostEvidence({ records: [record()] }).length, 1);
  assert.throws(() => parseZeroCostEvidence('{not-json'), /ZERO_COST_EVIDENCE_INVALID/);
  assert.throws(() => parseZeroCostEvidence(42), /ZERO_COST_EVIDENCE_INVALID/);
});

test('H3 unsigned live evidence is denied', async () => {
  const authority = createZeroCostAuthority({
    records: [record()],
    now
  });

  const status = await authority.verify('free-a');

  assert.equal(status.verified, false);
  assert.notEqual(status.liveVerified, true);
});

test('H4C signed evidence without provider hard stop is denied', async () => {
  const { zeroCostSigningBytes } =
    await import('./zero-cost-authority.mjs');

  const keys = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const publicJwk = await crypto.subtle.exportKey(
    'jwk', keys.publicKey
  );

  const unsigned = record({
    billing: {
      ...record().billing,
      billingEnabled: false
    }
  });

  const normalized = validateZeroCostEvidence(
    [unsigned], { now: now() }
  ).get('free-a');

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    keys.privateKey,
    zeroCostSigningBytes(normalized)
  );

  const authority = createZeroCostAuthority({
    records: [{
      ...unsigned,
      signature: Buffer.from(signature).toString('hex')
    }],
    now,
    trustedPublicJwk: publicJwk,
    trustedBillingAccounts: {
      'free-a': 'account:synthetic-test'
    }
  });

  assert.equal(
    (await authority.verify('free-a')).verified,
    false
  );
});

test('synthetic evidence obeys the same exact validity interval', async () => {
 const authority = createZeroCostAuthority({records:[record({evidenceClass:'synthetic'})],now,allowSyntheticEvidence:true});
 assert.equal((await authority.verify('free-a',new Date('2026-10-31T23:59:59.999Z'))).reason,'EVIDENCE_NOT_YET_VALID');
 assert.equal((await authority.verify('free-a',new Date('2026-11-01T00:00:00.000Z'))).verified,true);
 assert.equal((await authority.verify('free-a',new Date('2027-01-01T00:00:00.000Z'))).reason,'EXPIRED_EVIDENCE');
});

test('version-scoped live receipt reader cannot fall back to static evidence and requires a fresh valid signature', async () => {
 const {zeroCostSigningBytes}=await import('./zero-cost-authority.mjs');
 const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const publicJwk=await crypto.subtle.exportKey('jwk',keys.publicKey);
 const providerId='cloudflare-workers-ai';
 const accountRef='a'.repeat(32);
 const credentialSha256='b'.repeat(64);
 const candidate=record({providerId,recordedAt:'2026-11-29T23:30:00.000Z',validUntil:'2026-11-30T00:30:00.000Z',billing:{...record().billing,billingEnabled:false,accountRef,credentialSha256,allowedModels:['free-model'],hardStopEnforced:true,hardStopEvidenceRef:record().evidenceRefs[0]}});
 async function sign(raw) {
  const normalized=validateZeroCostEvidence([raw],{now:now()}).get(providerId);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,zeroCostSigningBytes(normalized));
  return {...raw,signature:Buffer.from(sig).toString('hex')};
 }
 const signed=await sign(candidate);
 const binding={credentialSha256,models:['free-model']};
 let current=signed;
 const authority=createZeroCostAuthority({records:[signed],now,trustedPublicJwk:publicJwk,trustedBillingAccounts:{[providerId]:accountRef},liveRecordSources:{[providerId]:async()=>{if(current instanceof Error)throw current;return current;}}});
 assert.equal((await authority.verify(providerId,now(),binding)).liveVerified,true);
 assert.equal((await authority.verify(providerId,now(),{...binding,credentialSha256:'c'.repeat(64)})).verified,false);
 for(const invalid of [null,new Error('store offline'),{...signed,signature:'0'.repeat(128)},{...signed,evidenceClass:'synthetic'},{...signed,providerId:'cloudflare-aura'},await sign({...candidate,validUntil:'2026-11-30T00:31:00.000Z'})]){
  current=invalid;
  assert.equal((await authority.verify(providerId,now(),binding)).verified,false);
 }
});
