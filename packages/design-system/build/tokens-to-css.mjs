#!/usr/bin/env node
/**
 * VAOS Design System — Token to CSS Compiler
 * Reads JSON design tokens and generates unified CSS custom properties
 * Supports multiple themes with [data-theme="x"] selectors
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TOKENS_DIR = path.resolve(__dirname, '../tokens');
const OUTPUT_DIR = path.resolve(__dirname, '../../../apps/web');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'vaos-themes.css');

function readJson(filepath) {
  return JSON.parse(fs.readFileSync(filepath, 'utf-8'));
}

function flattenTokens(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}-${key}` : key;
    if (value && typeof value === 'object' && 'value' in value) {
      result[newKey] = value.value;
    } else if (value && typeof value === 'object') {
      Object.assign(result, flattenTokens(value, newKey));
    }
  }
  return result;
}

function resolveReferences(tokens, allTokens, coreTokens) {
  const resolved = {};
  for (const [key, value] of Object.entries(tokens)) {
    resolved[key] = resolveReference(value, allTokens, coreTokens, new Set());
  }
  return resolved;
}

function resolveReference(value, tokens, coreTokens, seen) {
  if (typeof value !== 'string' || !/^\{[^{}]+\}$/.test(value)) return value;
  const refPath = value.slice(1, -1);
  if (seen.has(refPath)) throw new Error(`Circular token reference: ${refPath}`);
  seen.add(refPath);
  const lookup = (source) => refPath.split('.').reduce((node, part) => node?.[part], source);
  let current = lookup(tokens);
  if (current === undefined) current = lookup(coreTokens);
  if (current === undefined) throw new Error(`Unresolved token reference: ${refPath}`);
  return resolveReference(current?.value ?? current, tokens, coreTokens, seen);
}

function generateThemeCSS(themeName, tokens, coreTokens, semanticTokens, isDefault = false, variant = null) {
  const suffix = variant ? `-${variant}` : '';
  const selector = isDefault ? `:root:not([data-theme]), [data-theme="${themeName}"]` : `[data-theme="${themeName}${suffix}"]`;
  let css = `${selector} {\n`;
  if (variant === 'light') css += '  color-scheme: light;\n';
  const semanticColor = semanticTokens.color || {};
  const themeColor = variant ? tokens.color[variant] : tokens.color;
  const combined = { ...semanticColor, ...themeColor };
  const flat = flattenTokens(combined);
  const resolved = resolveReferences(flat, { ...semanticTokens, color: { ...coreTokens.color, ...combined } }, coreTokens);

  for (const [key, value] of Object.entries(resolved)) {
    css += `  --color-${key}: ${value};\n`;
  }

  const shadowTokens = variant ? tokens.shadow?.[variant] : tokens.shadow;
  const shadowFlat = flattenTokens(shadowTokens || semanticTokens.shadow || {});
  const shadowResolved = resolveReferences(shadowFlat, { ...semanticTokens, shadow: { ...semanticTokens.shadow, ...shadowTokens }, color: { ...coreTokens.color, ...combined } }, coreTokens);
  for (const [key, value] of Object.entries(shadowResolved)) {
    css += `  --shadow-${key}: ${value};\n`;
  }

  if (tokens.blur) {
    const blurFlat = flattenTokens(tokens.blur);
    for (const [key, value] of Object.entries(blurFlat)) {
      css += `  --blur-${key}: ${value};\n`;
    }
  }

  if (tokens.effects) {
    const effectsFlat = flattenTokens(tokens.effects);
    for (const [key, value] of Object.entries(effectsFlat)) {
      css += `  --effect-${key}: ${value};\n`;
    }
  }

  const bridge = {
    '--u-canvas': 'var(--color-canvas-DEFAULT)', '--u-surface': 'var(--color-surface-DEFAULT)',
    '--u-raised': 'var(--color-canvas-elevated)', '--u-border': 'var(--color-border-DEFAULT)',
    '--u-text': 'var(--color-text-primary)', '--u-muted': 'var(--color-text-secondary)',
    '--u-accent': 'var(--color-accent-DEFAULT)', '--u-on-accent': 'var(--color-accent-onAccent)',
    '--u-focus': 'var(--color-border-focus)'
  };
  for (const [name, value] of Object.entries(bridge)) css += `  ${name}: ${value};\n`;
  css += '}\n\n';
  return css;
}

function generateGlobalCSS(coreTokens, semanticTokens) {
  let css = '/* VAOS Design System — Generated CSS Custom Properties */\n';
  css += '/* Do not edit directly — modify tokens in packages/design-system/tokens/ */\n\n';

  css += '@font-face {\n';
  css += "  font-family: 'Manrope';\n";
  css += "  src: url('/assets/manrope-latin.woff2') format('woff2');\n";
  css += '  font-weight: 400 800;\n';
  css += '  font-display: swap;\n';
  css += '}\n\n';

  const coreFlat = flattenTokens(coreTokens);
  const semanticFlat = flattenTokens(semanticTokens);

  const allTokens = { ...coreFlat, ...semanticFlat };
  const resolved = resolveReferences(allTokens, { ...semanticTokens, color: { ...coreTokens.color, ...semanticTokens.color } }, coreTokens);

  css += ':root {\n';
  css += '  color-scheme: dark;\n';
  for (const [key, value] of Object.entries(resolved)) {
    if (key.startsWith('color-') || key.startsWith('spacing-') ||
        key.startsWith('typography-') || key.startsWith('borderRadius-') ||
        key.startsWith('borderWidth-') || key.startsWith('shadow-') ||
        key.startsWith('opacity-') || key.startsWith('zIndex-') ||
        key.startsWith('transition-') || key.startsWith('breakpoints-') ||
        key.startsWith('motion-')) {
      css += `  --${key}: ${value};\n`;
    }
  }
  css += '}\n\n';

  css += '@media screen {\n';
  css += '  html {\n';
  css += '    color-scheme: dark;\n';
  css += '    font-family: var(--typography-fontFamily-sans);\n';
  css += '    -webkit-font-smoothing: antialiased;\n';
  css += '    -moz-osx-font-smoothing: grayscale;\n';
  css += '  }\n';
  css += '  html body :is(h1,h2,h3) {\n';
  css += '    text-wrap: balance;\n';
  css += '    overflow-wrap: break-word;\n';
  css += '    letter-spacing: var(--typography-letterSpacing-tight);\n';
  css += '  }\n';
  css += '  html body :is(input,select,textarea) { max-inline-size: 100%; }\n';
  css += '  html body :is(table,td,th) { font-variant-numeric: tabular-nums; }\n';
  css += '  html body :is(a,button,input,select,textarea,summary):focus-visible {\n';
  css += '    outline: 2px solid var(--color-border-focus) !important;\n';
  css += '    outline-offset: 2px !important;\n';
  css += '  }\n';
  css += '}\n\n';

  css += '@media (prefers-reduced-motion: reduce) {\n';
  css += '  html { scroll-behavior: auto !important; }\n';
  css += '  *, *::before, *::after {\n';
  css += '    animation-duration: 0.01ms !important;\n';
  css += '    animation-iteration-count: 1 !important;\n';
  css += '    transition-duration: 0.01ms !important;\n';
  css += '    scroll-behavior: auto !important;\n';
  css += '  }\n';
  css += '}\n\n';

  css += '@media (max-width: 700px) {\n';
  css += '  :root {\n';
  css += '    --spacing-4: 12px;\n';
  css += '    --spacing-5: 16px;\n';
  css += '    --spacing-6: 24px;\n';
  css += '  }\n';
  css += '  html body :is(button,a,input,select,textarea,summary) { min-block-size: 44px; }\n';
  css += '}\n\n';

  return css;
}

function generateKeyframesCSS(motionTokens) {
  let css = '/* Keyframes */\n';
  if (motionTokens.keyframes) {
    for (const [name, frames] of Object.entries(motionTokens.keyframes)) {
      css += `@keyframes ${name} {\n`;
      for (const [frame, props] of Object.entries(frames)) {
        css += `  ${frame} {\n`;
        for (const [prop, value] of Object.entries(props)) {
          css += `    ${prop}: ${value};\n`;
        }
        css += `  }\n`;
      }
      css += `}\n\n`;
    }
  }
  return css;
}

function generateUtilityCSS() {
  return `/* Utility Classes */
.visually-hidden {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
}

.skip-link {
  position: absolute;
  top: -100%;
  left: 50%;
  transform: translateX(-50%);
  padding: var(--spacing-3) var(--spacing-4);
  background: var(--color-surface-DEFAULT);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border-DEFAULT);
  border-radius: var(--borderRadius-lg);
  z-index: var(--zIndex-toast);
  font-weight: var(--typography-fontWeight-medium);
}
.skip-link:focus {
  top: var(--spacing-4);
}

.glass {
  background: var(--color-surface-glass);
  border: 1px solid var(--color-surface-glassBorder);
  backdrop-filter: var(--color-surface-glassBlur);
  -webkit-backdrop-filter: var(--color-surface-glassBlur);
}

.glass-strong {
  background: var(--color-surface-glass);
  border: 1px solid var(--color-surface-glassBorder);
  backdrop-filter: var(--blur-glassStrong);
  -webkit-backdrop-filter: var(--blur-glassStrong);
}

.elevation-1 { box-shadow: var(--shadow-elevation-1); }
.elevation-2 { box-shadow: var(--shadow-elevation-2); }
.elevation-3 { box-shadow: var(--shadow-elevation-3); }
.elevation-4 { box-shadow: var(--shadow-elevation-4); }
.elevation-5 { box-shadow: var(--shadow-elevation-5); }

.text-primary { color: var(--color-text-primary); }
.text-secondary { color: var(--color-text-secondary); }
.text-tertiary { color: var(--color-text-tertiary); }
.text-accent { color: var(--color-text-accent); }
.text-muted { color: var(--color-text-tertiary); }

.bg-canvas { background-color: var(--color-canvas-DEFAULT); }
.bg-surface { background-color: var(--color-surface-DEFAULT); }
.bg-raised { background-color: var(--color-canvas-elevated); }

.border-default { border-color: var(--color-border-DEFAULT); }
.border-subtle { border-color: var(--color-border-subtle); }
.border-strong { border-color: var(--color-border-strong); }

.rounded-sm { border-radius: var(--borderRadius-sm); }
.rounded { border-radius: var(--borderRadius-DEFAULT); }
.rounded-md { border-radius: var(--borderRadius-md); }
.rounded-lg { border-radius: var(--borderRadius-lg); }
.rounded-xl { border-radius: var(--borderRadius-xl); }
.rounded-full { border-radius: var(--borderRadius-full); }

.transition-fast { transition: all var(--transition-duration-fast) var(--transition-easing-spring); }
.transition-normal { transition: all var(--transition-duration-normal) var(--transition-easing-spring); }
.transition-slow { transition: all var(--transition-duration-slow) var(--transition-easing-spring); }

.animate-fade-in { animation: fadeIn var(--motion-standard-duration) var(--motion-standard-easing) both; }
.animate-slide-up { animation: slideInFromBottom var(--motion-emphasized-duration) var(--motion-emphasized-easing) both; }
.animate-slide-down { animation: slideInFromTop var(--motion-emphasized-duration) var(--motion-emphasized-easing) both; }
.animate-scale-in { animation: scaleIn var(--motion-standard-duration) var(--motion-standard-easing) both; }
.animate-spin { animation: spin var(--motion-spinner-rotate-duration) var(--motion-spinner-rotate-easing) infinite; }
.animate-pulse { animation: pulse var(--motion-pulse-default-duration) var(--motion-pulse-default-easing) infinite; }
.animate-shimmer { animation: shimmer var(--motion-shimmer-default-duration) var(--motion-shimmer-default-easing) infinite; }

#vaos-visual-preferences {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px;
  padding: 4px 8px; border-radius: 12px;
  background: var(--color-surface-glass);
  border: 1px solid var(--color-border-DEFAULT);
  color: var(--color-text-primary);
  font: 500 12px/1.3 Manrope, system-ui, sans-serif;
  z-index: 30;
}
#vaos-visual-preferences select, #vaos-visual-preferences button {
  min-height: 36px; padding: 6px 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: 8px; background: var(--color-surface-DEFAULT);
  color: var(--color-text-primary); font: inherit; cursor: pointer;
}
#vaos-visual-preferences button:hover, #vaos-visual-preferences select:hover {
  border-color: var(--color-border-focus);
}
body > #vaos-visual-preferences { position: fixed; inset: auto 12px 12px auto; }
@media (max-width: 700px) {
  #vaos-visual-preferences { max-width: min(100%, 300px); }
  #vaos-visual-preferences select, #vaos-visual-preferences button { min-height: 44px; }
}
[data-performance="low"] *, [data-performance="low"] *::before,
[data-performance="low"] *::after { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }
@media (prefers-reduced-motion: reduce) {
  .animate-fade-in,
  .animate-slide-up,
  .animate-slide-down,
  .animate-scale-in,
  .animate-spin,
  .animate-pulse,
  .animate-shimmer {
    animation: none !important;
  }
}

/* VAOS 3.0 Obsidian-Emerald Spatial OS Architecture (All Canonical Pages) */
:root {
  --bg: #05080b;
  --bg-elevated: rgba(12, 22, 28, 0.86);
  --surface: rgba(12, 22, 28, 0.86);
  --surface-2: rgba(7, 13, 18, 0.92);
  --border: rgba(74, 222, 128, 0.24);
  --text: #ecfdf5;
  --muted: #94a3b8;
  --accent: #4ade80;
  --accent-2: #38bdf8;
  --warn: #f97316;
}

@keyframes v3DeckFloatIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) {
  background-color: #05080b !important;
  background-image:
    radial-gradient(ellipse 75% 45% at 50% -10%, rgba(34, 197, 94, 0.14), transparent 65%),
    radial-gradient(ellipse 55% 40% at 88% 95%, rgba(56, 189, 248, 0.08), transparent 60%),
    linear-gradient(rgba(74, 222, 128, 0.026) 1px, transparent 1px),
    linear-gradient(90deg, rgba(74, 222, 128, 0.026) 1px, transparent 1px) !important;
  background-size: 100% 100%, 100% 100%, 42px 42px, 42px 42px !important;
  color: #ecfdf5 !important;
  font-family: 'Plus Jakarta Sans', Manrope, system-ui, -apple-system, sans-serif !important;
}

body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) :is(h1, h2, h3, .header-brand strong, .brand strong) {
  font-family: 'Space Grotesk', Manrope, system-ui, sans-serif;
}

body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) :is(code, kbd, pre, .mono) {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
}

/* Official 3D Vāyú Shastr Emblem Badge in Shared Spatial Dock */
.v3-shell-logo-badge {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border-radius: 9px;
  overflow: hidden;
  border: 1px solid rgba(74, 222, 128, 0.28);
  background: rgba(10, 18, 22, 0.88);
}
.v3-shell-logo-badge img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

/* Spatial Rail Pills & Active Neon-Emerald Indicators (layout owned by vaos-universal-theme.css / vaos-shell.css) */
html body.vaos-shell [data-vaos-header] .vaos-primary-nav :is(a, summary),
html body[data-workbench-v2="factory"] .command-nav .vaos-primary-nav :is(a, summary) {
  border-radius: 11px !important;
  border: 1px solid rgba(74, 222, 128, 0.08) !important;
  background: rgba(9, 17, 22, 0.45) !important;
  color: #cbd5e1 !important;
  font-weight: 500;
}
html body.vaos-shell [data-vaos-header] .vaos-primary-nav :is(a:hover, summary:hover),
html body[data-workbench-v2="factory"] .command-nav .vaos-primary-nav :is(a:hover, summary:hover) {
  border-color: rgba(74, 222, 128, 0.34) !important;
  background: rgba(74, 222, 128, 0.10) !important;
  color: #ecfdf5 !important;
}
html body.vaos-shell [data-vaos-header] .vaos-primary-nav a[aria-current="page"],
html body.vaos-shell [data-vaos-header] .vaos-primary-nav a[data-active-domain="true"],
html body[data-workbench-v2="factory"] .command-nav .vaos-primary-nav a[aria-current="page"],
html body[data-workbench-v2="factory"] .command-nav .vaos-primary-nav a[data-active-domain="true"] {
  background: linear-gradient(95deg, rgba(74, 222, 128, 0.22), rgba(56, 189, 248, 0.08)) !important;
  border-color: rgba(74, 222, 128, 0.48) !important;
  color: #4ade80 !important;
  box-shadow: inset 3px 0 0 #4ade80, 0 0 18px rgba(74, 222, 128, 0.14) !important;
  font-weight: 600;
}

/* Floating Top Workbench Pill Bar & Breadcrumb */
body[data-workbench-v2="standard"] .workbench-v2-tools,
body .command-v2-toolbar {
  padding: 10px 14px !important;
  margin-bottom: 14px !important;
  border: 1px solid rgba(74, 222, 128, 0.22) !important;
  border-radius: 14px !important;
  background: linear-gradient(145deg, rgba(12, 23, 28, 0.86), rgba(7, 13, 18, 0.92)) !important;
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
.workbench-v2-breadcrumb,
.command-v2-eyebrow {
  color: #4ade80 !important;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  letter-spacing: 0.12em;
}
.workbench-v2-tools :is(button, select, a),
.command-v2-actions button,
.command-v2-knowledge-tabs button,
.command-v2-chart-tabs button {
  border-radius: 10px !important;
  border-color: rgba(74, 222, 128, 0.24) !important;
  background: rgba(8, 16, 20, 0.88) !important;
  color: #ecfdf5 !important;
}
.workbench-v2-tools :is(button:hover, a:hover),
.command-v2-actions button:hover,
.command-v2-knowledge-tabs button:hover {
  border-color: rgba(74, 222, 128, 0.50) !important;
  background: rgba(74, 222, 128, 0.14) !important;
  color: #4ade80 !important;
}
.command-v2-knowledge-tabs button[aria-pressed="true"],
.command-v2-chart-tabs button[aria-pressed="true"] {
  background: linear-gradient(135deg, rgba(74, 222, 128, 0.22), rgba(56, 189, 248, 0.10)) !important;
  border-color: #4ade80 !important;
  color: #4ade80 !important;
  box-shadow: 0 0 16px rgba(74, 222, 128, 0.16);
}

/* Universal Specialist Page Obsidian-Emerald Glass Panels, Cards & Tables */
body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) :is(
  [data-workbench-heading],
  .hero,
  .agent-command-hero,
  .agent-metric,
  .agent-roster-card,
  .founder-panel,
  .wa-panel,
  .wa-subpanel,
  .mission-lookup,
  .mission-report,
  .av-panel,
  .av-import,
  .av-evidence,
  .vc-command,
  .vc-stage,
  .sp-panel,
  .sp-stat,
  .sp-sheet-workspace,
  .sp-graph-stage,
  .sp-graph-inspector,
  .ft-card,
  .ft-view,
  .panel,
  .card,
  .source-rail,
  .graph-panel,
  .inspector,
  .summary-strip,
  .universe-panel,
  .skill-card,
  .tenant-card,
  .vi-card,
  .vi-panel,
  .mi-card,
  .mi-panel,
  .ee-card,
  .canary-panel,
  .drill-panel,
  .sandbox-panel
) {
  background: linear-gradient(155deg, rgba(13, 25, 30, 0.88), rgba(7, 13, 18, 0.94)) !important;
  border: 1px solid rgba(74, 222, 128, 0.22) !important;
  border-radius: 16px !important;
  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.07) !important;
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
}

@media (prefers-reduced-motion: no-preference) {
  body[data-workbench-v2="standard"] main > :is(section, article, details) {
    animation: v3DeckFloatIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }
}

/* Primary Action Buttons in Neon Emerald */
body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) :is(
  button[type="submit"],
  .primary,
  .primary-button,
  .va-button--primary,
  .vc-primary,
  .av-primary,
  .sp-primary,
  .primary-action,
  .universe-primary,
  .launch-cta,
  #load-graph,
  #vaos-voice-ask
) {
  background: linear-gradient(135deg, #4ade80, #22c55e) !important;
  border-color: #4ade80 !important;
  color: #04130a !important;
  font-weight: 700 !important;
  box-shadow: 0 0 18px rgba(74, 222, 128, 0.24) !important;
}
body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) :is(
  button[type="submit"],
  .primary,
  .primary-button,
  .va-button--primary,
  .vc-primary,
  .av-primary,
  .sp-primary,
  #load-graph,
  #vaos-voice-ask
):hover:not(:disabled) {
  background: linear-gradient(135deg, #86efac, #4ade80) !important;
}

/* Inputs, Selects & Search Fields Across Specialist Workspaces */
body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) :is(
  input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]),
  select,
  textarea
) {
  background-color: rgba(6, 12, 16, 0.90) !important;
  border-color: rgba(74, 222, 128, 0.24) !important;
  color: #ecfdf5 !important;
  border-radius: 10px;
}
body:not([data-vaos-view="login"]):not([data-vaos-view="index"]) :is(
  input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]),
  select,
  textarea
):focus-visible {
  border-color: #4ade80 !important;
  outline: 2px solid #4ade80 !important;
  outline-offset: 2px;
}

/* Compact Visual Preferences Pod in Spatial Rail */
#vaos-visual-preferences {
  background: rgba(7, 14, 18, 0.88) !important;
  border: 1px solid rgba(74, 222, 128, 0.22) !important;
  border-radius: 12px !important;
  padding: 6px 8px !important;
}

/* Align Spatial Glass theme specificity with VAOS 3.0 Obsidian-Emerald tokens */
html[data-theme="spatial-glass"],
html[data-theme="spatial-glass"] body {
  --bg: #05080b;
  --surface: rgba(12, 22, 28, 0.86);
  --surface-2: rgba(7, 13, 18, 0.92);
  --border: rgba(74, 222, 128, 0.24);
  --accent: #4ade80;
  --accent-2: #38bdf8;
  --primary: #4ade80;
  background-color: #05080b;
  background-image:
    radial-gradient(ellipse 75% 45% at 50% -10%, rgba(34, 197, 94, 0.14), transparent 65%),
    radial-gradient(ellipse 55% 40% at 88% 95%, rgba(56, 189, 248, 0.09), transparent 60%),
    linear-gradient(rgba(74, 222, 128, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(74, 222, 128, 0.03) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 44px 44px, 44px 44px;
}
`;
}

function main() {
  console.log('[VAOS Design System] Building CSS from tokens...');

  const coreTokens = readJson(path.join(TOKENS_DIR, 'core.json'));
  const semanticTokens = readJson(path.join(TOKENS_DIR, 'semantic.json'));
  const motionTokens = readJson(path.join(TOKENS_DIR, 'motion.json'));

  const themeFiles = fs.readdirSync(path.join(TOKENS_DIR, 'themes'))
    .filter(f => f.endsWith('.json'))
    .map(f => ({
      name: f.replace('.json', ''),
      tokens: readJson(path.join(TOKENS_DIR, 'themes', f))
    }));

  let css = generateGlobalCSS(coreTokens, semanticTokens);

  for (const theme of themeFiles) {
    const isDefault = theme.name === 'obsidian';
    if (theme.tokens.mode === 'both') {
      css += generateThemeCSS(theme.name, theme.tokens, coreTokens, semanticTokens, false, 'light');
      css += generateThemeCSS(theme.name, theme.tokens, coreTokens, semanticTokens, false, 'dark');
      css += `[data-theme="${theme.name}"] { color-scheme: light; }\n\n`;
    } else {
      css += generateThemeCSS(theme.name, theme.tokens, coreTokens, semanticTokens, isDefault);
    }
  }
  css += '[data-performance="low"] { --u-motion-fast: 0ms; --u-motion-standard: 0ms; --blur-glass: none; --blur-glassStrong: none; }\n';
  css += '[data-performance="low"] .glass, [data-performance="low"] .glass-strong { -webkit-backdrop-filter: none; backdrop-filter: none; }\n';
  css += 'html[data-theme="executive-light"] body { color-scheme: light !important; }\n\n';

  css += generateKeyframesCSS(motionTokens);
  css += generateUtilityCSS();

  fs.writeFileSync(OUTPUT_FILE, css);
  console.log(`[VAOS Design System] Generated ${OUTPUT_FILE}`);
  console.log(`[VAOS Design System] Themes: ${themeFiles.map(t => t.name).join(', ')}`);

  const tsOutput = generateTypeScriptDefinitions(coreTokens, semanticTokens, themeFiles.map(t => t.name));
  const tsFile = path.join(OUTPUT_DIR, 'vaos-themes.d.ts');
  fs.writeFileSync(tsFile, tsOutput);
  console.log(`[VAOS Design System] Generated ${tsFile}`);
}

function generateTypeScriptDefinitions(coreTokens, semanticTokens, themeNames) {
  let ts = '// VAOS Design System — TypeScript Definitions\n';
  ts += '// Auto-generated from design tokens. Do not edit directly.\n\n';
  ts += 'declare namespace VAOSDesignTokens {\n';
  ts += '  interface ColorScale {\n';
  ts += '    50: string; 100: string; 200: string; 300: string; 400: string;\n';
  ts += '    500: string; 600: string; 700: string; 800: string; 900: string; 950: string;\n';
  ts += '  }\n\n';
  ts += '  interface PrimitiveTokens {\n';
  ts += '    color: { neutral: ColorScale; cyan: ColorScale; blue: ColorScale; indigo: ColorScale;\n';
  ts += '      purple: ColorScale; amber: ColorScale; emerald: ColorScale; red: ColorScale;\n';
  ts += '      rose: ColorScale; slate: ColorScale; zinc: ColorScale; };\n';
  ts += '    spacing: Record<string, string>;\n';
  ts += '    typography: { fontFamily: Record<string, string>; fontWeight: Record<string, string>;\n';
  ts += '      fontSize: Record<string, { value: string; lineHeight: string; letterSpacing: string }>;\n';
  ts += '      lineHeight: Record<string, string>; letterSpacing: Record<string, string>; };\n';
  ts += '    borderRadius: Record<string, string>;\n';
  ts += '    borderWidth: Record<string, string>;\n';
  ts += '    shadow: Record<string, string>;\n';
  ts += '    opacity: Record<string, string>;\n';
  ts += '    zIndex: Record<string, string | number>;\n';
  ts += '    transition: { duration: Record<string, string>; easing: Record<string, string>; };\n';
  ts += '    breakpoints: Record<string, { value: string; description: string }>;\n';
  ts += '    motion: Record<string, any>;\n';
  ts += '  }\n\n';
  ts += '  interface SemanticTokens {\n';
  ts += '    color: { canvas: Record<string, string>; surface: Record<string, string>;\n';
  ts += '      border: Record<string, string>; text: Record<string, string>;\n';
  ts += '      accent: Record<string, string>; status: Record<string, any>;\n';
  ts += '      interactive: Record<string, any>; overlay: Record<string, string>;\n';
  ts += '      dataViz: { categorical: string[]; sequential: string[]; diverging: string[] }; };\n';
  ts += '    shadow: { elevation: Record<string, string>; glass: Record<string, string>;\n';
  ts += '      glow: Record<string, string>; };\n';
  ts += '    blur: Record<string, string>;\n';
  ts += '  }\n\n';
  ts += `  type ThemeName = ${themeNames.map(t => `'${t}'`).join(' | ')};\n\n`;
  ts += '  interface ThemeTokens extends SemanticTokens {\n';
  ts += '    name: ThemeName;\n';
  ts += '    displayName: string;\n';
  ts += '    description: string;\n';
  ts += '    mode: "dark" | "light" | "both";\n';
  ts += '    effects?: Record<string, string>;\n';
  ts += '  }\n';
  ts += '}\n\n';
  ts += 'declare module "vaos/design-tokens" {\n';
  ts += '  export const primitiveTokens: VAOSDesignTokens.PrimitiveTokens;\n';
  ts += '  export const semanticTokens: VAOSDesignTokens.SemanticTokens;\n';
  ts += '  export const themes: Record<VAOSDesignTokens.ThemeName, VAOSDesignTokens.ThemeTokens>;\n';
  ts += '  export function getTheme(name: VAOSDesignTokens.ThemeName): VAOSDesignTokens.ThemeTokens;\n';
  ts += '  export function getCSSVariables(themeName: VAOSDesignTokens.ThemeName): Record<string, string>;\n';
  ts += '}\n';
  return ts;
}

main();