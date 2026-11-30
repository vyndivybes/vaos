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
 for(const id of ['vaos-voice-question','vaos-voice-ask','vaos-voice-mic','vaos-wake-toggle','vaos-voice-stop','vaos-voice-speak','vaos-wake-indicator']){
  assert.equal(widget.split('id="'+id+'"').length,2,id+' unique');
  assert.ok(widget.indexOf('id="'+id+'"')<settings,id+' always accessible');
 }
 assert.match(voice,/mountNeuralConnection\(advanced\)/);
 assert.match(voice,/mountJarvisTools\(root,\{container:advanced\}\)/);
 assert.match(voice,/mountConversationMemory\(\{container:advanced/);
 assert.match(tools,/container\.append\(details\)/);
 assert.match(tools,/if\(container!==root\)container\.open=true/);
 assert.match(tools,/review:\(j,s\)=>new Promise\(resolve=>\{\s*reveal\(\)/);
});
