import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const webDir = path.dirname(fileURLToPath(import.meta.url));

test('Track 1 fixes workspace boot diagnostic target without wiping logo emblem and adds retry control', async () => {
  const [html, js] = await Promise.all([
    readFile(path.join(webDir, 'workspace.html'), 'utf8'),
    readFile(path.join(webDir, 'workspace.mjs'), 'utf8'),
  ]);
  assert.match(html, /id="workspace-loading-detail"/);
  assert.match(html, /id="workspace-loading-retry"/);
  assert.match(js, /#workspace-loading-detail/);
  assert.doesNotMatch(js, /loading\.querySelector\('span'\)\.textContent/);
});

test('Track 1 preserves all Factory Twin trust pill IDs inside #command-trust-popover and wires Inspector drawer', async () => {
  const [html, js, css] = await Promise.all([
    readFile(path.join(webDir, 'factory-command-v5.html'), 'utf8'),
    readFile(path.join(webDir, 'factory-command-v5.mjs'), 'utf8'),
    readFile(path.join(webDir, 'factory-command-v5.css'), 'utf8'),
  ]);
  assert.match(html, /id="command-trust-popover"/);
  for (const id of ['command-pill-vyndi', 'command-pill-thread', 'command-pill-companion', 'command-pill-telemetry']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /id="command-inspector-toggle"/);
  assert.match(html, /id="command-next-close"/);
  assert.match(js, /setInspectorOpen/);
  assert.match(css, /\.command-trust-popover/);
  assert.match(css, /#command-next-panel\.is-drawer-open/);
});

test('Track 1 enforces dark-mode prelaunch status surface, tabular-nums, and instant Ctrl+K directory open', async () => {
  const css = await readFile(path.join(webDir, 'vaos-universal-theme.css'), 'utf8');
  assert.match(css, /--vaos-ease-out:\s*cubic-bezier\(0\.23,\s*1,\s*0\.32,\s*1\)/);
  assert.match(css, /details\.vaos-workspace-menu\[open\]\s*>\s*\.vaos-workspace-directory/);
  assert.match(css, /body\[data-vaos-view="prelaunch-workspace"\]\s+#status/);
  assert.match(css, /font-variant-numeric:\s*tabular-nums/);
});
