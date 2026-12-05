# VAOS NEXT-GENERATION VISUAL REDESIGN — MASTER ENGINEERING PLAN

**Branch:** `vaos-next-gen-visual-redesign`
**Base Commit:** `7405ed79` at branch creation; remote main has advanced and requires reconciliation before PR.
**Status:** Working branch, not release qualified. Inventory and baseline claims below require independent verification; no production readiness inferred from existing tests.
**Date:** 2026-12-05
**Methodology:** 5P (Plan, Prepare, Proceed, Perform, Persist)

---

## P1 — PLAN: Repository Audit & Baseline

### Current Architecture Summary

| Category | Count | Notes |
|----------|-------|-------|
| HTML Entry Points | 25 | login.html, workspace.html, factory-command-v5.html, etc. |
| JavaScript Modules | 618 | ES modules, Cloudflare Workers compatible |
| CSS Files | 40 | Multiple theme files, component styles |
| Assets | 14 | GLB models, WebP images, fonts |
| Test Files | 200+ | Node.js native tests, high coverage |

### Current Visual Technology Stack

**Rendering Engines:**
- **Three.js** (local vendor: `three.module.min.js`) — engineering viewer, spatial components
- **Babylon.js** (local vendor: `babylon-factory-9.38.1.mjs`) — factory twin visualization
- **Custom WebGL** — galactic login scene (shader-based)
- **CSS 3D Transforms** — cinematic login parallax, scene volume

**Design System:**
- **vaos-universal-theme.css** — Centralized design tokens (951 lines)
- **vaos-global-theme.css** — Global overrides
- **login-cinematic.css** — Cinematic login experience
- **galactic-gateway.css** — Galactic theme variant
- Multiple component-specific CSS files (40 total)

**Theme Variants Currently:**
1. Default (dark cyan/teal) — `--u-accent: #62c8b9`
2. Galactic (blue/space) — via `[data-galactic]` attributes
3. Cinematic Login — dedicated styles
4. Factory Twin — Babylon.js + CSS
5. Executive/Founder — gold accents (`metallic-gold-rim`)

### Current Page Inventory (25 HTML Entry Points)

| Page | Purpose | Visual Tech | Status |
|------|---------|-------------|--------|
| `index.html` → `/login` | Cinematic authentication | WebGL shader + CSS 3D | ✅ Functional |
| `workspace.html` | Main operational dashboard | CSS Grid, SVG charts, JARVIS hologram | ✅ Functional |
| `factory-command-v5.html` | Factory digital twin | Babylon.js + Three.js + CSS | ✅ Functional |
| `founder-console.html` | Founder command interface | CSS, SVG | ✅ Functional |
| `visual-intelligence.html` | Executive BI dashboards | D3.js/ECharts via CSS | ✅ Functional |
| `neural-knowledge.html` | Knowledge graph | SVG, CSS | ✅ Functional |
| `mission-status.html` | Mission tracking | CSS | ✅ Functional |
| `agent-supervision.html` | Agent fleet monitoring | CSS | ✅ Functional |
| `workforce-analytics.html` | 16-employee analytics | CSS, SVG | ✅ Functional |
| `spatial-command.html` | Spatial evidence navigation | Three.js | ✅ Functional |
| `visual-command.html` | Visual evidence exploration | CSS, SVG | ✅ Functional |
| `engineering-viewer.html` | CAD/geometry inspection | Three.js | ✅ Functional |
| `jarvis-multimodal.html` | JARVIS camera/files | CSS | ✅ Functional |
| `prelaunch-workspace.html` | Startup operations | CSS | ✅ Functional |
| `skills.html` | JARVIS skills registry | CSS | ✅ Functional |
| `jarvis-a03-canary.html` | JARVIS A03 read-only | CSS | ✅ Functional |
| `jarvis-a06-a10.html` | JARVIS A06-A10 drills | CSS | ✅ Functional |
| `jarvis-l5-sandbox.html` | JARVIS L5 simulation | CSS | ✅ Functional |
| `market-intelligence.html` | Market monitoring | CSS | ✅ Functional |
| `slack-qualification.html` | Slack integration | CSS | ✅ Functional |
| `tenants.html` | Multi-tenant view | CSS | ✅ Functional |
| `agent-exchange.html` | Agent communication | CSS | ✅ Functional |
| `agent-supervision.html` | Agent monitoring | CSS | ✅ Functional |
| `engineering-viewer.html` | Engineering artifacts | Three.js | ✅ Functional |
| `factory-twin.html` | Legacy factory twin | Babylon.js | ⚠️ Legacy |

### Key Findings

**Strengths:**
- Comprehensive test coverage (1409 passing tests)
- Cloudflare Workers deployment ready
- Local vendor libraries (no CDN dependencies)
- Mature design token system in `vaos-universal-theme.css`
- Babylon.js + Three.js already integrated
- GLB assets for factory equipment
- Accessibility considerations (reduced-motion, focus-visible)
- Authentication preserved across all pages

**Gaps for Target Vision:**
1. **No unified theme engine** — 5 themes required, currently only 2-3 partial variants
2. **No design token architecture** — Tokens exist but not centralized as JSON/TS for programmatic access
3. **No Figma integration** — Design specs not in Figma
4. **No theme selector UI** — Manual CSS class switching only
5. **Cinematic login** — Only galactic variant, no industrial/spatial glass variants
6. **Factory twin** — Babylon.js scene but not photorealistic; no WebXR
7. **JARVIS hologram** — SVG fallback only, no Three.js/WebGPU upgrade path
8. **Performance modes** — No adaptive quality, lazy loading for 3D
9. **Hugging Face models** — Not integrated for vision/speech
10. **Design documentation** — No component library documentation

---

## P2 — PREPARE: Design System Foundation

### 2.1 Centralized Design Token Architecture

**Target Structure:**
```
packages/design-system/
├── tokens/
│   ├── core.json           # Primitive tokens (colors, spacing, typography)
│   ├── semantic.json       # Semantic tokens (status, interactive, surface)
│   ├── themes/
│   │   ├── obsidian.json   # Theme A — Obsidian Intelligence
│   │   ├── galactic.json   # Theme B — Galactic Intelligence
│   │   ├── industrial.json # Theme C — Industrial Digital Twin
│   │   ├── executive.json  # Theme D — Executive Intelligence
│   │   └── spatial-glass.json # Theme E — Spatial Glass
│   └── motion.json         # Animation tokens
├── components/
│   ├── button/
│   ├── card/
│   ├── panel/
│   ├── navigation/
│   ├── data-display/
│   └── 3d-scene/
├── hooks/
│   ├── useTheme.ts
│   ├── useReducedMotion.ts
│   └── useThemeTransition.ts
├── utils/
│   ├── token-transformer.ts  # JSON → CSS custom properties
│   ├── theme-engine.ts       # Runtime theme switching
│   └── color-utils.ts        # Contrast, blending, accessibility
└── build/
    ├── tokens-to-css.mjs     # Build script
    └── tokens-to-ts.mjs      # TypeScript definitions
```

### 2.2 Theme Specifications

#### Theme A — Obsidian Intelligence (Default)
| Token | Value | Purpose |
|-------|-------|---------|
| `--canvas` | `#080c12` | Deep graphite base |
| `--surface` | `#0e141c` | Card/panel backgrounds |
| `--raised` | `#141d29` | Elevated surfaces |
| `--border` | `#233040` | Subtle divisions |
| `--text` | `#e8eef5` | Primary text |
| `--muted` | `#9ab0c4` | Secondary text |
| `--accent` | `#00d4c8` | Electric cyan |
| `--accent-dim` | `#00d4c833` | Glows, focus rings |
| `--focus` | `#66fff6` | Focus indicators |
| `--status-ok` | `#00d4c8` | Success/online |
| `--status-warn` | `#f0b857` | Warning/attention |
| `--status-critical` | `#ff6b6b` | Error/offline |
| `--status-hold` | `#f59e0b` | Pending/hold |
| `--shadow-sm` | `0 2px 8px #0008` | Subtle elevation |
| `--shadow-md` | `0 8px 24px #000a` | Card elevation |
| `--shadow-lg` | `0 16px 48px #000c` | Modal/dropdown |
| `--glass-bg` | `rgba(14,20,28,0.72)` | Frosted glass |
| `--glass-border` | `rgba(255,255,255,0.08)` | Glass border |
| `--glass-blur` | `blur(24px) saturate(180%)` | Backdrop filter |

#### Theme B — Galactic Intelligence
| Token | Value | Purpose |
|-------|-------|---------|
| `--canvas` | `#030612` | Deep space |
| `--surface` | `#081028` | Nebula surfaces |
| `--raised` | `#0d1a3a` | Elevated |
| `--border` | `#1a2d5e` | Subtle |
| `--text` | `#eaf3ff` | Starlight |
| `--muted` | `#a5c9ef` | Dim stars |
| `--accent` | `#6ec6ff` | Cosmic cyan |
| `--accent-warm` | `#ffd47a` | Star gold |
| `--focus` | `#a9d6ff` | Focus |
| `--nebula-1` | `#1a103a` | Purple nebula |
| `--nebula-2` | `#0a2a3a` | Teal nebula |
| `--star-field` | `radial-gradient(...)` | Background |
| `--glow-cyan` | `0 0 32px #6ec6ff44` | Cyan glow |
| `--glow-gold` | `0 0 32px #ffd47a44` | Gold glow |

#### Theme C — Industrial Digital Twin
| Token | Value | Purpose |
|-------|-------|---------|
| `--canvas` | `#0f1419` | Factory floor |
| `--surface` | `#161d26` | Machine surfaces |
| `--raised` | `#1d2733` | Control panels |
| `--border` | `#2d3a47` | Safety lines |
| `--text` | `#e8ebef` | High contrast |
| `--muted` | `#8b9aa8` | Labels |
| `--accent` | `#1e90ff` | Industrial blue |
| `--accent-amber` | `#ffb300` | Safety amber |
| `--accent-green` | `#00c853` | Go/status ok |
| `--accent-red` | `#ff3d00` | Emergency stop |
| `--metal-steel` | `#4a5568` | Steel surfaces |
| `--metal-aluminum` | `#a0aec0` | Aluminum |
| `--metal-copper` | `#b87333` | Copper accents |
| `--hazard-stripe` | `repeating-linear-gradient(45deg, #ffb300, #ffb300 8px, #161d26 8px, #161d26 16px)` | Safety zones |

#### Theme D — Executive Intelligence
| Token | Value | Purpose |
|-------|-------|---------|
| `--canvas-light` | `#f8fafc` | Light mode base |
| `--surface-light` | `#ffffff` | Light cards |
| `--raised-light` | `#f1f5f9` | Light raised |
| `--border-light` | `#e2e8f0` | Light borders |
| `--text-light` | `#0f172a` | Light text |
| `--muted-light` | `#64748b` | Light muted |
| `--accent-light` | `#0891b2` | Executive teal |
| `--canvas-dark` | `#0b1018` | Dark mode base |
| `--surface-dark` | `#111923` | Dark cards |
| `--accent-dark` | `#62c8b9` | Dark accent |
| `--kpi-positive` | `#059669` | Green KPI |
| `--kpi-negative` | `#dc2626` | Red KPI |
| `--kpi-neutral` | `#0891b2` | Blue KPI |

#### Theme E — Spatial Glass
| Token | Value | Purpose |
|-------|-------|---------|
| `--canvas` | `#0a0f1a` | Deep backdrop |
| `--surface` | `rgba(20,28,40,0.6)` | Glass panels |
| `--raised` | `rgba(28,38,54,0.7)` | Elevated glass |
| `--border` | `rgba(120,160,200,0.15)` | Glass edge |
| `--text` | `#f0f5ff` | Crisp text |
| `--muted` | `#a8c0e0` | Muted |
| `--accent` | `#7dd3fc` | Sky blue |
| `--highlight` | `rgba(255,255,255,0.12)` | Specular |
| `--shadow-glass` | `0 8px 32px #0006, inset 0 1px 0 #fff2` | Glass shadow |
| `--depth-1` | `translateZ(20px)` | Layer 1 |
| `--depth-2` | `translateZ(40px)` | Layer 2 |
| `--depth-3` | `translateZ(80px)` | Layer 3 |
| `--parallax-factor` | `0.15` | Mouse parallax |

### 2.3 Theme Engine Requirements

1. **Single CSS Output** — All themes compile to one CSS file with `[data-theme="x"]` selectors
2. **Runtime Switching** — `<html data-theme="obsidian">` attribute swap
3. **System Preference** — `@media (prefers-color-scheme)` for Theme D light/dark
4. **Performance Mode** — `[data-performance="low"]` reduces shadows, blur, animations
5. **Reduced Motion** — `@media (prefers-reduced-motion)` respected globally
6. **Persistence** — `localStorage.setItem('vaos-theme', 'obsidian')`
7. **Transition** — 300ms cross-fade on theme change (except reduced motion)

---

## P3 — PROCEED: Implementation Phases

### Phase 3.1: Design Token Build System (Week 1)
- [x] Create `packages/design-system/` token foundation, five themes, and motion tokens
- [x] Compile CSS and TypeScript declaration artifact; validate references and syntax
- [x] Load theme CSS and preference engine on all 25 HTML entry points
- [x] Persist theme and lightweight effects preference; test selector behavior
- [ ] Browser-qualify each page and theme, including login and executive light mode
- [ ] Preserve existing Babylon.js Factory Twin; evaluate any renderer changes individually against current qualification evidence

### Phase 3.2: Theme Engine & Selector (Week 1-2)
- [x] Create `apps/web/vaos-theme-engine.js` runtime and selector
- [x] Mount theme selector across the existing pages without replacing shell or login auth
- [x] Implement persistence + system preference for Executive light/dark
- [x] Add lightweight-effects toggle
- [ ] Browser-test all themes on all pages

### Phase 3.3: Cinematic Authentication Redesign (Week 2)
- [ ] Create 3 login variants (Obsidian, Galactic, Industrial)
- [ ] Implement immersive backgrounds per theme
- [ ] Add multi-layer parallax with CSS 3D + WebGL
- [ ] Premium glass login card (Theme E style)
- [ ] Animated VAOS brand identity (SVG + CSS)
- [ ] Smooth transition to workspace (page transition API or CSS)
- [ ] Progressive loading skeleton
- [ ] Reduced-motion + low-performance fallbacks

### Phase 3.4: Unified Workspace Shell (Week 2-3)
- [ ] Consolidate 40 CSS files into component library
- [ ] Create reusable layout components (Header, Sidebar, Main, Panels)
- [ ] Implement command palette (Ctrl+K) universally
- [ ] Unify navigation rail across all pages
- [ ] Standardize panel/card patterns
- [ ] Add consistent loading/error/empty states
- [ ] Ensure all 25 pages use shared shell

### Phase 3.5: Factory Digital Twin Enhancement (Week 3-4)
- [ ] Retain qualified Babylon.js factory renderer; profile before any renderer migration
- [ ] Add realistic materials only where asset/license and budget evidence permit
- [ ] Add HDR environment lighting
- [ ] Implement equipment selection + telemetry overlay
- [ ] Add simulation playback controls (time scrubber)
- [ ] Distinguish simulated/planned/forecast/actual visually
- [ ] Optional WebXR inspection mode
- [ ] Lazy-load 3D module (code splitting)
- [ ] Geometry instancing for repeated equipment
- [ ] LOD system for distant objects

### Phase 3.6: Business Intelligence Dashboards (Week 3-4)
- [ ] Redesign executive dashboards around 36-month VYNDI plan
- [ ] Implement verified calculations: OEE, throughput, yield, COGS, cash flow
- [ ] Apache ECharts for complex analytics (already evaluated)
- [ ] D3.js for custom visualizations
- [ ] Traceable data provenance on every chart
- [ ] Drill-down interactions
- [ ] Theme-aware chart color palettes

### Phase 3.7: JARVIS Cinematic Assistant (Week 4)
- [ ] Redesign JARVIS interface to match/exceed SPARK
- [ ] Three.js orb replacement for SVG hologram
- [ ] Integrate Workers AI / local TTS for cinematic voice
- [ ] Conversation history + semantic search
- [ ] Context-aware visual explanations
- [ ] Interactive presentation mode
- [ ] Voice-driven navigation
- [ ] Preserve authorization/governance

### Phase 3.8: Digital Workforce Visualization (Week 4)
- [ ] Interactive workforce command center
- [ ] Dependency graph visualization (D3.js force-directed)
- [ ] Knowledge flow visualization
- [ ] Contextual agent inspection panels
- [ ] Real-time status from control plane (no dummy data)
- [ ] Authorization status indicators

### Phase 3.9: Performance & Accessibility (Week 4-5)
- [ ] Adaptive rendering quality (high/medium/low)
- [ ] Lazy-loaded 3D modules with Suspense
- [ ] Web Workers for data processing
- [ ] GPU resource cleanup on unmount
- [ ] Dynamic resolution scaling
- [ ] WCAG 2.1 AA compliance audit
- [ ] Responsive breakpoints: 320, 768, 1024, 1440, 1920
- [ ] Touch targets ≥ 44px
- [ ] Focus management for SPA navigation

---

## P4 — PERFORM: Testing & Qualification

### Test Matrix

| Test Type | Tool | Target |
|-----------|------|--------|
| Unit Tests | Node.js native | >90% coverage on new modules |
| Integration Tests | Node.js native | All API contracts |
| E2E Tests | Playwright | Critical user flows (login, workspace, factory, JARVIS) |
| Visual Regression | Playwright + pixelmatch | All 25 pages × 5 themes × 3 viewports |
| Accessibility | axe-core + Playwright | WCAG 2.1 AA |
| Responsive | Playwright | 5 breakpoints × 5 themes |
| Browser Compat | Playwright | Chrome, Firefox, Safari, Edge |
| GPU Profiling | Chrome DevTools MCP | 60 FPS desktop, 30 FPS mobile |
| Memory Profiling | Chrome DevTools MCP | <200MB heap, no leaks |
| Business Data Validation | Custom | All calculations traceable |
| Auth/Security Regression | Existing tests | All 1409 tests pass |
| VAOS-VYNDI Bridge | Existing tests | No regression |
| JARVIS/Workforce | Existing tests | Interaction tests pass |

### Acceptance Criteria per Theme

| Theme | Login | Workspace | Factory | JARVIS | BI Dashboards | Workforce |
|-------|-------|-----------|---------|--------|---------------|-----------|
| Obsidian | HOLD | HOLD | HOLD | HOLD | HOLD | HOLD |
| Galactic | HOLD | HOLD | HOLD | HOLD | HOLD | HOLD |
| Industrial | HOLD | HOLD | HOLD | HOLD | HOLD | HOLD |
| Executive | HOLD | HOLD | HOLD | HOLD | HOLD | HOLD |
| Spatial Glass | HOLD | HOLD | HOLD | HOLD | HOLD | HOLD |

---

## P5 — PERSIST: Documentation & Deployment

### Deliverables

1. **Engineering Documentation**
   - Design token reference
   - Component library documentation
   - Theme customization guide
   - Performance tuning guide
   - 3D asset pipeline (Blender → GLB → Three.js)

2. **Git Artifacts**
   - Isolated branch: `vaos-next-gen-visual-redesign`
   - Conventional commits
   - PR with full description
   - CI passing (all workflows)

3. **Deployment**
   - Cloudflare Workers preview deployment
   - Production deployment after approval
   - Rollback procedure documented

4. **Qualification Report**
   - Before/after screenshots (all 25 pages × 5 themes)
   - Test results matrix
   - Performance measurements
   - Remaining defects/limitations
   - Expenditure confirmation ($0)

---

## Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Three.js + Babylon.js conflict | High | High | Keep the existing qualified per-view renderers; do not mount both in the same canvas or migrate without equivalence tests |
| Bundle size explosion | High | Medium | Code splitting, lazy loading, tree shaking |
| Theme CSS conflicts | Medium | High | Single compiled CSS, strict selector scoping |
| WebGPU unavailable | Medium | Low | WebGL fallback, graceful degradation |
| Hugging Face models too large | Medium | Medium | Quantized models, local inference only |
| Figma MCP unavailable | Low | Medium | Manual component creation, document specs |
| 16GB RAM constraint | High | High | Profile continuously, aggressive cleanup |

---

## Resource Allocation

| Agent | Responsibility |
|-------|----------------|
| **Hermes** | Master orchestration, architecture decisions, integration |
| **Codex** | Implementation: theme engine, components, 3D migration, dashboards |
| **Gemini CLI** | Visual reasoning, design review, accessibility audit |
| **OpenCode** | Independent implementation, code review, test writing |
| **Ollama** | Local inference for routine tasks, token generation |
| **Firecrawl** | Design research, benchmark extraction |
| **Chrome DevTools MCP** | Performance profiling, debugging |
| **Blender** | 3D asset creation/optimization |

---

## Timeline Summary

| Week | Focus | Deliverable |
|------|-------|-------------|
| 1 | P1 Audit + P2 Design Tokens | Token system, 5 themes compiled |
| 2 | Theme Engine + Cinematic Login | Runtime switching, 3 login variants |
| 3 | Workspace Shell + Factory Twin | Unified shell, Three.js factory |
| 4 | BI Dashboards + JARVIS + Workforce | Analytics, assistant, command center |
| 5 | Performance + Testing + Docs | Qualified release candidate |

---

## Next Immediate Actions

1. ✅ Create branch `vaos-next-gen-visual-redesign`
2. 🔄 **Create `packages/design-system/` with token architecture**
3. 🔄 **Build token-to-CSS compiler**
4. 🔄 **Generate unified `vaos-themes.css`**
5. 🔄 **Update all HTML entry points**
6. 🔄 **Implement theme engine runtime**

---

*This plan is a living document. Update as implementation progresses.*