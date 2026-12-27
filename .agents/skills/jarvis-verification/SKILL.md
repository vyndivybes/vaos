---
name: jarvis-verification
description: Consolidated VAOS JARVIS verification protocol combining 5P governance, P3-4B–F zero-cost durable admission, 16-role digital workforce qualification, sealed holdout evaluation, and prompt-injection/tool containment.
---

# JARVIS Verification Skill (VAOS)

Use this skill before releasing or qualifying any change to JARVIS, the Gemini Worker gateway, or the 16 canonical digital employee roles. Do not create parallel test engines—invoke the established repository harnesses below.

## 1. Combined Framework
- **5P**: Plan → Prepare → Proceed → Perform → Persist.
- **Verification Atlas**: Launch → Doctor → Drive → Prove → Clean up (see `universal-verification-atlas`).
- **Governance Fences**: State A (read-only), State B (prepare-only drafts requiring Founder approval), State C (**HOLD** — never executable). Zero fabricated actuals.

## 2. Established Repository Harnesses
1. **Worker Gateway & Durable Admission (P3-4B–F)**:
   ```sh
   node --test apps/web/api/jarvis-gemini.test.mjs apps/web/api/founder-chat.test.mjs apps/web/api/voice-speech.test.mjs apps/web/lib/ai-model-gateway.test.mjs apps/web/lib/gemini-reasoning.test.mjs
   ```
   Verifies `inspectGeminiAdmission` (60-minute signed R2 zero-cost receipt + credential SHA-256), `resolveQuotaAdmission` (fail-closed durable store), concurrency fence (`AI_FENCE_BUSY`), `store: false`, attachment consent, and allowlisted UI tools.
2. **16-Role Workforce & Sealed Holdout Examinations**:
   ```sh
   node --test scripts/qualification/jarvis-advanced-synthetic.test.mjs scripts/qualification/synthetic-workforce-full.test.mjs intelligence/academy/sealed-holdout-source.test.mjs intelligence/academy/independent-evaluator.test.mjs
   ```
3. **Auth Coverage & Feature Flags**:
   ```sh
   node --test apps/web/api-auth-coverage.test.mjs apps/web/lib/feature-flags.test.mjs
   ```
4. **Founder-Authenticated Bounded Live Qualification** (requires existing Founder session cookie, never extracts secrets):
   ```sh
   node scripts/qualification/it12-founder-live-qualify.mjs
   ```

## 3. Mandatory Evidence Rules
- Always distinguish **MOCKED / DETERMINISTIC** results from **LIVE** results.
- Record exact Git commit SHA, artifact SHA-256 hashes, live API call count, token consumption, and `PASS / FAIL / BLOCKED` per criterion.
- Stop immediately on auth failure, quota exhaustion, or billing exposure. Never deploy to production without explicit Founder approval.
