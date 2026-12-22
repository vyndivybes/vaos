---
name: universal-verification-atlas
description: Universal Verification Atlas protocol (Launch, Doctor, Drive, Prove, Clean up) consolidating ecc-verification-loop, cloudflare-security-audit, and Playwright browser qualification for VAOS.
---

# Universal Verification Atlas Skill

Apply this 5-stage runtime verification loop to every VAOS UI, Worker, or intelligence release before claiming readiness.

## Stages
1. **Launch**: Boot the exact candidate artifact (standalone HTML or staging Worker URL) in a clean browser/test context. Preserve all prior iteration artifacts for rollback.
2. **Doctor**: Verify zero console errors, zero uncaught `pageerror`s, zero horizontal overflow (`1920×1020`, `1480×920`, `390×844` mobile), valid security headers, and zero leaked secrets in `localStorage`, `sessionStorage`, or exported JSON.
3. **Drive**: Exercise real user flows—all 8 workspaces, WS 06 Canonical 16-Role Workforce, JARVIS console postures, offline deterministic fallback, Worker-routed chat/decision/tool containment, and `AudioWorklet` (no deprecated `ScriptProcessorNode`).
4. **Prove**: Persist machine-readable JSON reports and PNG visual evidence under `evidence/` (or `qualification-evidence/`) with SHA-256 hashes of both candidate and rollback baselines.
5. **Clean up**: Close browser/server handles cleanly, scrub temporary test state, and leave production feature flags OFF.

## Consolidated Commands
- **Build & Code Verification**: Follow `ecc-verification-loop` and `cloudflare-security-audit`.
- **Browser Qualification (VAOS V9 IT12)**:
  ```sh
  node C:\Users\shyam\.gemini\antigravity\scratch\vaos-v9\scripts\qualify-vaos-v9-it12.mjs
  ```
- **Worker Unit & Security Gate**:
  ```sh
  cd C:\Users\shyam\vaos-repo && node --test apps/web/api/jarvis-gemini.test.mjs apps/web/api-auth-coverage.test.mjs
  ```
