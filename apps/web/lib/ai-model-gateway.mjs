import { createStagingDoExecutionFence, createStagingDoQuotaStore } from './staging-quota-object.mjs';
/**
 * Environment wiring for the P0-A unified AI model gateway.
 *
 * Every production AI modality (text, vision, speech, document conversion) is
 * registered behind the same gateway controls: provider authorization,
 * zero-cost qualification evidence, durable tenant/user/provider quota,
 * telemetry and bounded concurrency. Separate adapters exist only to preserve
 * each provider's existing request/response contract; they share the controls.
 *
 * A provider is registered only when its existing authorization control and
 * credential are present. Paid provider keys are never read or registered, so
 * they cannot become a fallback.
 */
import {
  AI_GATEWAY_PROVIDERS,
  createAiModelGateway,
  createGeminiProvider,
  createWorkersAiProvider,
  createWorkersAiVisionProvider,
  createWorkersAuraProvider,
  createWorkersDocumentProvider,
  createWorkersTranslationProvider,
} from '../../../platform/services/ai-model-gateway.mjs';
import {
  createAiQuotaAdmission,
  providerQuotaScope
} from '../../../platform/services/ai-quota-admission.mjs';
import { createSupabaseControlStore } from '../../../platform/persistence/supabase-store.mjs';
import { createZeroCostAuthority, parseZeroCostEvidence } from '../../../platform/qualification/zero-cost-authority.mjs';
import { loadNativeWorkersAiReceipt, loadGeminiWorkerReceipt, readAiAuthorityPins } from '../../../platform/qualification/cloudflare-native-binding.mjs';
import { featureControl } from './feature-flags.mjs';
import { generateGeminiReasoning,generateGeminiSpeech,GEMINI_SPEECH_MODEL } from './gemini-reasoning.mjs';
import { recordAiFailureDiagnostic } from './ai-execution-diagnostics.mjs';

export const WORKERS_AI_PROVIDER = AI_GATEWAY_PROVIDERS.WORKERS_AI;
export const WORKERS_VISION_PROVIDER = AI_GATEWAY_PROVIDERS.WORKERS_VISION;
export const WORKERS_SPEECH_PROVIDER = AI_GATEWAY_PROVIDERS.WORKERS_SPEECH;
export const WORKERS_DOCUMENT_PROVIDER = AI_GATEWAY_PROVIDERS.WORKERS_DOCUMENT;
export const WORKERS_TRANSLATION_PROVIDER = AI_GATEWAY_PROVIDERS.WORKERS_TRANSLATION;
export const GEMINI_PROVIDER = AI_GATEWAY_PROVIDERS.GEMINI;
export const GEMINI_FOUNDER_CONTROL = 'gemini-founder-v1';
export const VISION_MODEL = '@cf/google/gemma-4-26b-a4b-it';
export const SPEECH_MODEL = '@cf/deepgram/aura-1';
export const TRANSLATION_MODEL = '@cf/ai4bharat/indictrans2-en-indic-1B';

const DEFAULT_IDENTITY = Object.freeze({
  tenantId: 'vaos-founder',
  userId: 'shyamsundhar1982@gmail.com',
  principal: 'shyamsundhar1982@gmail.com',
});

function providerIds(env) {
  const ids = [];
  if (typeof env?.AI?.run === 'function') ids.push(WORKERS_AI_PROVIDER);
  if (typeof env?.GEMINI_API_KEY === 'string' && env.GEMINI_API_KEY.trim()) ids.push(GEMINI_PROVIDER);
  return ids;
}

function unavailableQuotaStore() {
  return {
    async claim() {
      const error = new Error('AI_QUOTA_UNAVAILABLE');
      error.code = 'AI_QUOTA_UNAVAILABLE';
      throw error;
    },
  };
}

export function resolveQuotaAdmission(env, { now = () => new Date(), limits = undefined } = {}) {
  if (env?.VAOS_AI_QUOTA_STORE && typeof env.VAOS_AI_QUOTA_STORE.claim === 'function') {
    return createAiQuotaAdmission({ store: env.VAOS_AI_QUOTA_STORE, now, ...(limits ? { limits } : {}) });
  }
  if (env?.STAGING_QUOTA_DO) {
    return createAiQuotaAdmission({ store: createStagingDoQuotaStore(env.STAGING_QUOTA_DO), now, ...(limits ? { limits } : {}) });
  }
  if (typeof env?.SUPABASE_URL === 'string' && env.SUPABASE_URL.trim()
      && typeof env?.VAOS_DB_RPC_SECRET === 'string' && env.VAOS_DB_RPC_SECRET.trim()) {
    const control = createSupabaseControlStore({
      url: env.SUPABASE_URL,
      serverSecret: env.VAOS_DB_RPC_SECRET,
    });
    return createAiQuotaAdmission({
      store: { claim: input => control.claimAiQuota(input) },
      now,
      ...(limits ? { limits } : {}),
    });
  }
  // Fail closed: no durable store means no inference admission.
  return createAiQuotaAdmission({ store: unavailableQuotaStore(), now, ...(limits ? { limits } : {}) });
}

export function projectAiTelemetry(event) {
  const a = event.attributes;

  const projected = {
    provider: a['vaos.ai.provider'],
    operation: a['gen_ai.operation.name'],
    status: a['vaos.ai.status'],
    attempts: a['vaos.ai.attempts'],
    durationMs: a['vaos.ai.duration_ms'],
    evidenceClass:
      a['vaos.ai.cost.evidence_class'],
    usageStatus:
      a['vaos.ai.usage.status'] || 'UNVERIFIED'
  };

  for (const [field, key] of [
    ['inputTokens', 'gen_ai.usage.input_tokens'],
    ['outputTokens', 'gen_ai.usage.output_tokens'],
    ['totalTokens', 'vaos.ai.usage.total_tokens']
  ]) {
    if (Number.isSafeInteger(a[key]) &&
        a[key] >= 0) {
      projected[field] = a[key];
    }
  }

  return Object.freeze(projected);
}

function resolveTelemetryRecorder(env) {
  if (!env?.SUPABASE_URL ||
      !env?.VAOS_DB_RPC_SECRET) {
    return undefined;
  }

  const control = createSupabaseControlStore({
    url: env.SUPABASE_URL,
    serverSecret: env.VAOS_DB_RPC_SECRET
  });

  return async event => {
    const eventId = event.eventId;

    const receipt = await control.recordAiTelemetry({
      eventId,
      event: projectAiTelemetry(event)
    });

    if (receipt?.recorded !== true ||
        receipt?.eventId !== eventId) {
      throw new Error('AI_TELEMETRY_UNVERIFIED');
    }

    // Keep the SQL telemetry contract stable. Failed live attempts also retain
    // immutable version-bound diagnostics in the existing private R2 bucket.
    await recordAiFailureDiagnostic({bucket:env.VAOS_ARTIFACTS,version:env.VAOS_AI_VERSION_METADATA,event});
    return receipt;
  };
}

function resolveExecutionFence(env) {
  if (env?.STAGING_QUOTA_DO) {
    return createStagingDoExecutionFence(env.STAGING_QUOTA_DO, providerQuotaScope);
  }
  if (typeof env?.SUPABASE_URL !== 'string' ||
      !env.SUPABASE_URL.trim() ||
      typeof env?.VAOS_DB_RPC_SECRET !== 'string' ||
      !env.VAOS_DB_RPC_SECRET.trim()) {
    return null;
  }

  const control = createSupabaseControlStore({
    url: env.SUPABASE_URL,
    serverSecret: env.VAOS_DB_RPC_SECRET
  });

  return Object.freeze({
    acquire({ providerId, token }) {
      return control.acquireAiFence({
        scope: providerQuotaScope(providerId),
        token
      });
    },
    release({ providerId, token, resolution }) {
      return control.releaseAiFence({
        scope: providerQuotaScope(providerId),
        token,
        resolution
      });
    }
  });
}

export function createSentinelModelGateway({
  env,
  runGemini = generateGeminiReasoning,
  geminiSpeech = false,
  recordTelemetry,
  quota,
  onLateResponse,
  now = () => new Date(),
  identity = DEFAULT_IDENTITY,
  limits,
  maxConcurrentCalls,
} = {}) {
  identity = Object.freeze({
    tenantId: identity?.tenantId,
    userId: identity?.userId,
    principal: identity?.principal
  });
  const providers = [];
  const ai = env?.AI;
  const authorityPins = readAiAuthorityPins(env);
  const nativeBinding = Object.freeze({
    accountRef: authorityPins?.accountRef,
    workerName: 'vaos',
    version: Object.freeze({
      id: env?.VAOS_AI_VERSION_METADATA?.id,
      tag: env?.VAOS_AI_VERSION_METADATA?.tag,
    }),
  });
  if (typeof ai?.run === 'function') {
    providers.push(createWorkersAiProvider({
      ai,
      nativeBinding,
      authorize: () => typeof env?.AI?.run === 'function',
    }));
    providers.push(createWorkersAiVisionProvider({
      ai,
      nativeBinding,
      model: VISION_MODEL,
      authorize: () => typeof env?.AI?.run === 'function',
    }));
    providers.push(createWorkersAuraProvider({
      ai,
      nativeBinding,
      model: SPEECH_MODEL,
      authorize: () => featureControl(env, 'VAOS_AURA_VOICE_CONTROL') === 'founder-workers-free-v1',
    }));
    providers.push(createWorkersTranslationProvider({ ai, nativeBinding, model: TRANSLATION_MODEL }));
  }
  if (typeof ai?.toMarkdown === 'function') {
    providers.push(createWorkersDocumentProvider({
      ai,
      nativeBinding,
      authorize: () => featureControl(env, 'VAOS_MULTIMODAL_CONTROL') === 'founder-preview-only-v1',
    }));
  }
  if (geminiSpeech && typeof env?.VAOS_GEMINI_FREE_TTS_API_KEY === 'string' &&
      env.VAOS_GEMINI_FREE_TTS_API_KEY.trim()) {
    const apiKey = env.VAOS_GEMINI_FREE_TTS_API_KEY;
    const speech = createGeminiProvider({
      apiKey, runGemini, model: GEMINI_SPEECH_MODEL,
      authorize: () => !syntheticRequested && env.VAOS_VOICE_CONTROL === 'founder-readonly-browser-v1',
    });
    providers.push({
      ...speech,
      operations: ['speech'],
      async generate({payload,signal}) {
        const bytes = await generateGeminiSpeech({apiKey,text:payload.text,signal});
        return {model: GEMINI_SPEECH_MODEL,output:new Response(bytes,{
          headers:{'Content-Type':'audio/wav'},
        })};
      },
    });
  } else if (!geminiSpeech && typeof env?.GEMINI_API_KEY === 'string' && env.GEMINI_API_KEY.trim()) {
    providers.push(createGeminiProvider({
      apiKey: env.GEMINI_API_KEY,
      runGemini,
      authorize: () =>
        featureControl(env, 'VAOS_FOUNDER_REASONING_CONTROL') === GEMINI_FOUNDER_CONTROL &&
        (!syntheticRequested ||
          (allowSynthetic && runGemini !== generateGeminiReasoning)),
    }));
  }

  const syntheticRequested =
    env?.VAOS_AI_COST_EVIDENCE_MODE === 'synthetic';

  const allowSynthetic =
    syntheticRequested &&
    env?.[Symbol.for('vaos.synthetic-ai-test-only')] === true &&
    Boolean(globalThis.process?.env?.NODE_TEST_CONTEXT);

  const evidence = allowSynthetic
    ? parseZeroCostEvidence(env?.VAOS_AI_ZERO_COST_EVIDENCE || [])
    : [];
  // All live receipts are external to the Worker version configuration.
  // Static evidence is confined to isolated synthetic qualification.
  const liveCostRecordSources = allowSynthetic ? {} : Object.fromEntries([
    WORKERS_AI_PROVIDER, WORKERS_VISION_PROVIDER, WORKERS_SPEECH_PROVIDER,
    WORKERS_DOCUMENT_PROVIDER, WORKERS_TRANSLATION_PROVIDER,
  ].map(providerId => [providerId, () => syntheticRequested ? null : loadNativeWorkersAiReceipt({
    bucket: env?.VAOS_ARTIFACTS, version: nativeBinding.version, providerId,
  })]));
  if (!allowSynthetic) {
    liveCostRecordSources[GEMINI_PROVIDER] = () => syntheticRequested ? null : loadGeminiWorkerReceipt({
      bucket: env?.VAOS_ARTIFACTS, version: nativeBinding.version,
    });
  }
  const quotaAdmission = quota || resolveQuotaAdmission(env, { now, limits });

  const gateway = createAiModelGateway({
    providers,
    recordTelemetry: recordTelemetry ??
      (allowSynthetic
        ? undefined
        : resolveTelemetryRecorder(env)),
    onLateResponse,
    quota: quotaAdmission,
    executionFence: allowSynthetic
      ? null
      : resolveExecutionFence(env),
    zeroCostEvidence: evidence,
    liveCostRecordSources,
    allowSyntheticZeroCostEvidence: allowSynthetic,
    trustedCostAuthorityPublicJwk:
      authorityPins?.publicJwk,
    trustedBillingAccounts: {
      [WORKERS_AI_PROVIDER]:
        authorityPins?.accountRef,
      [WORKERS_VISION_PROVIDER]:
        authorityPins?.accountRef,
      [WORKERS_SPEECH_PROVIDER]:
        authorityPins?.accountRef,
      [WORKERS_DOCUMENT_PROVIDER]:
        authorityPins?.accountRef,
      [WORKERS_TRANSLATION_PROVIDER]:
        authorityPins?.accountRef,
      [GEMINI_PROVIDER]:
        authorityPins?.geminiProjectRef
    },
    now,
    ...(maxConcurrentCalls ? { maxConcurrentCalls } : {}),
  });

  // An adapter may select a provider, not a new security identity.
  // Only the trusted gateway constructor can establish the actor and tenant.
  function contextFor(context) {
    if (context != null) {
      if (typeof context !== 'object' || Array.isArray(context)) {
        throw new Error('AI_IDENTITY_OVERRIDE_DENIED');
      }
      for (const key of ['tenantId', 'userId', 'principal']) {
        if (Object.hasOwn(context, key) && context[key] !== identity[key]) {
          throw new Error('AI_IDENTITY_OVERRIDE_DENIED');
        }
      }
    }
    return identity;
  }

  function adapterFor(providerId, context) {
    const boundContext = contextFor(context);
    return Object.freeze({
      async run(model, options = {}, callContext = {}) {
        const operation = providerId === WORKERS_VISION_PROVIDER ? 'vision'
          : geminiSpeech && providerId === GEMINI_PROVIDER ? 'speech' : 'generation';
        const result = await gateway.generate({
          operation,
          model: providerId === GEMINI_PROVIDER && operation === 'generation' ? undefined : model,
          // Gemini can exceed the generic 12-second deadline. Keep the
          // provider-specific window bounded by the gateway's 30-second cap.
          ...(providerId === GEMINI_PROVIDER ? { timeoutMs: 30_000 } : {}),
          ...(operation === 'generation' ? {
            prompt: options.prompt,
            maxOutputTokens: options.max_tokens ?? options.maxOutputTokens,
            temperature: options.temperature,
            ...(options.response_format ? { responseFormat: options.response_format } : {}),
          } : { payload: options }),
          allowedProviderIds: [providerId],
          allowFallback: false,
          ...boundContext,
          signal: callContext.signal,
        });
        if (!result.ok) {
          const error = new Error(result.code);
          error.code = result.code;
          error.outcome = result.outcome;
          error.cancellation = result.cancellation;
          throw error;
        }
        return result.output;
      },
      async toMarkdown(input, options = {}, callContext = {}) {
        const result = await gateway.generate({
          operation: 'document-conversion',
          payload: { input, options },
          allowedProviderIds: [providerId],
          allowFallback: false,
          ...boundContext,
          signal: callContext.signal,
        });
        if (!result.ok) {
          const error = new Error(result.code);
          error.code = result.code;
          throw error;
        }
        return result.output;
      },
    });
  }

  function speechAdapter(context) {
    const boundContext = contextFor(context);
    return Object.freeze({
      async run(text, options = {}, callContext = {}) {
        const result = await gateway.generate({
          operation: 'speech',
          model: SPEECH_MODEL,
          payload: {
            input: { text, speaker: 'orpheus', encoding: 'mp3' },
            options: { returnRawResponse: true },
          },
          allowedProviderIds: [WORKERS_SPEECH_PROVIDER],
          allowFallback: false,
          ...boundContext,
          signal: callContext.signal,
        });
        if (!result.ok) {
          const error = new Error(result.code);
          error.code = result.code;
          error.outcome = result.outcome;
          error.cancellation = result.cancellation;
          throw error;
        }
        return result.output;
      },
    });
  }

  function translationAdapter(context) {
    const boundContext = contextFor(context);
    return Object.freeze({
      async run(model, options = {}, callContext = {}) {
        const result = await gateway.generate({
          operation: 'translation',
          model,
          payload: { ...options },
          allowedProviderIds: [WORKERS_TRANSLATION_PROVIDER],
          allowFallback: false,
          ...boundContext,
          signal: callContext.signal,
        });
        if (!result.ok) {
          const error = new Error(result.code);
          error.code = result.code;
          throw error;
        }
        return result.output;
      },
    });
  }

  return Object.freeze({
    gateway,
    adapterFor,
    speechAdapter,
    translationAdapter,
    providerIds: Object.freeze(providerIds(env)),
    allProviderIds: Object.freeze(providers.map(provider => provider.providerId)),
  });
}

// Backwards-compatible name used by the founder conversation routes.
export const createFounderModelGateway = createSentinelModelGateway;

/** Read-only diagnostics. Historical receipts can establish credential identity,
 * never authorize another version or expired inference. No secret is returned. */
export async function inspectGeminiAdmission({env={},receiptVersion,speech=false,now=()=>new Date()}={}) {
  const current={id:env.VAOS_AI_VERSION_METADATA?.id,tag:env.VAOS_AI_VERSION_METADATA?.tag};
  const validVersion=v=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v?.id??'')&&/^[a-f0-9]{40}$/.test(v?.tag??'');
  const currentVersionValid=validVersion(current);
  const target=receiptVersion??current;
  const exactVersion=currentVersionValid&&target?.id===current.id&&target?.tag===current.tag;
  const model=speech?GEMINI_SPEECH_MODEL:'gemini-3.6-flash';
  const key=speech?env.VAOS_GEMINI_FREE_TTS_API_KEY:env.GEMINI_API_KEY;
  const reasoningEnabled=speech?env.VAOS_VOICE_CONTROL==='founder-readonly-browser-v1'
    :featureControl(env,'VAOS_FOUNDER_REASONING_CONTROL')===GEMINI_FOUNDER_CONTROL;
  const base={provider:GEMINI_PROVIDER,model,currentVersionId:currentVersionValid?current.id:null,currentVersionValid,exactVersion,reasoningEnabled,credentialMatchesSignedReceipt:null,receiptSignatureValid:false,receiptCurrent:false,providerEvidenceReady:false,inferenceDispatched:false,actionAuthorized:false};
  const finish=(reason,extra={})=>Object.freeze({...base,...extra,reason});
  if(typeof key!=='string'||!key.trim())return finish('GEMINI_KEY_UNAVAILABLE');
  const pins=readAiAuthorityPins(env);
  if(!pins?.publicJwk||!pins?.geminiProjectRef)return finish('AUTHORITY_PINS_UNAVAILABLE');
  if(!validVersion(target))return finish('VERSION_METADATA_INVALID');
  try{
    const raw=await loadGeminiWorkerReceipt({bucket:env.VAOS_ARTIFACTS,version:target});
    if(!raw)return finish('RECEIPT_MISSING_OR_INVALID');
    const recordedAt=new Date(raw.recordedAt),checkedAt=now();
    if(!Number.isFinite(recordedAt.getTime())||!(checkedAt instanceof Date)||!Number.isFinite(checkedAt.getTime()))return finish('RECEIPT_INVALID');
    const signedFingerprint=raw.billing?.credentialSha256;
    if(!/^[a-f0-9]{64}$/.test(signedFingerprint??''))return finish('RECEIPT_INVALID');
    // Historical signature verification is diagnostic only. Live gateway
    // admission independently enforces the actual current time and version.
    const checker=createZeroCostAuthority({
      now:()=>recordedAt,
      trustedPublicJwk:pins.publicJwk,
      trustedBillingAccounts:{[GEMINI_PROVIDER]:pins.geminiProjectRef},
      liveRecordSources:{[GEMINI_PROVIDER]:async()=>raw}
    });
    const proof=await checker.verify(GEMINI_PROVIDER,recordedAt,{credentialSha256:signedFingerprint,models:[model]});
    if(!proof.verified||!proof.liveVerified)return finish('RECEIPT_SIGNATURE_OR_SCOPE_INVALID');
    const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))),b=>b.toString(16).padStart(2,'0')).join('');
    const matches=actual===signedFingerprint;
    const receiptCurrent=recordedAt.getTime()<=checkedAt.getTime()&&checkedAt.getTime()<Date.parse(raw.validUntil);
    const observed={receiptSignatureValid:true,credentialMatchesSignedReceipt:matches,receiptCurrent};
    if(!matches)return finish('GEMINI_CREDENTIAL_MISMATCH',observed);
    if(!currentVersionValid)return finish('VERSION_METADATA_INVALID',observed);
    if(!reasoningEnabled)return finish('PROVIDER_UNAUTHORIZED',observed);
    if(!exactVersion)return finish('HISTORICAL_RECEIPT_ONLY',observed);
    if(!receiptCurrent)return finish('RECEIPT_NOT_CURRENT',observed);
    return finish('PROVIDER_EVIDENCE_READY',{...observed,providerEvidenceReady:true});
  }catch{return finish('GEMINI_ADMISSION_DIAGNOSTIC_UNAVAILABLE');}
}


/** Identity used for durable quota admission. Tenant and user are separate
 * dimensions so a single founder session cannot exhaust another tenant's quota. */
export function inferenceIdentity(session = {}) {
  const userId = typeof session?.email === 'string' && session.email.trim()
    ? session.email.trim()
    : DEFAULT_IDENTITY.userId;
  return Object.freeze({ tenantId: DEFAULT_IDENTITY.tenantId, userId, principal: userId });
}

/**
 * Convenience facade for HTTP routes. Every adapter returned here routes through
 * the same governed gateway (provider authorization, zero-cost evidence, durable
 * quota, bounded concurrency, telemetry and cancellation classification).
 * Routes must not read `env.AI` or provider credentials directly.
 */
export function createGovernedInference(env, { identity, ...options } = {}) {
  const boundIdentity = Object.freeze({ ...DEFAULT_IDENTITY, ...(identity || {}) });
  const model = createSentinelModelGateway({
    env, ...options, identity: boundIdentity
  });
  const registered = new Set(model.allProviderIds);
  return Object.freeze({
    model,
    identity: boundIdentity,
    providers: model.allProviderIds,
    available: providerId => registered.has(providerId),
    adapterFor: providerId => model.adapterFor(providerId, boundIdentity),
    speech: () => model.speechAdapter(boundIdentity),
    translation: () => model.translationAdapter(boundIdentity),
  });
}
