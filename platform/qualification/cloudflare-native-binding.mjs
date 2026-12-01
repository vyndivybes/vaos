/**
 * Native Workers AI has no application-visible API credential to hash.
 * This domain-separated deployment identity is a fingerprint, NOT proof of
 * billing, account ownership or binding provenance. A trusted independent
 * signer must verify the version in the named account and its actual bindings
 * before issuing signed zero-cost evidence. Only platform-injected version
 * metadata is acceptable in the runtime integration, never request data.
 */
export async function fingerprintNativeWorkersAiBinding({
  accountRef, workerName, version, ai, subtle = globalThis.crypto?.subtle,
} = {}) {
  if (typeof accountRef !== 'string' || !/^[a-f0-9]{32}$/.test(accountRef) ||
      typeof workerName !== 'string' || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(workerName) ||
      typeof version?.id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(version.id) ||
      typeof version?.tag !== 'string' || !/^[a-f0-9]{40}$/.test(version.tag) ||
      (typeof ai?.run !== 'function' && typeof ai?.toMarkdown !== 'function') ||
      typeof subtle?.digest !== 'function') {
    throw new Error('NATIVE_AI_BINDING_UNVERIFIED');
  }
  const identity = ['vaos.cloudflare.native-ai-binding.v1', accountRef,
    workerName, 'AI', version.id, version.tag];
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(identity)));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

const NATIVE_PROVIDERS = new Set(['cloudflare-workers-ai','cloudflare-workers-ai-vision','cloudflare-aura','cloudflare-workers-document','cloudflare-workers-ai-translation']);
const VERSION_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const SOURCE_SHA = /^[a-f0-9]{40}$/;
const MAX_RECEIPT_BYTES = 32768;

/**
 * Checker-side validation of an exact-version response obtained via the
 * authenticated Cloudflare account/Worker API. The caller must independently
 * establish the response provenance and billing evidence; this does not sign.
 */
export async function attestNativeWorkersAiVersion({
  accountRef, workerName, expectedVersion, expectedPublicJwk, versionDetails, subtle,
} = {}) {
  const bindings = versionDetails?.resources?.bindings;
  const keyIdentity = raw => {
    try {
      const jwk = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (jwk?.kty !== 'EC' || jwk.crv !== 'P-256' || Object.hasOwn(jwk,'d') ||
          !/^[A-Za-z0-9_-]{43}$/.test(jwk.x ?? '') || !/^[A-Za-z0-9_-]{43}$/.test(jwk.y ?? '')) return null;
      return JSON.stringify([jwk.kty,jwk.crv,jwk.x,jwk.y]);
    } catch { return null; }
  };
  const expectedKey = keyIdentity(expectedPublicJwk);
  const matches = (name, type, predicate = () => true) => {
    const entries = bindings.filter(b => b?.name === name);
    return entries.length === 1 && entries[0].type === type && predicate(entries[0]);
  };
  if (!expectedVersion || versionDetails?.id !== expectedVersion.id ||
      versionDetails?.annotations?.['workers/tag'] !== expectedVersion.tag ||
      !Array.isArray(bindings) ||
      !matches('AI', 'ai') ||
      !matches('VAOS_AI_VERSION_METADATA', 'version_metadata') ||
      !matches('VAOS_ARTIFACTS', 'r2_bucket', b => b.bucket_name === 'vaos-qualification-artifacts') ||
      !matches('VAOS_AI_CLOUDFLARE_ACCOUNT_REF', 'plain_text', b => b.text === accountRef) ||
      !expectedKey || !matches('VAOS_AI_COST_AUTHORITY_PUBLIC_JWK', 'plain_text', b => keyIdentity(b.text) === expectedKey)) {
    throw new Error('NATIVE_AI_BINDING_UNVERIFIED');
  }
  // This inert stand-in represents the independently observed native binding;
  // the same tuple is recomputed from actual runtime metadata at admission.
  const credentialSha256 = await fingerprintNativeWorkersAiBinding({
    accountRef, workerName, version:expectedVersion, ai:{run(){}}, subtle,
  });
  return Object.freeze({accountRef,workerName,versionId:expectedVersion.id,sourceSha:expectedVersion.tag,credentialSha256});
}

export function nativeWorkersAiReceiptKey(version, providerId) {
  if (typeof version?.id !== 'string' || !VERSION_ID.test(version.id) ||
      typeof version?.tag !== 'string' || !SOURCE_SHA.test(version.tag) ||
      !NATIVE_PROVIDERS.has(providerId)) throw new Error('NATIVE_AI_BINDING_UNVERIFIED');
  return 'qualification/zero-cost/native/' + version.id + '/' + providerId + '.json';
}

/** Read only the exact version/provider receipt. This is an untrusted record
 * until the existing independent public-key verifier accepts its signature. */
export async function loadNativeWorkersAiReceipt({bucket,version,providerId} = {}) {
  try {
    const key = nativeWorkersAiReceiptKey(version, providerId);
    if (typeof bucket?.get !== 'function') return null;
    const object = await bucket.get(key);
    if (!object || !Number.isSafeInteger(object.size) || object.size < 1 ||
        object.size > MAX_RECEIPT_BYTES || typeof object.text !== 'function') return null;
    const raw = await object.text();
    if (typeof raw !== 'string' || new TextEncoder().encode(raw).length !== object.size) return null;
    const record = JSON.parse(raw);
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        record.providerId !== providerId || record.evidenceClass !== 'live') return null;
    return record;
  } catch {
    return null;
  }
}
