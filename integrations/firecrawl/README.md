# Firecrawl P0 commissioning (candidate, not enabled)

The public reader returns unverified external context only. It accepts fixed source IDs, never arbitrary enterprise text or URLs. No client-side key, purchase issuance, external communications or production mutations.

## Production secret

Use a dedicated least-privilege Infisical machine identity with Production read access to FIRECRAWL_API_KEY at /. Configure FIRECRAWL_INFISICAL_CLIENT_ID, FIRECRAWL_INFISICAL_CLIENT_SECRET and FIRECRAWL_INFISICAL_PROJECT_ID as protected VAOS Worker bindings. Do not change INFISICAL_ENVIRONMENT for existing providers. FIRECRAWL_INFISICAL_BASE_URL may be app.infisical.com or us.infisical.com (HTTPS).

## Account-wide application quota

Use createFirecrawlQuotaReservation with VAOS_ARTIFACTS, and pass that reservation port to createFirecrawlProductionReader. Route VYNDI OS and SPARK research requests through a separately authenticated VAOS server-side gateway; they must not possess or use a direct Firecrawl key that bypasses the ledger. The gateway and its tenant authorization remain release gates, not implemented by this candidate.

A trusted operator must provision the fixed R2 ledger qualification/firecrawl/shared-credit-ledger-v1.json with schema 1, explicit start/end ISO timestamps from the verified Firecrawl billing period, limit (positive integer no more than 1000), and used (integer >= 0 accounting for reservations). Suggested initial allocation is 300 credits or less, after verifying actual remaining free credits and provider-side spending/automatic recharge configuration. All requests reserve one credit by conditional ETag write. Missing, expired, malformed or exhausted ledgers and write conflicts deny the request. Never refund uncertain billing or reset a current-period ledger. Do not automatically roll over or purchase credits. Account activity outside the gateway (including ChatGPT) is not enforced by this ledger; a provider-side hard cap and reconciliation are required.

## Release gates

- Run node --test integrations/firecrawl/public-research.test.mjs and the full canonical suite.
- Wire authenticated actor/tenant and explicit public-only egress policy, required audit port, credential binding, and shared ledger into an actual server route.
- Verify Firecrawl account is free-tier, auto recharge is disabled and each enabled operation has a documented bounded credit cost.
- Execute one real runtime request and verify source, quota debit, redacted logs, and negative authorization.
- Check VYNDI OS and SPARK use the same gateway, not direct keys. Do not enable any production route before these gates pass.
