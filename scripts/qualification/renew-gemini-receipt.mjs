import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  ZERO_COST_CAPABILITY,
  ZERO_COST_CHECK_ID,
  ZERO_COST_EVIDENCE_SCHEMA,
  createZeroCostAuthority,
  validateZeroCostEvidence,
  zeroCostSigningBytes,
} from '../../platform/qualification/zero-cost-authority.mjs';

export const DEFAULT_GEMINI_ACCOUNT_REF = 'gen-lang-client-0540190752';
export const DEFAULT_GEMINI_CREDENTIAL_SHA256 = '6b2a60499b65bca7f01f10244db8d785858e1681ecbbb9723cb17276dc81537f';
export const DEFAULT_GEMINI_ALLOWED_MODELS = Object.freeze(['gemini-3.6-flash', 'gemini-3.8-flash-lite-tts']);
export const R2_BUCKET = 'vaos-qualification-artifacts';
export const R2_KEY = 'qualification/zero-cost/gemini/credential-authorization.json';
const MAX_TTL_MS = 3600000;
const MAX_BILLING_AGE_MS = 60_000;

// No provider inference or paid API calls: read the exact project's billing state.
export async function readGeminiBillingEvidence({ accessToken, accountRef = DEFAULT_GEMINI_ACCOUNT_REF, fetchImpl = fetch, clock = () => new Date() } = {}) {
  if (typeof accessToken !== 'string' || !accessToken.trim()) throw Error('GEMINI_BILLING_AUTH_REQUIRED');
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(accountRef)) throw Error('GEMINI_BILLING_PROJECT_INVALID');
  const url = `https://cloudbilling.googleapis.com/v1/projects/${accountRef}/billingInfo`;
  let response;
  try {
    response = await fetchImpl(url, { headers: { Authorization: `Bearer ${accessToken}` }, redirect: 'error', signal: AbortSignal.timeout(10_000) });
  } catch { throw Error('GEMINI_BILLING_READ_FAILED'); }
  if (!response.ok) throw Error('GEMINI_BILLING_READ_FAILED');
  let info;
  try { info = await response.json(); } catch { throw Error('GEMINI_BILLING_RESPONSE_INVALID'); }
  if (info?.projectId !== accountRef || info?.billingEnabled !== false) throw Error('GEMINI_ZERO_COST_NOT_VERIFIED');
  return Object.freeze({ accountRef, billingEnabled: false, observedAt: clock().toISOString() });
}

export async function buildSignedGeminiReceipt({
  privateJwk,
  now = new Date(),
  accountRef = DEFAULT_GEMINI_ACCOUNT_REF,
  credentialSha256 = DEFAULT_GEMINI_CREDENTIAL_SHA256,
  allowedModels = DEFAULT_GEMINI_ALLOWED_MODELS,
  ttlMs = MAX_TTL_MS,
  billingEvidence,
} = {}) {
  if (!privateJwk || privateJwk.kty !== 'EC' || privateJwk.crv !== 'P-256' || typeof privateJwk.d !== 'string') {
    throw Error('COST_AUTHORITY_PRIVATE_JWK_INVALID');
  }
  const age = now.getTime() - Date.parse(billingEvidence?.observedAt);
  if (billingEvidence?.accountRef !== accountRef || billingEvidence?.billingEnabled !== false || !Number.isFinite(age) || age < 0 || age > MAX_BILLING_AGE_MS) {
    throw Error('GEMINI_FRESH_BILLING_EVIDENCE_REQUIRED');
  }
  const billingRef = `https://cloudbilling.googleapis.com/v1/projects/${accountRef}/billingInfo`;
  const recordedAt = new Date(now.getTime()).toISOString();
  const validUntil = new Date(now.getTime() + Math.min(ttlMs, MAX_TTL_MS)).toISOString();
  const unsigned = {
    schemaVersion: ZERO_COST_EVIDENCE_SCHEMA,
    providerId: 'google-gemini',
    capability: ZERO_COST_CAPABILITY,
    checkId: ZERO_COST_CHECK_ID,
    outcome: 'pass',
    evidenceClass: 'live',
    authorityRef: 'qualification:vaos:founder-independent-checker',
    evidenceRefs: [billingRef, 'qualification:vaos:gemini:credential-authorization:v1'],
    recordedAt,
    validUntil,
    billing: {
      tier: 'free',
      inputPerMillionUsd: 0,
      outputPerMillionUsd: 0,
      paidFallback: false,
      billingEnabled: false,
      accountRef,
      credentialSha256,
      allowedModels: [...allowedModels],
      hardStopEnforced: true,
      hardStopEvidenceRef: billingRef,
    },
  };
  const normalized = validateZeroCostEvidence([unsigned], { now }).get('google-gemini');
  const signingKey = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sigBuf = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signingKey, zeroCostSigningBytes(normalized));
  const signature = Buffer.from(sigBuf).toString('hex');
  const signed = { ...unsigned, signature };
  const publicJwk = { kty: privateJwk.kty, crv: privateJwk.crv, x: privateJwk.x, y: privateJwk.y };
  const authority = createZeroCostAuthority({
    records: [signed],
    now: () => now,
    trustedPublicJwk: publicJwk,
    trustedBillingAccounts: { 'google-gemini': accountRef },
  });
  const check = await authority.verify('google-gemini', now, { credentialSha256, models: [...allowedModels] });
  if (!check?.verified && !check?.authorized && !check?.allowed && !check?.ok) {
    throw Error('RECEIPT_SELF_VERIFY_FAILED:' + JSON.stringify(check));
  }
  return signed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dryRun = process.argv.includes('--dry-run');
  const rawEnvJwk = process.env.VAOS_COST_AUTHORITY_PRIVATE_JWK?.trim();
  const keyPath = process.env.VAOS_COST_AUTHORITY_PRIVATE_JWK_PATH || path.join(os.homedir(), '.vaos-cost-authority-private.jwk.json');
  const privateJwk = JSON.parse(rawEnvJwk || fs.readFileSync(keyPath, 'utf8'));
  const billingEvidence = await readGeminiBillingEvidence({ accessToken: process.env.VAOS_GEMINI_BILLING_ACCESS_TOKEN });
  const receipt = await buildSignedGeminiReceipt({ privateJwk, billingEvidence });
  if (dryRun) {
    console.log(JSON.stringify({ dryRun: true, recordedAt: receipt.recordedAt, validUntil: receipt.validUntil, billingVerified: true }));
  } else {
    const tmp = path.join(os.tmpdir(), `vaos-gemini-receipt-${Date.now()}.json`);
    fs.writeFileSync(tmp, JSON.stringify(receipt, null, 2) + '\n', 'utf8');
    try {
      execFileSync('npx', ['wrangler', 'r2', 'object', 'put', `${R2_BUCKET}/${R2_KEY}`, '--file', tmp, '--remote', '--content-type', 'application/json'], {
        stdio: 'inherit',
        shell: process.platform === 'win32',
      });
    } finally {
      fs.rmSync(tmp, { force: true });
    }
    console.log('Renewed Gemini billing authorization only (no inference or workforce qualification):', receipt.recordedAt, '->', receipt.validUntil);
  }
}
