import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
const dir=new URL('./',import.meta.url);
const read=name=>readFileSync(new URL(name,dir),'utf8');
test('all frontend HTML entry points load the universal theme once before any dashboard layout',()=>{
 const pages=readdirSync(dir).filter(name=>name.endsWith('.html'));
 assert.ok(pages.length>=24);
 for(const page of pages){
  const head=read(page).split(/<\/head>/i)[0];
  const styles=[...head.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)];
  assert.equal(styles.filter(m=>m[0].includes('/vaos-universal-theme.css')).length,1,page);
  const themeIndex=styles.findIndex(m=>m[0].includes('/vaos-universal-theme.css'));
  const overrides=styles.slice(themeIndex+1);
  assert.ok(overrides.length===0 || (overrides.length===1 && overrides[0][0].includes('/vaos-dashboard.css')),page);
 }
});
test('universal design system uses local typography, dark tokens and bounded motion',()=>{
 const css=read('vaos-universal-theme.css');
 for(const token of ['--u-canvas','--u-surface','--u-text','--u-accent','--u-radius','--u-ease-out','--u-motion-fast','--u-motion-standard'])assert.ok(css.includes(token),token);
 assert.match(css,/--u-motion-fast: 140ms/);
 assert.match(css,/--u-motion-standard: 220ms/);
 assert.match(css,/prefers-reduced-motion: reduce/);
 assert.match(css,/scale\(\.98\)/);
 assert.doesNotMatch(css,/transition:\s*all|scale\(0\)|https?:\/\//);
 assert.match(css,/focus-visible/);
});


test('P0D6 shared theme provides short-screen conversation access, bounded controls and local table scrolling',()=>{
 const css=read('vaos-universal-theme.css');
 const layout=css.slice(css.indexOf('JARVIS 3.0 — responsive comfort'));
 assert.ok(layout.length>500);
 assert.match(layout,/@media\s*\(max-height:\s*800px\)/);
 assert.match(layout,/#vaos-main-voice\s*\{max-height:none!important;overflow:visible!important\}/);
 assert.match(layout,/\.jarvis-transcript\s*\{[^}]*min-height:120px/);
 assert.match(layout,/\.mission-table-scroll[^}]*overflow-x:auto/);
 assert.match(layout,/\.va-voice-compose[^}]*min-height:var\(--vaos-control-min,44px\)/);
 assert.match(layout,/prefers-reduced-motion:\s*reduce/);
 assert.doesNotMatch(layout,/overflow-x:\s*hidden|transition:\s*all/);
});
