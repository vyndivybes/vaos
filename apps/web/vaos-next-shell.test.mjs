import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const webDir = path.dirname(fileURLToPath(import.meta.url));

test('all 24 HTML entry points use the universal theme and shell; all 22 authenticated routes load global theme and header', async () => {
  const htmlFiles = (await readdir(webDir)).filter((f) => f.endsWith('.html')).sort();
  assert.equal(htmlFiles.length, 25);
  for (const file of htmlFiles) {
    const html = await readFile(path.join(webDir, file), 'utf8');
    assert.match(html, /vaos-universal-theme\.css/, `${file} missing vaos-universal-theme.css`);
    assert.match(html, /vaos-shell\.css/, `${file} missing vaos-shell.css`);
    if (file !== 'index.html' && file !== 'login.html') {
      assert.match(html, /vaos-global-theme\.css/, `${file} missing vaos-global-theme.css`);
      assert.match(html, /vaos-shell\.mjs/, `${file} missing vaos-shell.mjs`);
      assert.match(html, /data-vaos-header/, `${file} missing data-vaos-header`);
    }
  }
});

test('every route declared in vaos-shell.mjs resolves to an existing web asset (0 broken links)', async () => {
  const shell = await readFile(path.join(webDir, 'vaos-shell.mjs'), 'utf8');
  const hrefMatches = [...shell.matchAll(/'(\/[a-z0-9-]+(?:\.html)?(?:\?[^']*|#[^']*)?)'/gi)].map((m) => m[1]);
  assert.ok(hrefMatches.length >= 18, 'expected >= 18 routes in vaos-shell.mjs');
  for (const raw of hrefMatches) {
    const clean = raw.split(/[?#]/)[0];
    const target = clean === '/workspace' ? 'workspace.html' : clean.slice(1);
    assert.equal(existsSync(path.join(webDir, target)), true, `Broken shell route: ${raw} -> ${target}`);
  }
});

test('vaos-shell.mjs keeps zero network calls while exposing keyboard command palette and vaosNotify', async () => {
  const [shell, css] = await Promise.all([
    readFile(path.join(webDir, 'vaos-shell.mjs'), 'utf8'),
    readFile(path.join(webDir, 'vaos-universal-theme.css'), 'utf8'),
  ]);
  assert.doesNotMatch(shell, /fetch\(|XMLHttpRequest|\/api\//);
  assert.match(shell, /export function vaosNotify/);
  assert.match(shell, /ArrowDown/);
  assert.match(shell, /data-vaos-shell-superseded/);
  assert.match(css, /\.vaos-toast-region/);
  assert.match(css, /min-block-size:\s*44px/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /:focus-visible/);
});
