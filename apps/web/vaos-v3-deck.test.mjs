import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deckTiming,deckFrames,deckAllowed} from './vaos-v3-deck.mjs';
test('stagger is bounded and settles at the original layout',()=>{
 assert.deepEqual(deckTiming(0),{duration:420,delay:0});
 assert.deepEqual(deckTiming(3),{duration:420,delay:108});
 assert.equal(deckTiming(99).delay,180);
 const f=deckFrames(2);
 assert.equal(f.at(-1).translate,'0px 0px');
 assert.equal(f.at(-1).scale,'1');
 assert.equal(f.at(-1).opacity,1);
 assert.ok(f[0].translate!==f.at(-1).translate);
});
test('entry and departure effects are suppressed for accessibility and immersive operation',()=>{
 const base={low:false,reduced:false,forced:false,hidden:false,immersive:false};
 assert.equal(deckAllowed(base),true);
 for(const key of Object.keys(base))assert.equal(deckAllowed({...base,[key]:true}),false,key);
});
test('legacy and native V3 opt into browser-owned navigation without intercepting links',()=>{
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
 for(const p of ['vaos-universal-theme.css','v3.css'])assert.match(read(p),/@import\s+url\(['"]\/vaos-v3-deck\.css['"]\)/,p);
 assert.match(read('vaos-v3-motion.mjs'),/mountFloatingDeck\(doc,win\)/);
 const css=read('vaos-v3-deck.css');
 assert.match(css,/@view-transition\s*\{\s*navigation:\s*auto/);
 assert.match(css,/::view-transition\s*\{\s*pointer-events:\s*none/);
 const code=read('vaos-v3-deck.mjs');
 assert.doesNotMatch(code,/preventDefault|location\.assign|history\.pushState/);
 assert.match(code,/pageswap/);
});
