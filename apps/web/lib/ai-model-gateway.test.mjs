import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEMINI_PROVIDER,
  SPEECH_MODEL,
  TRANSLATION_MODEL,
  VISION_MODEL,
  WORKERS_AI_PROVIDER,
  WORKERS_DOCUMENT_PROVIDER,
  WORKERS_SPEECH_PROVIDER,
  WORKERS_TRANSLATION_PROVIDER,
  WORKERS_VISION_PROVIDER,
  createFounderModelGateway,
  inferenceIdentity,
  inspectGeminiAdmission,
} from './ai-model-gateway.mjs';
import {FOUNDER_AI_MODEL} from './founder-ai-draft.mjs';
import {syntheticAiGovernance} from '../../../platform/testing/ai-governance-fixture.mjs';

function aiBinding() {
  const calls = [];
  return {
    calls,
    async run(model, options) {
      calls.push({ model, options });
      return { response: '{"ok":true}' };
    },
    async toMarkdown() {
      return { data: '# synthetic' };
    },
  };
}

function geminiControl() {
  return JSON.stringify({ VAOS_FOUNDER_REASONING_CONTROL: 'gemini-founder-v1' });
}

function env(extra = {}) {
  return { ...syntheticAiGovernance(), ...extra };
}

test('existing Workers AI binding is registered and callable with its unchanged contract', async () => {
  const AI = aiBinding();
  const model = createFounderModelGateway({ env: env({ AI }) });
  assert.deepEqual(model.providerIds, [WORKERS_AI_PROVIDER]);
  const output = await model.adapterFor(WORKERS_AI_PROVIDER).run(FOUNDER_AI_MODEL, {
    prompt: 'Return JSON',
    max_tokens: 256,
    temperature: 0,
  });
  assert.deepEqual(output, { response: '{"ok":true}' });
  assert.equal(AI.calls.length, 1);
  assert.equal(AI.calls[0].model, FOUNDER_AI_MODEL);
  assert.equal(AI.calls[0].options.max_tokens, 256);
  assert.equal(AI.calls[0].options.stream, false);
});

test('Gemini is authorized only when the existing founder control and key are present', async () => {
  const calls = [];
  const base = env({ GEMINI_API_KEY: 'synthetic-gemini-key' });
  const blocked = createFounderModelGateway({
    env: base,
    runGemini: async input => {
      calls.push(input);
      return { response: '{"ok":true}', model: 'gemini-3.6-flash-001' };
    },
  });
  assert.deepEqual(blocked.providerIds, [GEMINI_PROVIDER]);
  const denied = await blocked.gateway.generate({
    operation: 'generation',
    prompt: 'bounded synthetic prompt',
    allowedProviderIds: [GEMINI_PROVIDER],
  });
  assert.equal(denied.ok, false);
  assert.equal(denied.code, 'PROVIDER_UNAUTHORIZED');
  assert.equal(calls.length, 0);

  const allowed = createFounderModelGateway({
    env: { ...base, VAOS_FEATURE_FLAGS: geminiControl() },
    runGemini: async input => {
      calls.push(input);
      return { response: '{"ok":true}', model: 'gemini-3.6-flash-001' };
    },
  });
  const output = await allowed.adapterFor(GEMINI_PROVIDER).run(FOUNDER_AI_MODEL, {
    prompt: 'bounded synthetic prompt',
    max_tokens: 128,
  });
  assert.deepEqual(output, {
    response: '{"ok":true}',
    model: 'gemini-3.6-flash-001',
    provider: GEMINI_PROVIDER,
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].apiKey, 'synthetic-gemini-key');
  assert.equal(calls[0].maxOutputTokens, 128);
});

test('paid provider credentials are never registered or used as fallback', async () => {
  const AI = aiBinding();
  const base = env({
    AI,
    OPENAI_API_KEY: 'sk-not-for-vaos',
    ANTHROPIC_API_KEY: 'sk-ant-not-for-vaos',
    GEMINI_API_KEY: 'synthetic-gemini-key',
    VAOS_FEATURE_FLAGS: geminiControl(),
  });
  const model = createFounderModelGateway({
    env: base,
    runGemini: async () => ({ response: 'gemini', model: 'gemini-3.6-flash-001' }),
  });
  assert.deepEqual(model.providerIds, [WORKERS_AI_PROVIDER, GEMINI_PROVIDER]);
  const paid = await model.gateway.generate({
    operation: 'generation',
    prompt: 'bounded synthetic prompt',
    allowedProviderIds: ['openai-gpt'],
    allowFallback: true,
  });
  assert.equal(paid.ok, false);
  assert.equal(paid.code, 'NO_AUTHORIZED_PROVIDER');
});

test('a failed Gemini path fails closed without silently switching to Workers AI', async () => {
  const AI = aiBinding();
  const model = createFounderModelGateway({
    env: env({ AI, GEMINI_API_KEY: 'synthetic-gemini-key', VAOS_FEATURE_FLAGS: geminiControl() }),
    runGemini: async () => {
      const error = new Error('provider failed');
      error.code = 'GEMINI_HTTP_503';
      error.retryable = true;
      throw error;
    },
  });
  const result = await model.gateway.generate({
    operation: 'generation',
    prompt: 'bounded synthetic prompt',
    allowedProviderIds: [GEMINI_PROVIDER],
    allowFallback: true,
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'GEMINI_HTTP_503');
  assert.equal(AI.calls.length, 0);
});

test('missing bindings and keys produce a structured failure, not a thrown provider error', async () => {
  const model = createFounderModelGateway({ env: env({}) });
  assert.deepEqual(model.providerIds, []);
  const result = await model.gateway.generate({
    operation: 'generation',
    prompt: 'bounded synthetic prompt',
    allowedProviderIds: [WORKERS_AI_PROVIDER],
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'NO_AUTHORIZED_PROVIDER');
});

test('AI inference fails closed when no durable quota store is configured', async () => {
  const AI = aiBinding();
  const model = createFounderModelGateway({
    env: {
      AI,
      ...syntheticAiGovernance(),
      VAOS_AI_QUOTA_STORE: undefined,
    },
  });
  const result = await model.gateway.generate({
    operation: 'generation',
    prompt: 'bounded synthetic prompt',
    allowedProviderIds: [WORKERS_AI_PROVIDER],
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'QUOTA_UNAVAILABLE');
  assert.equal(AI.calls.length, 0);
});

test('vision, document, translation and speech share the governed transport', async () => {
  const calls = [];
  const AI = {
    async run(model, input, options) {
      calls.push({ model, input, options });
      if (model === SPEECH_MODEL) return new Response('ID3audio', { status: 200 });
      return { response: 'ok' };
    },
    async toMarkdown(input) {
      calls.push({ markdown: input });
      return { data: '# converted' };
    },
  };
  const model = createFounderModelGateway({ env: env({ AI, VAOS_MULTIMODAL_CONTROL: 'founder-preview-only-v1', VAOS_AURA_VOICE_CONTROL: 'founder-workers-free-v1' }) });

  const vision = model.adapterFor(WORKERS_VISION_PROVIDER);
  const visionOut = await vision.run(VISION_MODEL, { messages: [{ role: 'user', content: 'bounded image' }] });
  assert.deepEqual(visionOut, { response: 'ok' });

  const document = model.adapterFor(WORKERS_DOCUMENT_PROVIDER);
  const documentOut = await document.toMarkdown({ name: 'a.pdf', base64: 'cGRm' });
  assert.deepEqual(documentOut, { data: '# converted' });

  const translation = model.translationAdapter();
  const translationOut = await translation.run(TRANSLATION_MODEL, { text: 'bounded text', target_language: 'hi' });
  assert.deepEqual(translationOut, { response: 'ok' });

  const speech = model.speechAdapter();
  const speechOut = await speech.run('Bounded speech text.');
  assert.equal(speechOut instanceof Response, true);

  assert.equal(calls[0].model, VISION_MODEL);
  assert.equal(calls[1].markdown.name, 'a.pdf');
  assert.equal(calls[2].model, TRANSLATION_MODEL);
  assert.deepEqual(calls[2].input, { text: 'bounded text', target_language: 'hi' });
  assert.equal(calls[3].model, SPEECH_MODEL);
  assert.deepEqual(calls[3].input, { text: 'Bounded speech text.', speaker: 'orpheus', encoding: 'mp3' });
  assert.deepEqual(calls[3].options, { returnRawResponse: true });
});

test('each provider declares whether cancellation is actually supported', async () => {
  const AI = aiBinding();
  const model = createFounderModelGateway({
    env: env({
      AI,
      VAOS_AURA_VOICE_CONTROL: 'founder-workers-free-v1',
      VAOS_MULTIMODAL_CONTROL: 'founder-preview-only-v1',
      GEMINI_API_KEY: 'synthetic-gemini-key',
      VAOS_FEATURE_FLAGS: geminiControl(),
    }),
  });
  for (const providerId of [WORKERS_AI_PROVIDER, WORKERS_VISION_PROVIDER, WORKERS_SPEECH_PROVIDER, WORKERS_DOCUMENT_PROVIDER, WORKERS_TRANSLATION_PROVIDER]) {
    assert.equal(model.allProviderIds.includes(providerId), true);
  }
  // A timeout on a provider with no cancellation channel is explicitly reported
  // as unsupported; it is never described as confirmed cancellation.
  const stuck = createFounderModelGateway({
    env: env({
      AI: { async run() { return new Promise(() => {}); } },
    }),
  });
  const result = await stuck.gateway.generate({
    operation: 'generation',
    prompt: 'bounded synthetic prompt',
    allowedProviderIds: [WORKERS_AI_PROVIDER],
    timeoutMs: 60,
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'GATEWAY_TIMEOUT');
  assert.equal(result.outcome, 'UNKNOWN');
  assert.equal(result.cancellation, 'UNSUPPORTED');
});

test('founder identity is propagated into quota admission', async () => {
  const claims = [];
  const AI = aiBinding();
  const model = createFounderModelGateway({
    env: env({
      AI,
      VAOS_AI_QUOTA_STORE: {
        async claim(input) {
          claims.push(input);
          return { admitted: true, remaining: { tenant: 9, user: 9, provider: 9, operation: 9 } };
        },
      },
    }),
    identity: inferenceIdentity({ email: 'shyamsundhar1982@gmail.com' }),
  });
  await model.adapterFor(WORKERS_AI_PROVIDER).run(FOUNDER_AI_MODEL, { prompt: 'bounded' });
  assert.equal(claims.length, 1);
  assert.equal(claims[0].tenantId, 'vaos-founder');
  assert.equal(claims[0].userId, 'shyamsundhar1982@gmail.com');
});


test('NCR-008 bound identity is immutable', async () => {
  const { createGovernedInference } =
    await import('./ai-model-gateway.mjs');

  const claims = [];
  const governed = createGovernedInference(env({
    AI: aiBinding(),
    VAOS_AI_QUOTA_STORE: {
      async claim(input) {
        claims.push(input);
        return {
          admitted: true,
          remaining: {
            tenant: 9, user: 9,
            provider: 9, operation: 9
          }
        };
      }
    }
  }), {
    identity: {
      tenantId: 'tenant-test',
      userId: 'user-test',
      principal: 'user-test'
    }
  });

  await governed.adapterFor(WORKERS_AI_PROVIDER).run(
    FOUNDER_AI_MODEL,
    { prompt: 'bounded synthetic prompt' }
  );

  assert.equal(claims[0].tenantId, 'tenant-test');
  assert.equal(claims[0].userId, 'user-test');
});



test('NCR-012 adapter forwards abort signal', async () => {
  const AI = aiBinding();
  const controller = new AbortController();
  controller.abort();

  const model = createFounderModelGateway({
    env: env({ AI })
  });

  await assert.rejects(
    () => model.adapterFor(WORKERS_AI_PROVIDER).run(
      FOUNDER_AI_MODEL,
      { prompt: 'bounded synthetic prompt' },
      { signal: controller.signal }
    ),
    { code: 'GATEWAY_ABORTED' }
  );

  assert.equal(AI.calls.length, 0);
});


test('NCR-006 production configuration cannot enable synthetic inference', async () => {
  const fixture = syntheticAiGovernance();
  const AI = aiBinding();

  const model = createFounderModelGateway({
    env: {
      AI,
      VAOS_AI_COST_EVIDENCE_MODE: 'synthetic',
      VAOS_AI_ZERO_COST_EVIDENCE:
        fixture.VAOS_AI_ZERO_COST_EVIDENCE,
      VAOS_AI_QUOTA_STORE:
        fixture.VAOS_AI_QUOTA_STORE
    }
  });

  const result = await model.gateway.generate({
    operation: 'generation',
    prompt: 'synthetic isolation test',
    allowedProviderIds: [WORKERS_AI_PROVIDER]
  });

  assert.equal(result.ok, false);
  assert.equal(AI.calls.length, 0);
});

test('NCR-006 synthetic evidence cannot use default Gemini transport', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;

  globalThis.fetch = async () => {
    calls++;
    throw new Error('NETWORK_FORBIDDEN');
  };

  try {
    const model = createFounderModelGateway({
      env: env({
        GEMINI_API_KEY: 'synthetic-key',
        VAOS_FEATURE_FLAGS: geminiControl()
      })
    });

    const result = await model.gateway.generate({
      operation: 'generation',
      prompt: 'synthetic isolation test',
      allowedProviderIds: [GEMINI_PROVIDER]
    });

    assert.equal(result.ok, false);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('P0B1 adapter creation cannot substitute a bound tenant or principal', async () => {
  const AI = aiBinding();
  const claims = [];
  const identity = {
    tenantId: 'tenant-a', userId: 'user-a', principal: 'user-a'
  };
  const model = createFounderModelGateway({
    env: env({
      AI,
      VAOS_AI_QUOTA_STORE: {
        async claim(input) {
          claims.push(input);
          return { admitted: true, remaining: { tenant: 9, user: 9, provider: 9, operation: 9 } };
        }
      }
    }),
    identity
  });
  const foreign = { tenantId: 'tenant-b', userId: 'user-b', principal: 'user-b' };
  assert.throws(() => model.adapterFor(WORKERS_AI_PROVIDER, foreign), /AI_IDENTITY_OVERRIDE_DENIED/);
  assert.throws(() => model.speechAdapter(foreign), /AI_IDENTITY_OVERRIDE_DENIED/);
  assert.throws(() => model.translationAdapter(foreign), /AI_IDENTITY_OVERRIDE_DENIED/);
  assert.equal(AI.calls.length, 0);
  assert.equal(claims.length, 0);

  // Mutation of the original caller-owned object cannot alter the snapshot.
  Object.assign(identity, foreign);
  await model.adapterFor(WORKERS_AI_PROVIDER).run(
    FOUNDER_AI_MODEL, { prompt: 'bounded synthetic prompt' },
    foreign
  );
  assert.equal(claims.length, 1);
  assert.equal(claims[0].tenantId, 'tenant-a');
  assert.equal(claims[0].userId, 'user-a');
});

test('native deployment receipts are loaded from version-scoped storage and fail closed before inference',async()=>{
 const {validateZeroCostEvidence,zeroCostSigningBytes}=await import('../../../platform/qualification/zero-cost-authority.mjs');
 const {fingerprintNativeWorkersAiBinding,nativeWorkersAiReceiptKey}=await import('../../../platform/qualification/cloudflare-native-binding.mjs');
 const now=()=>new Date('2026-12-01T00:00:00.000Z');
 const version={id:'12345678-1234-4234-8234-123456789abc',tag:'b'.repeat(40)};
 const accountRef='a'.repeat(32), providerId=WORKERS_AI_PROVIDER;
 const AI=aiBinding();
 const credentialSha256=await fingerprintNativeWorkersAiBinding({accountRef,workerName:'vaos',version,ai:AI});
 const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const publicJwk=await crypto.subtle.exportKey('jwk',keys.publicKey);
 const raw={schemaVersion:'vaos.provider-qualification.zero-cost.v1',providerId,capability:'ai.inference',checkId:'ai-zero-cost-billing',outcome:'pass',evidenceClass:'live',billing:{tier:'free',inputPerMillionUsd:0,outputPerMillionUsd:0,paidFallback:false,billingEnabled:false,accountRef,credentialSha256,allowedModels:[FOUNDER_AI_MODEL],hardStopEnforced:true,hardStopEvidenceRef:'qualification:fixture:hard-stop'},authorityRef:'qualification:fixture:checker',evidenceRefs:['qualification:fixture:hard-stop'],recordedAt:'2026-11-30T23:30:00.000Z',validUntil:'2026-12-01T00:30:00.000Z'};
 const normalized=validateZeroCostEvidence([raw],{now:now()}).get(providerId);
 const signature=Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,zeroCostSigningBytes(normalized))).toString('hex');
 const signed={...raw,signature};
 const reads=[];
 let receipt=null;
 const bucket={async get(key){reads.push(key);if(!receipt)return null;const body=JSON.stringify(receipt);return {size:Buffer.byteLength(body),async text(){return body;}}}};
 const base={AI,VAOS_AI_CLOUDFLARE_ACCOUNT_REF:accountRef,VAOS_AI_VERSION_METADATA:version,VAOS_ARTIFACTS:bucket,VAOS_AI_COST_AUTHORITY_PUBLIC_JWK:publicJwk,VAOS_AI_ZERO_COST_EVIDENCE:JSON.stringify([signed])};
 const request={operation:'generation',model:FOUNDER_AI_MODEL,prompt:'fixture only',allowedProviderIds:[providerId]};
 const missing=await createFounderModelGateway({env:base,now}).gateway.generate(request);
 assert.equal(missing.ok,false);
 assert.equal(missing.code,'ZERO_COST_UNVERIFIED');
 assert.deepEqual(reads,[nativeWorkersAiReceiptKey(version,providerId)]);
 receipt=signed;
 const changed=await createFounderModelGateway({env:{...base,VAOS_AI_VERSION_METADATA:{...version,id:'12345678-1234-4234-8234-123456789abd'}},now}).gateway.generate(request);
 assert.equal(changed.ok,false);
 assert.equal(changed.code,'ZERO_COST_UNVERIFIED');
 const valid=await createFounderModelGateway({env:base,now}).gateway.generate(request);
 assert.equal(valid.ok,false);
 assert.notEqual(valid.code,'ZERO_COST_UNVERIFIED');

 const packed={...base,VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_AI_CLOUDFLARE_ACCOUNT_REF:accountRef,VAOS_AI_COST_AUTHORITY_PUBLIC_JWK:JSON.stringify(publicJwk),VAOS_AI_GEMINI_PROJECT_REF:'fixture-project'})};
 delete packed.VAOS_AI_CLOUDFLARE_ACCOUNT_REF;
 delete packed.VAOS_AI_COST_AUTHORITY_PUBLIC_JWK;
 const packedValid=await createFounderModelGateway({env:packed,now}).gateway.generate(request);
 assert.equal(packedValid.ok,false);
 assert.notEqual(packedValid.code,'ZERO_COST_UNVERIFIED');
 for(const invalid of [
  {...packed,VAOS_AI_CLOUDFLARE_ACCOUNT_REF:accountRef},
  {...packed,VAOS_FEATURE_FLAGS:'{'},
  {...packed,VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_AI_CLOUDFLARE_ACCOUNT_REF:accountRef,VAOS_AI_COST_AUTHORITY_PUBLIC_JWK:JSON.stringify(publicJwk)})}
 ]) {
  const denied=await createFounderModelGateway({env:invalid,now}).gateway.generate(request);
  assert.equal(denied.code,'ZERO_COST_UNVERIFIED');
 }
 assert.equal(AI.calls.length,0);
});

test('Gemini requires a current signed R2 receipt for the exact Worker version and actual key before quota or dispatch',async()=>{
 const {validateZeroCostEvidence,zeroCostSigningBytes}=await import('../../../platform/qualification/zero-cost-authority.mjs');
 const now=()=>new Date('2026-12-01T00:00:00.000Z');
 const version={id:'12345678-1234-4234-8234-123456789abc',tag:'b'.repeat(40)};
 const accountRef='fixture-gemini-project',apiKey='fixture-gemini-key';
 const credentialSha256=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(apiKey))).toString('hex');
 const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const publicJwk=await crypto.subtle.exportKey('jwk',keys.publicKey);
 const hardStopEvidenceRef='qualification:fixture:hard-stop';
 const versionRef='qualification:vaos:worker-version:'+version.id+':'+version.tag;
 const raw={schemaVersion:'vaos.provider-qualification.zero-cost.v1',providerId:GEMINI_PROVIDER,capability:'ai.inference',checkId:'ai-zero-cost-billing',outcome:'pass',evidenceClass:'live',billing:{tier:'free',inputPerMillionUsd:0,outputPerMillionUsd:0,paidFallback:false,billingEnabled:false,accountRef,credentialSha256,allowedModels:['gemini-3.6-flash'],hardStopEnforced:true,hardStopEvidenceRef},authorityRef:'qualification:fixture:checker',evidenceRefs:[hardStopEvidenceRef,versionRef],recordedAt:'2026-11-30T23:30:00.000Z',validUntil:'2026-12-01T00:30:00.000Z'};
 async function sign(record){
  const normalized=validateZeroCostEvidence([record],{now:now()}).get(GEMINI_PROVIDER);
  return {...record,signature:Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},keys.privateKey,zeroCostSigningBytes(normalized))).toString('hex')};
 }
 const valid=await sign(raw);
 let receipt=null,dispatches=0;
 const reads=[];
 const bucket={async get(key){reads.push(key);if(!receipt)return null;const body=JSON.stringify(receipt);return {size:Buffer.byteLength(body),async text(){return body;}}}};
 const base={GEMINI_API_KEY:apiKey,VAOS_AI_VERSION_METADATA:version,VAOS_ARTIFACTS:bucket,VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_AI_CLOUDFLARE_ACCOUNT_REF:'a'.repeat(32),VAOS_AI_GEMINI_PROJECT_REF:accountRef,VAOS_AI_COST_AUTHORITY_PUBLIC_JWK:JSON.stringify(publicJwk),VAOS_FOUNDER_REASONING_CONTROL:'gemini-founder-v1'}),VAOS_AI_ZERO_COST_EVIDENCE:JSON.stringify([valid])};
 const request={operation:'generation',prompt:'fixture only',allowedProviderIds:[GEMINI_PROVIDER]};
 const check=async(extra={})=>createFounderModelGateway({env:{...base,...extra},now,runGemini:async()=>{dispatches++;throw Error('Must not dispatch without quota');}}).gateway.generate(request);
 assert.equal((await check()).code,'ZERO_COST_UNVERIFIED','static receipt cannot bypass absent R2 evidence');
 assert.equal(reads[0],'qualification/zero-cost/gemini/'+version.id+'/google-gemini.json');
 receipt=valid;
 const ready=await inspectGeminiAdmission({env:base,now});
 assert.equal(ready.reason,'PROVIDER_EVIDENCE_READY');
 assert.equal(ready.providerEvidenceReady,true);
 assert.equal(ready.credentialMatchesSignedReceipt,true);
 assert.equal(ready.inferenceDispatched,false);
 assert.equal(ready.actionAuthorized,false);
 const wrong=await inspectGeminiAdmission({env:{...base,GEMINI_API_KEY:'wrong-key'},now});
 assert.equal(wrong.reason,'GEMINI_CREDENTIAL_MISMATCH');
 assert.equal(wrong.providerEvidenceReady,false);
 assert.equal(wrong.credentialMatchesSignedReceipt,false);
 const prior=await inspectGeminiAdmission({env:{...base,VAOS_AI_VERSION_METADATA:{...version,id:'12345678-1234-4234-8234-123456789abd'}},receiptVersion:version,now});
 assert.equal(prior.reason,'HISTORICAL_RECEIPT_ONLY');
 assert.equal(prior.credentialMatchesSignedReceipt,true);
 assert.equal(prior.providerEvidenceReady,false);
 const expired=await inspectGeminiAdmission({env:base,now:()=>new Date('2026-12-01T01:00:00Z')});
 assert.equal(expired.reason,'RECEIPT_NOT_CURRENT');
 assert.equal(expired.credentialMatchesSignedReceipt,true);
 assert.equal(expired.providerEvidenceReady,false);
 const disabled=await inspectGeminiAdmission({env:{...base,VAOS_FOUNDER_REASONING_CONTROL:'off'},now});
 assert.equal(disabled.reason,'PROVIDER_UNAUTHORIZED');
 assert.equal(disabled.providerEvidenceReady,false);
 assert.notEqual((await check()).code,'ZERO_COST_UNVERIFIED','valid receipt reaches remaining governance gates');
 assert.equal((await check({GEMINI_API_KEY:'wrong-key'})).code,'ZERO_COST_UNVERIFIED');
 assert.equal((await check({VAOS_AI_VERSION_METADATA:{...version,id:'12345678-1234-4234-8234-123456789abd'}})).code,'ZERO_COST_UNVERIFIED');
 assert.equal((await check({VAOS_AI_VERSION_METADATA:{...version,tag:'c'.repeat(40)}})).code,'ZERO_COST_UNVERIFIED');
 receipt=await sign({...raw,evidenceRefs:[hardStopEvidenceRef]});
 assert.equal((await check()).code,'ZERO_COST_UNVERIFIED');
 receipt=await sign({...raw,validUntil:'2026-12-01T00:31:00.000Z'});
 assert.equal((await check()).code,'ZERO_COST_UNVERIFIED');
 receipt={...valid,signature:'0'.repeat(128)};
 assert.equal((await check()).code,'ZERO_COST_UNVERIFIED');
 assert.equal(dispatches,0);
});

{
 const version = {id:'12345678-1234-4234-8234-123456789abc',tag:'b'.repeat(40)};
 const eventId='01234567-89ab-4cde-8fab-0123456789ab';
 const event={eventId,occurredAt:'2026-12-01T19:08:38.000Z',attributes:{
  'vaos.ai.status':'failed','vaos.ai.cost.evidence_class':'live','vaos.ai.provider':'cloudflare-workers-ai','gen_ai.operation.name':'generation','error.type':'AI_FENCE_OUTCOME_UNRESOLVED','vaos.ai.provider.outcome':'UNKNOWN','vaos.ai.fence.state':'ACQUIRED','vaos.ai.fence.cause':'GATEWAY_TIMEOUT','rawMessage':'SECRET_DO_NOT_RECORD','prompt':'PRIVATE_PROMPT'
 }};
 function bucketFixture(){
  const objects=new Map();
  return {objects,async put(key,body,options){assert.equal(options.onlyIf.etagDoesNotMatch,'*');if(objects.has(key))return null;objects.set(key,body);return {};},async get(key){const body=objects.get(key);return body===undefined?null:{size:Buffer.byteLength(body),async text(){return body;}};}};
 }
 test('FR03 durable failure diagnostic preserves exact version and reservation without source text',async()=>{
  const {recordAiFailureDiagnostic}=await import('./ai-execution-diagnostics.mjs');
  const bucket=bucketFixture();
  const result=await recordAiFailureDiagnostic({bucket,version,event});
  assert.equal(result.eventId,eventId);assert.equal(result.fenceState,'ACQUIRED');assert.equal(result.providerOutcome,'UNKNOWN');assert.equal(result.errorCode,'AI_FENCE_OUTCOME_UNRESOLVED');assert.equal(result.causeCode,'GATEWAY_TIMEOUT');
  const key='qualification/ai-execution/v1/'+version.id+'/'+eventId+'.json';
  const raw=bucket.objects.get(key);assert.ok(raw);assert.equal(JSON.parse(raw).sourceSha,version.tag);assert.doesNotMatch(raw,/SECRET_DO_NOT_RECORD|PRIVATE_PROMPT/);
  assert.deepEqual(await recordAiFailureDiagnostic({bucket,version,event}),result);
  const conflict={...event,attributes:{...event.attributes,'vaos.ai.fence.state':'DENIED'}};
  await assert.rejects(recordAiFailureDiagnostic({bucket,version,event:conflict}),/AI_FAILURE_DIAGNOSTIC_CONFLICT/);
  assert.equal(bucket.objects.get(key),raw);
 });
 test('FR03 unknown provider text cannot enter diagnostic and synthetic/success paths do not write',async()=>{
  const {recordAiFailureDiagnostic}=await import('./ai-execution-diagnostics.mjs');
  const bucket=bucketFixture();
  const altered={...event,attributes:{...event.attributes,'error.type':'SECRET_CODE','vaos.ai.fence.cause':'SECRET_CAUSE','vaos.ai.provider.outcome':'BOGUS','vaos.ai.fence.state':'BOGUS'}};
  const result=await recordAiFailureDiagnostic({bucket,version,event:altered});
  assert.equal(result.errorCode,'UNCLASSIFIED');assert.equal(result.causeCode,null);assert.equal(result.providerOutcome,'UNKNOWN');assert.equal(result.fenceState,'UNKNOWN');
  for(const change of [{'vaos.ai.status':'succeeded'},{'vaos.ai.cost.evidence_class':'synthetic'}]) assert.equal(await recordAiFailureDiagnostic({bucket,version,event:{...event,attributes:{...event.attributes,...change}}}),null);
  assert.equal(bucket.objects.size,1);
 });
 test('FR03 invalid version or storage readback fails closed',async()=>{
  const {recordAiFailureDiagnostic}=await import('./ai-execution-diagnostics.mjs');
  const bucket=bucketFixture();
  await assert.rejects(recordAiFailureDiagnostic({bucket,version:{...version,id:'invalid'},event}),/AI_FAILURE_DIAGNOSTIC_INVALID/);
  await assert.rejects(recordAiFailureDiagnostic({bucket:{...bucket,async get(){return null;}},version,event}),/AI_FAILURE_DIAGNOSTIC_UNVERIFIED/);
 });
}


test('Gemini adapter permits a delayed response past the default 12-second gateway deadline', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let start, finish;
  const started = new Promise(resolve => { start = resolve; });
  const response = new Promise(resolve => { finish = resolve; });
  const model = createFounderModelGateway({
    env: env({ GEMINI_API_KEY: 'synthetic-gemini-key', VAOS_FEATURE_FLAGS: geminiControl() }),
    runGemini: async ({ signal }) => {
      start(signal);
      return response;
    },
  });
  const pending = model.adapterFor(GEMINI_PROVIDER).run(FOUNDER_AI_MODEL, {
    prompt: 'bounded synthetic prompt', max_tokens: 128,
  });
  // Attach rejection handler immediately: the old deadline deliberately fails this test.
  const settled = pending.then(output => ({ output }), error => ({ error }));
  const signal = await started;
  try {
    t.mock.timers.tick(12_001);
    assert.equal(signal.aborted, false, 'Gemini must not be aborted at the generic deadline');
  } finally {
    finish({ response: '{"ok":true}', model: 'gemini-3.6-flash-001' });
    await settled;
  }
  assert.equal((await settled).output?.response, '{"ok":true}');
});
