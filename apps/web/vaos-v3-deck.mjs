// Shared, decorative deck motion. No navigation interception or layout mutation.
export const DECK_LIMIT = 16;
export const DECK_SELECTOR = '.fc-metrics > *, .command-kpis > *, .command-mini-metrics > *, .wa-stats > *, .kpi-grid > *, .kpi-card, .metric-card, .agent-metric, .jix-metric, .sp-stat, .v3-card, .v3-panel, .v3-line-card, .founder-panel, .wa-period-card, .wa-viz-card, .vi-card, .mi-card, .ft-card, .command-v2-actions, .topbar-actions, .command-title-actions, .command-strip-actions, .command-workbench-actions, .command-bi-toolbar, .v3-pill-bar, .v3-rail-nav, .source-actions, .av-actions, .vaos-primary-nav';
const UNSAFE = 'canvas, iframe, video, dialog, form, [role="dialog"], [data-jarvis-scene], [data-deck-static]';
export function deckTiming(index) { return {duration:420,delay:Math.min(180,Math.max(0,Math.floor(Number.isFinite(index)?index:0))*36)}; }
export function deckFrames(index) {
  const x=index%3===0?-9:index%3===2?9:0;
  return [{translate:x+'px 18px',scale:'.975',opacity:0.15},{translate:'0px -2px',scale:'1',opacity:1,offset:.82},{translate:'0px 0px',scale:'1',opacity:1}];
}
export function deckAllowed({low,reduced,forced,hidden,immersive}) {return !low&&!reduced&&!forced&&!hidden&&!immersive;}
const mounted=new WeakMap();
export function mountFloatingDeck(doc=globalThis.document,win=globalThis.window) {
  if(!doc?.body||!win?.matchMedia||!win.MutationObserver)return;
  if(mounted.has(doc))return mounted.get(doc);
  const root=doc.documentElement,reduced=win.matchMedia('(prefers-reduced-motion: reduce)'),forced=win.matchMedia('(forced-colors: active)');
  const allowed=()=>deckAllowed({low:root.dataset.performance==='low',reduced:reduced.matches,forced:forced.matches,hidden:doc.hidden,immersive:!!doc.fullscreenElement||doc.body.classList.contains('command-immersive')});
  const seen=new WeakSet(),animations=new Map(),names=new Map();let frame=0,count=0,deadline=0,stopped=false;
  function eligible(el){
    if(!el.isConnected||el.closest(UNSAFE)||el.querySelector(UNSAFE)||el.closest('[hidden],[inert]'))return false;
    const r=el.getBoundingClientRect(),style=win.getComputedStyle(el);
    return r.width>0&&r.height>0&&r.bottom>0&&r.top<win.innerHeight&&r.right>0&&r.left<win.innerWidth&&style.visibility==='visible'&&!['fixed','sticky'].includes(style.position);
  }
  function candidates(){const list=[];for(const el of doc.querySelectorAll(DECK_SELECTOR)){if(list.length>=DECK_LIMIT)break;if(eligible(el)&&!list.some(p=>p.contains(el)))list.push(el);}return list;}
  function cancel(){for(const a of animations.values())a.cancel();animations.clear();}
  function clearNames(){for(const [el,value] of names){if(value)el.style.viewTransitionName=value;else el.style.removeProperty('view-transition-name');}names.clear();}
  function scan(){frame=0;if(stopped||!allowed()||count>=DECK_LIMIT)return;
    for(const el of candidates()){
      if(count>=DECK_LIMIT)break;
      if(seen.has(el)||typeof el.animate!=='function'||el.matches('.v3-card,.v3-panel,.v3-line-card')||el.closest('.v3-view')||el.contains(doc.activeElement))continue;
      seen.add(el);const i=count++;
      try{const a=el.animate(deckFrames(i),{...deckTiming(i),easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});animations.set(el,a);a.finished.then(()=>{if(animations.get(el)===a)animations.delete(el);},()=>{if(animations.get(el)===a)animations.delete(el);});}catch{/* static layout remains */}
    }
  }
  const schedule=()=>{if(!stopped&&!frame)frame=win.requestAnimationFrame(scan);};
  const interrupt=e=>{for(const [el,a] of animations)if(el.contains(e.target)){a.cancel();animations.delete(el);}};
  const onSwap=e=>{cancel();clearNames();if(!e.viewTransition)return;if(!allowed()){e.viewTransition.skipTransition();return;}let i=0;for(const el of candidates()){if(win.getComputedStyle(el).viewTransitionName!=='none')continue;names.set(el,el.style.viewTransitionName);el.style.viewTransitionName='vaos-departure-'+i++;}};
  const onReveal=e=>{if(e.viewTransition&&!allowed())e.viewTransition.skipTransition();};
  const onShow=()=>{clearNames();};
  const onPreference=()=>{if(!allowed())cancel();};
  const observer=new win.MutationObserver(schedule);observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  const preferences=new win.MutationObserver(onPreference);preferences.observe(root,{attributes:true,attributeFilter:['data-performance','data-motion']});
  deadline=win.setTimeout(()=>observer.disconnect(),2500);
  doc.addEventListener('focusin',interrupt);doc.addEventListener('pointerdown',interrupt,{passive:true});doc.addEventListener('visibilitychange',onPreference);doc.addEventListener('fullscreenchange',onPreference);
  win.addEventListener('pageswap',onSwap);win.addEventListener('pagereveal',onReveal);win.addEventListener('pageshow',onShow);
  for(const media of [reduced,forced])media.addEventListener?.('change',onPreference);
  const stop=()=>{stopped=true;observer.disconnect();preferences.disconnect();win.clearTimeout(deadline);if(frame)win.cancelAnimationFrame(frame);cancel();clearNames();doc.removeEventListener('focusin',interrupt);doc.removeEventListener('pointerdown',interrupt);doc.removeEventListener('visibilitychange',onPreference);doc.removeEventListener('fullscreenchange',onPreference);win.removeEventListener('pageswap',onSwap);win.removeEventListener('pagereveal',onReveal);win.removeEventListener('pageshow',onShow);for(const media of [reduced,forced])media.removeEventListener?.('change',onPreference);mounted.delete(doc);};
  mounted.set(doc,stop);schedule();return stop;
}
