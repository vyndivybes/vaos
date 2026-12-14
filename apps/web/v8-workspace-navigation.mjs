import {applyWorkspaceTheme} from './v8-workspace-theme.mjs';
import {mountV8EngineeringThread} from './engineering-thread-ui.mjs';
import {mountIntegratedOpsPanel} from './factory-command-v5-ops-panel.mjs';
import {mountV8ProductEngineering} from './v8-product-engineering.mjs';
import {SLOT_ROUTES,GENERIC_ROUTES,slotRoute,slotHash,focusNativeSlot} from './v8-specialist-routes.mjs';
// One allowlisted V8 navigation contract. Native specialist assets are mounted
// in the V8 shell; embedding a tool is not evidence of operational readiness.
const vaea=(id,label,view)=>({id,label,view,domain:'product',href:'/vaea-workbench/index.html#'+view});
export const VAEA_VIEWS=Object.freeze([
 vaea('vaea-cad','CAD & FreeCAD','cad'),
 vaea('vaea-components','Component swapping','components'),
 vaea('vaea-architecture','Ply architecture','ply-architecture'),
 vaea('vaea-layup','Ply book & layup','layup'),
 vaea('vaea-clt','Composite calculator / CLT','clt'),
 vaea('vaea-analysis','FEA & CFD analysis','analysis'),
 vaea('vaea-history','Historical engineering archive','history'),
 vaea('vaea-bom','BOM & manufacturing','bom'),
]);
const tool=(id,label,domain,href)=>({id,label,domain,href});
export const WORKSPACES=Object.freeze([
 ...VAEA_VIEWS,
 tool('product-engineering','Product Engineering · V8','product','/vaos-v8.html#product-engineering'),
 tool('factory-native','Factory Twin · Native 3D','factory','/factory-command-v5.html'),
 tool('factory-ops','Operations Control Room (44×28m)','factory','/factory-command-v5.html#command-integrated-ops'),
 {...tool('factory-controls','PLC, PCB and CAN simulation','factory','/factory-command-v5.html#command-machine-controls'),slotAnchor:'command-machine-controls'},
 {...tool('factory-robotics','Robot workcells','factory','/factory-command-v5.html#command-robotics'),slotAnchor:'command-robotics'},
 {...tool('factory-utilities','Utilities and control spine','factory','/factory-command-v5.html#command-utility-spine-panel'),slotAnchor:'command-utility-spine-panel'},
 tool('founder-console','Founder decision & evidence console','command','/founder-console.html'),
 tool('engineering-viewer','Engineering artifact viewer','product','/engineering-viewer.html'),
 tool('engineering-thread','Engineering digital thread','product','/factory-command-v5.html#engineeringThreadFactory'),
 tool('missions','Mission status','workforce','/mission-status.html'),
 tool('agent-supervision','Agent supervision','workforce','/agent-supervision.html'),
 tool('workforce-analytics','Workforce analytics','workforce','/workforce-analytics.html'),
 tool('visual-intelligence','Visual intelligence & BI','command','/visual-intelligence.html'),
 tool('market-intelligence','Market intelligence','market','/market-intelligence.html'),
 tool('neural-knowledge','Neural knowledge','academy','/neural-knowledge.html'),
 tool('prelaunch','Prelaunch workspace','enterprise','/prelaunch-workspace.html'),
 tool('agent-exchange','Agent exchange','workforce','/agent-exchange.html'),
 tool('multimodal','Camera & files','jarvis','/jarvis-multimodal.html'),
 tool('skills','Skills & voice','jarvis','/skills.html'),
 tool('tenants','Tenant administration','governance','/tenants.html'),
 tool('slack-qualification','Slack qualification','systems','/slack-qualification.html'),
 tool('source-canary','A03 source canary','systems','/jarvis-a03-canary.html'),
 tool('agent-drills','A06–A10 drills','academy','/jarvis-a06-a10.html'),
 tool('l5-lab','L5 autonomy laboratory','academy','/jarvis-l5-sandbox.html'),
 tool('workforce-exercise','Workforce exercise','workforce','/workforce-exercise.html'),
]);
const byId=new Map(WORKSPACES.map(w=>[w.id,w]));
const byHref=new Map(WORKSPACES.map(w=>[w.href,w]));
for(const w of WORKSPACES)if(w.href.endsWith('.html'))byHref.set(w.href.slice(0,-5),w);
const canonicalPath=p=>p.replace(/\/index\.html$/,'/').replace(/\.html$/,'').replace(/\/$/,'');
const aliases=new Map([
 ['/vaea-workbench/index.html','vaea-cad'],['/vaea-workbench/','vaea-cad'],
 ['/factory-command-v5.html#command-product-panel','vaea-cad'],['/factory-command-v5#command-product-panel','vaea-cad'],
 ['/factory-command-v5','factory-native'],['/factory-twin','factory-native'],['/factory-twin.html','factory-native'],
 ['/product-twin','vaea-cad'],['/product-twin.html','vaea-cad'],
]);
const v8Aliases=new Map([
 ['/factory-command-v5.html#command-section-dashboard',slotHash('telemetry')],['/factory-command-v5#command-section-dashboard',slotHash('telemetry')],
 ['/factory-command-v5.html#ops-tooling',slotHash('locked-factory-03')],['/factory-command-v5#ops-tooling',slotHash('locked-factory-03')],
 ['/factory-command-v5.html#command-sales-evidence',slotHash('sales')],['/factory-command-v5#command-sales-evidence',slotHash('sales')],
 ['/factory-command-v5.html#command-dispatch-trial',slotHash('dispatch')],['/factory-command-v5#command-dispatch-trial',slotHash('dispatch')],
 ['/v3','#command/0'],['/v3/','#command/0'],['/v3/index.html','#command/0'],
 ['/v3/#engineering','#factory/5'],['/v3/#factory','#factory/0'],
 ['/workspace','#command/0'],['/workspace.html','#command/0'],
 ['/visual-command','#tool/visual-intelligence'],['/visual-command.html','#tool/visual-intelligence'],
 ['/spatial-command','#factory/6'],['/spatial-command.html','#factory/6'],
]);
export const workspaceHash=id=>id==='factory-native'?'#factory/0':id==='factory-utilities'?slotHash('locked-factory-02'):id==='factory-robotics'?slotHash('robot'):id==='factory-controls'?slotHash('plc'):byId.has(id)?'#tool/'+id:null;
export function workspaceForHash(hash){
 if(typeof hash!=='string'||!hash.startsWith('#tool/'))return null;
 const [id,key,...rest]=hash.slice(6).split('/');const base=byId.get(id);
 if(!base||rest.length)return null;
 if(!key)return base;
 const route=slotRoute(key);if(route?.kind!=='workspace'||route.tool!==id)return null;
 const target=route.view||route.anchor;
 return {...base,href:target?base.href.split('#')[0]+'#'+target:base.href,slotKey:key,slotAnchor:route.anchor,partial:route.partial||null};
}
export function resolveWorkspace(path){
 if(typeof path!=='string'||!path.startsWith('/')||path.startsWith('//')||path.includes('\\'))return null;
 if(byHref.has(path))return byHref.get(path);
 if(aliases.has(path))return byId.get(aliases.get(path));
 if(v8Aliases.has(path))return {hash:v8Aliases.get(path)};
 for(const [key,r] of [...Object.entries(SLOT_ROUTES),...Object.entries(GENERIC_ROUTES)]){if(r.kind!=='workspace'||!(r.anchor||r.view))continue;const w=workspaceForHash(slotHash(key));if(w?.href===path)return {hash:slotHash(key)};}
 return null;
}
export function mountV8WorkspaceNavigation({doc=globalThis.document,win=globalThis.window}={}){
 const view=doc?.getElementById('view'),nav=doc?.getElementById('nav'),bar=doc?.querySelector('.topcontrols');
 if(!view||!nav||!bar||doc.getElementById('v8-workspace-host'))return null;
 const nativeHash=/^#(command|enterprise|market|product|factory|workforce|jarvis|academy|governance|systems)\/(\d+)(?:\/([a-z0-9-]+))?$/;
 let previousHash=nativeHash.test(win.location.hash)?win.location.hash:'#command/0';
 let focusedHash=null,disposeNative=null;
 let active=null,frame=null,framePath=null,desiredHref=null,desiredWorkspace=null;
 const hideDashboard=()=>{if(!view.hidden)doc.dispatchEvent(new win.Event('vaos:v8-workspace-hidden'));view.hidden=true;view.style.display='none';};
 const showDashboard=()=>{view.hidden=false;view.style.removeProperty('display');};
 const host=doc.createElement('section');host.id='v8-workspace-host';host.hidden=true;host.style.cssText='min-width:0;width:100%;padding:12px 0;';
 const header=doc.createElement('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px';
 const heading=doc.createElement('h2');heading.textContent='V8 workspaces';heading.id='v8-workspace-title';
 const status=doc.createElement('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;opacity:.8;margin:8px 0';
 const back=doc.createElement('button');back.type='button';back.textContent='Back to V8 dashboard';back.addEventListener('click',()=>goHash(previousHash));
 header.append(heading,back);
 const choices=doc.createElement('div');choices.id='v8-workspace-choices';choices.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px';
 const body=doc.createElement('div');body.id='v8-workspace-content';
 host.append(header,choices,status,body);view.before(host);
 function button(label,fn,id){const b=doc.createElement('button');b.type='button';b.textContent=label;if(id)b.id=id;b.addEventListener('click',fn);return b;}
 function closeDrawer(){const drawer=doc.getElementById('drawer');if(drawer?.classList.contains('open'))doc.getElementById('close')?.click();}
 function clear(){disposeNative?.();disposeNative=null;active=null;host.hidden=true;showDashboard();frame=null;framePath=null;desiredHref=null;desiredWorkspace=null;body.replaceChildren();choices.replaceChildren();}
 function goHash(hash){if(nativeHash.test(win.location.hash))previousHash=win.location.hash;if(win.location.hash===hash)sync();else win.location.hash=hash;}
 function showDirectory(){
  disposeNative?.();disposeNative=null;
  closeDrawer();active='directory';host.hidden=false;hideDashboard();heading.textContent='V8 specialist workspaces';choices.replaceChildren();body.replaceChildren();frame=null;framePath=null;
  status.textContent='Open an existing functional workspace within V8. Source qualification and authority remain separate.';
  for(const domain of [...new Set(WORKSPACES.map(w=>w.domain))]){
   const group=doc.createElement('section');group.style.cssText='margin:12px 0';const title=doc.createElement('h3');title.textContent=domain[0].toUpperCase()+domain.slice(1);group.append(title);
   const grid=doc.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px';for(const w of WORKSPACES.filter(x=>x.domain===domain))grid.append(button(w.label,()=>goHash(workspaceHash(w.id))));
   group.append(grid);body.append(group);
  }
 }
 function show(w){
  if(w.id==='engineering-thread'&&active===w.id&&disposeNative)return;
  disposeNative?.();disposeNative=null;
  closeDrawer();active=w.id;host.hidden=false;hideDashboard();heading.textContent=w.label;status.textContent='Opening the selected workspace · operational evidence not yet verified.';
  choices.replaceChildren();for(const item of WORKSPACES.filter(x=>x.domain===w.domain)){
   const b=button(item.label,()=>goHash(workspaceHash(item.id)));b.setAttribute('aria-pressed',String(item.id===w.id));choices.append(b);
  }
  if(w.id==='product-engineering'){
   frame=null;framePath=null;desiredHref=null;desiredWorkspace=null;
   disposeNative=mountV8ProductEngineering(body,{onOpen:id=>goHash(workspaceHash(id))});
   status.textContent='V8-owned Product Engineering overview · source and release gates remain explicit';
   return;
  }
  if(w.id==='engineering-thread'){
   frame=null;framePath=null;desiredHref=null;desiredWorkspace=null;
   disposeNative=mountV8EngineeringThread(body);
   status.textContent='Development engineering snapshot · read-only analysis';
   return;
  }
  if(w.id==='factory-ops'){
   frame=null;framePath=null;desiredHref=null;desiredWorkspace=null;
   disposeNative=mountIntegratedOpsPanel(body,{onSelectWorkcell:m=>{if(m?.zoneId)status.textContent=`Selected ${m.id} (${m.zoneId}) · ${m.state} · simulated scenario only`;}});
   status.textContent='Integrated 44×28m Operations Control Room · simulated scenario (0 enabled gateways)';
   return;
  }
  const path=w.href.split('#')[0];desiredHref=w.href;desiredWorkspace=w;
  const focusChild=()=>{if(!desiredWorkspace?.slotAnchor||!frame?.contentDocument)return;const target=frame.contentDocument.getElementById(desiredWorkspace.slotAnchor);if(!target)return;let details=target.closest('details');while(details){details.open=true;details=details.parentElement?.closest('details');}if(target.matches('details'))target.open=true;target.scrollIntoView({block:'start',behavior:'auto'});};
  if(frame&&framePath===path){
   try{if(canonicalPath(frame.contentWindow.location.pathname)===canonicalPath(path)){frame.contentWindow.location.hash=w.href.split('#')[1]||'';focusChild();status.textContent=w.partial||'Selected section requested · operational qualification remains independent.';}else frame.src=w.href;}catch{frame.src=w.href;}
  }else{
   frame=doc.createElement('iframe');framePath=path;frame.src=w.href;frame.title=w.label;
   frame.setAttribute('allow','fullscreen');frame.style.cssText='display:block;width:100%;height:calc(100dvh - 170px);min-height:560px;border:1px solid rgba(128,231,245,.25);border-radius:12px;background:#070c12';
   const thisFrame=frame;
   frame.addEventListener('load',()=>{if(frame!==thisFrame)return;try{
     const loc=frame.contentWindow.location;
     if(loc.pathname==='/v8'){const next=loc.hash||previousHash;if(next===win.location.hash){status.textContent='Unexpected recursive V8 route · qualification HOLD';return;}goHash(next);return;}
     if(loc.pathname==='/login'){status.textContent='Session verification required inside workspace.';return;}
     if(canonicalPath(loc.pathname)!==canonicalPath(framePath)){const next=resolveWorkspace(loc.pathname+loc.search+loc.hash);if(next){const hash=next.hash||workspaceHash(next.id);if(hash!==win.location.hash){goHash(hash);return;}}status.textContent='Unexpected workspace route · qualification HOLD';return;}
     if(desiredHref?.includes('#')&&loc.hash!=='#'+desiredHref.split('#')[1])loc.hash=desiredHref.split('#')[1];
     applyWorkspaceTheme(frame.contentDocument);
     focusChild();
     const child=frame.contentDocument;
     child?.addEventListener('click',event=>{
      const anchor=event.target?.closest?.('a[href]');if(!anchor)return;
      const url=new URL(anchor.href,loc.href);if(url.origin!==win.location.origin)return;
      if(url.pathname==='/workspace'&&anchor.textContent.trim()==='Open JARVIS'){event.preventDefault();event.stopImmediatePropagation();goHash('#jarvis/4');return;}
      const path=url.pathname+url.search+url.hash;const route=resolveWorkspace(path);
      if(route){event.preventDefault();event.stopImmediatePropagation();open(path);}
      else if(url.pathname==='/v8'){event.preventDefault();event.stopImmediatePropagation();goHash(url.hash||previousHash);}
     },true);
     status.textContent=desiredWorkspace?.partial||'Workspace loaded · data, solver and release qualification remain independent.';
    }catch{status.textContent='Workspace response cannot be inspected · qualification HOLD';}});
   frame.addEventListener('error',()=>{if(frame===thisFrame)status.textContent='Workspace load failed · qualification HOLD';});
   body.replaceChildren(frame);
  }
  frame.title=w.label;
 }
 function sync(){
  const hash=win.location.hash;
  const legacyBookmarks={'#engineering':'#factory/5','#factory':'#factory/0','#product':'#product/0','#jarvis':'#jarvis/4','#workforce':'#workforce/4'};
  if(Object.hasOwn(legacyBookmarks,hash)){goHash(legacyBookmarks[hash]);return;}
  if(hash==='#tool/factory-native'||hash==='#tool/factory-utilities'||hash==='#tool/factory-robotics'||hash==='#tool/factory-controls'){win.location.replace(workspaceHash(hash.slice(6)));return;}
  if(hash==='#tool/directory'){showDirectory();return;}
  const migrated=/^#tool\/factory-native\/(cure|hmi|robot|maintenance|locked-factory-08|locked-factory-02|locked-factory-03|locked-factory-06|dispatch|sales|telemetry|schedule)$/.exec(hash);
  if(migrated){goHash(slotHash(migrated[1]));return;}
  const w=workspaceForHash(hash);if(w){show(w);return;}
  if(nativeHash.test(hash))previousHash=hash;
  if(active)clear();
  if(focusedHash!==hash)focusSelectedNative();
 }
 function open(path){const w=resolveWorkspace(path);if(!w)return false;goHash(w.hash||workspaceHash(w.id));return true;}
 const entry=button('VAEA DesignStudio',()=>goHash(workspaceHash('vaea-cad')),'v8-vaea-designstudio');bar.append(entry);

 function domainTools(){
  const tabs=doc.getElementById('tabs');if(!tabs)return;
  const selected=nav.querySelector('[aria-current="page"]');const domain=selected?.dataset?.go?.split(':')[0];
  const matches=WORKSPACES.filter(w=>w.domain===domain||(domain==='factory'&&w.id==='engineering-thread'));if(!matches.length)return;
  if(doc.getElementById('v8-domain-tools'))return;
  const strip=doc.createElement('div');strip.id='v8-domain-tools';strip.style.cssText='display:flex;flex-wrap:wrap;gap:6px;padding:8px 0;width:100%';
  for(const w of matches)strip.append(button(w.label,()=>goHash(workspaceHash(w.id))));
  tabs.append(strip);
 }
 function focusSelectedNative(){
  const hash=win.location.hash,m=nativeHash.exec(hash);if(!m?.[3]||focusedHash===hash)return;
  const r=slotRoute(m[3],m[1]);if(r?.kind!=='native'||r.hash!=='#'+m[1]+'/'+m[2])return;
  if(focusNativeSlot(doc,r))focusedHash=hash;
 }
 function reconcileTiles(){
  const selected=nav.querySelector('[aria-current="page"]'),domain=selected?.dataset?.go?.split(':')[0];
  for(const tile of view.querySelectorAll('[data-module]')){
   const key=tile.dataset.module;if(key.includes(':')||tile.dataset.v8RouteState)continue;
   const r=slotRoute(key,domain),state=slotHash(key,domain)?'Open functional workspace':'HOLD · dedicated workflow not qualified';
   tile.dataset.v8RouteState=r?.kind==='hold'?'HOLD':r?'ROUTED':'UNMAPPED';
   tile.title=r?.reason||r?.partial||state;
   const note=doc.createElement('small');note.textContent=state;note.style.cssText='display:block;margin-top:6px;font-size:10px;opacity:.8';tile.append(note);
  }
  const lockTag=[...view.querySelectorAll('.tag')].find(e=>e.textContent==='DESIGN LOCK / MIGRATION SLOTS');
  if(lockTag){lockTag.textContent='ROUTED WORKSPACES / EXPLICIT HOLDS';const note=lockTag.closest('section')?.querySelector('.subtitle');if(note)note.textContent='Open the matching functional V8 view. Missing or unqualified capabilities remain on HOLD.';}
  focusSelectedNative();
 }
 doc.addEventListener('click',e=>{
  const el=e.target?.closest?.('[data-module],[data-go],[data-tab]');
  if(el?.dataset?.module&&!el.closest('[data-kpi-card]')){
   const domain=nav.querySelector('[aria-current="page"]')?.dataset?.go?.split(':')[0];
   const dest=slotHash(el.dataset.module,domain);
   if(dest){e.preventDefault();e.stopImmediatePropagation();focusedHash=null;goHash(dest);return;}
  }
  if(el&&(el.dataset.go||el.dataset.tab!==undefined)){focusedHash=null;if(active)clear();}
 },true);
 win.addEventListener('hashchange',sync);win.addEventListener('popstate',sync);
 if(typeof MutationObserver!=='undefined'){const tabs=doc.getElementById('tabs');if(tabs)new MutationObserver(domainTools).observe(tabs,{childList:true});new MutationObserver(reconcileTiles).observe(view,{childList:true,subtree:true});}
 domainTools();reconcileTiles();sync();
 return {open,openDirectory:()=>goHash('#tool/directory')};
}
