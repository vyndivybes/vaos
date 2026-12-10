import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';

const web = new URL('./', import.meta.url);
const css = readFileSync(new URL('./vaos-themes.css', import.meta.url), 'utf8');
const engine = readFileSync(new URL('./vaos-theme-engine.js', import.meta.url), 'utf8');

test('all HTML entry points load compiled themes and the preference engine once', () => {
  for (const file of readdirSync(web).filter(name => name.endsWith('.html'))) {
    const html = readFileSync(new URL(file, web), 'utf8');
    if(file==='vaos-v8.html'){
      // Exact isolated preview is the only permitted alternative theme asset.
      assert.equal(createHash('sha256').update(html).digest('hex'),'efdc20ae2f6f23a120bc10d235492901676063f45b8731e3ec9afe68c151b54c');
      continue;
    }
    assert.equal(html.split('href="/vaos-themes.css"').length - 1, 1, file);
    assert.equal(html.split('src="/vaos-theme-engine.js"').length - 1, 1, file);
  }
});

test('compiled CSS has complete themes without unresolved references', () => {
  assert.doesNotMatch(css, /UNRESOLVED|undefined|\{color\./);
  for (const name of ['obsidian', 'galactic', 'industrial', 'spatial-glass', 'executive-light', 'executive-dark']) {
    assert.match(css, new RegExp(`\\[data-theme="${name}"\\]`));
  }
  assert.match(css, /\[data-theme="galactic"\][\s\S]*?--color-canvas-DEFAULT: #030612/);
  assert.match(css, /\[data-theme="executive-light"\][\s\S]*?--color-text-primary: #0f172a/);
  assert.match(css, /\[data-theme="executive-dark"\][\s\S]*?--color-text-primary: #e5edf5/);
});

function browser(initial = {}, dark = false) {
  const prefs = new Map(Object.entries(initial));
  const attributes = {};
  let mounted;
  let changes = {};
  const elements = [];
  const document = {
    readyState: 'loading', documentElement: { dataset: attributes, style: {} },
    addEventListener(name, fn) { if (name === 'DOMContentLoaded') mounted = fn; },
    querySelector() { return { append(el) { elements.push(el); } }; },
    querySelectorAll(selector) { return elements.flatMap(host => host.children || []).filter(el =>
      selector === '[data-vaos-theme-select]' ? Object.hasOwn(el.dataset, 'vaosThemeSelect') : Object.hasOwn(el.dataset, 'vaosPerformanceToggle')); },
    getElementById() { return elements.find(el => el.id === 'vaos-visual-preferences'); },
    createElement(tag) { return {
      tag, dataset: {}, children: [], append(...nodes) { this.children.push(...nodes); },
      add(option) { this.children.push(option); },
      addEventListener(name, fn) { (this.listeners ||= {})[name] = fn; },
      setAttribute(name, value) { (this.attrs ||= {})[name] = value; }
    }; }
  };
  const context = { document, localStorage: {
    getItem(key) { return prefs.get(key) ?? null; },
    setItem(key, value) { prefs.set(key, value); }
  }, window: { matchMedia(query) { return {
    matches: query.includes('color-scheme') ? dark : false,
    addEventListener(_, fn) { changes[query] = fn; }
  }; } }, Option: class { constructor(text, value) { this.text = text; this.value = value; } } };
  vm.runInNewContext(engine, context);
  mounted();
  return { attributes, document, prefs, elements, changes };
}

test('theme selector persists choice and performance mode without changing application state', () => {
  const app = browser();
  assert.equal(app.attributes.theme, 'obsidian');
  const [label, selector, button] = app.elements[0].children;
  assert.equal(label.textContent, 'Theme');
  assert.equal(selector.children.length, 5);
  selector.value = 'galactic';
  selector.listeners.change();
  assert.equal(app.attributes.theme, 'galactic');
  assert.equal(app.prefs.get('vaos-theme'), 'galactic');
  button.listeners.click();
  assert.equal(app.attributes.performance, 'low');
  assert.equal(button.attrs['aria-pressed'], 'true');
  assert.equal(app.prefs.get('vaos-performance'), 'low');
});

test('executive resolves system light/dark and rejects unknown stored themes', () => {
  const light = browser({ 'vaos-theme': 'executive' });
  const dark = browser({ 'vaos-theme': 'executive' }, true);
  assert.equal(light.attributes.theme, 'executive-light');
  assert.equal(dark.attributes.theme, 'executive-dark');
  const invalid = browser({ 'vaos-theme': '<script>' });
  assert.equal(invalid.attributes.theme, 'obsidian');
});
