import test from 'node:test';
import assert from 'node:assert/strict';
import { hydrateV8InspectorDrawer, verifyLiveSession, performLiveLogout, mountV8LiveControls, mountV8ToolsDrawer, openV8ToolsDrawer, V8_DRAWER_MODULES, injectV8ViewportFix, mountInlineNative3D, disposeInlineNative3D, toggleTwinFullscreen, attachFullscreenButton } from './v8-live-runtime.mjs';

test('verifyLiveSession returns LIVE for authenticated session and redirects on 401/403', async () => {
  const redirects = [];
  const ok = await verifyLiveSession({
    fetcher: async () => new Response(JSON.stringify({ authenticated: true, email: 'shyamsundhar1982@gmail.com' }), { status: 200 }),
    redirect: p => redirects.push(p),
  });
  assert.equal(ok.status, 'LIVE');
  assert.equal(ok.session.email, 'shyamsundhar1982@gmail.com');
  assert.deepEqual(redirects, []);

  const unauth = await verifyLiveSession({
    fetcher: async () => new Response('unauthorized', { status: 401 }),
    redirect: p => redirects.push(p),
  });
  assert.equal(unauth.status, 'UNAUTHENTICATED');
  assert.deepEqual(redirects, ['/login']);

  const outage = await verifyLiveSession({
    fetcher: async () => new Response('down', { status: 503 }),
    redirect: p => redirects.push(p),
  });
  assert.equal(outage.status, 'HOLD');
  assert.equal(outage.reason, 'SESSION_VERIFIER_UNAVAILABLE');
  assert.deepEqual(redirects, ['/login']);
});

test('performLiveLogout redirects only on verified sign-out and fails closed on 503 revocation outage', async () => {
  const redirects = [];
  const hold = await performLiveLogout({
    fetcher: async () => new Response(JSON.stringify({ error: 'logout_revocation_unavailable' }), { status: 503 }),
    redirect: p => redirects.push(p),
  });
  assert.equal(hold.ok, false);
  assert.equal(hold.reason, 'LOGOUT_REVOCATION_UNAVAILABLE');
  assert.deepEqual(redirects, []);

  const done = await performLiveLogout({
    fetcher: async (url, init) => {
      assert.equal(url, '/api/logout');
      assert.equal(init.method, 'POST');
      return new Response(JSON.stringify({ authenticated: false }), { status: 200 });
    },
    redirect: p => redirects.push(p),
  });
  assert.equal(done.ok, true);
  assert.deepEqual(redirects, ['/login']);
});

test('mountV8LiveControls mounts legacy rollback and sign-out buttons idempotently', async () => {
  const byId = new Map();
  const children = [];
  const makeEl = () => {
    const listeners = {};
    return {
      listeners,
      addEventListener(evt, fn) { listeners[evt] = fn; },
    };
  };
  const bar = { appendChild(el) { children.push(el); byId.set(el.id, el); } };
  const doc = {
    querySelector: sel => (sel === '.topcontrols' ? bar : null),
    getElementById: id => byId.get(id) || null,
    createElement: () => makeEl(),
  };
  const navs = [];
  let logouts = 0;
  assert.equal(mountV8LiveControls({ doc, navigate: p => navs.push(p), onLogout: async () => { logouts++; return { ok: true }; } }), true);
  assert.equal(mountV8LiveControls({ doc, navigate: p => navs.push(p), onLogout: async () => ({ ok: true }) }), true);
  assert.equal(children.length, 2);
  byId.get('v8-legacy-workspace').listeners.click();
  assert.deepEqual(navs, ['/workspace.html?legacy=1']);
  await byId.get('v8-sign-out').listeners.click();
  assert.equal(logouts, 1);
});

test('inline Native 3D mount and viewport fix toggle cleanly', () => {
  const m = new Map();
  const host = { style: { display: 'none' }, children: [], replaceChildren(...n) { this.children = n; n.forEach(x => m.set(x.id, x)); } };
  const fb = { style: { display: '' } }, st = { textContent: '', appendChild(x) { m.set(x.id, x); } }, head = { appendChild(x) { m.set(x.id, x); } };
  m.set('m34-native-host', host); m.set('m34-native-fallback', fb); m.set('m34-native-status', st);
  const doc = { head, getElementById: id => m.get(id) || null, createElement: tag => ({ tag, style: {}, setAttribute() {}, addEventListener() {} }) };
  assert.equal(injectV8ViewportFix(doc), true);
  assert.equal(mountInlineNative3D(doc), false); m.set('m34-product-canvas',{});
  assert.equal(mountInlineNative3D(doc), true);
  assert.equal(host.style.display, 'block');
  const url = new URL(m.get('v8-native-3d-frame').src, 'https://vaos.example');
  assert.equal(url.pathname+url.hash, '/vaea-workbench/index.html#cad');
  assert.equal(disposeInlineNative3D(doc), true);
  assert.equal(host.style.display, 'none');
});

test('attachFullscreenButton and toggleTwinFullscreen expand and restore .nx-canvas', () => {
  const m = new Map(), classes = new Set();
  const canvas = { classList: { toggle(c) { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; } } };
  const bar = { appendChild(el) { m.set(el.id, el); } };
  const doc = {
    querySelector: s => (s === '.nx-float' ? bar : s === '.nx-canvas' ? canvas : null),
    getElementById: id => m.get(id) || null,
    createElement: () => ({ addEventListener() {} }),
  };
  assert.equal(attachFullscreenButton(doc), true);
  assert.equal(attachFullscreenButton(doc), false);
  assert.equal(toggleTwinFullscreen(doc), true);
  assert.equal(m.get('v8-twin-fullscreen').textContent, 'Exit full screen ?');
  assert.equal(toggleTwinFullscreen(doc), false);
  assert.equal(m.get('v8-twin-fullscreen').textContent, 'Full screen ?');
});

test('openV8ToolsDrawer populates V8 #drawer with all 27 qualified navigation entries and fails closed if missing', () => {
  assert.equal(openV8ToolsDrawer(null), false);
  assert.equal(V8_DRAWER_MODULES.reduce((n, g) => n + g.items.length, 0), 27);
  const makeEl = (tag = 'div') => {
    const el = {
      tagName: tag, id: '', textContent: '', innerHTML: '', className: '', title: '', src: '',
      style: {}, dataset: {}, children: [], classList: { _set: new Set(), add(c) { this._set.add(c); }, contains(c) { return this._set.has(c); } },
      appendChild(c) { this.children.push(c); return c; },
      addEventListener() {},
      setAttribute() {},
    };
    return el;
  };
  const drawer = makeEl(); const detail = makeEl(); const actions = makeEl();
  const titleEl = makeEl(); const subEl = makeEl();
  const byId = new Map([['drawer', drawer], ['detail', detail], ['actions', actions], ['dTitle', titleEl], ['dSub', subEl]]);
  const doc = {
    getElementById: id => byId.get(id) || null,
    createElement: tag => makeEl(tag),
  };
  assert.equal(openV8ToolsDrawer(doc), true);
  assert.equal(drawer.classList.contains('open'), true);
  assert.ok(detail.children.some(c => c.id === 'v8-drawer-directory'));
});


test('inspector module links never convert an unqueried or disconnected source into verified readiness', () => {
  const makeEl = () => ({ id:'', textContent:'', style:{}, dataset:{}, children:[], listeners:{}, appendChild(el){this.children.push(el);return el;}, addEventListener(name,fn){this.listeners[name]=fn;} });
  const detail=makeEl();
  const original=['Disabled in prototype','Existing source-backed functionality must be migrated and qualified.','Not queried','Disconnected','Not dispatched'];
  const leaves=original.map(textContent=>({...makeEl(),textContent}));
  detail.textContent='Factory '+original.join(' ');
  detail.querySelector=sel=>detail.children.find(el=>'#'+el.id===sel)||null;
  detail.querySelectorAll=()=>leaves;
  const navigations=[];
  const productFrame = { src: '/vaea-workbench/index.html#cad' };
  const byId = new Map([['detail', detail], ['m34-product-canvas', {}], ['v8-native-3d-frame', productFrame]]);
  const doc={getElementById:id=>byId.get(id) ?? null,createElement:makeEl};
  assert.equal(hydrateV8InspectorDrawer(doc,{navigate:p=>navigations.push(p)}),true);
  assert.deepEqual(leaves.map(el=>el.textContent),original);
  assert.equal(productFrame.src, '/vaea-workbench/index.html#cad');
  const launcher=detail.children.find(el=>el.id==='v8-inspector-launcher');
  assert.ok(launcher);
  const button=launcher.children.flatMap(el=>el.children).find(el=>el.dataset.v8OpenHref==='/factory-command-v5.html');
  assert.ok(button);button.listeners.click();
  assert.deepEqual(navigations,['/factory-command-v5.html']);
  assert.equal(hydrateV8InspectorDrawer(doc),false);
});

test('requesting an iframe does not prove a live WebGL frame or operational telemetry',()=>{
  const m=new Map();
  const host={style:{display:'none'},replaceChildren(...children){children.forEach(el=>m.set(el.id,el));}};
  const fallback={style:{display:''}},status={textContent:'',appendChild(el){m.set(el.id,el);}};
  m.set('m34-native-host',host);m.set('m34-native-fallback',fallback);m.set('m34-native-status',status);
  const doc={getElementById:id=>m.get(id)||null,createElement:()=>({style:{},setAttribute(){},addEventListener(){}})};
  m.set('m34-product-canvas',{});
  assert.equal(mountInlineNative3D(doc),true);
  assert.match(status.textContent,/requested/i);
  assert.match(status.textContent,/unverified|not verified/i);
  assert.doesNotMatch(status.textContent,/live WebGL/i);
});

import { readFileSync } from 'node:fs';
import { applyV8KpiFunctionalPatch } from './lib/v8-kpi-functional.mjs';

test('metric inspectors never hydrate into a generic specialist launcher', () => {
  const detail = { dataset: { v8InspectorKind: 'metric' }, textContent: 'Revenue Not queried Disconnected', querySelector: () => null };
  const doc = { getElementById: () => detail, createElement: () => { throw new Error('metric drawer must not create navigation'); } };
  assert.equal(hydrateV8InspectorDrawer(doc), false);
});

test('unmatched unavailable data does not fall back to factory or mission links', () => {
  const detail = { textContent: 'Not queried', querySelector: () => null };
  const doc = { getElementById: () => detail, createElement: () => { throw new Error('unmatched inspector must not create navigation'); } };
  assert.equal(hydrateV8InspectorDrawer(doc), false);
});

test('V8 KPI renderers expose data-first cards, distinct metric keys and explicit inspection', () => {
  const html = applyV8KpiFunctionalPatch(readFileSync(new URL('./vaos-v8.html', import.meta.url), 'utf8'));
  assert.match(html, /<article class="kpi" data-kpi-card/);
  assert.match(html, /<article class="nx-kpi nx-glass" data-kpi-card/);
  assert.doesNotMatch(html, /<button class="(?:kpi|nx-kpi nx-glass)"/);
  for (const key of ['m1_revenue','m1_cash','m1_unitCost','nx-margin']) assert.ok(html.includes("'" + key + "'"), key);
  assert.match(html, /v8InspectorKind/);
  assert.match(html, /querySelectorAll\('\.kpi \.val,\.nx-number'\)/);
});

test('live Product Twin links to the V28 private viewer and explains local file handling', () => {
  const html = applyV8KpiFunctionalPatch(readFileSync(new URL('./vaos-v8.html', import.meta.url), 'utf8'));
  assert.match(html, /href="\/product-twin\.html">Open V28 private CAD review/);
  assert.match(html, /selected files stay in your browser/);
});


test('live V8 unlocks the shared native renderer without the local-only marker or an automatic V5 iframe', () => {
  const html = applyV8KpiFunctionalPatch(readFileSync(new URL('./vaos-v8.html', import.meta.url), 'utf8'));
  const runtime = readFileSync(new URL('./v8-live-runtime.mjs', import.meta.url), 'utf8');
  const nav = readFileSync(new URL('./v8-workspace-navigation.mjs', import.meta.url), 'utf8');
  const mount = html.slice(html.indexOf('async function m34Mount()'), html.indexOf('function m34AfterRender()'));
  assert.match(mount, /import\('\.\/factory-command-v5-babylon\.mjs'\)/);
  assert.doesNotMatch(mount, /location\.hostname|vaos-m34-runtime-marker/);
  assert.match(mount, /scene\.dispose\(\)/);
  assert.match(html, /vaos:v8-workspace-hidden/);
  assert.match(nav, /vaos:v8-workspace-hidden/);
  assert.doesNotMatch(runtime.slice(runtime.indexOf('export function bootV8LiveRuntime')), /mountInlineNative3D\(document\)/);
  assert.doesNotMatch(runtime.slice(runtime.indexOf('export function bootV8LiveRuntime')), /b\.dataset\?\.m34Native/);
});

import { mountV8ConstrainedScenario } from './v8-live-runtime.mjs';
import { projectV3FactoryScenario } from './v3-spatial-evidence.mjs';

test('V8 presents existing V3 constrained scenario evidence natively, once and without actuals',()=>{
 const nodes=new Map();
 const element=tag=>({tag,children:[],textContent:'',setAttribute(){},appendChild(child){this.children.push(child);if(child.id)nodes.set(child.id,child);}});
 const anchor=element('div'),parent=element('section');anchor.parentElement=parent;nodes.set('m34-result',anchor);
 const doc={getElementById:id=>nodes.get(id)||null,createElement:element};
 assert.equal(mountV8ConstrainedScenario(doc),true);
 assert.equal(mountV8ConstrainedScenario(doc),false);
 const panel=nodes.get('v8-constrained-scenario');
 const content=panel.children.map(el=>el.textContent).join(' ');
 for(const row of projectV3FactoryScenario().rows)assert.ok(content.includes(String(row.median)));
 assert.match(content,/scenario only/i);
 assert.match(content,/actuals unverified/i);
 assert.equal(parent.children.length,1);
});


test('native factory canvas has V8-scoped overlay layout and mobile reflow without importing legacy stylesheets',()=>{
 const nodes=new Map();const doc={head:{appendChild(el){nodes.set(el.id,el);}},getElementById:id=>nodes.get(id)||null,createElement:()=>({})};
 assert.equal(injectV8ViewportFix(doc),true);
 const css=nodes.get('v8-live-layout-fix').textContent;
 assert.match(css,/#m34-native-host \.command-cutaway-callouts\s*\{[^}]*position:absolute/);
 assert.match(css,/#m34-native-host \.command-cutaway-label\s*\{[^}]*var\(--text\)/);
 assert.match(css,/@media\(max-width:900px\)\s*\{[^}]*grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/\.top\s*\{[^}]*flex-wrap:wrap[^}]*max-width:100%/);
 assert.match(css,/\.topcontrols\s*\{[^}]*flex-wrap:wrap[^}]*max-width:100%/);
 assert.doesNotMatch(css,/@import|factory-command-v5\.css|v3\.css/);
 assert.equal(injectV8ViewportFix(doc),false);
});

test('shared scene owns cleanup of its canvas and inspection HUD on normal disposal and failed mounting',()=>{
 const source=readFileSync(new URL('./factory-command-v5-babylon.mjs',import.meta.url),'utf8');
 const end=source.slice(source.lastIndexOf('dispose() {'));
 assert.match(end,/overheadHud\.remove\(\)/);
 assert.match(end,/overheadHud\?\.remove\(\)/);
 assert.match(end,/canvas\.remove\(\)/);
});


import { mountV8CapacityPlanning } from './v8-live-runtime.mjs';
test('native capacity workflow runs only on request, rejects invalid inputs and invalidates old output',()=>{
 const nodes=new Map();
 const make=tag=>({tag,id:'',children:[],textContent:'',value:'',listeners:{},setAttribute(){},addEventListener(k,v){this.listeners[k]=v;},appendChild(n){this.children.push(n);if(n.id)nodes.set(n.id,n);return n;}});
 const anchor=make('div');anchor.parentElement=make('section');nodes.set('m34-result',anchor);
 const doc={getElementById:id=>nodes.get(id)||null,createElement:make};
 const calls=[];
 const evaluate=(config,options)=>{calls.push({config,options});return {status:'SCENARIO',physicalFactoryVerified:false,productionWriteAuthorized:false,workingDaysPerMonth:22,validN:100,n:100,target:300,percentiles:{p10:280,p50:300,p90:310},pAtLeastTarget:.52,bottleneckStageName:'Cure',productionConservationVerified:true,featureSupport:{finiteWipBuffersBetweenStages:false}};};
 assert.equal(mountV8CapacityPlanning(doc,{evaluate,storedKnobs:{shifts:28,shiftHours:9,kitsPerShift:18,utilizationPercent:80}}),true);
 assert.equal(mountV8CapacityPlanning(doc,{evaluate}),false);
 assert.equal(calls.length,0);
 const panel=nodes.get('v8-capacity-planning'),result=nodes.get('v8-capacity-result'),run=nodes.get('v8-capacity-run');
 const inputs=panel.children.flatMap(x=>x.children).filter(x=>x.tag==='input');
 assert.deepEqual(inputs.map(x=>x.id),['v8-capacity-shiftHours','v8-capacity-kitsPerShift','v8-capacity-utilizationPercent']);
 assert.match(panel.children.map(x=>x.textContent).join(' '),/22 working days/);
 run.listeners.click();
 assert.equal(calls.length,1);assert.equal(calls[0].config.shiftHours,9);assert.equal(calls[0].config.shifts,22);
 assert.match(result.textContent,/280 \/ 300 \/ 310/);assert.match(result.textContent,/52%/);assert.match(result.textContent,/scenario/i);
 inputs[0].value='10';inputs[0].listeners.input();assert.match(result.textContent,/out of date|not run/i);assert.equal(calls.length,1);
 inputs[0].value='99';run.listeners.click();assert.match(result.textContent,/invalid/i);assert.equal(calls.length,1);
});
test('inspector no longer runs capacity simulation or synchronizes a legacy iframe',()=>{
 const source=readFileSync(new URL('./v8-live-runtime.mjs',import.meta.url),'utf8');
 const inspector=source.slice(source.indexOf('export function hydrateV8InspectorDrawer'),source.indexOf('export function mountV8LiveControls'));
 assert.doesNotMatch(inspector,/evaluateCapacityBalance|vaos_v8_params|v8-native-3d-frame/);
 assert.doesNotMatch(inspector,/v8InlineHref/);
});


import {mountV8MaintenancePlanning} from './v8-maintenance-planning.mjs';
test('native maintenance runs the existing engine only on explicit request, preserves zero and unknown, and invalidates on change',()=>{
 const nodes=new Map();
 const make=tag=>({tag,id:'',children:[],textContent:'',value:'',listeners:{},setAttribute(){},addEventListener(k,v){this.listeners[k]=v;},appendChild(n){this.children.push(n);if(n.id)nodes.set(n.id,n);return n;}});
 const anchor=make('div');anchor.parentElement=make('section');nodes.set('m34-result',anchor);
 const doc={getElementById:id=>nodes.get(id)||null,createElement:make};
 assert.equal(mountV8MaintenancePlanning(doc),true);
 assert.equal(mountV8MaintenancePlanning(doc),false);
 const result=nodes.get('v8-maintenance-result'),run=nodes.get('v8-maintenance-run');
 assert.match(result.textContent,/not run/i);
 const values={operatingHours:100,repairHours:10,failures:2,horizonHours:110,repairCost:500,unitsPerDowntimeHour:3,condition:80,reviewThreshold:60,degradationPer100Hours:5,hoursSinceService:50,serviceInterval:150};
 const set=(key,value)=>{nodes.get('v8-maintenance-'+key).value=String(value);};
 for(const [k,v] of Object.entries(values))set(k,v);
 set('assetId','CURE-01');run.listeners.click();
 assert.match(result.textContent,/MTBF 50 h/);assert.match(result.textContent,/MTTR 5 h/);assert.match(result.textContent,/90.91%/);assert.match(result.textContent,/1,000/);assert.match(result.textContent,/no maintenance order/i);
 set('repairHours',0);set('failures',0);nodes.get('v8-maintenance-failures').listeners.input();
 assert.match(result.textContent,/out of date/i);run.listeners.click();
 assert.match(result.textContent,/MTBF unavailable/);assert.match(result.textContent,/100%/);
 set('condition','');run.listeners.click();assert.match(result.textContent,/invalid/i);
 set('condition',80);set('assetId','unknown');run.listeners.click();assert.match(result.textContent,/HOLD/);
});


import {calculateReferenceSchedule as sharedSchedule} from './factory-schedule-engine.mjs';
import {spineForPhase as sharedSpine} from './factory-utility-register.mjs';
import {mountV8FactoryPlanning} from './v8-factory-planning.mjs';
test('V8 schedule and utilities run original scenario engines without page boot or theme imports',()=>{
 const nodes=new Map();
 const make=tag=>({tag,id:'',children:[],textContent:'',value:'',checked:false,listeners:{},setAttribute(){},addEventListener(k,v){this.listeners[k]=v;},appendChild(n){this.children.push(n);if(n.id)nodes.set(n.id,n);return n;},replaceChildren(...args){this.children=args;}});
 const anchor=make('div');anchor.parentElement=make('section');nodes.set('m34-result',anchor);
 const doc={getElementById:id=>nodes.get(id)||null,createElement:make};
 assert.equal(mountV8FactoryPlanning(doc),true);assert.equal(mountV8FactoryPlanning(doc),false);
 const get=id=>nodes.get('v8-'+id),set=(id,value)=>{get(id).value=String(value);};
 assert.match(get('schedule-result').textContent,/not run/i);
 const expected=sharedSchedule({queued:12,missedSlots:0,operators:10,paintDown:false});
 get('schedule-run').listeners.click();
 assert.match(get('schedule-result').textContent,new RegExp('Queue after one shift '+expected.remaining));
 get('schedule-paint').checked=true;get('schedule-paint').listeners.change();
 assert.match(get('schedule-result').textContent,/out of date/i);
 get('schedule-run').listeners.click();assert.match(get('schedule-result').textContent,/Shifts to clear on hold/);
 set('schedule-queued','');get('schedule-run').listeners.click();assert.match(get('schedule-result').textContent,/invalid/i);
 assert.match(get('utility-summary').textContent,new RegExp(sharedSpine(1).required+' proposed'));
 assert.match(get('utility-result').textContent,/HOLD_NO_INPUTS/);
 set('utility-equipment','air-comp');set('utility-quantity',2);set('utility-rating',5);set('utility-hours',100);set('utility-duty',.5);set('utility-tariff',8);
 get('utility-save').listeners.click();
 assert.match(get('utility-result').textContent,/PARTIAL_SCENARIO/);assert.match(get('utility-result').textContent,/500 kWh/);assert.match(get('utility-result').textContent,/4,000/);
 get('utility-clear').listeners.click();assert.match(get('utility-result').textContent,/HOLD_NO_INPUTS/);
 set('utility-phase',3);get('utility-phase').listeners.change();assert.match(get('utility-summary').textContent,new RegExp(sharedSpine(3).required+' proposed'));
 const source=readFileSync(new URL('./v8-factory-planning.mjs',import.meta.url),'utf8');assert.doesNotMatch(source,/factory-command-v5-operations|factory-command-v5-utility-spine|\.css/);
});

test('V8 utility forecast reads the approved plan on request and clears stale values',async()=>{
 const nodes=new Map();
 const make=()=>({isConnected:true,children:[],value:'',listeners:{},setAttribute(){},addEventListener(k,v){this.listeners[k]=v;},appendChild(n){this.children.push(n);if(n.id)nodes.set(n.id,n);return n;},replaceChildren(){this.children=[];}});
 nodes.set('m34-result',{parentElement:make()});
 let calls=0,expire,stale=false;
 const win={
  location:{origin:'https://vaos.vayushastr.workers.dev'},
  clearTimeout(){},setTimeout(cb){expire=cb;return 1;},
  async fetch(url,options){
   calls++;
   assert.equal(options.method,'GET');
   assert.equal(options.credentials,'same-origin');
   assert.equal(options.redirect,'error');
   const request=new URL(url,this.location.origin);
   assert.equal(request.pathname,'/api/enterprise-bi');
   const observedAt=new Date(Date.now()-(stale?16*60_000:0)).toISOString();
   const months=Array.from({length:36},(_,i)=>({
    month:new Date(Date.UTC(2025,i,1)).toISOString().slice(0,7),planMonth:i+1,units:i
   }));
   return {ok:true,json:async()=>({data:{
    schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',
    period:{from:request.searchParams.get('from'),to:request.searchParams.get('to')},observedAt,departments:[],
    approvedOperatingProjection:{
     schemaVersion:'VYNDI_APPROVED_OPERATING_PROJECTION_V1',readOnly:true,status:'MODELED_APPROVED_PLAN',
     planId:'utility-fixture',revision:2,approvedAt:'2025-01-01T00:00:00Z',horizonMonths:36,
     horizonStart:'2025-01',approvedScenario:'base',closedDemandStatus:'OBSERVED',
     closedDemand:[{month:'2025-02',units:0,closeId:'test-close',revision:3}],
     scenarios:['base','delayed','stress'].map(scenario=>({scenario,months}))
    }
   }})};
  }
 };
 const doc={defaultView:win,getElementById:id=>nodes.get(id)||null,createElement:make};
 mountV8FactoryPlanning(doc);
 const read=nodes.get('v8-utility-read-plan'),plan=nodes.get('v8-utility-demand-plan');
 const sales=nodes.get('v8-sales-evidence-status');
 assert.equal(calls,0);
 assert.match(plan.textContent,/HOLD/);
 await read.listeners.click();
 assert.equal(calls,1);
 assert.match(sales.textContent,/Planned demand: 1 units.*Observed closed sales: 0 units.*actual minus plan: -1 units/);
 assert.match(plan.textContent,/revision 2.*0–11 planned units\/month.*66 planned units/);
 const phase=nodes.get('v8-utility-phase');phase.value='2';phase.listeners.change();
 assert.equal(calls,1);
 assert.match(plan.textContent,/12–23 planned units\/month.*210 planned units/);
 expire();
 assert.match(sales.textContent,/stale/);
 assert.doesNotMatch(sales.textContent,/Observed closed sales/);
 assert.match(plan.textContent,/HOLD/);
 stale=true;
 await read.listeners.click();
 assert.equal(calls,2);
 assert.match(plan.textContent,/HOLD/);
});

import {reviewEconomics,mountPlanReview} from './v8-plan-review.mjs';
test('monthly economics caps sales at both demand and median capacity, with no release authority',()=>{
 const plan={price:100.45,cost:80.35,fixed:201.01,demand:15,capacity:10};
 assert.deepEqual(reviewEconomics(plan),{units:10,contribution:20.1,breakEven:11,balance:-.01,productionAuthorized:false});
 assert.equal(reviewEconomics({...plan,demand:3}).units,3);
 assert.equal(reviewEconomics({...plan,cost:101}).breakEven,null);
 for(const change of [{price:0},{price:1.001},{demand:2.1},{fixed:-1},{capacity:NaN},{cost:Infinity}]){
  assert.throws(()=>reviewEconomics({...plan,...change}));
 }
});
test('review withdraws old financial results and rejects malformed revision packets',async()=>{
 const nodes=[];
 const doc={defaultView:{sessionStorage:{getItem:()=>'{}'}},createElement(tag){
  const n={tag,setAttribute(){},appendChild(){},addEventListener(k,f){this[k]=f;}};
  nodes.push(n);return n;
 }};
 const update=mountPlanReview(doc,doc.createElement('section'));
 const [calc,check]=nodes.filter(n=>n.tag==='button');
 const fields=nodes.filter(n=>n.tag==='input');
 fields.forEach((n,i)=>n.value=['100','80','120','9'][i]);
 const shows=re=>nodes.some(n=>re.test(n.textContent));
 update({percentiles:{p50:7},target:300});calc.click();
 showSalesReference(doc,{status:'PLANNED',outlook:{month:'2026-12',units:10,scenario:'base',complete:false},planRevision:1});assert.ok(shows(/minus plan -3/));
 showSalesReference(doc,{status:'STALE'});assert.ok(!shows(/minus plan/));
 assert.ok(shows(/7 sales/));fields[0].input();assert.ok(!shows(/7 sales/));
 calc.click();update(null);calc.click();assert.ok(!shows(/7 sales/));
 await check.click();assert.ok(shows(/HOLD/));
});

import {compareRun} from './v8-comparison.mjs';
import {materialPlan} from './v8-review-records.mjs';
import {showSalesReference} from './v8-plan-review.mjs';
test('matched factory models use repeatable counts and reject unregistered cases',()=>{
 assert.deepEqual(compareRun('NOMINAL_300_CONSTRAINED',0),[302,305]);
 assert.throws(()=>compareRun('unknown',0));
});
test('material demand is scoped, integral and preserves the source BOM',()=>{
 const d={scopeConfirmed:true,cadSha256:'a'.repeat(64),bom:[{id:'A',qty:2}]};
 assert.deepEqual(materialPlan(d,336),[{id:'A',qty:672}]);
 assert.equal(d.bom[0].qty,2);
 for(const n of [0,1.1,Infinity])assert.throws(()=>materialPlan(d,n));
 assert.throws(()=>materialPlan({...d,scopeConfirmed:false},1));
 assert.throws(()=>materialPlan({...d,cadSha256:null},1));
});

import {factoryDestination} from './v8-factory-redirect.mjs';
import {createRegister} from './api/quality-register.mjs';
import {invokeCloudflareHandler} from './lib/cloudflare-adapter.mjs';
test('retired factory links resolve to allowlisted native destinations',()=>{
 for(const [hash,target] of Object.entries({'':'#factory/0','#command-machine-controls':'#factory/7/plc','#command-product-panel':'#tool/vaea-cad','#command-product-clt':'#tool/vaea-clt','#engineeringThreadFactory':'#tool/engineering-thread','#//evil':'#factory/0'}))assert.equal(factoryDestination(hash),'/v8'+target);
});
test('quality register persists both workflows and rejects unauthorized, stale and invalid changes',async()=>{
 let stored,version=0,conflict=false;
 const env={VAOS_ARTIFACTS:{
  get:async()=>stored?{etag:String(version),json:async()=>JSON.parse(stored)}:null,
  put:async(k,data,{onlyIf})=>{
   assert.deepEqual(onlyIf,version?{etagMatches:String(version)}:{etagDoesNotMatch:'*'});
   if(conflict)return null;
   stored=data;return {etag:String(++version)};
  }
 }};
 const origin='https://vaos.example';
 const send=(body,email='shyamsundhar1982@gmail.com',source=origin)=>invokeCloudflareHandler(createRegister(()=>email&&{email}),new Request(origin+'/api/quality-register',body?{method:'POST',headers:{origin:source,'content-type':'application/json'},body:JSON.stringify(body)}:{}),env);
 assert.equal((await send(null,null)).status,401);
 assert.equal((await send(null,'other')).status,403);
 assert.equal((await send({},undefined,'https://other.example')).status,403);
 for(const type of ['risk','ncr']){
  const id=crypto.randomUUID(),values=[...Array(type==='risk'?3:6).fill('fixture'),'2027-01-01'];
  const body={action:'submit',values,id,type};
  assert.equal((await send({...body,values:[...values.slice(0,-1),'2027-02-30']})).status,422);
  assert.equal((await send(body)).status,200);
  assert.equal((await send(body)).status,409);
  const action=type==='risk'?'APPROVED_FOR_FOLLOW_UP':'RETURNED';
  assert.equal((await send({id,action})).status,422);
  const decision={id,action,reason:'evidence reviewed'};
  conflict=true;assert.equal((await send(decision)).status,409);conflict=false;
  assert.equal((await send(decision)).status,200);
  assert.equal((await send(decision)).status,409);
  assert.equal((await send({...decision,action:'CLOSED'})).status,422);
  const data=await (await send()).json();
  assert.deepEqual(data.records[0].history.map(e=>e.status),['SUBMITTED',action]);
  assert.equal(data.productionAuthorized,false);
 }
 assert.equal((await (await send()).json()).records.length,2);
});
