# P05 — Shared authenticated workspace navigation

Bounded increment toward Phase 3.4 (Unified Workspace Shell) and Phase 3.9 (Accessibility). Keeps the existing shared shell, four primary destinations, specialist URLs, page content, session checks and evidence renderers. The directory exposes everyday tools by workspace without requiring a search; diagnostics stay behind an explicit control or search. Arrow keys act within the open directory, Escape returns focus, and leaving the directory dismisses it.

Workspace, Founder Command, Analytics, and Factory Command use the responsive navigation treatment, a main-landmark skip link, semantic theme surface/text/focus tokens, and reduced-motion styles for shell interactions. The shared directory behavior also applies to other pages using `vaos-shell.mjs`; their visual layouts were not changed by the new rules.

## Verify locally

Run `node scripts/qualification/workspace-hierarchy-browser.mjs` with the repository's Playwright dependency and locally installed Chromium. The probe serves actual assets on loopback, denies unauthenticated Workspace access, then supplies only a synthetic session and empty control-plane model to exercise the real page boot paths. Other API reads remain unavailable, writes are denied, and non-loopback network requests are blocked. It checks four routes at 390px and 1440px, keyboard navigation and dismissal, directory bounds, reduced motion, and the five theme surfaces.

This does not qualify live authentication, live BI evidence, Babylon rendering, all routes/viewports, assistive-technology behavior, or WCAG conformance. Shared cards, loading/error/empty-state consolidation and the full shell migration remain outside this increment.
