import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const yaml=fs.readFileSync('.github/workflows/windmill-infisical-credential-preflight.yml','utf8');

test('Windmill one-shot credential preflight is main-only and PR secrets stay unavailable',()=>{
  assert.match(yaml,/push:\s*\n\s*branches:\s*\[main\]/);
  assert.match(yaml,/paths:\s*\n\s*- '\.github\/workflows\/windmill-infisical-credential-preflight\.yml'/);
  assert.match(yaml,/github\.ref == 'refs\/heads\/main'/);
  assert.match(yaml,/github\.event_name == 'workflow_dispatch' \|\| github\.event_name == 'push'/);
  assert.match(yaml,/if: github\.event_name == 'pull_request'/);
});
test('Windmill preflight remains read-only and never dispatches jobs',()=>{
  assert.match(yaml,/Read-only production secret and qualification isolation probe/);
  assert.match(yaml,/node scripts\/qualification\/windmill-infisical-credential-preflight\.mjs/);
  assert.doesNotMatch(yaml,/windmill-synthetic-live\.mjs|jobs\/run\/p\//);
});
