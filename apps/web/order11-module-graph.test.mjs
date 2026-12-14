/**
 * Order 11 P1 — browser module-graph integrity regression.
 *
 * Locks in the authenticated application module graph for the routes that
 * failed during reconciliation:
 *  - every declared module starter and every static/dynamic relative import
 *    resolves to a real file inside the static asset root;
 *  - no browser-reachable module imports a Node builtin (`node:`);
 *  - every `lib/` dependency is explicitly allowed through `.assetsignore`;
 *  - Factory Command V5 has exactly one canonical spatial renderer (Babylon);
 *    the legacy Three.js scene module is not reachable from the V5 document.
 *
 * This is a static guard only; actual browser initialization is exercised by
 * factory-twin/scripts/order11-browser-e2e.mjs against a running Worker.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFile(resolve(root, p), 'utf8');
const exists = async (p) => {
  try { await stat(resolve(root, p)); return true; } catch { return false; }
};
const parseStarters = (html) =>
  [...html.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/g)]
    .map((m) => m[1].split('?')[0].replace(/^\//, ''));
const parseRelativeImports = (src) => {
  const out = [];
  const staticRe = /\b(?:import|export)\s+(?:[\s\S]*?\s+from\s*)?['"](\.[^'"]+)['"]/g;
  const dynamicRe = /\bimport\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g;
  for (const re of [staticRe, dynamicRe]) {
    for (const m of src.matchAll(re)) out.push(m[1].split('?')[0]);
  }
  return out;
};
const toRootPath = (fromFile, spec) =>
  relative(root, resolve(root, dirname(fromFile), spec)).split(sep).join('/');

async function walk(starters) {
  const visited = new Set();
  const nodeImports = [];
  async function visit(p) {
    if (visited.has(p)) return;
    assert.ok(!p.startsWith('..'), `Browser import escapes the static asset root: ${p}`);
    assert.ok(await exists(p), `Browser module missing: ${p}`);
    visited.add(p);
    const src = await read(p);
    for (const m of src.matchAll(/\bfrom\s+['"](node:[^'"]+)['"]/g)) nodeImports.push(`${p} -> ${m[1]}`);
    for (const m of src.matchAll(/\bimport\s*\(\s*['"](node:[^'"]+)['"]\s*\)/g)) nodeImports.push(`${p} -> ${m[1]}`);
    for (const spec of parseRelativeImports(src)) await visit(toRootPath(p, spec));
  }
  for (const s of starters) await visit(s);
  return { visited, nodeImports };
}

const allowedLib = async () => {
  const ignore = await read('.assetsignore');
  return new Set(
    ignore.split(/\r?\n/).map((x) => x.trim()).filter((x) => x.startsWith('!lib/')).map((x) => x.slice(1)),
  );
};

test('Order11 P1: Worker, Workspace, Factory Command V5 document module graphs fully resolve', async () => {
  const documents = ['workspace.html', 'factory-command-v5.html', 'factory-twin.html', 'product-twin.html'];
  for (const doc of documents) {
    const html = await read(doc);
    const starters = parseStarters(html);
    assert.ok(starters.length > 0, `${doc} must declare at least one module starter`);
    const { visited, nodeImports } = await walk(starters);
    assert.deepEqual(nodeImports, [], `${doc} must not import Node builtins on the browser path`);
    assert.ok(visited.size >= starters.length);
  }
});

test('Order11 P1: published lib/ dependencies are covered by .assetsignore allowlist', async () => {
  const allowed = await allowedLib();
  const html = await read('workspace.html');
  const { visited } = await walk(parseStarters(html));
  const libs = [...visited].filter((p) => p.startsWith('lib/'));
  assert.ok(libs.length > 0);
  for (const lib of libs) {
    assert.ok(allowed.has(lib), `Missing .assetsignore allowlist entry for browser dependency: ${lib}`);
  }
});

test('Order11 P1: Factory Command V5 published lib/ dependencies are covered by .assetsignore', async () => {
  const allowed = await allowedLib();
  const html = await read('factory-command-v5.html');
  const { visited } = await walk(parseStarters(html));
  const libs = [...visited].filter((p) => p.startsWith('lib/'));
  assert.ok(libs.includes('lib/factory-twin-ops-view.mjs'));
  const missing = libs.filter((lib) => !allowed.has(lib));
  assert.deepEqual(missing, [], `Factory Command V5 dependencies missing from .assetsignore: ${missing.join(', ')}`);
});

test('Order11 P1: Factory Command V5 uses exactly one canonical spatial renderer (Babylon)', async () => {
  const html = await read('factory-command-v5.html');
  const { visited } = await walk(parseStarters(html));
  assert.ok(visited.has('factory-command-v5-babylon.mjs'), 'V5 must reach the Babylon renderer');
  assert.ok(!visited.has('factory-command-v5-scene.mjs'), 'Legacy Three.js scene must not initialize in V5');
  // The dynamic import is the only mount point; assert it is not duplicated.
  const client = await read('factory-command-v5.mjs');
  const mounts = [...client.matchAll(/mountCommandScene\s*\(/g)].length;
  assert.equal(mounts, 1, 'V5 must mount one renderer instance');
  assert.match(client, /import\('\.\/factory-command-v5-babylon\.mjs'\)/);
});

test('Order11 P1: V5 dynamic imports resolve (renderer, trim asset, scenario engines)', async () => {
  const src = await read('factory-command-v5.mjs');
  const dynamic = [...src.matchAll(/import\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g)].map((m) => m[1]);
  assert.ok(dynamic.length > 0);
  for (const spec of dynamic) {
    assert.ok(await exists(toRootPath('factory-command-v5.mjs', spec)), `Dynamic import missing: ${spec}`);
  }
});
