import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
const dir=new URL('./',import.meta.url);
const read=name=>readFileSync(new URL(name,dir),'utf8');
test('all frontend HTML entry points load the universal theme exactly once and last',()=>{
 const pages=readdirSync(dir).filter(name=>name.endsWith('.html'));
 assert.ok(pages.length>=24);
 for(const page of pages){
  const head=read(page).split(/<\\/head>/i)[0];
  const styles=[...head.matchAll(/<link\\b[^>]*rel=["']stylesheet["'][^>]*>/gi)];
  assert.equal(styles.filter(m=>m[0].includes('/vaos-universal-theme.css')).length,1,page);
  assert.ok(styles.at(-1)[0].includes('/vaos-universal-theme.css'),page);
 }
});
test('universal design system uses local typography, dark tokens and bounded motion',()=>{
 const css=read('vaos-universal-theme.css');
 for(const token of ['--u-canvas','--u-surface','--u-text','--u-accent','--u-radius','--u-ease-out','--u-motion-fast','--u-motion-standard'])assert.ok(css.includes(token),token);
 assert.match(css,/--u-motion-fast: 140ms/);
 assert.match(css,/--u-motion-standard: 220ms/);
 assert.match(css,/prefers-reduced-motion: reduce/);
 assert.match(css,/scale\\(\\.98\\)/);
 assert.doesNotMatch(css,/transition:\\s*all|scale\\(0\\)|https?:\\/\\//);
 assert.match(css,/focus-visible/);
});
