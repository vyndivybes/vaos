import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';

const read=async path=>readFile(new URL(path,import.meta.url),'utf8');
const themePath='./vaos-kinetic.css';

test('all VAOS HTML workspaces load the shared application shell',async()=>{
 const pages=(await readdir(new URL('./',import.meta.url))).filter(name=>name.endsWith('.html'));
 assert.ok(pages.length>=17,'all existing workspaces should remain available');
 for(const page of pages){
  const html=await read('./'+page);
  if(page==='vaos-v8.html'){
   // The isolated, founder-approved V8 artifact keeps its own locked shell and stylesheet.
   assert.equal(createHash('sha256').update(html).digest('hex'),'efdc20ae2f6f23a120bc10d235492901676063f45b8731e3ec9afe68c151b54c');
   continue;
  }
  const styles=[...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)].map(match=>match[0]);
  assert.ok(styles.length>=1,page+' has styles');
  const themeIndex = styles.findIndex(link => link.includes('/vaos-universal-theme.css'));
  assert.match(styles[themeIndex - 1],/href=["']\/vaos-shell\.css["']/i,page+' loads the application shell immediately before the universal theme');
  assert.equal(styles.filter(link=>link.includes('/vaos-shell.css')).length,1,page+' loads the application shell once');
  if (!['index.html','login.html','email-signup.html'].includes(page)) {
   assert.equal([...html.matchAll(/<section\b[^>]*\bdata-jarvis-scene\b/g)].length,1,page+' has one cinematic stage');
   assert.match(html,/data-vaos-header/);
   assert.match(html,/src="\/vaos-shell\.mjs"/);
  }
 }
});

test('founder command homepage presents real workspace links instead of invented KPI screenshots',async()=>{
 const html=await read('./workspace.html');
 assert.match(html,/class="kinetic-intro"/);
 assert.match(html,/id="kinetic-title"/);
 for(const href of ['/neural-knowledge.html','/visual-command.html','/founder-console.html'])
  assert.ok(html.includes('href="'+href+'"'),'launch point '+href);
 assert.match(html,/Interface previews only/);
 assert.match(html,/id="command-view"/,'live operational cockpit must remain');
 assert.match(html,/id="command-bar"/,'existing command control must remain');
 assert.doesNotMatch(html,/<iframe\b/i,'no nested dashboard');
});

test('new theme uses editorial typography, responsive presentation and accessible reduced motion',async()=>{
 const css=await read(themePath);
 for(const token of ['--kinetic-bg','--kinetic-ink','--kinetic-accent','--kinetic-border'])
  assert.ok(css.includes(token),token);
 assert.match(css,/\.kinetic-intro/);
 assert.match(css,/\.kinetic-feature/);
 assert.match(css,/@media\s*\(max-width:\s*760px\)/);
 assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
 assert.match(css,/:focus-visible/);
 assert.doesNotMatch(css,/@import\s+url\(https?:/i,'theme assets must not require a paid or external provider');
});

test('all authenticated entry points inherit the shared V2 command shell without introducing new authority',async()=>{
 const pages=(await readdir(new URL('./',import.meta.url))).filter(name=>name.endsWith('.html')&&!['index.html','login.html','email-signup.html'].includes(name));
 const [shell,css]=await Promise.all([read('./vaos-shell.mjs'),read('./vaos-universal-theme.css')]);
 for(const page of pages){
  const html=await read('./'+page);
  if(page==='vaos-v8.html'){
   assert.equal(createHash('sha256').update(html).digest('hex'),'efdc20ae2f6f23a120bc10d235492901676063f45b8731e3ec9afe68c151b54c');
   continue;
  }
  assert.ok(html.includes('data-vaos-view="'+page.replace('.html','')+'"'),page+' identifies its workspace');
 }
 assert.match(shell,/function bindUniversalWorkbenchV2/);
 assert.match(shell,/data-workbench-v2/);
 assert.match(shell,/data-workbench-section/);
 assert.match(shell,/scrollIntoView/);
 assert.match(css,/Universal Command Shell V2/);
 assert.match(css,/data-workbench-v2/);
 assert.match(css,/prefers-reduced-motion/);
 assert.doesNotMatch(shell,/fetch\(|XMLHttpRequest|\/api\//);
});
