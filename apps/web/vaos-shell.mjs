import { mountV3Motion } from './vaos-v3-motion.mjs';
import { mountGalacticScene } from './galactic-scene.mjs';
import { startSceneParallax } from './scene-parallax.mjs';

startSceneParallax(document.querySelector('[data-jarvis-scene]'));

// Four primary workspaces; specialist routes remain reachable and authorization is unchanged.
const primary = [
  ['Command', '/workspace', 'workspace'],
  ['Operations', '/agent-supervision.html', 'agent-supervision'],
  ['Twin', '/factory-command-v5.html', 'factory-command-v5'],
  ['Brain', '/neural-knowledge.html', 'neural-knowledge']
];
const domains = [
 ['Command','workspace',[
  ['V3 dashboard','/v3/','v3'],
  ['Skills & tasks','/skills.html','skills'],
  ['Camera & files','/jarvis-multimodal.html','jarvis-multimodal']
 ]],
 ['Operations','agent-supervision',[
  ['Mission tracking','/mission-status.html','mission-status'],
  ['Decisions & approvals','/founder-console.html','founder-console'],
  ['Company readiness','/prelaunch-workspace.html','prelaunch-workspace'],
  ['Analytics & intelligence','/visual-intelligence.html?viz=overview','visual-intelligence'],
  ['Evidence explorer','/visual-command.html','visual-command'],
  ['Market research','/market-intelligence.html','market-intelligence'],
  ['Workforce overview',...primary[1].slice(1)],
  ['Agent Exchange','/agent-exchange.html','agent-exchange'],
  ['Team analytics','/workforce-analytics.html','workforce-analytics']
 ]],
 ['Twin','factory-command-v5',[
  ['Factory Twin',...primary[2].slice(1)],
  ['Advanced engineering twin','/factory-twin.html','factory-twin'],
  ['Product Twin','/factory-command-v5.html#command-product-panel','product-twin'],
  ['CAD & engineering files','/engineering-viewer.html','engineering-viewer']
 ]],
 ['Brain','neural-knowledge',[
  ['Knowledge graph',...primary[3].slice(1)],
  ['Spatial evidence','/spatial-command.html','spatial-command']
 ]]
];
const diagnostics = [
 ['Workforce exercises','/workforce-exercise.html','workforce-exercise'],
 ['JARVIS checks','/founder-console.html#g3-intelligence-panel'],
 ['A03 signed-read trial','/jarvis-a03-canary.html','jarvis-a03-canary'],
 ['A06–A10 qualification drills','/jarvis-a06-a10.html','jarvis-a06-a10'],
 ['Slack connection','/slack-qualification.html','slack-qualification'],
 ['L5 Autonomy Lab','/jarvis-l5-sandbox.html','jarvis-l5-sandbox'],
 ['Tenant admin','/tenants.html','tenants']
];
const workspaces = [...domains.map(([label,owner,links])=>[label,owner==='workspace'?[primary[0],...links]:links]),['Diagnostics & settings',diagnostics]];
const header = document.querySelector('[data-vaos-header]');
const page = document.body.dataset.vaosView;
const nav = document.createElement('nav');
nav.className = 'vaos-primary-nav';
nav.setAttribute('aria-label', 'Main navigation');

function createLink([label, href, view]) {
  const link = document.createElement('a');
  link.href = href;
  link.textContent = label;
  if (view === page) link.setAttribute('aria-current', 'page');
  return link;
}

const activeDomain=domains.find(([,owner,links])=>owner===page||links.some(link=>link[2]===page));
const primaryLinks=primary.map(route=>{
 const link=createLink(route);
 if(activeDomain?.[1]===route[2]&&page!==route[2])link.dataset.activeDomain='true';
 return link;
});
nav.append(...primaryLinks);

const menu = document.createElement('details');
menu.className = 'vaos-workspace-menu';
const toggle = document.createElement('summary');
toggle.textContent = 'Find a tool';
const directory = document.createElement('div');
directory.className = 'vaos-workspace-directory';
const search = document.createElement('input');
search.type = 'search';
search.className = 'vaos-workspace-search';
search.placeholder = 'Search tools or settings…';
search.setAttribute('aria-label', 'Find workspace');
search.autocomplete = 'off';
const status = document.createElement('p');
status.className = 'vaos-workspace-search-status';
status.setAttribute('role', 'status');
const intro=document.createElement('p');intro.className='task-nav-intro';intro.textContent='Browse tools by workspace, or search by task or system.';
const diagnosticToggle=document.createElement('button');diagnosticToggle.type='button';diagnosticToggle.className='task-nav-diagnostics';diagnosticToggle.textContent='Show diagnostics & settings';diagnosticToggle.setAttribute('aria-pressed','false');
let showDiagnostics=false;
diagnosticToggle.addEventListener('click',()=>{showDiagnostics=!showDiagnostics;diagnosticToggle.setAttribute('aria-pressed',String(showDiagnostics));diagnosticToggle.textContent=showDiagnostics?'Hide diagnostics & settings':'Show diagnostics & settings';filterWorkspaces();});
directory.append(search,intro,diagnosticToggle,status);

function filterWorkspaces() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let total = 0;
  for (const list of directory.querySelectorAll('ul')) {
    let visible = 0;
    const isDiagnostic = list.dataset.diagnostic === 'true';
    for (const row of list.querySelectorAll('li:not(.vaos-workspace-group)')) {
      const haystack = (list.getAttribute('aria-label') + ' ' + row.textContent + ' ' + (row.dataset.keywords || '')).toLowerCase();
      row.hidden = !((terms.length > 0 || showDiagnostics) && (isDiagnostic ? showDiagnostics : terms.length > 0) && terms.every(term => haystack.includes(term)));
      if (!row.hidden) visible++;
    }
    list.hidden = visible === 0;
    total += visible;
  }
  status.textContent = !terms.length && !showDiagnostics ? '' : total === 0 ? 'No matching tools' : total + (total === 1 ? ' tool' : ' tools');
  intro.hidden = terms.length > 0 || showDiagnostics;
}
search.addEventListener('input', filterWorkspaces);
menu.addEventListener('toggle', () => {
  if (!menu.open) {
    search.value = '';showDiagnostics=false;diagnosticToggle.setAttribute('aria-pressed','false');diagnosticToggle.textContent='Show diagnostics & settings';
    filterWorkspaces();
  }
});
for (const [group, links] of workspaces) {
  const list = document.createElement('ul');
  list.setAttribute('aria-label', group);
  if(group==='Diagnostics & settings')list.dataset.diagnostic='true';
  const heading = document.createElement('li');
  heading.className = 'vaos-workspace-group';
  heading.textContent = group;
  list.append(heading);
  for (const route of links) {
    const row = document.createElement('li');
    const link=createLink(route);
    if(primary.some(item=>item[2]===route[2]))link.removeAttribute('aria-current');
    row.append(link);
    list.append(row);
  }
  directory.append(list);
}

filterWorkspaces();
menu.append(toggle, directory);
nav.append(menu);

const existing = header.querySelector('nav');
const main = document.querySelector('main');
if (main && ['workspace', 'founder-console', 'visual-intelligence', 'factory-command-v5'].includes(page)) {
  document.body.dataset.workspaceHierarchy = '';
  main.id ||= 'vaos-main';
  main.tabIndex = -1;
  const skip = document.createElement('a');
  skip.className = 'vaos-skip-main';
  skip.href = `#${main.id}`;
  skip.textContent = 'Skip to main content';
  header.before(skip);
  skip.addEventListener('click', event => {
    if (main.hidden) return;
    event.preventDefault();
    main.focus();
    main.scrollIntoView({block:'start'});
  });
}
if (existing) {
  existing.hidden = true;
  existing.after(nav);
} else {
  header.append(nav);
}
header.dataset.vaosReady = '';
for (const dup of document.querySelectorAll('details.va-page-links')) {
  dup.setAttribute('data-vaos-shell-superseded', 'true');
}

function visibleDirectoryLinks() {
  return [...directory.querySelectorAll('ul:not([hidden]) li:not([hidden]) > a')];
}

document.addEventListener('keydown', event => {
  const editing = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  if (!event.defaultPrevented && !event.repeat && !event.isComposing && !editing && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    menu.open = true;
    search.focus();
    return;
  }
  if (!event.defaultPrevented && menu.open && menu.contains(event.target) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
    const items = visibleDirectoryLinks();
    if (!items.length) return;
    event.preventDefault();
    const idx = items.indexOf(document.activeElement);
    const next = event.key === 'ArrowDown'
      ? (idx < 0 || idx >= items.length - 1 ? 0 : idx + 1)
      : (idx <= 0 ? items.length - 1 : idx - 1);
    items[next].focus();
    return;
  }
  if (event.key === 'Enter' && menu.open && document.activeElement === search) {
    const first = visibleDirectoryLinks()[0];
    if (first) {
      event.preventDefault();
      first.click();
    }
    return;
  }
  if (!event.defaultPrevented && event.key === 'Escape' && menu.open && menu.contains(event.target)) {
    event.preventDefault();
    menu.open = false;
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
});
document.addEventListener('pointerdown', event => {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
});

let toastHost = null;
function ensureToastHost() {
  if (toastHost && toastHost.isConnected) return toastHost;
  toastHost = document.createElement('section');
  toastHost.className = 'vaos-toast-region';
  toastHost.setAttribute('aria-label', 'Operational notifications');
  toastHost.setAttribute('aria-live', 'polite');
  toastHost.setAttribute('aria-atomic', 'false');
  document.body?.append(toastHost);
  return toastHost;
}

export function vaosNotify(message, { level = 'info', durationMs = 4500 } = {}) {
  const text = typeof message === 'string' ? message.trim().slice(0, 260) : '';
  if (!text || typeof document === 'undefined' || !document.body) return null;
  const normalizedLevel = ['info', 'warn', 'hold', 'success'].includes(level) ? level : 'info';
  const host = ensureToastHost();
  while (host.children.length >= 4) host.firstElementChild?.remove();
  const item = document.createElement('div');
  item.className = 'vaos-toast';
  item.dataset.level = normalizedLevel;
  item.setAttribute('role', normalizedLevel === 'hold' || normalizedLevel === 'warn' ? 'alert' : 'status');
  const body = document.createElement('span');
  body.textContent = text;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'vaos-toast-close';
  close.setAttribute('aria-label', 'Dismiss notification');
  close.textContent = '×';
  let timer = null;
  const dismiss = () => {
    if (timer) clearTimeout(timer);
    item.remove();
  };
  close.addEventListener('click', dismiss);
  item.append(body, close);
  host.append(item);
  if (Number.isFinite(durationMs) && durationMs > 0) {
    timer = setTimeout(dismiss, Math.min(durationMs, 15000));
  }
  return dismiss;
}

export function registerPaletteGroup(groupLabel, entries = []) {
  if (typeof groupLabel !== 'string' || !groupLabel.trim() || !Array.isArray(entries) || !entries.length) return null;
  const label = groupLabel.trim();
  const existing = [...directory.querySelectorAll('ul')].find((u) => u.getAttribute('aria-label') === label);
  if (existing) existing.remove();
  const list = document.createElement('ul');
  list.setAttribute('aria-label', label);
  const heading = document.createElement('li');
  heading.className = 'vaos-workspace-group';
  heading.textContent = label;
  list.append(heading);
  for (const item of entries) {
    if (!item || typeof item.label !== 'string' || typeof item.href !== 'string') continue;
    const row = document.createElement('li');
    if (typeof item.keywords === 'string' && item.keywords.trim()) row.dataset.keywords = item.keywords.trim();
    const link = createLink([item.label, item.href, '']);
    row.append(link);
    list.append(row);
  }
  directory.append(list);
  filterWorkspaces();
  return list;
}

if (typeof window !== 'undefined') {
  window.vaosNotify = vaosNotify;
  window.vaosRegisterPaletteGroup = registerPaletteGroup;
}

document.addEventListener('click', event => {
  if (menu.open && !menu.contains(event.target) && !event.target.closest?.('[data-workspace-search-trigger]')) menu.open = false;
});

/* Reuse canonical DOM controls; no duplicate records, routes or authorization state. */
function bindCommandRoomV2(){
 const toolbar=document.getElementById('command-v2-toolbar'),drawer=document.getElementById('command-v2-evidence');
 if(!toolbar||!drawer)return;
 const content=document.getElementById('command-v2-evidence-content');
 const open=document.getElementById('command-v2-open-evidence'),close=document.getElementById('command-v2-close-evidence');
 const sections=[...document.querySelectorAll('#command-view > details,.control-main > .vaos-command-disclosure,.control-main > .kinetic-intro')];
 const moved=sections.map(node=>{const marker=document.createComment('original command section');node.before(marker);return {node,marker};});
 const departments=document.querySelector('.va-module-toggle');
 const departmentMarker=document.createComment('original department toggle');
 if(departments)departments.before(departmentMarker);
 const show=()=>{for(const {node} of moved)content.append(node);if(!drawer.open)drawer.showModal();close.focus();};
 const restore=()=>{for(const {node,marker} of moved)marker.after(node);};
 // Keep the existing details out of the default layout, but mounted for data updates.
 for(const {node} of moved)content.append(node);
 open.addEventListener('click',show);close.addEventListener('click',()=>drawer.close());
 drawer.addEventListener('click',event=>{if(event.target===drawer)drawer.close();});
 document.querySelector('.jarvis-room-detail-link')?.addEventListener('click',event=>{event.preventDefault();show();const section=document.getElementById('jarvis-room-details');if(section)section.open=true;});
 const homeSearch=document.getElementById('command-v2-search');homeSearch.setAttribute('data-workspace-search-trigger','');homeSearch.addEventListener('click',()=>{menu.open=true;search.focus();});
 const chartContainer=document.querySelector('.vaos-live-charts');
 if(chartContainer){
  const charts=[...chartContainer.children],picker=document.createElement('div');picker.className='command-v2-chart-tabs';picker.setAttribute('aria-label','Operational chart selection');
  const buttons=charts.map((chart,i)=>{const button=document.createElement('button');button.type='button';button.textContent=i===0?'Workforce':'Source health';button.addEventListener('click',()=>selectChart(i));picker.append(button);return button;});
  function selectChart(index){charts.forEach((chart,i)=>{chart.hidden=i!==index;buttons[i].setAttribute('aria-pressed',String(i===index));});}
  chartContainer.prepend(picker);selectChart(0);
 }
 const sync=()=>{const home=document.body.hasAttribute('data-jarvis-home');toolbar.hidden=!home;if(!home&&drawer.open)drawer.close();if(home){for(const {node} of moved)content.append(node);if(departments)toolbar.querySelector('.command-v2-actions').prepend(departments);}else{restore();if(departments)departmentMarker.after(departments);}};
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-jarvis-home']});
 sync();document.body.dataset.commandRoomV2='ready';
}
function bindKnowledgeStudioV2(){
 if(page!=='neural-knowledge')return;
 const main=document.querySelector('main'),hero=main?.querySelector('.hero');
 if(!hero)return;
 const groups=[
  ['Source graph',['#brain-source-summary','#brain-source-graph']],
  ['Knowledge universe',['#knowledge-universe']],
  ['Documents',['#brain-repository-search']],
  ['Private memory',['#brain-private-search','#historical-knowledge']],
  ['Code architecture',['#graphify-code-lens-neural']]
 ].map(([label,selectors])=>({label,nodes:selectors.flatMap(selector=>[...main.querySelectorAll(selector)])}));
 if(groups.some(group=>!group.nodes.length))return;
 const tabs=document.createElement('nav');tabs.className='command-v2-knowledge-tabs';tabs.setAttribute('aria-label','Brain views');
 const buttons=groups.map((group,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=group.label;
  b.setAttribute('aria-controls',group.nodes.map(node=>node.id).join(' '));
  b.addEventListener('click',()=>activate(i));tabs.append(b);return b;
 });
 let active=-1;
 function activate(index){
  if(!groups[index]||active===index)return;
  active=index;
  groups.forEach((group,i)=>{group.nodes.forEach(node=>{node.hidden=i!==index;});buttons[i].setAttribute('aria-pressed',String(i===index));});
  window.dispatchEvent(new Event('vaos:brain-view-changed'));
  window.dispatchEvent(new Event('resize'));
 }
 function revealLinkedView(){
  if(!location.hash||location.hash.length>160)return null;
  let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return null;}
  const target=document.getElementById(id);
  if(!target)return null;
  const linked=groups.findIndex(group=>group.nodes.some(node=>node===target||node.contains(target)));
  if(linked<0)return null;
  activate(linked);
  return target;
 }
 hero.after(tabs);
 document.body.dataset.knowledgeStudioV2='ready';
 const initial=revealLinkedView();
 if(!initial)activate(0);
 else requestAnimationFrame(()=>initial.scrollIntoView({block:'start'}));
 window.addEventListener('hashchange',revealLinkedView);
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href^="#"]');
  if(!link)return;
  const hash=link.getAttribute('href');
  if(hash===location.hash)revealLinkedView();
 });
}

bindCommandRoomV2();
bindKnowledgeStudioV2();

function bindV3BrandEmblem(){
 if(!page||page==='login'||page==='index')return;
 const logoSrc="/assets/vayu-shastr-3d-logo.png";
 const mark=header?.querySelector('.brand-mark,.header-emblem,.va-app-emblem');
 if(mark){
  mark.classList.add('v3-shell-logo-badge');
  const existingImg=mark.querySelector('img');
  if(existingImg){
   existingImg.src=logoSrc;
   existingImg.alt="";
   existingImg.setAttribute('width','32');
   existingImg.setAttribute('height','32');
  }else{
   mark.textContent="";
   const img=document.createElement('img');
   img.src=logoSrc;
   img.alt="";
   img.setAttribute('width','32');
   img.setAttribute('height','32');
   mark.append(img);
  }
 }else{
  const brand=header?.querySelector('.header-brand,.va-app-brand,.brand,.vc-brand,.av-home,.command-brand,.sp-brand');
  if(brand&&!brand.querySelector('.v3-shell-logo-badge')){
   const badge=document.createElement('span');
   badge.className='v3-shell-logo-badge';
   badge.setAttribute('aria-hidden','true');
   const img=document.createElement('img');
   img.src=logoSrc;
   img.alt="";
   img.setAttribute('width','32');
   img.setAttribute('height','32');
   badge.append(img);
   const legacyImg=brand.querySelector('img');
   if(legacyImg){
    legacyImg.replaceWith(badge);
   }else{
    brand.prepend(badge);
   }
  }
 }
}
bindV3BrandEmblem();

/* Universal Command Shell V2: navigation is a presentation-only projection. */
function bindUniversalWorkbenchV2(){
 if(!page||page==='workspace'||!header)return;
 const main=document.querySelector('main');
 if(!main)return;
 const scene=main.querySelector('[data-jarvis-scene]');
 document.body.setAttribute('data-workbench-v2',page==='factory-command-v5'?'factory':'standard');
 if(page==='factory-command-v5'){
  const rail=document.querySelector('.command-nav'),legacy=rail?.querySelector('nav');
  if(rail&&legacy){legacy.hidden=true;legacy.after(nav);}
  // Factory retains its native canvas grid, simulation controls and immersive mode.
  return;
 }
 const profile=['spatial-command','factory-twin','engineering-viewer','neural-knowledge','visual-intelligence','visual-command','jarvis-multimodal'].includes(page)?'spatial':'operations';
 document.body.dataset.workbenchProfile=profile;
 const toolbar=document.createElement('div');toolbar.className='workbench-v2-tools';
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Workspace commands');
 const breadcrumb=document.createElement('span');breadcrumb.className='workbench-v2-breadcrumb';
 breadcrumb.textContent='VAOS / '+(activeDomain?.[0]||'Diagnostics');
 const find=document.createElement('button');find.type='button';find.setAttribute('data-workspace-search-trigger','');find.textContent='Find a tool · Ctrl K';
 find.addEventListener('click',()=>{menu.open=true;search.focus();});
 const select=document.createElement('select');select.setAttribute('aria-label','Go to workspace section');
 const prompt=document.createElement('option');prompt.value='';prompt.textContent='Go to section…';select.append(prompt);
 const targets=new Map();
 // Use existing semantic sections without moving, duplicating or revealing hidden records.
 const sections=[...main.querySelectorAll(':scope > section,:scope > article,:scope > aside,:scope > details')].filter(node=>node!==scene);
 sections.forEach((section,index)=>{
  const heading=section.querySelector(':scope > h2,:scope > h3,:scope > summary,:scope > header h2,:scope > header h3,:scope > div:first-child h2');
  const label=(heading?.textContent||section.getAttribute('aria-label')||'').trim().replace(/\s+/g,' ');
  if(!label||section.hidden)return;
  const key=String(index);section.setAttribute('data-workbench-section',key);targets.set(key,section);
  const option=document.createElement('option');option.value=key;option.textContent=label.slice(0,85);select.append(option);
 });
 select.addEventListener('change',()=>{const target=targets.get(select.value);if(target&&!target.hidden){if(target instanceof HTMLDetailsElement)target.open=true;target.scrollIntoView({block:'start',behavior:'instant'});}select.value='';});
 toolbar.append(breadcrumb,find);
 if(targets.size)toolbar.append(select);
 const assistant=document.createElement('a');assistant.href='/workspace';assistant.textContent='Open JARVIS';assistant.className='workbench-v2-assistant';toolbar.append(assistant);
 if(scene&&scene.parentElement===main)scene.before(toolbar);else main.prepend(toolbar);
 if(scene)scene.setAttribute('data-workbench-heading','');
}
bindUniversalWorkbenchV2();

function bindContextNavigation(){
 // One compact contextual switcher; primary destinations remain in the global rail.
 const group=activeDomain;
 if(!group||page==='workspace')return;
 const context=document.createElement('div');context.className='task-domain-nav';context.setAttribute('data-context-navigation','');context.setAttribute('role','group');context.setAttribute('aria-label',group[0]+' tools');
 const select=document.createElement('select');select.setAttribute('aria-label','Switch '+group[0]+' tool');
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Switch '+group[0]+' tool…';select.append(placeholder);
 const allowed=new Map();
 for(const route of group[2]){
  if(primary.some(item=>item[2]===route[2]))continue;
  const option=document.createElement('option');option.value=route[2];option.textContent=route[0];
  allowed.set(route[2],route[1]);select.append(option);
 }
 if(!allowed.size)return;
 select.value=allowed.has(page)?page:'';
 select.addEventListener('change',()=>{const href=allowed.get(select.value);if(href)location.assign(href);});
 context.append(select);
 if(page==='factory-command-v5'){
  document.querySelector('.command-nav > .vaos-primary-nav')?.after(context);
 }else{
  const toolbar=document.querySelector('.workbench-v2-tools');toolbar?.append(context);
 }
}
bindContextNavigation();

/* One native navigation rail. Compact mode changes width, not route access. */
function bindCommandRail(){
 if(!page||!header||(!document.body.hasAttribute('data-workbench-v2')&&page!=='workspace'))return;
 const railToggle=document.createElement('button');
 railToggle.type='button';
 railToggle.className='vaos-rail-toggle';
 railToggle.textContent='Compact navigation';
 railToggle.setAttribute('aria-pressed','false');
 let compact=false;
 try{compact=sessionStorage.getItem('vaos-command-rail')==='compact';}catch{}
 function apply(){
  document.body.dataset.commandRail=compact?'compact':'expanded';
  railToggle.setAttribute('aria-pressed',String(compact));
  railToggle.textContent=compact?'Expand navigation':'Compact navigation';
 }
 railToggle.addEventListener('click',()=>{
  compact=!compact;
  apply();
  try{sessionStorage.setItem('vaos-command-rail',compact?'compact':'expanded');}catch{}
  window.dispatchEvent(new Event('resize'));
 });
 nav.prepend(railToggle);
 apply();
}
bindCommandRail();
// Shared visual enhancement; never block operational navigation.

// Decorative only: never gate authenticated navigation.
try { if(document.body.dataset.vaosView&&!['login','index'].includes(document.body.dataset.vaosView)){const link=document.createElement('link');link.rel='stylesheet';link.href='/galactic-gateway.css';document.head.append(link);document.body.dataset.galactic='workspace';let entry=false;try{entry=sessionStorage.getItem('vaos-galactic-arrival')==='1';sessionStorage.removeItem('vaos-galactic-arrival');}catch{}if(entry)document.body.dataset.galacticArrival='';const engineeringRendererOwnsGpu=['factory-command-v5','factory-twin','product-twin','spatial-command','engineering-viewer','visual-command','visual-intelligence'].includes(page)||!!document.querySelector('canvas,[data-jarvis-scene]');if(!engineeringRendererOwnsGpu)mountGalacticScene(document.body,{entry,quiet:true});} } catch {}

// Shared visual effects must never gate application navigation.
try { mountV3Motion(); } catch { /* retain static visual fallback */ }
