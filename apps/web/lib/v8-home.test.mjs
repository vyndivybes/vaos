import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {classifyV8Route,serveV8Home,V8_HOME_CONTROL,V8_LIVE_PARITY_CONTROL,V8_LIVE_CSP} from './v8-home.mjs';

const make=(path,method='GET')=>new Request('https://vaos.example'+path,{method});
const approved={authenticated:true,email:'shyamsundhar1982@gmail.com'};
const checker={authenticated:true,email:'kaaviyam1519@gmail.com'};
const sha=x=>createHash('sha256').update(x).digest('hex');

test('V8 source and frozen style match the approved M10 receipt',async()=>{
 const raw=await readFile(new URL('../vaos-v8.html',import.meta.url));
 assert.equal(sha(raw),'efdc20ae2f6f23a120bc10d235492901676063f45b8731e3ec9afe68c151b54c');
 const style=raw.toString('utf8').match(/<style>([\s\S]*?)<\/style>/)[0];
 assert.equal(sha(style),'f4d0e4ab7250d3b67a9549d004b9e5e2854128241e7b48703f716eb236c9e786');
});
test('all V8 static aliases are guarded; legacy remains default until release control',()=>{
 for(const p of ['/v8','/v8/','/v8/index.html','/vaos-v8','/vaos-v8.html','/vaos-v8.html/','/VAOS-V8.HTML','/vaos%2Dv8.html','//vaos-v8.html'])assert.equal(classifyV8Route(make(p),{}),'preview',p);
 for(const p of ['/workspace','/workspace.html','/workspace/']) {
  assert.equal(classifyV8Route(make(p),{}),null);
  assert.equal(classifyV8Route(make(p),{VAOS_V8_HOME_CONTROL:V8_HOME_CONTROL}),'default');
 }
 assert.equal(classifyV8Route(make('/workspace.html?legacy=1'),{VAOS_V8_HOME_CONTROL:V8_HOME_CONTROL}),null);
 assert.equal(classifyV8Route(make('/workspace.html'),{VAOS_V8_HOME_CONTROL:'true'}),null);
 assert.equal(classifyV8Route(make('/login'),{}),null);
});
test('V8 checks canonical session before fetching asset, rejects checker, revocation uncertainty and writes',async()=>{
 let reads=0;
 const assetFetcher=async()=>{reads++;return new Response('template',{headers:{'content-type':'text/html'}})};
 for(const [session,status] of [[null,307],[checker,403]]) {
  const r=await serveV8Home({request:make('/vaos-v8.html'),kind:'preview',readSession:async()=>session,assetFetcher});
  assert.equal(r.status,status);
 }
 const unavailable=await serveV8Home({request:make('/v8'),kind:'preview',readSession:async()=>{throw Error('revocation unavailable')},assetFetcher});
 assert.equal(unavailable.status,503);
 assert.equal((await serveV8Home({request:make('/v8','POST'),kind:'preview',readSession:async()=>approved,assetFetcher})).status,405);
 assert.equal(reads,0);
});
test('authenticated preview returns exact asset body with isolated offline CSP and no cache',async()=>{
 const r=await serveV8Home({request:make('/v8'),kind:'preview',readSession:async()=>approved,assetFetcher:async request=>{
  assert.equal(new URL(request.url).pathname,'/vaos-v8');assert.equal(request.headers.get('cookie'),null);
  return new Response('locked source',{headers:{'content-type':'text/html','cache-control':'public, max-age=3600'}});
 }});
 assert.equal(r.status,200);assert.equal(await r.text(),'locked source');assert.match(r.headers.get('cache-control'),/no-store/);
 const csp=r.headers.get('content-security-policy');assert.match(csp,/sandbox allow-scripts allow-downloads/);assert.match(csp,/connect-src 'none'/);assert.doesNotMatch(csp,/allow-same-origin/);
 assert.match(csp, /(?:^|; )style-src 'unsafe-inline';/);
});
test('default switch redirects founder only and preserves legacy fallback for checker',async()=>{
 const r=await serveV8Home({request:make('/workspace'),kind:'default',readSession:async()=>approved});
 assert.equal(r.status,307);assert.equal(new URL(r.headers.get('location')).pathname,'/v8');
 assert.equal(await serveV8Home({request:make('/workspace'),kind:'default',readSession:async()=>checker}),null);
 const unauth=await serveV8Home({request:make('/workspace'),kind:'default',readSession:async()=>null});
 assert.equal(new URL(unauth.headers.get('location')).pathname,'/login');
});
test('missing or redirected approved asset fails closed, not a fallback HTML masquerading as V8',async()=>{
 for(const response of [new Response('missing',{status:404}),new Response(null,{status:307,headers:{location:'/login'}}),new Response('wrong',{headers:{'content-type':'application/json'}})]){
  const r=await serveV8Home({request:make('/v8'),kind:'preview',readSession:async()=>approved,assetFetcher:async()=>response});
  assert.equal(r.status,503);
 }
});

test('M11 P3 live-parity mode lifts sandbox to strict same-origin CSP and injects live runtime module', async () => {
  const env = { VAOS_V8_HOME_CONTROL: V8_LIVE_PARITY_CONTROL };
  assert.equal(classifyV8Route(new Request('https://vaos.vayushastr.workers.dev/workspace'), env), 'default');
  assert.equal(classifyV8Route(new Request('https://vaos.vayushastr.workers.dev/workspace.html?legacy=1'), env), null);

  const r = await serveV8Home({
    request: new Request('https://vaos.vayushastr.workers.dev/v8'),
    kind: 'preview',
    env,
    readSession: async () => ({ authenticated: true, email: 'shyamsundhar1982@gmail.com' }),
    assetFetcher: async () => new Response(await readFile(new URL('../vaos-v8.html',import.meta.url)), {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'content-length': '76' },
    }),
  });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-vaos-workspace-mode'), 'V8_LIVE_PARITY');
  assert.equal(r.headers.get('content-security-policy'), V8_LIVE_CSP);
  assert.match(r.headers.get('content-security-policy'), /(?:^|; )style-src 'self' 'unsafe-inline';/);
  assert.equal(r.headers.get('content-length'), null);
  const body = await r.text();
  assert.match(body,/<article class="kpi" data-kpi-card/);
  assert.match(body,/id="v8-kpi-functional-style"/);
  assert.ok(body.includes('<script type="module" src="/v8-live-runtime.mjs?v=20261211-navigation2"></script></body>'));

  const malformed = await serveV8Home({
    request: new Request('https://vaos.vayushastr.workers.dev/v8'),
    kind: 'preview',
    env,
    readSession: async () => ({ authenticated: true, email: 'shyamsundhar1982@gmail.com' }),
    assetFetcher: async () => new Response('<html>no closing tag', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    }),
  });
  assert.equal(malformed.status, 503);
});

test('reads VAOS_V8_HOME_CONTROL from packed VAOS_FEATURE_FLAGS and fails closed on invalid JSON', async () => {
  const packed = { VAOS_FEATURE_FLAGS: JSON.stringify({ VAOS_V8_HOME_CONTROL: V8_LIVE_PARITY_CONTROL }) };
  assert.equal(classifyV8Route(new Request('https://vaos.vayushastr.workers.dev/workspace'), packed), 'default');
  assert.equal(classifyV8Route(new Request('https://vaos.vayushastr.workers.dev/workspace'), { VAOS_FEATURE_FLAGS: '{bad' }), null);
  const r = await serveV8Home({
    request: new Request('https://vaos.vayushastr.workers.dev/v8'),
    kind: 'preview',
    env: packed,
    readSession: async () => ({ authenticated: true, email: 'shyamsundhar1982@gmail.com' }),
    assetFetcher: async () => new Response(await readFile(new URL('../vaos-v8.html',import.meta.url)), {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    }),
  });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-vaos-workspace-mode'), 'V8_LIVE_PARITY');
});


test('live KPI patch refuses unexpected source and leaves offline preview artifact intact',async()=>{
 const original=await readFile(new URL('../vaos-v8.html',import.meta.url),'utf8');
 const args={request:make('/v8'),kind:'preview',readSession:async()=>approved,assetFetcher:async()=>new Response(original,{headers:{'content-type':'text/html'}})};
 const preview=await serveV8Home(args);assert.equal(await preview.text(),original);
 const changed=await serveV8Home({...args,env:{VAOS_V8_HOME_CONTROL:V8_LIVE_PARITY_CONTROL},assetFetcher:async()=>new Response(original.replace('function nxKpiHtml()','function unexpectedKpiHtml()'),{headers:{'content-type':'text/html'}})});
 assert.equal(changed.status,503);
});


test('live KPI source snapshots use one bounded freshness window with no automatic source dispatch',async()=>{
 const raw=await readFile(new URL('../vaos-v8.html',import.meta.url),'utf8');
 const {applyV8KpiFunctionalPatch}=await import('./v8-kpi-functional.mjs');
 const html=applyV8KpiFunctionalPatch(raw);
 assert.match(html,/function expireBusinessSnapshot/);
 assert.match(html,/Math.min\(\.\.\.times\)\+900001/);
 assert.match(html,/scheduleBusinessExpiry\(\);if\(!opened\)render/);
 assert.match(html,/Source snapshot expired/);
});
