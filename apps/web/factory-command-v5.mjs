import {COMMAND_FACILITIES,COMMAND_ISO_TEST_STATIONS} from './factory-command-v5-facilities.mjs';
import {
 FACTORY_COMMAND_V5_DEPARTMENTS,FACTORY_COMMAND_V5_KPIS,
 FACTORY_COMMAND_V5_AI,resolveCommandDepartment,makeCommandEvidence,makeTrendPath
} from './factory-command-v5-model.mjs';
import {readFactorySourceHealth} from './factory-twin-source.mjs';
import {mountCommandScene} from './factory-command-v5-scene.mjs';
import {setupFactoryBusinessBi} from './factory-command-v5-business-ui.mjs';

const $=id=>document.getElementById(id);
const el=(name,className,value)=>{
 const n=document.createElement(name);
 if(className)n.className=className;
 if(value!==undefined)n.textContent=value;
 return n;
};
const icon=name=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('aria-hidden','true');
 const use=document.createElementNS('http://www.w3.org/2000/svg','use');
 use.setAttribute('href','#icon-'+name);svg.append(use);
 return svg;
};
let scene=null,paused=false,selected='overview',disposed=false,sourceBusy=false;
let lastSource=null,lastSourceCheck=null,sceneStarting=false,businessBI=null;
const markerButtons=new Map(),deptButtons=new Map(),facilityButtons=new Map();
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;

function renderKPIs(){
 const host=$('command-kpis');
 for(const k of FACTORY_COMMAND_V5_KPIS){
  const card=el('article','command-kpi '+(k.accent==='red'?'red':''));
  card.setAttribute('aria-label',k.title+': '+k.value+' '+k.unit+'; demonstration scenario only');
  const mark=el('span','kpi-icon');mark.append(icon(k.icon));
  const meta=el('div','kpi-meta'),title=el('div','kpi-title',k.title);
  const value=el('div','kpi-number',k.value);
  value.append(el('small',null,' '+k.unit));
  meta.append(title,value,el('div','kpi-caption',k.sub+' · DEMO'));
  card.append(mark,meta);host.append(card);
 }
}
function renderDepartments(){
 const host=$('command-departments');
 FACTORY_COMMAND_V5_DEPARTMENTS.forEach((d,index)=>{
  const button=el('button','command-department');button.type='button';
  button.dataset.department=d.id;
  button.setAttribute('aria-pressed','false');
  button.setAttribute('aria-label',d.name+'; '+d.progress+' percent demonstration scenario; physical source unverified');
  const number=el('span','command-dept-index',String(index+1));
  const body=el('div','command-dept-info');
  body.append(el('strong',null,d.name),el('small',null,d.zoneId?'SCENARIO / UNVERIFIED':'PLANNED / NO PHYSICAL ZONE'));
  const right=el('div','command-dept-right'),value=el('strong',null,d.progress+'%');
  const progress=el('div','command-chart-track'),bar=el('i');
  bar.style.width=d.progress+'%';progress.append(bar);right.append(value,progress);
  button.append(number,icon(d.icon),body,right);
  button.addEventListener('click',()=>selectDepartment(d.id));
  host.append(button);deptButtons.set(d.id,button);
 });
}
function renderFacilities(){
 const plan=$('command-facility-plan');
 for(const facility of COMMAND_FACILITIES){
  const button=el('button',null,facility.name);
  button.type='button';
  button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>selectFacility(facility.id));
  plan.append(button);
  facilityButtons.set(facility.id,button);
 }
 const list=$('command-iso-stations');
 for(const [part,name,equipment] of COMMAND_ISO_TEST_STATIONS){
  list.append(el('dt',null,part+' · '+name),el('dd',null,equipment));
 }
}
function showFacility(facility){
 for(const [id,button] of facilityButtons)button.setAttribute('aria-pressed',String(id===facility?.id));
 $('command-facility-detail').textContent=facility?.detail??'';
}
function selectFacility(id){
 const facility=COMMAND_FACILITIES.find(item=>item.id===id);
 if(!facility)return;
 selected=id;
 for(const button of deptButtons.values())button.setAttribute('aria-pressed','false');
 showFacility(facility);
 if(id==='iso-lab')$('command-iso-equipment').open=true;
 if(scene)scene.select(id);
 else $('command-focus').textContent='FOCUS: '+facility.name+' · Scenario only';
}
const markerSpecs=[
 ['receiving','Receiving & GRN','Inbound · demo','receiving'],
 ['store01','Raw-material storage','Carbon rolls · demo','store01'],
 ['cutting','CNC & Ply Cutting','Proposed machine','assembly'],
 ['quality','Inspection & QA','Human release required','quality'],
 ['assembly','Bicycle assembly','Workcells · demo','assembly'],
 ['curing','Curing / Autoclave','Uncommissioned','assembly'],
 ['finished','Finished goods','Proposed stock','finished'],
 ['dispatch','Packing & Dispatch','Scenario','dispatch']
];
function renderMarkers(){
 const host=$('command-zone-markers');
 for(const [id,label,status,departmentId] of markerSpecs){
  const b=el('button','command-zone-marker');b.type='button';b.dataset.marker=id;
  b.setAttribute('aria-pressed','false');
  b.setAttribute('aria-label',label+' - '+status+'; focus conceptual 3D scene');
  b.append(el('span',null,label),el('small',null,status));
  b.addEventListener('click',()=>selectDepartment(departmentId));
  host.append(b);markerButtons.set(id,b);
 }
}
function selectDepartment(id){
 const d=resolveCommandDepartment(id);if(!d)return;
 selected=id;
 showFacility(null);
 for(const [key,button] of deptButtons)button.setAttribute('aria-pressed',String(key===id));
 for(const [key,button] of markerButtons){
  const marker=markerSpecs.find(m=>m[0]===key);
  button.setAttribute('aria-pressed',String(key===id||marker?.[3]===id));
 }
 if(d.zoneId)scene?.select(d.zoneId);
 else $('command-focus').textContent=d.name+' · No modeled zone; physical equipment unverified';
 businessBI?.selectFactory(id);
}
function renderTrend(host){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 230 100');svg.setAttribute('preserveAspectRatio','none');
 svg.classList.add('chart-svg');svg.setAttribute('role','img');
 svg.setAttribute('aria-label','Illustrative actual and plan trend lines, not real output');
 const grid=document.createElementNS('http://www.w3.org/2000/svg','g');
 grid.setAttribute('stroke','#1b5b81');grid.setAttribute('stroke-width','.7');
 for(const y of [15,35,55,75]){const l=document.createElementNS('http://www.w3.org/2000/svg','line');
  l.setAttribute('x1','0');l.setAttribute('x2','230');l.setAttribute('y1',String(y));l.setAttribute('y2',String(y));grid.append(l)}
 svg.append(grid);
 const path=(values,color)=>{
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d',makeTrendPath(values,230,74));p.setAttribute('transform','translate(0 10)');
  p.setAttribute('stroke',color);p.setAttribute('stroke-width','2.6');p.setAttribute('fill','none');
  p.setAttribute('stroke-linejoin','round');svg.append(p);
 };
 path([110,150,190,230,235,290,335,360,395,412],'#24e9ae');
 path([100,145,190,220,255,290,315,350,386,430],'#23d3fd');
 host.append(svg);
 const legend=el('div','command-chart-row');
 legend.append(el('small',null,'● Scenario · cyan plan / mint modeled'));
 host.append(legend);
}
function renderWip(host){
 const wrap=el('div','command-wip-list');
 for(const [name,count,color] of [['Composite',46,''],['Curing',24,'orange'],['Assembly',38,''],['Inspection',12,''],['Packing',8,'purple']]){
  const row=el('div','command-chart-row');
  row.append(el('span',null,name));
  const track=el('div','command-chart-track'),bar=el('i',color);
  bar.style.width=Math.min(100,count/48*100)+'%';track.append(bar);
  row.append(track,el('strong',null,String(count)));wrap.append(row);
 }
 host.append(wrap);
}
function renderInventory(host){
 const wrap=el('div','command-inventory-list');
 for(const [name,val,delta] of [
  ['CFRP (kg)','2,480','+4%'],['Prepreg (m²)','9,620','−6%'],
  ['Resin (L)','1,860','+2%'],['Hardware sets','4,320','+5%']]){
  const row=el('div','command-chart-row');
  row.append(el('span',null,name),el('strong',null,val),el('small',null,delta));wrap.append(row);
 }host.append(wrap);
}
function renderMachines(host){
 const wrap=el('div','command-machine-list');
 for(const name of ['CNC-01','CNC-02','CNC-03','Autoclave-01','Autoclave-02','QA Station']){
  const row=el('div','machine');row.append(el('i'),el('span',null,name));wrap.append(row);
 }
 host.append(wrap);host.append(el('div','chart-sub','All proposed · no equipment installed/verified'));
}
function renderQuality(host){
 const wrap=el('div','command-donut'),ring=el('div','command-donut-ring'),
 center=el('div');center.append(el('strong',null,'98.3%'),el('small',null,'FPY · DEMO'));ring.append(center);
 const list=el('div','command-quality-list');
 for(const [name,value,cls] of [['Pass',398,''],['Rework',6,'warn'],['Reject',1,'bad']]){
  const row=el('div',cls),dot=el('i');
  row.append(dot,el('span',null,name),el('b',null,String(value)));list.append(row);
 }
 wrap.append(ring,list);host.append(wrap);
}
function renderBottom(){
 const host=$('command-bottom-cards');
 const names=[
  ['trend','Production Trend','Units per shift · demo',renderTrend],
  ['wip','WIP by Area','128 modeled work items',renderWip],
  ['inventory','Inventory','Scenario quantities',renderInventory],
  ['machinery','Machinery Status','Proposed devices',renderMachines],
  ['quality','Quality · Today','98.3% demo yield',renderQuality]
 ];
 for(const [id,title,sub,handler] of names){
  const card=el('article','command-chart-card');
  card.dataset.chart=id;card.append(el('h3',null,title),el('small','chart-sub',sub));
  handler(card);host.append(card);
 }
}
function renderAI(){
 const host=$('command-ai'),head=el('div','command-panel-heading');
 head.append(icon('brain'));
 const copy=el('div');copy.append(el('h2',null,'JARVIS AI Status'),
  el('p',null,'Evidence-aware · not a simulated success signal'));
 head.append(copy,el('span','command-small-demo','UNVERIFIED'));host.append(head);
 for(const x of FACTORY_COMMAND_V5_AI){
  const row=el('div','command-ai-row');row.append(el('span',null,x.name),el('strong',null,x.status));host.append(row);
 }
 host.append(el('div','command-ai-footer','Illustrative insight: curing may constrain modeled throughput. No agent runtime health verified.'));
}
function setTime(){
 const now=new Date();
 const clock=new Intl.DateTimeFormat('en-IN',{
  timeZone:'Asia/Kolkata',year:'numeric',month:'short',day:'numeric',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
 }).format(now);
 $('command-time').textContent=clock+' IST';
 $('command-time').dateTime=now.toISOString();
}
function togglePause(){
 paused=!paused;scene?.setPlaying(!paused);
 const b=$('command-pause');
 b.setAttribute('aria-pressed',String(paused));
 b.title=paused?'Resume virtual material movement':'Pause virtual material movement';
 b.setAttribute('aria-label',b.title);
 b.querySelector('use')?.setAttribute('href','#icon-'+(paused?'play':'pause'));
}
function toggleImmersive(){
 const value=!document.body.classList.contains('command-immersive');
 document.body.classList.toggle('command-immersive',value);
 const b=$('command-immersive');
 b.setAttribute('aria-pressed',String(value));
 b.setAttribute('aria-label',value?'Exit immersive view':'Expand factory canvas');
 window.dispatchEvent(new Event('resize'));
}
async function refreshSource(){
 if(sourceBusy||disposed)return;
 sourceBusy=true;const button=$('command-source-refresh');
 button.disabled=true;$('command-source-state').textContent='TIME: checking enterprise aggregates…';
 try{lastSource=await readFactorySourceHealth()}
 catch{lastSource=null}
 finally{
  if(!disposed){
   lastSourceCheck=new Date();
   const evidence=makeCommandEvidence(lastSource,{time:lastSourceCheck.toISOString()});
   const families=lastSource?.status==='OBSERVED'?
    ' · enterprise BI '+lastSource.observedFamilies+'/'+lastSource.expectedFamilies+' families (not MES)':' · enterprise BI HOLD';
   $('command-source-state').textContent='TIME: checked '+new Intl.DateTimeFormat('en-IN',{
    hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'
   }).format(lastSourceCheck)+' IST'+families+
   ' · FACTORY '+evidence.status;
   button.disabled=false;sourceBusy=false;
  }
 }
}
async function authenticate(){
 const response=await fetch('/api/session',{
  credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}
 });
 if(!response.ok)throw new Error('AUTH_REQUIRED');
 const session=await response.json();
 if(session.authenticated!==true)throw new Error('AUTH_REQUIRED');
}
async function restartScene(){
 if(sceneStarting||disposed)return;
 sceneStarting=true;
 const btn=$('command-retry-render');
 btn.disabled=true;
 try{
  scene?.dispose();scene=null;
  $('command-fallback').classList.add('ft-screen-fallback');
  $('command-render-diagnostic').textContent='Initializing new Three.js renderer · Blueprint remains available';
  const result=await mountCommandScene({
   host:$('command-render-host'),fallback:$('command-fallback'),
   diagnostic:$('command-render-diagnostic'),focus:$('command-focus'),
   markers:markerButtons,onSelect:id=>{
    if(facilityButtons.has(id))selectFacility(id);
    else if(facilityButtons.has(selected)){selected='overview';showFacility(null)}
   },reducedMotion
  });
  if(disposed){result.dispose();return}
  scene=result;
  if(facilityButtons.has(selected))selectFacility(selected);
  else selectDepartment(selected);
  scene.setPlaying(!paused);
  scene.setQuality($('command-quality').value);
 }catch(error){
  $('command-fallback').classList.add('ft-screen-fallback');
  $('command-render-diagnostic').dataset.render='FAIL';
  $('command-render-diagnostic').textContent='3D unavailable · '+
   String(error?.message||error).slice(0,140)+' · Interactive blueprint mode';
 }finally{sceneStarting=false;btn.disabled=false}
}
async function init(){
 try{await authenticate()}
 catch{
  $('command-auth').textContent='VAOS founder or authorized session required. ';
  const a=el('a',null,'Sign in to VAOS');a.href='/login';$('command-auth').append(a);return;
 }
 $('command-auth').hidden=true;$('command-main').hidden=false;
 renderKPIs();renderDepartments();renderFacilities();renderMarkers();renderBottom();renderAI();setTime();
 businessBI=setupFactoryBusinessBi({onSelectFactory:selectDepartment});
 const clock=setInterval(setTime,1000);
 let refreshClock=null;
 $('command-pause').addEventListener('click',togglePause);
 $('command-immersive').addEventListener('click',toggleImmersive);
 $('command-exit-immersive').addEventListener('click',toggleImmersive);
 $('command-retry-render').addEventListener('click',()=>{void restartScene()});
 $('command-camera-reset').addEventListener('click',()=>{scene?.reset();selected='overview';showFacility(null);
  for(const b of deptButtons.values())b.setAttribute('aria-pressed','false')});
 $('command-quality').addEventListener('change',e=>scene?.setQuality(e.target.value));
 $('command-source-refresh').addEventListener('click',refreshSource);
 const onKey=e=>{if(e.key==='Escape'&&document.body.classList.contains('command-immersive'))toggleImmersive()};
 document.addEventListener('keydown',onKey);
 selectDepartment('assembly');
 await restartScene();
 await refreshSource();
 refreshClock=setInterval(()=>{if(!document.hidden)void refreshSource()},120000);
 window.addEventListener('pagehide',()=>{
  disposed=true;clearInterval(clock);if(refreshClock)clearInterval(refreshClock);
  document.removeEventListener('keydown',onKey);scene?.dispose();businessBI?.dispose();
 },{once:true});
}
init().catch(error=>{
 const node=$('command-auth');node.hidden=false;
 node.textContent='Factory command could not initialize: '+String(error?.message||error).slice(0,140)+'. ';
 const a=el('a',null,'Open advanced Factory Twin');a.href='/factory-twin.html';node.append(a);
});
