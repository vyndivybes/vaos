import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {motionVector, motionAllowed} from './vaos-v3-motion.mjs';

test('V3 glass response is centered and bounded at the edges',()=>{
  const rect={left:10,top:20,width:100,height:80};
  assert.deepEqual(motionVector(rect,60,60),{x:50,y:50,rx:0,ry:0});
  assert.deepEqual(motionVector(rect,-100,200),{x:0,y:100,rx:-2.8,ry:-2.8});
  assert.equal(motionVector({left:0,top:0,width:0,height:10},1,1),null);
});
test('motion admission rejects touch, reduced motion, low effects and hidden documents',()=>{
  const base={fine:true,reduced:false,low:false,hidden:false,pointerType:'mouse'};
  assert.equal(motionAllowed(base),true);
  for(const override of [{fine:false},{reduced:true},{low:true},{hidden:true},{pointerType:'touch'}]){
    assert.equal(motionAllowed({...base,...override}),false);
  }
});
test('all existing page entry points have a shared V3 motion path, including login and frozen V8',()=>{
  const dir=new URL('./',import.meta.url);
  const read=p=>readFileSync(new URL(p,dir),'utf8');
  for(const p of readdirSync(dir).filter(p=>p.endsWith('.html'))){
    const html=read(p);
    if(p==='vaos-v8.html'){
      // V8 motion is embedded and independently frozen, not V3 shell motion.
      assert.equal(createHash('sha256').update(html).digest('hex'),'b90c5e5d9eac293a7e29ec51e553c064251393925304152ca87d11f3e5694bd5');
      continue;
    }
    if(p==='vaos-v9-it12.html'){
      // V9 IT12 motion is embedded and independently frozen, not V3 shell motion.
      assert.equal(createHash('sha256').update(html).digest('hex'),'1a7dc0715b32d73430ee89b78ac654d28bc8c1209d78441da2389ac27a4f2408');
      continue;
    }
    if(p==='vaos-v9-login.html'){
      // V9 login motion is self-contained, not V3 shell motion.
      assert.equal(createHash('sha256').update(html).digest('hex'),'3e0717d0ef4fa1e36bce997ba6094585614798fee93f0e8e44cb7276f20991f6');
      continue;
    }
    const entry=p==='index.html'||p==='login.html'?'app.mjs':'vaos-shell.mjs';
    assert.ok(html.includes('/'+entry),p);
    assert.match(read(entry),/mountV3Motion\(/,entry);
  }
  assert.match(read('../../archive/legacy-web/v3/index.html'),/src="\/v3.mjs"/);
  const v8=read('vaos-v8.html');
  assert.match(v8,/motion=matchMedia\('\(prefers-reduced-motion:reduce\)'\)\.matches/);
  assert.match(v8,/if\(motion\|\|e\.pointerType==='touch'\)return/);
  assert.match(read('v3.mjs'),/mountV3Motion\(/);
  assert.match(read('vaos-v3-motion.css'),/prefers-reduced-motion: reduce/);
  assert.match(read('vaos-v3-motion.css'),/data-performance="low"/);
  assert.match(read('vaos-v3-motion.css'),/pointer-events:\s*none/);
});

test('archived V3 retains shared tokens and canonical V8 exposes its own theme and motion controls',()=>{
  const html=readFileSync(new URL('../../archive/legacy-web/v3/index.html',import.meta.url),'utf8');
  for(const asset of ['/vaos-themes.css','/vaos-theme-engine.js'])assert.ok(html.includes(asset),asset);
  const v8=readFileSync(new URL('./vaos-v8.html',import.meta.url),'utf8');
  for(const control of ['theme','motion'])assert.ok(v8.includes('id="'+control+'"'));
  for(const token of ['--accent:','--surface:','--text:'])assert.ok(v8.includes(token),token);
  assert.match(v8,/classList\.toggle\('light'\)/);
  assert.match(v8,/classList\.toggle\('reduced',motion\)/);
  const css=readFileSync(new URL('./vaos-v3-motion.css',import.meta.url),'utf8');
  for(const token of ['--color-accent-DEFAULT','--color-surface-glass','--color-text-primary'])assert.ok(css.includes(token),token);
  assert.match(css,/\.vaos-v3-arrival\s*\{[^}]*pointer-events:\s*none/);
});

test('legacy dashboard entry remains discoverable and points to the V8 redirect',()=>{
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
  assert.match(read('workspace.html'),/<a\b[^>]*href="\/v3\/"[^>]*>V3 dashboard<\/a>/);
  assert.match(read('vaos-shell.mjs'),/\['V3 dashboard',\s*'\/v3\/',\s*'v3'\]/);
  assert.match(read('../../archive/legacy-web/v3/index.html'),/<body\b[^>]*data-vaos-view="v3"/);
  assert.match(read('cloudflare-worker.mjs'),/\['\/v3\/', '\/v9'\]/);
  assert.match(read('vaos-v8.html'),/id="nav"/);
});
