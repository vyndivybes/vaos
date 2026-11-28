import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {registry} from './registry.mjs';
import {selectDesignSkills, designDraftGuidance} from './index.mjs';

test('all 19 published entries have unique IDs and complete pinned files', async () => {
  assert.equal(new Set(registry.skills.map(({id}) => id)).size, 19);
  assert.equal(registry.skills.length, 19);
  assert.match(registry.revision, /^[0-9a-f]{40}$/);
  const license = await readFile(new URL('./upstream/LICENSE', import.meta.url), 'utf8');
  assert.match(license, /^MIT License/);
  for (const {id, files} of registry.skills) {
    assert.ok(files['SKILL.md']);
    for (const [file, expected] of Object.entries(files)) {
      const content = await readFile(new URL('./upstream/skills/' + id + '/' + file, import.meta.url), 'utf8');
      assert.equal(createHash('sha256').update(content.replaceAll('\r\n','\n')).digest('hex'), expected, id + '/' + file);
    }
  }
});

test('specific routing prioritizes performance and UI stress checks', () => {
  assert.deepEqual(selectDesignSkills('Animation performance and UI stress test on mobile').map(s=>s.id), ['animation-performance','break-ui']);
});
test('motion-removal guidance excludes the animation creation skill', () => {
  assert.deepEqual(selectDesignSkills('Remove animations from the dashboard').map(s=>s.id), ['remove-animations']);
});
test('ordinary operations receive no design instructions', () => {
  assert.equal(designDraftGuidance('Report monthly factory throughput'), '');
  assert.equal(designDraftGuidance(null), '');
});
test('the design draft receives only bounded repository-owned advice', () => {
  const guidance = designDraftGuidance('Factory Digital Twin dashboard responsive layout -- SENSITIVE_REQUEST_TEXT');
  assert.match(guidance, /narrow viewports/);
  assert.match(guidance, /established UI patterns/);
  assert.ok(guidance.length < 400);
  assert.ok(!guidance.includes('SENSITIVE_REQUEST_TEXT'));
});
const cli = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL('./cli.mjs', import.meta.url)), ...args], {encoding:'utf8'});
test('CLI selects metadata and loads one explicitly requested reference', () => {
  const result = cli('select','review this animation');
  assert.equal(result.status,0);
  assert.equal(JSON.parse(result.stdout)[0].id,'review-animations');
  const reference = cli('load','review-animations','STANDARDS.md');
  assert.equal(reference.status,0);
  assert.ok(reference.stdout.length > 100);
});
test('CLI refuses paths outside a skill allowlist', () => {
  assert.equal(cli('load','review-animations','../../LICENSE').status,2);
  assert.equal(cli('load','../../','LICENSE').status,2);
});
