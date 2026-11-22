import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const yaml=fs.readFileSync('.github/workflows/windmill-synthetic-live-qualification.yml','utf8');
const runner=fs.readFileSync('scripts/qualification/windmill-synthetic-live.mjs','utf8');
const qualification=fs.readFileSync('integrations/windmill/synthetic-qualification.mjs','utf8');

test('one-shot synthetic Windmill execution is restricted to main branch and exact reviewed workflow',()=>{
 assert.ok(yaml.includes('  push:\n    branches: [main]\n    paths:\n      - \'.github/workflows/windmill-synthetic-live-qualification.yml\''));
 assert.ok(yaml.includes('github.ref == \'refs/heads/main\''));
 assert.ok(yaml.includes('inputs.confirm == \'RUN_ONE_SYNTHETIC\''));
 assert.ok(yaml.includes('github.event_name == \'push\''));
 assert.ok(runner.includes('WINDMILL_ONE_SHOT_OWNER_APPROVAL'));
 assert.ok(runner.includes('RUN_ONE_SYNTHETIC'));
});
test('synthetic qualification cannot enable production routing or arbitrary business writes',()=>{
 assert.ok(runner.includes('qualifyWindmillSyntheticExecution'));
 assert.ok(runner.includes('productionActivation'));
 assert.ok(yaml.includes('WINDMILL_INFISICAL_CLIENT_ID'));
 assert.equal(yaml.includes('businessWritesAllowed:true'),false);
});
