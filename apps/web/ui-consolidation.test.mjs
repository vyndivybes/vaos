import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
test('primary and directory navigation do not duplicate agent supervision',()=>{
 const shell=read('./vaos-shell.mjs');
 assert.equal((shell.match(/['"]\/agent-supervision\.html['"]/g)||[]).length,1);
});
test('ending a voice conversation removes repeated status without changing microphone shutdown',()=>{
 const voice=read('./main-voice.mjs');
 assert.match(voice,/if\(wakeStatus\?\.textContent===message\)wakeStatus\.textContent='';/);
 assert.match(voice,/wake\?\.disable\(message\);/);
 assert.match(voice,/releaseConversationInput\(\);/);
});
test('mobile command overview uses a bounded grid and hides redundant quick navigation',()=>{
 const css=read('./vaos-universal-theme.css');
 assert.match(css,/\/\* Mobile consolidation: canonical navigation and readable company metrics\. \*\//);
 assert.match(css,/\.fc-metrics > :is\(a,button\)\{display:grid!important;grid-template-columns:minmax\(0,1fr\)!important/);
});


test('P0D1 contextual navigation uses one allowlisted compact switcher without duplicate primary links',()=>{
 const shell=read('./vaos-shell.mjs'),css=read('./vaos-universal-theme.css');
 const context=shell.slice(shell.indexOf('function bindContextNavigation()'));
 assert.match(context,/document\.createElement\('select'\)/);
 assert.match(context,/if\(primary\.some\(item=>item\[2\]===route\[2\]\)\)continue/);
 assert.match(context,/allowed\.get\(select\.value\)/);
 assert.doesNotMatch(context,/document\.createElement\('a'\)/);
 assert.match(css,/\.task-domain-nav select:focus-visible/);
 assert.match(css,/\.task-domain-nav select\{width:100%\}/);
});


test('P0D2 assistant retains one primary composer and keeps safety controls outside advanced settings',()=>{
 const html=read('./workspace.html'),voice=read('./main-voice.mjs'),tools=read('./lib/jarvis-tools-ui.mjs');
 const start=html.indexOf('id="vaos-main-voice"'),end=html.indexOf('class="vaos-live-charts"',start);
 const widget=html.slice(start,end),settings=widget.indexOf('id="jarvis-assistant-settings"');
 assert.ok(settings>0);
 for(const id of ['vaos-voice-question','vaos-voice-ask','vaos-wake-toggle','vaos-voice-stop','vaos-voice-speak','vaos-wake-indicator','vaos-media-attach','vaos-media-camera']){
  assert.equal(widget.split('id="'+id+'"').length,2,id+' unique');
  assert.ok(widget.indexOf('id="'+id+'"')<settings,id+' always accessible');
 }
 assert.equal(widget.split('id="vaos-voice-mic"').length,2,'one-shot microphone unique');
 assert.ok(widget.indexOf('id="vaos-voice-mic"')>settings,'optional one-shot dictation is in advanced settings');
 assert.match(voice,/stop\.hidden=stop\.disabled\|\|wakeEnabled\|\|speechSetupPending/);
 assert.match(voice,/wakeToggle\.textContent=speechSetupPending\?'Cancel voice setup':wakeEnabled\?'Stop voice':'Start voice'/);
 assert.match(voice,/mountNeuralConnection\(advanced\)/);
 assert.match(voice,/mountJarvisTools\(root,\{container:advanced\}\)/);
 assert.match(voice,/mountConversationMemory\(\{container:advanced/);
 assert.match(tools,/container\.append\(details\)/);
 assert.match(tools,/if\(container!==root\)container\.open=true/);
 assert.match(tools,/review:\(j,s\)=>new Promise\(resolve=>\{\s*reveal\(\)/);
});


test('P0D3 operations opens the existing source-backed workforce overview, not a mission-only lookup',()=>{
 const shell=read('./vaos-shell.mjs'),html=read('./agent-supervision.html');
 assert.match(shell,/\['Operations', '\/agent-supervision\.html', 'agent-supervision'\]/);
 assert.match(shell,/\['Mission tracking','\/mission-status\.html','mission-status'\]/);
 assert.match(html,/id="agent-command-title">Operations</);
 assert.ok(html.indexOf('id="supervision-approvals"')<html.indexOf('id="supervision-agents"'),'approval exceptions precede roster');
 assert.match(html,/href="\/workspace\?view=approvals"/);
 assert.match(html,/id="supervision-scope"/);
});

test('P0D3 stale or substituted mission readback cannot admit a UI control',async()=>{
 const old={document:globalThis.document,fetch:globalThis.fetch};
 const nodes=new Map(),events=new Map(),requests=[];
 const node=selector=>{
  if(!nodes.has(selector))nodes.set(selector,{value:'',textContent:'',hidden:false,disabled:false,
   addEventListener(name,fn){events.set(selector+':'+name,fn);},
   replaceChildren(){},appendChild(){}});
  return nodes.get(selector);
 };
 const envelope=missionId=>({data:{schemaVersion:'vaos.langgraph-supervisor.v1',operation:'MONITOR',
  missionId,status:'OBSERVED',businessEffectsExecuted:false,monitor:{
   observedAt:'2026-12-01T00:00:00Z',agents:[],pendingApprovals:[],controls:{runSafeEnabled:true},
   mission:missionId?{id:missionId,status:'ACTIVE',blockedWorkPackages:[],handoffs:[{eligible:true}]}:null
  }}});
 let resolveRead;
 globalThis.document={querySelector:node,querySelectorAll:()=>[],createElement:()=>({appendChild(){}})};
 globalThis.fetch=async(url,options)=>{
  requests.push({url,method:options.method});
  if(requests.length===1)return {ok:true,json:async()=>envelope(null)};
  if(requests.length===2)return new Promise(resolve=>{resolveRead=resolve;});
  return {ok:true,json:async()=>envelope('MISSION-OTHER')};
 };
 try{
  await import('./agent-supervision.mjs?p0d3-stale-selection');
  await new Promise(resolve=>setImmediate(resolve));
  const input=node('#supervision-mission'),run=node('#supervision-run');
  input.value='MISSION-ONE';
  const refresh=events.get('#supervision-form:submit');
  refresh({preventDefault(){}});
  input.value='MISSION-TWO';events.get('#supervision-mission:input')();
  resolveRead({ok:true,json:async()=>envelope('MISSION-ONE')});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(run.disabled,true);
  assert.equal(node('#supervision-report').hidden,true);
  events.get('#supervision-run:click')();
  assert.equal(requests.length,2,'stale selection cannot dispatch');
  refresh({preventDefault(){}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(run.disabled,true);
  assert.equal(node('#supervision-report').hidden,true);
  assert.equal(requests.length,3);
 }finally{Object.assign(globalThis,old);}
});


test('P0D5 Brain separates private history from repository search and retains nested evidence links',()=>{
 const html=read('./neural-knowledge.html'),shell=read('./vaos-shell.mjs'),css=read('./vaos-universal-theme.css');
 assert.match(html,/id="page-title">Brain</);
 assert.match(html,/id="brain-repository-search"/);
 assert.match(html,/id="brain-private-search"/);
 assert.match(shell,/\['Documents',\['#brain-repository-search'\]\]/);
 assert.match(shell,/\['Private memory',\['#brain-private-search','#historical-knowledge'\]\]/);
 assert.match(shell,/node===target\|\|node\.contains\(target\)/);
 assert.match(shell,/window\.addEventListener\('hashchange',revealLinkedView\)/);
 assert.match(shell,/aria-controls/);
 assert.match(css,/\.command-v2-knowledge-tabs button:focus-visible/);
});
test('P0D5 concealed universe does not allocate a 3D renderer and invalidates pending mounts',()=>{
 const ui=read('./unified-knowledge-ui.mjs');
 assert.match(ui,/if\(\$\('knowledge-universe'\)\.hidden\|\|mode!=='spatial'\|\|!view\.nodes\.length\)return/);
 assert.match(ui,/window\.addEventListener\('vaos:brain-view-changed'/);
 assert.match(ui,/if\(\$\('knowledge-universe'\)\.hidden\)renderSpatial\(\{nodes:\[\]\},''\)/);
 assert.match(ui,/generation!==spatialGeneration\)\{instance\.dispose\(\);return;\}/);
});


test('P0D7 cancellation is contextual: idle Stop hidden, active voice has immediate Stop or Cancel',()=>{
 const css=read('./vaos-shell.css'),html=read('./workspace.html'),voice=read('./main-voice.mjs');
 assert.doesNotMatch(css,/#vaos-voice-stop:disabled\s*\{[^}]*display:\s*none/);
 assert.match(html,/<button id="vaos-voice-stop" type="button" disabled hidden>/);
 assert.match(voice,/stop\.disabled=!recognition&&!controller&&!player\.active\(\)&&!wakeEnabled&&!speechSetupPending/);
 assert.match(voice,/stop\.hidden=stop\.disabled\|\|wakeEnabled\|\|speechSetupPending/);
 assert.match(voice,/if\(speechSetupPending\)\{endConversation\(/);
 assert.match(voice,/if\(wake\.isEnabled\(\)\)\{endConversation\(/);
});

test('Factory Twin exposes all existing feature destinations from the archived V3 feature directory and shipped Factory Command',()=>{
 const shell=read('./vaos-shell.mjs'),html=read('../../archive/legacy-web/v3/index.html');
 assert.ok(shell.includes("['Product Twin','/factory-command-v5.html#command-product-panel','product-twin']"));
 const nav=html.match(/<nav class="v3-twin-feature-nav v3-glass"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
 assert.ok(nav,'visible feature navigation must exist');
 const expected=["/factory-command-v5.html","/factory-command-v5.html#command-facilities-title","/factory-command-v5.html#command-motion-controls","/factory-command-v5.html#command-product-panel","/factory-command-v5.html#ops-title","/factory-command-v5.html#command-product-clt","/factory-command-v5.html#ops-qa-form","/factory-command-v5.html#command-utility-spine-panel","/factory-command-v5.html#command-bi-heading","/factory-command-v5.html#command-approved-plan","/factory-command-v5.html#command-vyndi-snapshot-btn","/factory-command-v5.html#command-qa-form"];
 const actual=[...nav.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
 assert.deepEqual(actual,expected);
 for(const href of expected){
  const [pathname,anchor]=href.split('#');
  const target=pathname==='/v3/'?html:read('.'+pathname);
  if(anchor)assert.ok(target.includes('id="'+(pathname==='/v3/'?'view-'+anchor:anchor)+'"'),href+' target exists');
 }
 assert.match(read('./v3.css'),/\.v3-twin-feature-nav[\s\S]*?flex-wrap:\s*wrap/);
});


test('product engineering mounts in Factory Command existing canvas without a second engine or render loop',()=>{
 const html=read('./factory-command-v5.html'),render=read('./factory-command-v5-babylon.mjs'),ui=read('./factory-command-v5.mjs');
 assert.match(html,/id="command-product-panel"/);
 assert.match(html,/data-tab="product"/);
 assert.equal((render.match(/new Engine\(/g)||[]).length,1);
 assert.equal((render.match(/engine\.runRenderLoop\(/g)||[]).length,1);
 assert.match(render,/if\(product\)\{product\.scene\.render\(\);publishFrameEvidence\(product\.scene,'product'\);return;\}/);
 assert.match(render,/product\?\.scene\.dispose\(\)/);
 assert.match(ui,/scene\?\.showProduct\?\.\(/);
 assert.match(ui,/NO|ENGINE_UNAVAILABLE|No result fabricated/);
});


test('archived factory directory retains all twelve shipped Factory Command destinations',()=>{
 const html=read('../../archive/legacy-web/v3/index.html'),nav=html.match(/<nav class="v3-twin-feature-nav v3-glass"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
 assert.ok(nav);const links=[...nav.matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(links.length,12);assert.ok(links.every(href=>href.startsWith('/factory-command-v5.html')));
 assert.match(read('./factory-command-v5-business-ui.mjs'),/summarizeV3EnterpriseBi\(lastPacket,requestedPeriod/);
});
