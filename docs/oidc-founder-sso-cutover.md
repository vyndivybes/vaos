# VAOS Founder SSO Cutover Runbook (Issue #558 — Zero-Cost OIDC + PKCE)

## Required Cloudflare Worker Secrets
- npx wrangler secret put OIDC_ISSUER                  (https://accounts.google.com)
- npx wrangler secret put OIDC_CLIENT_ID               (Google OAuth 2.0 Web Client ID)
- npx wrangler secret put OIDC_CLIENT_SECRET           (required for Google Web clients)
- npx wrangler secret put OIDC_REDIRECT_URI            (https://<vaos-host>/api/auth/oidc/callback)
- npx wrangler secret put VAOS_SESSION_SECRET          (32+ byte random secret)
- npx wrangler secret put VAOS_FOUNDER_EMAIL_ALLOWLIST (verified founder email)

## Staged Cutover
1. Set VAOS_AUTH_MODE=hybrid and verify GET /api/auth/oidc/status and /api/auth/oidc/login.
2. Flip VAOS_AUTH_MODE=oidc-pkce to disable legacy password login.
