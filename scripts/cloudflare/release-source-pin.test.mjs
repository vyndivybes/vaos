import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const workflow=read('../../.github/workflows/jarvis-controlled-release.yml');
const smoke=read('../../.github/workflows/cloudflare-smoke.yml');
const manifest=JSON.parse(read('../../package.json'));
const lock=JSON.parse(read('../../package-lock.json'));

test('controlled Cloudflare release resolves the exact locally installed locked Wrangler',()=>{
  const declared=manifest.devDependencies?.wrangler;
  assert.match(declared,/^\d+\.\d+\.\d+$/,'Wrangler version must be pinned, not a range');
  assert.equal(lock.packages?.['']?.devDependencies?.wrangler,declared);
  assert.equal(lock.packages?.['node_modules/wrangler']?.version,declared);
  assert.match(workflow,/run: npx --no-install wrangler deploy --config wrangler\.jsonc/);
  assert.match(workflow,/--tag "\$EXPECTED_SHA" --message "VAOS release \$EXPECTED_SHA"/);
  assert.doesNotMatch(workflow,/npx\s+(?:--yes\s+)?wrangler@/,'Avoid a second, unreviewed Wrangler download');
});

test('release preserves SHA fence, protected environment, and regression admission',()=>{
  assert.match(workflow,/environment: production-deploy/);
  assert.match(workflow,/Recheck main before deployment/);
  assert.match(workflow,/Require exact reviewed main and existing credential/);
  assert.match(workflow,/node --test scripts\/cloudflare\/release-source-pin\.test\.mjs/);
  assert.match(workflow,/name: Full regression before release\n\s+run: npm test/);
});

test('PR Cloudflare smoke uses same locked Wrangler and detects release workflow edits',()=>{
  assert.match(smoke,/npx --no-install wrangler deploy --dry-run --config wrangler\.jsonc/);
  assert.doesNotMatch(smoke,/npx\s+(?:--yes\s+)?wrangler@/);
  assert.match(smoke,/scripts\/cloudflare\/release-source-pin\.test\.mjs/);
  assert.match(smoke,/\.github\/workflows\/jarvis-controlled-release\.yml/);
  assert.match(smoke,/name: Verify Cloudflare release uses the tested Wrangler lockfile/);
});

test('core release paths use the current Node 24-capable setup action',()=>{
  const webSmoke=read('../../.github/workflows/web-smoke.yml');
  for(const [name,source,expected] of [
    ['controlled release',workflow,2],
    ['Cloudflare PR smoke',smoke,1],
    ['web smoke',webSmoke,1],
  ]){
    assert.equal((source.match(/uses: actions\/setup-node@v7\b/g)||[]).length,expected,name+' action count');
    assert.doesNotMatch(source,/uses: actions\/setup-node@v4\b/,name+' retains deprecated action');
    assert.match(source,/runs-on: ubuntu-latest/,name+' requires supported GitHub-hosted runner');
  }
});

test('G8 operational watch changes enter the protected exact-SHA release pipeline',()=>{
  for(const path of ['platform/execution/jarvis-operational-watch.mjs','apps/web/api/jarvis-operational-watch.mjs','apps/web/api/jarvis-operational-watch.test.mjs']){
    assert.ok(workflow.split('\n').some(line=>line.trim()==="- '"+path+"'"),path+' must trigger controlled release');
  }
});


test('live VYNDI bridge contract changes enter the protected exact-SHA release pipeline',()=>{
  for(const path of ["platform/execution/vyndi-read-bridge-client.mjs","platform/execution/vyndi-source-receipt.mjs","packages/contracts/vyndi-write-bridge.mjs"]){
    assert.ok(workflow.split('\n').some(line=>line.trim()==="- '"+path+"'"),path+' must trigger controlled release');
  }
});
