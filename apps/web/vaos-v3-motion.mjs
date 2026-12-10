import { mountFloatingDeck } from './vaos-v3-deck.mjs';
/* Shared decorative V3 motion. Does not change navigation, data or authorization. */
export function motionVector(rect, clientX, clientY) {
  if (!rect || ![rect.left,rect.top,rect.width,rect.height,clientX,clientY].every(Number.isFinite) || rect.width<=0 || rect.height<=0) return null;
  const clamp=n=>Math.min(100,Math.max(0,n));
  const x=clamp((clientX-rect.left)/rect.width*100);
  const y=clamp((clientY-rect.top)/rect.height*100);
  return {x,y,rx:(50-y)/50*2.8,ry:(x-50)/50*2.8};
}
export function motionAllowed({fine,reduced,low,hidden,pointerType}) {
  return Boolean(fine&&!reduced&&!low&&!hidden&&pointerType!=='touch');
}
const surfaces='.v3-card,.v3-panel,.agent-metric,.agent-roster-card,.skill-card,.tenant-card,.vi-card,.mi-card,.ft-card,.sp-stat,.kpi-card,.metric-card,.wa-panel,.founder-panel,.card,.panel,.access-console';
const protectedContent='canvas,iframe,video,dialog,table,form,input,textarea,select,button,a,details,[contenteditable],[data-jarvis-scene],[role="dialog"]';
const instances=new WeakMap();
export function mountV3Motion(doc=globalThis.document,win=globalThis.window) {
  if(!doc?.body||!doc.documentElement||!doc.head||!win?.matchMedia||!win.MutationObserver) return;
  if(instances.has(doc)) return instances.get(doc);
  const root=doc.documentElement;
  root.dataset.vaosV3Motion='ready';
  if(!doc.getElementById('vaos-v3-motion-style')){
    const link=doc.createElement('link');
    link.id='vaos-v3-motion-style';link.rel='stylesheet';link.href='/vaos-v3-motion.css';
    doc.head.append(link);
  }
  const fine=win.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
  const forced=win.matchMedia('(forced-colors: active)');
  let active=null,point=null,frame=0;
  let arrival=null,arrivalTimer=0;
  const allowArrival=()=>!reduced.matches&&!forced.matches&&root.dataset.performance!=='low';
  if(doc.body.hasAttribute('data-galactic-arrival')&&allowArrival()){
    arrival=doc.createElement('div');arrival.className='vaos-v3-arrival';arrival.setAttribute('aria-hidden','true');
    const logo=doc.createElement('img');logo.src='/assets/vayu-shastr-3d-logo.png';logo.alt='';
    const title=doc.createElement('span');title.textContent='VĀYÚ SHASTR · VAOS 3.0';
    arrival.append(logo,title);doc.body.append(arrival);
    arrivalTimer=win.setTimeout(()=>{arrival?.remove();arrival=null;},850);
  }
  function clearArrival(){if(arrivalTimer)win.clearTimeout(arrivalTimer);arrivalTimer=0;arrival?.remove();arrival=null;}
  const admitted=type=>motionAllowed({fine:fine.matches,reduced:reduced.matches||forced.matches,low:root.dataset.performance==='low',hidden:doc.hidden,pointerType:type});
  function clear(){
    if(frame)win.cancelAnimationFrame(frame);
    frame=0;point=null;
    if(active){delete active.dataset.vaosV3Surface;delete active.dataset.vaosV3Tilt;delete active.dataset.vaosV3Specular;
      for(const key of ['--v3-motion-x','--v3-motion-y','--v3-motion-rx','--v3-motion-ry'])active.style.removeProperty(key);}
    active=null;
  }
  function draw(){
    frame=0;
    if(!active||!point||!active.isConnected||!admitted(point.type)){clear();return;}
    const m=motionVector(active.getBoundingClientRect(),point.x,point.y);
    if(!m){clear();return;}
    active.style.setProperty('--v3-motion-x',m.x+'%');active.style.setProperty('--v3-motion-y',m.y+'%');
    active.style.setProperty('--v3-motion-rx',m.rx+'deg');active.style.setProperty('--v3-motion-ry',m.ry+'deg');
    active.dataset.vaosV3Surface='';
    // Only use a decorative pseudo-element where the existing surface has none.
    if(active.hasAttribute('data-vaos-v3-specular')||(win.getComputedStyle(active).position!=='static'&&['none','normal'].includes(win.getComputedStyle(active,'::after').content)))active.dataset.vaosV3Specular='';
    else if(!active.matches('.v3-card'))delete active.dataset.vaosV3Specular;
    // Tilt never changes coordinate systems for factory canvases, forms or interactive controls.
    if(!active.matches(protectedContent)&&!active.querySelector(protectedContent)&&!active.closest('[data-jarvis-scene],dialog'))active.dataset.vaosV3Tilt='';
    else delete active.dataset.vaosV3Tilt;
  }
  function move(event){
    if(!admitted(event.pointerType)){clear();return;}
    const card=event.target?.closest?.(surfaces);
    if(!card||card.closest('[data-jarvis-scene],dialog')||card.querySelector('canvas,iframe,video')){clear();return;}
    if(active!==card){clear();active=card;}
    point={x:event.clientX,y:event.clientY,type:event.pointerType};
    if(!frame)frame=win.requestAnimationFrame(draw);
  }
  doc.addEventListener('pointermove',move,{passive:true});
  doc.addEventListener('pointerleave',clear);
  doc.addEventListener('pointercancel',clear);
  doc.addEventListener('visibilitychange',clear);
  win.addEventListener('blur',clear);
  win.addEventListener('pagehide',clear);
  win.addEventListener('scroll',clear,{passive:true});
  for(const media of [fine,reduced,forced])media.addEventListener?.('change',clear);
  const observer=new win.MutationObserver(()=>{clear();if(!allowArrival())clearArrival();});
  observer.observe(root,{attributes:true,attributeFilter:['data-performance','data-theme']});
  const stopDeck=mountFloatingDeck(doc,win);
  const stop=()=>{
    stopDeck?.();
    clear();clearArrival();observer.disconnect();doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerleave',clear);doc.removeEventListener('pointercancel',clear);
    doc.removeEventListener('visibilitychange',clear);win.removeEventListener('blur',clear);win.removeEventListener('pagehide',clear);
    win.removeEventListener('scroll',clear);for(const media of [fine,reduced,forced])media.removeEventListener?.('change',clear);
    delete root.dataset.vaosV3Motion;instances.delete(doc);
  };
  instances.set(doc,stop);
  return stop;
}
