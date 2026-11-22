import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const yaml=fs.readFileSync('.github/workflows/windmill-infisical-credential-preflight.yml','utf8');

test('one-shot Windmill credential preflight executes only from main; PR never gets credentials',()=>{
  assert.ok(yaml.includes("  push:\n    branches: [main]"));
  assert.ok(yaml.includes("      - '.github/workflows/windmill-infisical-credential-preflight.yml'"));
  assert.ok(yaml.includes("if: (github.event_name == 'workflow_dispatch' || github.event_name == 'push') && github.ref == 'refs/heads/main'"));
  assert.ok(yaml.includes("needs: contract-tests"));
});
test('preflight does not dispatch Windmill jobs or grant routing',()=>{
  assert.ok(yaml.includes('Read-only production secret and qualification isolation probe'));
  assert.ok(yaml.includes('node scripts/qualification/windmill-infisical-credential-preflight.mjs'));
  assert.equal(yaml.includes('windmill-synthetic-live.mjs'),false);
  assert.equal(yaml.includes('jobs/run/p/'),false);
});
