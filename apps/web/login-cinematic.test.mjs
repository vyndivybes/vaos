import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startSceneParallax } from './scene-parallax.mjs';

const load = file => readFileSync(new URL(file, import.meta.url), 'utf8');

test('login exposes the branded sign-in form with email and password manager support', () => {
  const html = load('./login.html');
  for (const id of ['login-form', 'email', 'password', 'remember', 'login-status', 'submit-button', 'access-help', 'cinematic-scene']) {
    assert.match(html, new RegExp(`id="${id}"`), `missing ${id}`);
  }
  assert.match(html, /method="post" action="\/api\/login"/);
  assert.match(html, /src="\/assets\/vayu-shastr-cinematic\.webp"/);
  assert.match(html, /autocomplete="username"/);
  assert.match(html, /autocomplete="current-password"/);
  assert.match(html, /aria-live="polite"/);
});

test('root and explicit login routes expose the same scene and sign-in controls', () => {
  const canonical = load('./login.html')
    .replace('data-app-page="login"', 'data-app-page="index"')
    .replace('data-vaos-view="login"', 'data-vaos-view="index"');
  assert.equal(load('./index.html'), canonical);
});

test('login uses an opaque themed form surface and visible field boundaries', () => {
  const css = load('./login-cinematic.css');
  assert.match(css, /\.access-console\s*\{[^}]*background:\s*var\(--color-surface-DEFAULT,[^)]+\)\s*!important/);
  assert.match(css, /input:not\(\[type="checkbox"\]\)\s*\{[^}]*border:\s*1px solid var\(--login-field-edge\)/);
});

test('login collapses to one column on narrow screens and suppresses decorative motion when requested', () => {
  const css = load('./login-cinematic.css');
  assert.match(css, /@media \(max-width: 820px\)\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\)\s*!important/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\[data-galactic-canvas\][^{]*\{\s*display:\s*none/);
});

test('parallax eases toward the latest pointer position and stops when motion is reduced', () => {
  const events = new Map();
  const styles = new Map();
  const frames = [];
  const motion = { matches: false, addEventListener: (_type, listener) => events.set('motion-change', listener) };
  const win = {
    innerWidth: 1000,
    innerHeight: 800,
    matchMedia: query => query.includes('reduced-motion') ? motion : { matches: true },
    addEventListener: (type, listener) => events.set(type, listener),
    document: { documentElement: { addEventListener: (type, listener) => events.set(type, listener) } },
    requestAnimationFrame: render => frames.push(render),
  };
  startSceneParallax({ style: { setProperty: (name, value) => styles.set(name, value) } }, win);

  let time = 0;
  const tick = () => frames.shift()(time += 1000 / 60);
  const settle = () => {
    for (let remaining = 40; frames.length && remaining > 0; remaining--) tick();
    assert.equal(frames.length, 0);
  };
  const move = events.get('pointermove');
  move({ clientX: 0, clientY: 0, pointerType: 'mouse' });
  move({ clientX: 1000, clientY: 800, pointerType: 'mouse' });
  assert.equal(frames.length, 1);
  tick();
  const firstOffset = parseFloat(styles.get('--scene-x'));
  assert.ok(firstOffset > 0 && firstOffset < 26);
  settle();
  assert.equal(styles.get('--scene-x'), '26.00px');
  assert.equal(styles.get('--scene-rx'), '-6.00deg');
  assert.equal(styles.get('--scene-light-x'), '100.00%');
  assert.equal(styles.get('--scene-light-y'), '100.00%');

  events.get('pointerleave')();
  settle();
  assert.equal(styles.get('--scene-x'), '0.00px');
  assert.equal(styles.get('--scene-light-x'), '50.00%');
  assert.equal(styles.get('--scene-light-y'), '50.00%');

  motion.matches = true;
  events.get('motion-change')();
  tick();
  move({ clientX: 1000, clientY: 800, pointerType: 'mouse' });
  assert.equal(frames.length, 0);
  assert.equal(styles.get('--scene-x'), '0.00px');

  motion.matches = false;
  move({ clientX: 1000, clientY: 800, pointerType: 'touch' });
  assert.equal(frames.length, 0);
});

test('cinematic login renders exactly one canonical licensed footer', () => {
  const html = load('./login.html');
  const exact = '© 2026 Vāyū Shastr Pvt. Ltd. All Rights Reserved.';
  assert.equal(html.split(exact).length - 1, 1, 'canonical copyright must appear once');
  assert.match(html, /<footer class="cinematic-legal">\s*<span>© 2026 Vāyū Shastr Pvt\. Ltd\. All Rights Reserved\.<\/span>/);
});

test('all VAOS public screens use the approved product name and official identity', () => {
  const name = 'VAOS Agentic AI Autonomous Ecosystem';
  for (const page of ['./login.html', './index.html', './workspace.html', './mission-status.html', './agent-supervision.html', './slack-qualification.html']) {
    const html = load(page);
    assert.ok(html.includes(name), page + ' lacks the approved VAOS product name');
    assert.match(html, /\/assets\/vayu-shastr-original\.webp/, page + ' lacks the official Vāyū logo');
    assert.match(html, /<link rel="icon" type="image\/webp" href="\/assets\/vayu-shastr-original\.webp"/, page + ' lacks branded favicon');
    assert.doesNotMatch(html, /VYNDI Agentic Operating System/i, page + ' still uses obsolete product description');
  }
});

test('authenticated cinematic stages layer cursor lighting behind content', () => {
  const css = load('./vaos-shell.css');
  assert.match(css, /radial-gradient\(circle at var\(--scene-light-x, 50%\) var\(--scene-light-y, 50%\)/);
  assert.match(css, /--stage-cursor-glow:/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\), \(hover: none\), \(pointer: coarse\)/);
  assert.match(css, /--stage-cursor-glow:\s*transparent/);
});


test('P0D6 pointer lighting releases pending frames outside visible scene and resumes without stale movement',()=>{
 const events=new Map(),styles=new Map(),frames=new Map();let serial=0,observe;
 const doc={hidden:false,documentElement:{addEventListener(){}},addEventListener:(type,fn)=>events.set('doc:'+type,fn)};
 const win={document:doc,innerWidth:1000,innerHeight:800,
  matchMedia:q=>({matches:!q.includes('reduced-motion')}),
  addEventListener:(type,fn)=>events.set(type,fn),
  requestAnimationFrame:fn=>{frames.set(++serial,fn);return serial;},
  cancelAnimationFrame:id=>frames.delete(id),
  IntersectionObserver:class{constructor(fn){observe=fn;}observe(){}disconnect(){}}
 };
 const scene={style:{setProperty:(name,value)=>styles.set(name,value)}};
 startSceneParallax(scene,win);
 const move=()=>events.get('pointermove')({clientX:1000,clientY:800,pointerType:'mouse'});
 observe([{target:scene,isIntersecting:true}]);move();assert.equal(frames.size,1);
 observe([{target:scene,isIntersecting:false}]);assert.equal(frames.size,0);assert.equal(styles.get('--scene-x'),'0.00px');
 move();assert.equal(frames.size,0);
 observe([{target:scene,isIntersecting:true}]);move();assert.equal(frames.size,1);
 doc.hidden=true;events.get('doc:visibilitychange')();assert.equal(frames.size,0);
 move();assert.equal(frames.size,0);
 doc.hidden=false;events.get('doc:visibilitychange')();move();assert.equal(frames.size,1);
 events.get('pagehide')();assert.equal(frames.size,0);
});

 test('galactic gateway preserves native login and uses local decorative renderer',()=>{const html=load('./login.html');assert.match(html,/galactic-gateway\.css/);assert.match(html,/data-galactic="login"/);assert.match(html,/action="\/api\/login"/);assert.match(load('./app.mjs'),/mountGalacticScene/);assert.match(load('./vaos-shell.mjs'),/vaos-galactic-arrival/);assert.match(load('./galactic-scene.mjs'),/prefers-reduced-motion/);assert.match(load('./galactic-gateway.css'),/pointer-events:none/);});


test('galactic raster budget remains bounded across mobile and 4K displays',async()=>{
 const {galacticRasterSize}=await import('./galactic-scene.mjs');
 for(const [w,h,dpr,quiet] of [[390,844,3,false],[3840,2160,2,true],[7680,4320,2,false],[0,NaN,Infinity,false]]){const r=galacticRasterSize(w,h,dpr,quiet);assert.ok(r.width>=1&&r.height>=1&&r.width*r.height<=1400000);}
 assert.deepEqual(galacticRasterSize(800,600,1,true),{width:800,height:600});
 assert.match(load('./galactic-scene.mjs'),/1000\/30-1/);assert.match(load('./galactic-scene.mjs'),/if\(e.persisted\)/);assert.match(load('./galactic-gateway.css'),/not\(\[data-galactic-renderer="webgl"\]\)/);assert.match(load('./vaos-universal-theme.css'),/min-width:1000px\) and \(min-height:660px\)/);
});
