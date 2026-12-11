import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import cloudflareWorker, { createCloudflareApp } from './cloudflare-worker.mjs';

function assetFetcher(request) {
  const path = new URL(request.url).pathname;
  if (path === '/skills' || path === '/skills.html' || path === '/login' || path === '/workspace' || path === '/mission-status.html') {
    return new Response(`asset:${path}`, {
      status: 200,
      headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=3600' },
    });
  }
  if (path === '/workspace.mjs' || path === '/command-router.mjs') {
    return new Response(`asset:${path}`, {
      status: 200,
      headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'public, max-age=3600' },
    });
  }
  return new Response('not found', { status: 404 });
}

test('Cloudflare app redirects root and retired legacy routes to login', async () => {
  const app = createCloudflareApp({ apiHandlers: {}, assetFetcher });

  for (const path of ['/', '/house', '/house/old', '/range', '/range/old']) {
    const response = await app.fetch(new Request(`https://vaos.example${path}`));
    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get('location')).pathname, '/login');
  }
});

test('Cloudflare app dispatches API requests through the compatibility adapter', async () => {
  const app = createCloudflareApp({
    apiHandlers: {
      '/api/ping': (req, res) => res.status(200).json({ ok: true, method: req.method }),
    },
    assetFetcher,
  });

  const response = await app.fetch(new Request('https://vaos.example/api/ping'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, method: 'GET' });
});

test('Cloudflare app returns structured 404 for unknown API routes', async () => {
  const app = createCloudflareApp({ apiHandlers: {}, assetFetcher });
  const response = await app.fetch(new Request('https://vaos.example/api/missing'));

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'NOT_FOUND',
      message: 'API route not found',
    },
  });
});

test('Cloudflare app serves known assets and fails closed to login for unknown routes', async () => {
  const app = createCloudflareApp({ apiHandlers: {}, assetFetcher });

  const workspace = await app.fetch(new Request('https://vaos.example/workspace'));
  assert.equal(workspace.status, 200);
  assert.equal(await workspace.text(), 'asset:/workspace');

  const unknown = await app.fetch(new Request('https://vaos.example/not-a-route'));
  assert.equal(unknown.status, 307);
  assert.equal(new URL(unknown.headers.get('location')).pathname, '/login');
});


test('Cloudflare app forwards explicit runtime bindings to API handlers', async () => {
  const runtimeEnv = {
    SUPABASE_URL: 'https://project.supabase.co',
    VAOS_DB_RPC_SECRET: 'server-secret',
  };
  const app = createCloudflareApp({
    apiHandlers: {
      '/api/runtime-env': (req, res) => res.status(200).json({
        url: req.env?.SUPABASE_URL || null,
        hasSecret: Boolean(req.env?.VAOS_DB_RPC_SECRET),
      }),
    },
    assetFetcher,
    runtimeEnv,
  });

  const response = await app.fetch(new Request('https://vaos.example/api/runtime-env'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    url: 'https://project.supabase.co',
    hasSecret: true,
  });
});


test('Cloudflare workspace HTML stays no-store while browser modules revalidate instead of re-downloading', async () => {
  const app = createCloudflareApp({ apiHandlers: {}, assetFetcher });
  for (const path of ['/skills', '/skills.html', '/workspace', '/mission-status.html']) {
    const response = await app.fetch(new Request(`https://vaos.example${path}`));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'no-store, max-age=0');
  }
  for (const path of ['/workspace.mjs', '/command-router.mjs']) {
    const response = await app.fetch(new Request(`https://vaos.example${path}`));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-cache, must-revalidate');
    assert.equal(response.headers.has('Pragma'), false);
    assert.equal(response.headers.has('Expires'), false);
  }
});


test('workspace entrypoints use the current cache-busted module version', async () => {
  const [html, workspace] = await Promise.all([
    readFile(new URL('./workspace.html', import.meta.url), 'utf8'),
    readFile(new URL('./workspace.mjs', import.meta.url), 'utf8'),
  ]);

  assert.match(html, /\/workspace\.mjs\?v=20261204-operations/);
  assert.match(workspace, /\.\/command-router\.mjs\?v=20261008-q2-workforce/);
});

test('Wrangler Worker Previews require an isolated, unreachable database URL', async () => {
  const config = JSON.parse(await readFile(new URL('../../wrangler.jsonc', import.meta.url), 'utf8'));
  assert.equal(new URL(config.vars.SUPABASE_URL).hostname.endsWith('.supabase.co'), true);
  assert.ok(config.previews?.vars, 'previews.vars must be declared for wrangler preview');
  const previewUrl = new URL(config.previews.vars.SUPABASE_URL);
  assert.equal(previewUrl.protocol, 'https:');
  assert.equal(previewUrl.hostname, 'vaos-preview.invalid');
  assert.notEqual(config.previews.vars.SUPABASE_URL, config.vars.SUPABASE_URL);
  assert.equal(config.previews.triggers, undefined, 'previews must not schedule production cron triggers');
});


test('missing JS modules return 404 rather than redirecting to the Command Centre',async()=>{
 const app=createCloudflareApp({apiHandlers:{},assetFetcher});
 for(const path of ['/lib/voice-pilot.mjs','/lib/voice-pilot-controller.mjs','/unknown.js']){
  const response=await app.fetch(new Request('https://vaos.example'+path));
  assert.equal(response.status,404,path);
  assert.equal(response.headers.get('location'),null,path);
  assert.match(response.headers.get('content-type')||'',/text\/plain|application\/json/);
 }
});

test('asset ignore publishes browser-only voice dependencies without exposing server lib',async()=>{
 const ignore=await readFile(new URL('./.assetsignore',import.meta.url),'utf8');
 const rules=ignore.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const isIgnored=path=>rules.reduce((ignored,rule)=>{
  if(rule==='lib/*'&&path.startsWith('lib/'))return true;
  if(rule.startsWith('!')&&rule.slice(1)===path)return false;
  if(rule===path||rule===path.split('/')[0]+'/')return true;
  return ignored;
 },false);
 for(const p of ['lib/voice-pilot.mjs','lib/voice-pilot-controller.mjs','lib/group-portfolio.mjs','lib/voice-intelligence.mjs','lib/business-advice.mjs','lib/voice-readback.mjs'])assert.equal(isIgnored(p),false,p);
 for(const p of ['lib/auth.mjs','lib/auth-hardening.test.mjs','lib/durable-control-provider.mjs'])assert.equal(isIgnored(p),true,p);
});


test('Slack event ingress fails closed before the public asset router', async () => {
  const response = await cloudflareWorker.fetch(new Request('https://vaos.example/api/slack/events', {
    method: 'POST'
  }), {}, {waitUntil(){}});
  assert.equal(response.status, 503);
  assert.equal((await response.json()).reason, 'SLACK_EVENTS_NOT_COMMISSIONED');
});

test('production voice and workforce pages ship their complete browser module dependencies',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {resolve,dirname,relative}=await import('node:path');
 const base=new URL('.',import.meta.url);
 const root=resolve(new URL('.',import.meta.url).pathname);
 const rules=(await readFile(new URL('./.assetsignore',import.meta.url),'utf8'))
  .split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const ignored=path=>{
  if(!path.startsWith('lib/'))return false;
  return rules.includes('lib/*')&&!rules.includes('!'+path);
 };
 const visited=new Set();
 const queue=['main-voice.mjs','mission-status.mjs','agent-supervision.mjs','workforce-analytics.mjs','workspace.mjs','group-dashboard.mjs','module-dashboard.mjs','business-analytics.mjs','financial-performance.mjs','executive-intelligence.mjs','enterprise-bi.mjs'];
 while(queue.length){
  const path=queue.shift();if(visited.has(path))continue;
  visited.add(path);
  assert.equal(ignored(path),false,'Browser import excluded by .assetsignore: '+path);
  const text=await readFile(new URL('./'+path,base),'utf8');
  const imports=[...text.matchAll(/(?:^|\n)\s*import\s+(?:[^;]*?\sfrom\s*)?['"]([^'"]+)['"]/g)];
  for(const item of imports){
   const spec=item[1].split('?')[0];
   if(!spec.startsWith('.'))continue;
   const target=resolve(root,dirname(path),spec);
   const rel=relative(root,target).replaceAll('\\','/');
   assert.ok(!rel.startsWith('..'),'Browser JS cannot load outside asset root');
   queue.push(rel);
  }
 }
 assert.ok(visited.has('lib/microphone-diagnostics.mjs'));
 assert.ok(visited.has('lib/adaptive-read-planner.mjs'));
 assert.ok(visited.has('lib/mission-status-model.mjs'));
 assert.ok(visited.has('lib/dashboard-charts.mjs'));
 assert.ok(visited.has('module-dashboard.mjs'));
 assert.ok(visited.has('lib/business-department-summary.mjs'));
});

test('workspace stylesheet is retained for conditional browser revalidation, not immutable caching',async()=>{
 const app=createCloudflareApp({apiHandlers:{},assetFetcher:req=>{
  const path=new URL(req.url).pathname;
  return new Response('asset:'+path,{status:200,headers:{
   'Content-Type':'text/css','Cache-Control':'public, max-age=31536000, immutable'}});
 }});
 const response=await app.fetch(new Request('https://vaos.example/workspace-saas.css'));
 assert.equal(response.status,200);
 assert.equal(response.headers.get('Cache-Control'),'private, no-cache, must-revalidate');
});

test('founder workspace makes workforce outputs discoverable without presenting holds as passes',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const script=await readFile(new URL('./workspace.mjs',import.meta.url),'utf8');
 for(const path of ['/mission-status.html','/agent-supervision.html','/founder-console.html','/workforce-analytics.html']){
  assert.ok(html.includes('href="'+path+'"'),'main workspace must expose '+path);
 }
 assert.match(html,/id="va-founder-operations"/);
 assert.match(html,/Live acceptance pending/);
 assert.match(html,/Evidence qualification pending/);
 assert.match(html,/Backend diagnostics only/);
 assert.match(html,/id="visible-agent-count"/);
 assert.match(script,/model\.agents\.map\(\(agent\)/);
 assert.doesNotMatch(script,/model\.agents\.slice\(/);
 assert.match(script,/visible-agent-count/);
});

test('static JS and CSS preserve server ETag validators but API data remains no-store', async () => {
  const app = createCloudflareApp({
    apiHandlers: {
      '/api/private': (_req, res) => res.setHeader('Cache-Control','no-store').status(200).json({ok:true}),
    },
    assetFetcher: () => new Response('static-v1', {status: 200, headers: {
      'ETag': '"static-v1"', 'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': 'text/javascript',
    }}),
  });
  for (const path of ['/workspace.mjs', '/workspace.css']) {
    const response = await app.fetch(new Request('https://vaos.example'+path));
    assert.equal(response.headers.get('ETag'), '"static-v1"');
    assert.equal(response.headers.get('Cache-Control'), 'private, no-cache, must-revalidate');
  }
  const api = await app.fetch(new Request('https://vaos.example/api/private'));
  assert.equal(api.headers.get('Cache-Control'), 'no-store');
});

test('Ontology founder canary is explicit, source-scoped and read-only in the workspace',async()=>{
 const [configText,html,script]=await Promise.all([
  readFile(new URL('../../wrangler.jsonc',import.meta.url),'utf8'),
  readFile(new URL('./workspace.html',import.meta.url),'utf8'),
  readFile(new URL('./ontology-health.mjs',import.meta.url),'utf8'),
 ]);
 const flags=JSON.parse(JSON.parse(configText).vars.VAOS_FEATURE_FLAGS);
 assert.equal(flags.VAOS_ONTOLOGY_SOURCE_CONTROL,'founder-readonly-v1');
 assert.equal(flags.VAOS_ONTOLOGY_INGEST_CONTROL,'founder-canary-v1');
 for(const source of ['inventory','shortages','purchaseOrders']){
  assert.match(html,new RegExp('data-ontology-canary="'+source+'"[^>]*disabled'));
 }
 assert.match(script,/addEventListener\('click'/);
 assert.match(script,/\/api\/ontology\/ingest-canary\?source=/);
 assert.match(script,/method:'POST'/);
 assert.match(script,/credentials:'same-origin'/);
 assert.match(script,/durableReceiptStored/);
 assert.match(script,/productionWriteAuthorized/);
 assert.match(html,/id="ontology-capture-status"/);
});

test('Ontology evidence and workspace directory occupy separate desktop grid rows',async()=>{
 const css=await readFile(new URL('./vaos-interface.css',import.meta.url),'utf8');
 // Regression: PR #470 introduced a second .fc-business into a fixed grid row.
 assert.equal(css.includes('#command-view>.fc-business{grid-column:2;grid-row:3'),false);
 assert.ok(css.includes('#command-view>#cockpit-business{grid-column:2;grid-row:3'));
 assert.ok(css.includes('#command-view>#ontology-evidence{grid-column:1/-1;grid-row:4'));
 assert.ok(css.includes('#command-view>.fc-workforce{grid-column:1/-1;grid-row:5'));
 assert.ok(css.includes('#ontology-health-sources{display:grid'));
 assert.ok(css.includes('@media(max-width:720px){body.va-premium.workspace-body #ontology-health-sources'));
});

test('the shared cron archives Agent Exchange even when Ontology refresh holds',async()=>{
 let task;
 const records=new Map();
 const env={VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_ONTOLOGY_AUTO_REFRESH_CONTROL:'signed-readonly-v1'}),
  VAOS_ARTIFACTS:{get:async()=>null,put:async(k,v)=>{records.set(k,JSON.parse(v));}}};
 await cloudflareWorker.scheduled({cron:'*/5 * * * *',
  scheduledTime:Date.UTC(2026,10,5,2,35)},env,{waitUntil(p){task=p;}});
 await assert.rejects(task,/VAOS_ONTOLOGY_REFRESH_HOLD/);
 const record=records.get('runtime/ontology/last-refresh.json');
 assert.equal(record.status,'HOLD');
 assert.equal(record.reason,'SIGNED_READER_UNAVAILABLE');
 assert.equal(record.agentUsable,false);
 assert.equal(record.productionWriteAuthorized,false);
 assert.deepEqual(record.sources,[]);
 assert.ok(!JSON.stringify(record).includes('VAOS_DB_RPC_SECRET'));
 const daily=records.get('runtime/jarvis-exchange/v1/latest/daily.json');
 assert.equal(daily.period.date,'2026-11-05');
 assert.equal(daily.sources.vyndi.status,'HOLD');
 assert.deepEqual(records.get('runtime/jarvis-exchange/v1/daily/2026-11-05.json'),daily);
});

test('Windmill health cron archives redacted configuration reasons while holding dispatch',async()=>{
 const objects=new Map();
 const env={VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_WINDMILL_HEALTH_CONTROL:'founder-windmill-health-v1'}),
  WINDMILL_KILL_SWITCH:'true',VAOS_ARTIFACTS:{put:async(k,v)=>objects.set(k,v)}};
 const scheduledTime=Date.UTC(2026,10,25,18,45);
 await cloudflareWorker.scheduled({cron:'*/5 * * * *',scheduledTime},env);
 const receipt=JSON.parse(objects.get('runtime/windmill/last-health.json'));
 assert.equal(receipt.scheduledAt,new Date(scheduledTime).toISOString());
 assert.equal(receipt.status,'HOLD');
 assert.equal(receipt.reason,'WINDMILL_PRODUCTION_CONFIG_HOLD');
 assert.ok(receipt.configurationProblems.includes('KILL_SWITCH_NOT_OPEN'));
 assert.equal(receipt.productionActivation,false);
 assert.equal(receipt.businessWritesAllowed,false);
});

test('M11 V8 route goes through canonical session and preserves the original workspace',async()=>{
 let sessionReads=0,assetReads=0;
 const app=createCloudflareApp({apiHandlers:{'/api/session':(req,res)=>{sessionReads++;return req.headers.cookie==='fixture=founder'?res.status(200).json({authenticated:true,email:'shyamsundhar1982@gmail.com'}):res.status(401).json({authenticated:false});}},assetFetcher:request=>{
  assetReads++;return new Response('fixture V8',{headers:{'content-type':'text/html'}});
 }});
 assert.equal((await app.fetch(new Request('https://vaos.example/vaos-v8.html'))).status,307);
 assert.equal(assetReads,0);
 const auth=await app.fetch(new Request('https://vaos.example/v8',{headers:{cookie:'fixture=founder'}}));
 assert.equal(auth.status,200);assert.equal(auth.headers.get('x-vaos-workspace-mode'),'V8_ISOLATED_CANDIDATE');
 assert.equal(await auth.text(),'fixture V8');assert.equal(sessionReads,2);
 const legacy=await app.fetch(new Request('https://vaos.example/workspace'));
 assert.equal(legacy.status,200);assert.equal(sessionReads,2);
});

test('legacy V3/visual/spatial/factory-twin routes 307 redirect to matching V8 workspaces', async () => {
  const app = createCloudflareApp({ assetFetcher });
  for (const path of ['/v3', '/v3/', '/v3/index.html', '/visual-command', '/visual-command.html', '/spatial-command', '/spatial-command.html']) {
    const res = await app.fetch(new Request('https://vaos.example' + path));
    assert.equal(res.status, 307, path);
    const location = new URL(res.headers.get('location'));
    assert.equal(location.pathname, '/v8', path);
    assert.equal(location.hash, path.includes('visual-command') ? '#tool/visual-intelligence' : path.includes('spatial-command') ? '#factory/6' : '', path);
  }
  for (const path of ['/factory-twin', '/factory-twin.html']) {
    const res = await app.fetch(new Request('https://vaos.example' + path));
    assert.equal(res.status, 307, path);
    assert.equal(new URL(res.headers.get('location')).pathname, '/v8', path);
    assert.equal(new URL(res.headers.get('location')).hash, '#tool/factory-native', path);
  }
});
