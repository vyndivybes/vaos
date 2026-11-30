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
