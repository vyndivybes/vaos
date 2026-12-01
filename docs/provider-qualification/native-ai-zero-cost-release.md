# P3-4B–F native Workers AI release protocol

## Trust boundary
Native Workers AI has no application-visible secret. The version fingerprint is SHA-256 of the JSON array ["vaos.cloudflare.native-ai-binding.v1", account ID, Worker name, "AI", platform version UUID, exact release Git SHA tag]. It is a deployment identity, not independent evidence of billing. The private P-256 checker key must stay outside the Worker and outside Git. Pin the public JWK and actual account ID in the Worker before the final version is created. Gemini retains its actual API-key SHA-256 check; do not replace it with a project ID hash.

## P3-4B independent readback
Using independent account-scoped Cloudflare API credentials, read GET /accounts/{account_id}/workers/scripts/vaos/versions/{version_id}. Compare the exact candidate SHA tag, version UUID, native AI binding, VAOS_AI_VERSION_METADATA (version_metadata), VAOS_ARTIFACTS (existing private R2 bucket), actual account configuration and pinned public checker key via attestNativeWorkersAiVersion. The caller must verify the authentic API response and approved release; a tag by itself is not proof of source integrity. Existing untagged production versions cannot qualify. Never copy secret values into reports. Verify current provider account billing, absence of paid fallback or prepaid bypass, exact model eligibility and provider-enforced hard stop independently; plan screenshots alone are not sufficient.

## P3-4C signed receipts
For each approved native provider, use the existing canonical zero-cost record schema, validateZeroCostEvidence and zeroCostSigningBytes. Sign only verified evidence with the independent authority P-256 private key; ECDSA SHA-256 raw 64-byte signature hex. Store signed records as separate JSON objects in the existing private R2 bucket, key qualification/zero-cost/native/{version_id}/{provider_id}.json, maximum 32 KiB each, validity at most 60 minutes. Include account, deployment fingerprint, exact allowed model, genuine billing-disabled evidence and hard-stop evidence reference. Never fabricate evidence or put private keys in R2. No native static fallback or synthetic substitution. Uploading a receipt does not change the Worker version. Revoke by deleting the receipt and keeping signing authority disabled; a captured valid receipt could be replayed until its expiry, so compromise requires revocation of write access and rotation of the pinned public key in a new version. Do not renew automatically unless a trusted checker has freshly verified all evidence. Do not enable paid storage or provision new resources.

## P3-4D adapter coverage
- cloudflare-workers-ai: @cf/meta/llama-3.1-8b-instruct-fp8
- cloudflare-workers-ai-vision: @cf/google/gemma-4-26b-a4b-it
- cloudflare-aura: @cf/deepgram/aura-1
- cloudflare-workers-document: workers-ai-to-markdown
- cloudflare-workers-ai-translation: @cf/ai4bharat/indictrans2-en-indic-1B
Model names are code inventory, NOT verified free-tier entitlements. Document conversion must be independently assessed under its own pricing/limits. Withhold receipts for ineligible or unverified models. A missing, expired, tampered or mismatched receipt must prevent dispatch. Gemini evidence and control must be prepared before final native attestation if Worker configuration is changed.

## P3-4E controlled qualification
Do not call real inference until approved version, independently verified provider billing, signed current receipt, server-side durable quota admission, durable execution fence, telemetry ledger and authorization are present. Use only non-sensitive synthetic fixtures for real provider qualification. Prove negative controls (missing/expired/tampered/wrong-version/wrong-model receipts, denied quota, unresolved fence) with zero dispatch; never deliberately exhaust a provider quota. Confirm a single bounded canary per independently authorized modality, provider-reported output, quota receipt, telemetry and fence resolution. Never retry an unknown provider outcome. No paid fallback. Report each result as live or isolated, not interchangeable.

## P3-4F release gate
Run the focused node tests and full npm test through the repository's CI on the exact new candidate SHA. Preserve original qualified candidate; no main merge or production deployment until separate release approval, rollback and canary plan. If CI is not green or real evidence cannot be verified, leave HOLD. The existing database migration is additive; do not drop its tables as part of application rollback. This protocol is a design/runbook, not a live qualification receipt.
