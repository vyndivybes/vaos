# M11 V8 homepage cutover — staged candidate

The imported `apps/web/vaos-v8.html` is the exact approved M10 artifact (SHA-256 efdc20ae2f6f23a120bc10d235492901676063f45b8731e3ec9afe68c151b54c). The existing V8 CSS is not changed. CI checks the full file and style block.

- Root and OIDC/password login remain unchanged. The existing workspace remains the operational default.
- Authenticated founder-only `/v8` and asset aliases use the canonical session verifier and configured revocation check. The candidate is isolated by a sandbox CSP: no API calls, provider dispatch, storage access or form submissions. This is explicitly not live parity.
- The optional `VAOS_V8_HOME_CONTROL=founder-preview-default-v1` redirects the existing workspace landing to V8 for the founder, with `/workspace.html?legacy=1` retained as rollback. The control is deliberately absent from deployment configuration. It is a preview-routing control, not production release authority.
- Before default production cutover: qualify native Babylon.js, replace scenario values with verified sources, review all same-origin data bindings and mutations, connect all native routes, qualify logout and authentication lifecycle, complete source-to-UI parity and browser regression. Remove preview isolation only through that qualified change.
- No existing legacy page or provider permission is removed. No cost or production deployment is authorized by this PR.

## M11 P3 ? Qualified live-parity cutover (`founder-live-parity-v1`)

- Setting `VAOS_V8_HOME_CONTROL=founder-live-parity-v1` routes `/workspace` and `/workspace.html` to `/v8` for the authenticated founder while keeping `/workspace.html?legacy=1` as instant rollback.
- `apps/web/vaos-v8.html` remains byte-for-byte unchanged on disk (SHA-256 lock preserved). At serve time, `v8-home.mjs` lifts the preview `sandbox` directive to a strict same-origin CSP (`connect-src 'self'`, `script-src 'self' 'unsafe-inline'`, `frame-ancestors 'none'`) and injects `/v8-live-runtime.mjs`.
- `apps/web/v8-live-runtime.mjs` enforces fail-closed `/api/session` verification on boot and tab focus, adds `Legacy workspace` and fail-closed `POST /api/logout` controls to `.topcontrols`, and exposes 1-click navigation to the native 3D twins (`/factory-twin.html` and `/product-twin.html`).


## Founder-directed KPI functional correction

The frozen M10 artifact and original style digest are preserved. The authenticated live-parity response applies an exact-source, fail-closed delta to the existing KPI renderers; offline preview remains byte-identical. The change makes the cards data-first, separates finance and margin inspectors, removes generic navigation from metric detail, and animates presented values without writing synthetic interim figures. The patch is not a new dashboard or a claim that disconnected data is available. Source mismatch returns HOLD rather than applying an unreviewed transformation.
