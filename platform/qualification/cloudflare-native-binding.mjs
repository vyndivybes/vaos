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
