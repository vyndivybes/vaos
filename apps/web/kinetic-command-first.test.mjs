import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=(path)=>readFileSync(new URL(path,import.meta.url),'utf8');

test('live cockpit precedes the optional and collapsed gallery on initial load',()=>{
 const html=read('./workspace.html');
 const start=html.indexOf('<section class="kinetic-intro"');
 const command=html.indexOf('<form class="workspace-search');
 const cockpit=html.indexOf('<section id="command-view"');
 const module=html.indexOf('<section id="module-view"');
 assert.ok(cockpit>=0&&command>cockpit&&start>command&&module>start,
  'The JARVIS home and governed command form must appear before the optional tour');
 const first=html.slice(start,module);
 assert.match(first,/Workspace tour/);
 const workbench=html.slice(cockpit,start);
 assert.match(workbench,/class="workspace-workbench"/);
 assert.ok(workbench.indexOf("founder-cockpit")>=0 && workbench.indexOf("vaos-main-voice")>workbench.indexOf("founder-cockpit"),"operational overview precedes assistant");
 assert.match(workbench,/class="fc-prompts workspace-suggestions"/);
 const detailsTag=workbench.match(/<details\b[^>]*class="workspace-details"[^>]*>/)?.[0];
 assert.ok(detailsTag,'source evidence disclosure must remain available');
 assert.doesNotMatch(detailsTag,/\sopen(?:\s|=|>)/,'source evidence disclosure must remain collapsed');
 assert.doesNotMatch(html.slice(cockpit,command),/class="kinetic-gallery"/);
 assert.match(first,/<details\b[^>]*class="kinetic-exhibition"[^>]*>/);
 assert.doesNotMatch(first,/<details\b[^>]*class="kinetic-exhibition"[^>]*\bopen\b/);
 assert.ok(first.indexOf('<summary')<first.indexOf('class="kinetic-gallery"'));
 assert.match(html,/id="command-bar"/);
 assert.match(html,/id="command-view"/);
 assert.match(html,/id="founder-cockpit"/);
});

test('quick actions lead to original governed workspaces, not simulated data or action execution',()=>{
 const html=read('./workspace.html');
 const first=html.match(/<nav class="va-product-nav"[^>]*>[\s\S]*?<\/nav>/)?.[0];
 assert.ok(first);
 for(const route of ['/visual-intelligence.html?viz=evidence','/visual-command.html','/neural-knowledge.html','/mission-status.html']){
  assert.ok(first.includes('href="'+route+'"'),route);
 }
 assert.match(first,/Analytics/);
 assert.match(html,/Interface previews only\./);
 assert.doesNotMatch(first,/<iframe\b|<script\b|formaction=|onclick=/i);
});

test('compact style removes poster-scale typography and duplicate sidebar logo',()=>{
 const css=read('./vaos-kinetic.css');
 assert.match(css,/\.workspace-workbench\s*\{/);
 assert.match(css,/\.kinetic-exhibition\s*\{/);
 assert.match(css,/\.workspace-details\s*\{/);
 assert.match(css,/\.workspace-body \.sidebar-brand-card\s*\{\s*display:none!important/);
 assert.match(css,/\.workspace-body #module-title/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/:focus-visible/);
});

test('existing gallery behavior and controls survive in the expandable atlas',()=>{
 const html=read('./workspace.html');
 const js=read('./kinetic-wall.mjs');
 assert.equal([...html.matchAll(/class="kinetic-tile /g)].length,10);
 for(const category of ['all','intelligence','operations','systems']){
  assert.ok(html.includes('data-kinetic-filter="'+category+'"'));
 }
 assert.match(js,/function apply\(category\)/);
 assert.match(js,/operational\.hidden/);
 assert.doesNotMatch(js,/localStorage|sessionStorage|sendBeacon/);
});
