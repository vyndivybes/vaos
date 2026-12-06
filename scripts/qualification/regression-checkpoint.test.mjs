import assert from 'node:assert/strict';
import {spawnSync, execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';

// Isolate lock contention from the real checkout and all real test stages.
test('an existing legacy/orphan lock gives safe recovery instructions without removing it', () => {
  const root = mkdtempSync(join(process.env.TMPDIR || process.env.TEMP, 'vaos-checkpoint-'));
  try {
    const git = (...args) => execFileSync('git', args, {cwd: root, stdio: 'pipe'});
    git('init', '-q');
    mkdirSync(join(root, 'scripts', 'qualification'), {recursive: true});
    const runner = join(root, 'scripts', 'qualification', 'regression-checkpoint.mjs');
    copyFileSync(new URL('./regression-checkpoint.mjs', import.meta.url), runner);
    writeFileSync(join(root, 'package.json'), JSON.stringify({scripts: {test: 'node --test never-run.test.mjs'}}));
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'fixture', '--allow-empty');
    mkdirSync(join(root, '.git', 'vaos-regression'));
    const lock = join(root, '.git', 'vaos-regression', 'runner.lock');
    writeFileSync(lock, '');
    const result = spawnSync(process.execPath, [runner], {cwd: root, encoding: 'utf8', timeout: 15000});
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /only after confirming no checkpoint runner or stage processes are still active/i);
    assert.equal(readFileSync(lock, 'utf8'), '');
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
});
