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
  assert.doesNotMatch(workflow,/\bwrangler\s+(?:deploy|versions\s+(?:upload|deploy)|triggers\s+deploy)\b/,'CI must not replace or promote the signed staged version');
  assert.doesNotMatch(workflow,/\$\{\{\s*secrets\.|CLOUDFLARE_API_TOKEN|environment:\s*production-deploy/,'verification job must never receive deployment credentials');
  assert.doesNotMatch(workflow,/^  deploy:/m);
  assert.doesNotMatch(workflow,/npx\s+(?:--yes\s+)?wrangler@/,'Avoid a second, unreviewed Wrangler download');
});

test('release preserves exact SHA and regression admission without production effects',()=>{
  assert.match(workflow,/Require exact reviewed main/);
  assert.match(workflow,/test "\$\(git rev-parse HEAD\)" = "\$EXPECTED_SHA"/);
  assert.match(workflow,/persist-credentials: false/);
  assert.match(workflow,/node --test scripts\/cloudflare\/release-source-pin\.test\.mjs/);
  const regressionStep=/name: Full regression before release\r?\n\s+run: npm test/;
  const lf=workflow.replace(/\r\n/g,'\n');
  const crlf=lf.replace(/\n/g,'\r\n');
  for(const source of [lf,crlf]){
    assert.match(source,regressionStep);
    assert.doesNotMatch(source.replace('run: npm test','run: echo skipped'),regressionStep);
  }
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
    ['controlled release',workflow,1],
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

test('P4 uses one existing feature bundle for three public authority pins, with no additional variable bindings',()=>{
  const config=JSON.parse(read('../../wrangler.jsonc'));
  const raw=config.vars.VAOS_FEATURE_FLAGS;
  assert.equal(typeof raw,'string');
  assert.ok(raw.length<=4096);
  const flags=JSON.parse(raw);
  const names=['VAOS_AI_CLOUDFLARE_ACCOUNT_REF','VAOS_AI_COST_AUTHORITY_PUBLIC_JWK','VAOS_AI_GEMINI_PROJECT_REF'];
  for(const name of names) {
    assert.equal(Object.hasOwn(config.vars,name),false,name+' must not consume a separate Worker variable slot');
    assert.equal(typeof flags[name],'string');
  }
  assert.match(flags.VAOS_AI_CLOUDFLARE_ACCOUNT_REF,/^[a-f0-9]{32}$/);
  assert.match(flags.VAOS_AI_GEMINI_PROJECT_REF,/^[a-z0-9-]+$/);
  const jwk=JSON.parse(flags.VAOS_AI_COST_AUTHORITY_PUBLIC_JWK);
  assert.equal(jwk.kty,'EC');
  assert.equal(jwk.crv,'P-256');
  assert.equal(Object.hasOwn(jwk,'d'),false);
  assert.match(jwk.x,/^[A-Za-z0-9_-]{43}$/);
  assert.match(jwk.y,/^[A-Za-z0-9_-]{43}$/);
  assert.equal(config.keep_vars,true);
  assert.equal(config.version_metadata.binding,'VAOS_AI_VERSION_METADATA');
});

test('live VYNDI bridge contract changes enter the protected exact-SHA release pipeline',()=>{
  for(const path of ["platform/execution/vyndi-read-bridge-client.mjs","platform/execution/vyndi-source-receipt.mjs","packages/contracts/vyndi-write-bridge.mjs"]){
    assert.ok(workflow.split('\n').some(line=>line.trim()==="- '"+path+"'"),path+' must trigger controlled release');
  }
});

// Regression for the observed 2 Dec legacy Slack push workflow creating an
// untagged production Worker after the immutable release was restored.
test('legacy Slack release checks cannot rotate the production Worker version or see deploy credentials',()=>{
 const legacy=read('../../.github/workflows/vaos-slack-controlled-deploy.yml');
 assert.doesNotMatch(legacy,/\bwrangler\s+(?:deploy|versions\s+(?:upload|deploy)|triggers\s+deploy)\b/);
 assert.doesNotMatch(legacy,/\$\{\{\s*secrets\.|CLOUDFLARE_API_TOKEN|^  deploy:/m);
 assert.match(legacy,/persist-credentials: false/);
 assert.match(legacy,/node --test scripts\/cloudflare\/release-source-pin\.test\.mjs/);
 assert.match(legacy,/apps\/web\/api\/missions\.test\.mjs/);
});
