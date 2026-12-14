import {zoneResult} from './factory-command-v5-markers.mjs';
import {parseMaterial,parseLayup} from './engineering-thread.mjs';
import {initFactoryThread} from './engineering-thread-ui.mjs';
import {evaluateFreecadInspection,MAX_STEP_BYTES} from './vaea-workbench/engineering-integration.mjs';
import {mountRobotSimulationPanel} from './factory-robot-simulation.mjs';
import {requireTwinSession,twinSessionMessage} from './twin-session.mjs';
import {LAB_REFERENCE_METHODS,labReferenceSample,encodeBoardFrame,decodeBoardFrame} from './factory-command-v5-scientific-lab.mjs';
import {INDUSTRIAL_LAYOUT} from './factory-twin-industrial-layout.mjs';
import {LAB_METHOD_RIGS} from './factory-command-v5-control-layer.mjs';
import {createProductViewerState} from './factory-twin-product-viewer.mjs';
import {PRODUCTION_BOM} from './factory-twin-bom-data.mjs';
import {TEMPORARY_STEP_REFERENCE,TORAY_TECHNICAL_DATASHEETS,GOVERNANCE_STATUS,buildTestLaminateSchedule} from './factory-twin-laminate-test-data.mjs';
import {simulateCfrpCureCycle} from './factory-twin-cure-physics.mjs';
import {originalTaskBaseline,evaluateCapacityBalance,sweepCapacityBalance} from './factory-twin-capacity-balance.mjs';
import {openEquipmentReference,renderEquipmentPhotos} from './factory-command-v5-equipment-reference.mjs';
import {FACTORY_TWO_LINE_SECTIONS,getIsolatedSectionDashboard,exportFactoryAnalyticsPayload} from './lib/factory-equipment-twin.mjs';
import {setupFactoryJarvis} from './factory-command-v5-jarvis-ui.mjs';
import {setupFactoryOperations} from './factory-command-v5-operations.mjs';
import {mountIntegratedOpsPanel} from './factory-command-v5-ops-panel.mjs';
import {mountReferenceFactorySimulation} from './factory-command-v5-simulation.mjs';
import {getCommandXRSupport} from './factory-command-v5-xr.mjs';
import {setupCommandWorkbench} from './factory-command-v5-workbench.mjs';
import {COMMAND_AISLES,COMMAND_EQUIPMENT,COMMAND_FACILITIES,COMMAND_ISO_TEST_STATIONS,COMMAND_MATERIAL_FLOW,COMMAND_OPERATIONAL_PLAN,COMMAND_WINGS,getCommandFacility} from './factory-command-v5-facilities.mjs';
import {renderCommandOperationalMap} from './factory-command-v5-spatial.mjs';
import {
 FACTORY_COMMAND_V5_DEPARTMENTS,FACTORY_COMMAND_V5_KPIS,
 FACTORY_COMMAND_V5_AI,resolveCommandDepartment,makeCommandEvidence,makeTrendPath
} from './factory-command-v5-model.mjs';
import {readFactorySourceHealth} from './factory-twin-source.mjs';
import {setupFactoryBusinessBi} from './factory-command-v5-business-ui.mjs';
import {
 compareFactoryScenarios,
 buildTraceabilityPassportView,
} from './lib/factory-twin-next.mjs';
import {
 createSpatialFloorController,
} from './lib/factory-twin-spatial-controls.mjs';

import {currentSpatialMemory,factoryViewFromHash} from './lib/spatial-view-memory.mjs';
const factoryMemory=currentSpatialMemory();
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
let trimMotion=null;
let lastSource=null,lastSourceCheck=null,sceneStarting=false,businessBI=null;
const overlayState={bottleneckStage:null,heldStages:['quality'],utilityPhase:1};
const deptButtons=new Map(),facilityButtons=new Map();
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
  button.setAttribute('aria-label',d.name+'; physical source unverified');
  const number=el('span','command-dept-index',String(index+1));
  const body=el('div','command-dept-info');
  body.append(el('strong',null,d.name),el('small',null,d.zoneId?'SCENARIO / UNVERIFIED':'PLANNED / NO PHYSICAL ZONE'));
  const right=el('div','command-dept-right'),value=el('strong',null,d.progress==null?'PLAN':d.progress+'%');
  const progress=el('div','command-chart-track'),bar=el('i');
  bar.style.width=(d.progress??0)+'%';progress.append(bar);right.append(value);if(d.progress!=null)right.append(progress);
  button.append(number,icon(d.icon),body,right);
  button.addEventListener('click',()=>selectDepartment(d.id));
  host.append(button);deptButtons.set(d.id,button);
 });
}
const equipmentZones={
 'receiving-iqc-store01':'receiving','kitting-cold-storage':'prepreg-storage',
 'cleanroom-layup':'jigs-moulds','molding-curing':'curing',
 'bonding-frame-dressing':'frame-dressing','cnc-paint-robot':'paint-booth',
 'iso-4210-qa-lab':'iso-lab','store-packing-robot':'finished','dispatch-staging':'dispatch',
};
const operatingFields={
 tempC:['Temperature','°C'],outTimeRemainingHrs:['Out-time remaining','h'],
 utilizationPct:['Utilization','%'],nestEfficiencyPct:['Nest efficiency','%'],
 rhPct:['Relative humidity','%'],speedMpm:['Transfer speed','m/min'],
 loadKg:['Load','kg'],maxLoadKg:['Rated load','kg'],platenTempC:['Platen temperature','°C'],
 pressureBar:['Pressure','bar'],vacuumMbar:['Vacuum reading','mbar'],
 spindleRpm:['Spindle speed','rpm'],coatThicknessUm:['Coating thickness','µm'],
 vocFilterPct:['VOC filter','%'],lastResult:['Last result',''],
 cyclesCompleted:['Cycles completed',''],targetCycles:['Target cycles',''],
 fpyPct:['First-pass yield','%'],cartonsPerHr:['Packing rate','cartons/h'],
 occupancyPct:['Occupancy','%'],cureTempC:['Cure temperature','°C'],
 hepaPct:['HEPA reading','%'],stagedPallets:['Staged pallets',''],
 fuelPct:['Fuel','%'],airflowPct:['Airflow','%'],
};
function setupEquipmentInspector(){
 const select=$('command-dept-select'), status=$('command-dept-status'), cards=$('command-dept-cards');
 const format=value=>typeof value==='number'?value.toLocaleString():String(value).replaceAll('_',' ');
 for(const section of FACTORY_TWO_LINE_SECTIONS){
  const option=el('option',null,section.name+' · '+section.status.replace('_SCENARIO','').toLowerCase());
  option.value=section.id;select.append(option);
 }
 select.value='molding-curing';
 function render(){
  const {section}=getIsolatedSectionDashboard(select.value);
  const {oeePct,cycleTimeMin,wipUnits,energyKw}=section.metrics;
  status.replaceChildren(
   el('strong','command-equipment-state',section.status.replace('_SCENARIO','')),
   el('small',null,section.line.replaceAll('_',' ')),
   el('p','command-equipment-metrics',`OEE ${oeePct}% · Cycle ${cycleTimeMin} min · WIP ${wipUnits} · ${energyKw} kW`),
   el('p','command-equipment-detail',section.details),
  );
  cards.replaceChildren(...section.equipment.map(({id,name,state,...readings})=>{
   const card=el('article','command-equipment-card');
   const header=el('header');
   header.append(el('strong',null,name),el('span','command-equipment-state',state));
   const parameters=el('dl');
   for(const [key,value] of Object.entries(readings)){
    const [label,unit]=operatingFields[key]??[key,''];
    parameters.append(el('dt',null,label),el('dd',null,[format(value),unit].filter(Boolean).join(' ')));
   }
   card.append(header,el('small',null,id),parameters);
   return card;
  }));
 }
 select.addEventListener('change',()=>{
  render();
  const zone=equipmentZones[select.value];
  if(zone)selectFacility(zone);
  else $('command-camera-reset').click();
 });
 $('command-dept-export').addEventListener('click',()=>{
  const blob=new Blob([JSON.stringify(exportFactoryAnalyticsPayload(),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=el('a');
  link.href=url;link.download='vaos-factory-operational-analytics.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 render();
}
function svgElement(name,attributes){
 const node=document.createElementNS('http://www.w3.org/2000/svg',name);
 for(const [key,value] of Object.entries(attributes))node.setAttribute(key,value);
 return node;
}
function renderFacilities(){
 renderCommandOperationalMap($('command-operational-map'),svgElement);
 const plan=$('command-facility-plan');
 const blueprint=$('command-fallback');
 const toX=x=>368+x*23,toY=z=>171+z*23;
 for(const z of COMMAND_AISLES){
  blueprint.append(svgElement('rect',{x:36,y:toY(z)-13,width:664,height:26,class:'command-plan-aisle'}));
 }
 for(const wing of COMMAND_WINGS){
  const [first,last]=wing.columns;
  const label=svgElement('text',{x:toX(((first+last)/2-4)*4.1),y:16,'text-anchor':'middle',class:'command-plan-wing'});
  label.textContent=wing.name;blueprint.append(label);
 }
 let lastWing=null;
 for(const facility of COMMAND_OPERATIONAL_PLAN.departments){
  if(facility.wing!==lastWing){
   lastWing=facility.wing;
   const wingObj=COMMAND_WINGS.find(({id})=>id===facility.wing);
   const heading=el('span','command-wing-heading',wingObj?.name??facility.wing);
   heading.dataset.wingHeading=facility.wing;
   plan.append(heading);
  }
  const step=COMMAND_MATERIAL_FLOW.indexOf(facility.id)+1;
  const button=el('button',null);
  button.type='button';
  button.dataset.room=facility.id;
  button.style.gridArea=facility.row+' / '+facility.column;
  button.style.setProperty('--room-color','#'+facility.color.toString(16));
  button.dataset.wing=facility.wing;
  button.setAttribute('aria-label',facility.name+', '+COMMAND_WINGS.find(({id})=>id===facility.wing).name);
  button.setAttribute('aria-pressed','false');
  if(step)button.append(el('span','command-facility-step',String(step)));
  button.append(el('span',null,facility.label));
  button.addEventListener('click',()=>selectFacility(facility.id));
  plan.append(button);
  facilityButtons.set(facility.id,button);
  const cell=svgElement('g',{'data-room':facility.id});
  const x=toX(facility.x),y=toY(facility.z);
  cell.append(svgElement('rect',{x:toX(facility.bounds.minX),y:toY(facility.bounds.minZ),width:facility.w*23,
   height:facility.d*23,rx:4,stroke:'#'+facility.color.toString(16)}));
  const label=svgElement('text',{x,y:y+4,'text-anchor':'middle'});
  label.textContent=facility.label;
  cell.append(label);blueprint.append(cell);
 }
 const list=$('command-iso-stations');
 for(const [part,name,equipment] of COMMAND_ISO_TEST_STATIONS){
  list.append(el('dt',null,part+' · '+name),el('dd',null,equipment));
 }
}
function showFacility(facility){
 for(const [id,button] of facilityButtons)button.setAttribute('aria-pressed',String(id===facility?.id));
 const detail=$('command-facility-detail');
 detail.replaceChildren();
 if(facility)detail.append(el('strong',null,facility.name),el('span',null,COMMAND_EQUIPMENT[facility.id]),el('span',null,facility.detail));
 $('command-view-selected').hidden=!facility;
 const reference = $('command-inspect-selected');
 reference.hidden = !facility;
 reference.onclick = facility ? () => inspectEquipment(facility.id) : null;
}
let walkthroughIndex=-1;
function showEquipment(id){
 const room=getCommandFacility(id);
 if(!room)return;
 const info=$('command-walk-info');
 info.replaceChildren(el('strong',null,COMMAND_EQUIPMENT[id]),el('span',null,room.detail));
 info.hidden=false;
 $('command-walk-inspect').setAttribute('aria-expanded','true');
}
function closeWalkthrough(){
 walkthroughIndex=-1;
 $('command-walk-panel').hidden=true;
 $('command-walk-toggle').setAttribute('aria-pressed','false');
}
function renderWalkStop(index){
 walkthroughIndex=index;
 const id=COMMAND_MATERIAL_FLOW[index];
 const room=getCommandFacility(id);
 selectFacility(id,undefined,{walk:true});
 $('command-walk-toggle').setAttribute('aria-pressed','true');
 $('command-walk-panel').hidden=false;
 $('command-walk-nav').hidden=false;
 $('command-walk-inspect').hidden=false;
 $('command-walk-inspect').setAttribute('aria-expanded','false');
 $('command-walk-info').hidden=true;
 $('command-walk-stop').textContent=(index+1)+' of '+COMMAND_MATERIAL_FLOW.length+' · '+room.name;
 $('command-walk-prev').disabled=index===0;
 $('command-walk-next').disabled=index===COMMAND_MATERIAL_FLOW.length-1;
}
function inspectEquipment(id, hit){
 const room = getCommandFacility(id);
 if (room && walkthroughIndex < 0) selectFacility(id,undefined,{assetId:hit?.assetId,equipmentId:hit?.equipmentId});
 const extra = id === 'transfer' ? {
  name:'Frame and fork transfer lines',detail:'Roller transport reference for the conceptual material lanes.'
 } : id === 'moulding-press' ? {
  name:'Compression moulding',detail:'Example four-post press family for the conceptual moulding cell.'
 } : null;
 if (room || extra) openEquipmentReference($('command-equipment-reference'),id,hit?.detail ? {...(room ?? extra),name:hit.label,detail:hit.detail} : room ?? extra,hit);
}
function selectFacility(id,departmentId,{walk=false,assetId,equipmentId,departmentName}={}){
 const facility=getCommandFacility(id);
 if(!facility)return;
 if(!walk)closeWalkthrough();
 selected=id;
 if(!walk)factoryMemory.save('factory',id);
 for(const [key,button] of deptButtons)button.setAttribute('aria-pressed',String(key===departmentId));
 showFacility(facility);
 if(id==='iso-lab')$('command-iso-equipment').open=true;
 if(scene)scene.select(id,{walk,assetId,equipmentId,departmentName});
 else $('command-focus').textContent=facility.name+' · Concept layout';
}
function selectDepartment(id){
 const department=resolveCommandDepartment(id);
 if(!department)return;
 if(department.zoneId)selectFacility(department.zoneId,id,{assetId:department.assetId,departmentName:department.name});
 else{
  closeWalkthrough();
  selected='overview';
  if(factoryMemory.recall()?.tab==='factory')factoryMemory.clear();
  showFacility(null);
  scene?.reset();
  for(const [key,button] of deptButtons)button.setAttribute('aria-pressed',String(key===id));
  $('command-focus').textContent=department.name+' · No modeled zone';
 }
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
   const checkedTime=new Intl.DateTimeFormat('en-IN',{
    hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'
   }).format(lastSourceCheck);
   $('command-source-state').textContent='TIME: checked '+checkedTime+' IST'+families+
   ' · FACTORY '+evidence.status;
   $('command-monitor-status').textContent=lastSource?.status==='OBSERVED'?
    'Enterprise BI observed '+lastSource.observedFamilies+' of '+lastSource.expectedFamilies+' source families.':
    'Enterprise BI observations are unavailable.';
   const vyndiPill=$('command-pill-vyndi');
   if(vyndiPill){
    const observed=lastSource?.status==='OBSERVED';
    vyndiPill.className='command-pill '+(observed?'is-live':'is-hold');
    vyndiPill.textContent=observed?
     'VYNDI OS BI · '+lastSource.observedFamilies+'/'+lastSource.expectedFamilies+' observed · '+checkedTime+' IST':
     'VYNDI OS BI · HOLD · checked '+checkedTime+' IST';
   }
   button.disabled=false;sourceBusy=false;
  }
 }
}
async function authenticate(){await requireTwinSession();}

let workflowFrame=null,plcSample=null,labInput=null;
let refreshMachineState=()=>{},inspectMachineControl=()=>{};
let restoreProductView=()=>{},syncProductView=()=>{};
async function restartScene(){
 if(sceneStarting||disposed)return;
 sceneStarting=true;
 const btn=$('command-retry-render');
 btn.disabled=true;
 $('command-camera-plan').disabled=true;
 try{
  scene?.dispose();scene=null;
  $('command-fallback').classList.add('ft-screen-fallback');
  $('command-render-diagnostic').textContent='Initializing Babylon.js renderer · Blueprint remains available';
  const {mountCommandScene}=await import('./factory-command-v5-babylon.mjs');
  const result=await mountCommandScene({
   host:$('command-render-host'),fallback:$('command-fallback'),
   diagnostic:$('command-render-diagnostic'),focus:$('command-focus'),
   xrOverlay:$('command-xr-overlay'),
   onXRStatus:message=>{$('command-xr-status').textContent=message;$('command-xr-overlay-message').textContent=message},
   onSelect:selectFacility,onInspect:inspectEquipment,reducedMotion,
   onControlInspect:(id,hit)=>inspectMachineControl(id,hit),onControlState:()=>refreshMachineState(),
   onProductView:active=>{$('command-product-open')?.setAttribute('aria-pressed',String(active));syncProductView(active);}
  });
  if(disposed){result.dispose();return}
  scene=result;
  void updateXRControls();
  if(walkthroughIndex>=0)renderWalkStop(walkthroughIndex);
  else if(facilityButtons.has(selected)){
   const active=[...deptButtons].find(([,button])=>button.getAttribute('aria-pressed')==='true');
   selectFacility(selected,active?.[0]);
  }
  scene.setPlaying(!paused);
  scene.setTrimMotion?.(trimMotion);
  scene.setDesFrame(workflowFrame);
  scene.setPlcSample(plcSample);scene.setLabSample?.(labInput);scene.setLabelMode($('command-label-mode').value);refreshMachineState();
  $('command-camera-plan').disabled=false;
  scene.setQuality($('command-quality').value);
  scene.setOverlayMode?.($('command-3d-mode')?.value||'flow',overlayState);
  scene.setLightingMode?.($('command-3d-light')?.value||'day');
  restoreProductView();
 }catch(error){
  $('command-fallback').classList.add('ft-screen-fallback');
  $('command-render-diagnostic').dataset.render='FAIL';
  $('command-render-diagnostic').textContent='3D unavailable · '+
   String(error?.message||error).slice(0,140)+' · Interactive blueprint mode';
 }finally{sceneStarting=false;btn.disabled=false}
}
async function updateXRControls(){
 const current=scene;
 const support=await getCommandXRSupport();
 if(scene!==current||disposed)return;
 $('command-xr-vr').disabled=!current?.startXR||!support['immersive-vr'];
 $('command-xr-ar').disabled=!current?.startXR||!support['immersive-ar'];
 $('command-xr-status').textContent=!current?.startXR?'XR needs the 3D renderer.':
  'VR '+(support['immersive-vr']?'available':'unavailable')+' · AR '+(support['immersive-ar']?'available':'unavailable')+' on this browser.';
}
async function init(){
 try{await authenticate()}
 catch(error){$('command-auth-status').textContent=twinSessionMessage(error);return;}
 $('command-auth').hidden=true;$('command-main').hidden=false;
 renderKPIs();renderDepartments();renderFacilities();renderEquipmentPhotos($('command-equipment-photos'),inspectEquipment);setupEquipmentInspector();renderBottom();renderAI();setTime();
 const focusWorkcell=id=>{selectFacility(id);$('command-stage').scrollIntoView()};
 setupCommandWorkbench({selectFacility:focusWorkcell,getScene:()=>scene,onWorkflowReplay:state=>{
  workflowFrame=state?.frame??null;scene?.setDesFrame(workflowFrame);
 },onPlcSample:sample=>{plcSample=sample;scene?.setPlcSample(sample);refreshMachineState();}});
 $('command-camera-plan').onclick=()=>{
  $('command-camera-reset').click();scene?.showPlan();
 };
 const stopOperations=setupFactoryOperations($('command-operations-lab'),{focusWorkcell});
 const stopIntegratedOps=mountIntegratedOpsPanel($('command-integrated-ops'),{onSelectWorkcell:m=>{scene?.select?.(m.zoneId,{equipmentId:m.id,departmentName:m.name});}});
 const stopFactoryJarvis=setupFactoryJarvis(document,{readSalesEvidence:()=>businessBI?.readSalesEvidence?.()});
 const stopRobotSimulation=mountRobotSimulationPanel($('command-robot-cells'),{onFocus:robot=>{scene?.select(robot.zone,{equipmentId:robot.equipmentId,departmentName:robot.model});$('command-stage')?.scrollIntoView({block:'start'});}});
 const stopReferenceSimulation=mountReferenceFactorySimulation($('command-reference-simulation'),{onTrimMotion:motion=>{trimMotion=motion;scene?.setTrimMotion?.(motion)}});
 $('command-xr-vr').onclick=()=>void scene?.startXR?.('immersive-vr');
 $('command-xr-ar').onclick=()=>void scene?.startXR?.('immersive-ar');
 businessBI=setupFactoryBusinessBi({onSelectFactory:selectDepartment});
 const constraintStages={
  'Cure batch capacity':'curing',
  'Staffed assembly':'production'
 };
 const applyOverlay=mode=>scene?.setOverlayMode?.(mode||$('command-3d-mode')?.value||'flow',overlayState);
 const phase=Number($('command-utility-spine')?.dataset.utilityPhase);
 if([1,2,3].includes(phase))overlayState.utilityPhase=phase;
 document.addEventListener('vaos:utility-phase',event=>{
  if(![1,2,3].includes(event.detail?.phase))return;
  overlayState.utilityPhase=event.detail.phase;applyOverlay();
 });
 document.addEventListener('vaos:factory-state-changed',e=>{
  if(e.detail?.constraint)overlayState.bottleneckStage=(Object.hasOwn(constraintStages,e.detail.constraint)?constraintStages[e.detail.constraint]:null);
  if(Array.isArray(e.detail?.heldStages))overlayState.heldStages=e.detail.heldStages;
  applyOverlay();
 });
 const machineSelect=$('command-machine-id'),labSelect=$('command-lab-method');
 let boardSeq=0;
 function renderBoard(state){
  const id=machineSelect.value,fault=$('command-board-fault').value,frame=encodeBoardFrame(id,state,boardSeq);
  const testFrame=fault==='offline'?null:frame&&fault==='corrupt'?{...frame,payload:frame.payload.map((v,i)=>i===1?v^1:v)}:frame;
  const result=decodeBoardFrame(id,testFrame),hex=n=>n.toString(16).toUpperCase().padStart(2,'0');
  $('command-board-status').textContent='VIRTUAL_IO · '+result.status+(result.reason?' · '+result.reason:' · '+result.state+' · '+result.source+' · sequence '+result.sequence)+' · NO_PHYSICAL_CONTROL';
  $('command-board-frame').textContent=testFrame?'CAN-shaped ID 0x'+hex(testFrame.canId)+' · DLC 8\n'+testFrame.payload.map(hex).join(' '):'No valid frame received';
 }
 $('command-board-run').addEventListener('click',()=>{boardSeq=(boardSeq+1)%65536;refreshMachineState();});
 $('command-board-fault').addEventListener('change',refresh=>refreshMachineState());
 for(const p of INDUSTRIAL_LAYOUT){const option=el('option',null,p.id+' · '+p.assetId);option.value=p.id;machineSelect.append(option);}
 const selectMachine=id=>{const p=INDUSTRIAL_LAYOUT.find(x=>x.id===id);if(!p)return;machineSelect.value=id;selectFacility(p.zoneId,undefined,{equipmentId:p.id,assetId:p.assetId});refreshMachineState();};
 refreshMachineState=()=>{
  const state=scene?.readControlState?.(machineSelect.value),node=$('command-machine-state');
  if(!state){node.textContent='No renderer or modeled signal available.';delete node.dataset.state;renderBoard(null);return;}
  node.textContent=state.id+' · '+state.state.toUpperCase()+' · '+state.source+(Number.isFinite(state.minute)?' · minute '+state.minute:'')+(state.phase?' · '+state.phase+' · '+state.temperatureC+' °C · '+state.pressureBar+' bar · '+state.vacuumKpa+' kPa · heater '+state.heaterPct+'% · vent '+(state.ventOpen?'OPEN':'CLOSED'):'')+' · no physical control';
  node.dataset.state=state.state;renderBoard(state);
 };
 inspectMachineControl=(id,hit)=>{selectMachine(hit.equipmentId);$('command-machine-controls').scrollIntoView({block:'nearest'});};
 machineSelect.addEventListener('change',refreshMachineState);
 $('command-machine-focus').addEventListener('click',()=>{selectMachine(machineSelect.value);$('command-stage').scrollIntoView({block:'start'});});
 for(const [i,[code,name]] of COMMAND_ISO_TEST_STATIONS.entries()){const option=el('option',null,code+' · '+name);option.value=String(i);labSelect.append(option);}
 const showLab=()=>{const i=Number(labSelect.value);const method=COMMAND_ISO_TEST_STATIONS[i],rig=LAB_METHOD_RIGS[i];$('command-lab-status').textContent=method[0]+' · '+method[1]+' · '+rig+' (generic reference rig allocation only) · '+method[2]+' · NO_APPROVED_TEST_RECORD';};
 const labLoad=$('command-lab-load'),labProgress=$('command-lab-progress'),labResult=$('command-lab-result');
 const labUnits={forceN:'N',indicatedN:'N',errorN:'N',torqueNm:'N·m',workPerTurnJ:'J',twistDeg:'deg',displacementMm:'mm'};
 const clearLab=()=>{labInput=null;labProgress.disabled=true;labProgress.value='0';scene?.setLabSample?.(null);labResult.textContent='No experiment started.';};
 const configureLab=()=>{clearLab();showLab();const m=LAB_REFERENCE_METHODS[Number(labSelect.value)];labLoad.value=String(m.preset);labLoad.max=String(m.max);$('command-lab-model').textContent=m.name+' · '+m.model;};
 const runLab=()=>{const input={method:Number(labSelect.value),peakN:Number(labLoad.value),progress:Number(labProgress.value)/100};const r=labReferenceSample(input.method,input.peakN,input.progress);if(r.status!=='SCENARIO'){clearLab();labResult.textContent='INVALID_SCENARIO · load must be within reference model bounds';return;}labInput=input;scene?.setLabSample?.(input);labResult.textContent='ANALYTICAL_LAB_REFERENCE · '+r.state.toUpperCase()+' · '+Object.entries(r.values).map(([key,v])=>key+' '+v.toFixed(3)+' '+labUnits[key]).join(' · ')+' · NO_APPROVED_TEST_RECORD';};
 $('command-lab-run').addEventListener('click',()=>{labProgress.disabled=false;labProgress.value='50';runLab();if(labInput){selectMachine(LAB_METHOD_RIGS[labInput.method]);$('command-stage').scrollIntoView({block:'start'});}});
 $('command-lab-clear').addEventListener('click',clearLab);
 labProgress.addEventListener('input',runLab);
 labLoad.addEventListener('change',()=>{if(labInput)runLab();});
 labSelect.addEventListener('change',configureLab);
 $('command-lab-focus').addEventListener('click',()=>{showLab();selectMachine(LAB_METHOD_RIGS[Number(labSelect.value)]);$('command-stage').scrollIntoView({block:'start'});});
 $('command-label-mode').addEventListener('change',event=>scene?.setLabelMode(event.target.value));
 configureLab();
 const workspaceMap={
  overview:['.command-facilities'],
  operations:['#command-operations-lab','#command-kpis','#command-bottom-cards'],
  workbench:['.command-workbench:not(#command-operations-lab)'],
  bi:['#command-business-bi'],
  product:['#command-product-panel']
 };

 let productTab=false,scheduleLoaded=false;
 const selectedSchedule=()=>buildTestLaminateSchedule({zone:$('command-product-zone')?.value||'DT',grade:$('command-product-grade')?.value||'T800H'});
 let schedule=selectedSchedule();
 const renderProduct=()=>{
  if(!productTab)return;
  const status=$('command-product-status');
  try{
   const ok=scene?.showProduct?.({component:$('command-product-component').value,mode:$('command-product-mode').value,section:Number($('command-product-section').value),ply:scheduleLoaded?Number($('command-product-ply').value):null});
   status.textContent=ok?'Synthetic reference displayed in the existing factory canvas.':'3D unavailable or XR active · no additional renderer started.';
  }catch(error){status.textContent='Product view unavailable · '+String(error?.message||error).slice(0,120);}
 };
 restoreProductView=renderProduct;
 syncProductView=active=>{if(!active&&productTab&&!sceneStarting){productTab=false;setWorkspaceTab('overview');}};
 for(const id of ['command-product-component','command-product-mode','command-product-section','command-product-ply'])$(id)?.addEventListener('input',renderProduct);
 $('command-product-bom').textContent='Scenario BOM: '+PRODUCTION_BOM.components.join(', ')+' \u00b7 Temp STEP: '+TEMPORARY_STEP_REFERENCE.filename+' (replace after upgrade) \u00b7 '+GOVERNANCE_STATUS.materialGate;
 const cure=simulateCfrpCureCycle({});
 $('command-product-cure').textContent=cure?.status==='SCENARIO'?'Reference cure: '+cure.totalCycleMinutes+' min · final cure '+cure.finalDegreeOfCurePercent+'% · not certified':'Reference cure unavailable';
 const runProductClt=async()=>{
  schedule=buildActiveSchedule();
  const output=$('command-product-clt');
  if(!schedule){output.textContent='HOLD — import valid explicit material and layup, or reset to reference scenario.';return;}
  const plyInput=$('command-product-ply');
  if(plyInput){plyInput.max=String(Math.max(0,schedule.plies.length-1));if(Number(plyInput.value)>Number(plyInput.max))plyInput.value=plyInput.max;}
  scheduleLoaded=!uploadedLayupPlies;if(plyInput)plyInput.disabled=!!uploadedLayupPlies;renderProduct();
  output.textContent=(uploadedLayupPlies?'Imported development schedule':'Rev-1 synthetic test schedule')+' · calculating with explicit reference loads Nx=1000 N/m; all others zero.';
  let laminateEngine=null;
  try{const mod=await import('./factory-twin-clt-engine.mjs');laminateEngine={analyzeLaminate:mod.analyzeLaminate};}catch{}
  const viewer=createProductViewerState({components:[{id:'frame'},{id:'fork'}],schedule,laminateEngine,evidenceState:'SYNTHETIC'});
  const result=viewer.computeLaminate(schedule,{Nx:1000,Ny:0,Nxy:0,Mx:0,My:0,Mxy:0});
  output.textContent=result.status==='OK'&&result.abd?'ANALYTICAL_CLT · '+schedule.revision+' · '+(uploadedLayupPlies?'Imported material/stack; no geometric overlay':'Synthetic test material/stack')+' · screening only\nA (N/m):\n'+result.abd.A.map(row=>row.map(v=>v.toExponential(3)).join(' ')).join('\n')+'\nD11 (N m): '+result.abd.D[0][0].toExponential(4):result.status+' · '+(result.detail||result.message||'No result fabricated');
 };
 $('command-product-load').addEventListener('click',runProductClt);
 for(const id of ['command-product-zone','command-product-grade'])$(id)?.addEventListener('change',()=>{schedule=selectedSchedule();if(scheduleLoaded)runProductClt();});
 let uploadedStep=null,uploadedMaterials=Object.create(null),uploadedLayupPlies=null,customRequested=false,uploadEpoch=0;
 const sha256Hex=async buf=>{const d=await crypto.subtle.digest('SHA-256',buf);return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('');};
 const parseCsvRows=txt=>{const lines=txt.trim().split(/\r?\n/).filter(Boolean);if(lines.length<2)return [];const hdr=lines[0].split(',').map(s=>s.trim());return lines.slice(1).map(l=>{const cols=l.split(',').map(s=>s.trim());const row={};hdr.forEach((h,i)=>row[h]=cols[i]);return row;});};
 const prevSelected=selectedSchedule;
 const buildActiveSchedule=()=>customRequested?(uploadedLayupPlies?{revision:'UPLOADED-DEVELOPMENT-LAYUP',zone:'USER-ENTERED',grade:'USER-ENTERED',plies:uploadedLayupPlies}:null):prevSelected();
 const invalidateCustom=()=>{customRequested=true;uploadedLayupPlies=null;scheduleLoaded=false;$('command-product-ply').disabled=true;$('command-product-clt').textContent='HOLD — explicit material and layup required; reference overlay invalidated.';renderProduct();};
 $('command-product-reset-reference')?.addEventListener('click',()=>{uploadEpoch++;customRequested=false;uploadedLayupPlies=null;uploadedMaterials=Object.create(null);scheduleLoaded=false;$('command-product-clt').textContent='Reference scenario selected; calculate explicitly.';$('command-product-upload-status').textContent='Synthetic reference selected; not DesignStudio data.';renderProduct();});
 initFactoryThread(document);
 $('command-product-upload-step')?.addEventListener('change',async e=>{
  const file=e.target.files?.[0];uploadedStep=null;if(!file)return;
  const status=$('command-product-upload-status');
  $('command-product-bom').textContent='No STEP inspection loaded';
  if(!/\.(step|stp)$/i.test(file.name)){
   status.textContent='Choose a .step or .stp export. FreeCAD .FCStd is the editable source document.';
   return;
  }
  // The companion accepts at most 15 MB of JSON, including base64 overhead.
  if(!/\.(step|stp)$/i.test(file.name)||file.size<1||file.size>MAX_STEP_BYTES){$('command-product-upload-status').textContent='HOLD \u2014 STEP/STP up to 25 MB required.';return;}
  const buf=await file.arrayBuffer(),hash=await sha256Hex(buf),txt=new TextDecoder().decode(buf);
  if(e.target.files?.[0]!==file)return;
  if(!txt.trimStart().startsWith('ISO-10303-21;')){$('command-product-upload-status').textContent='HOLD — invalid STEP header.';return;}
  const entities=[...txt.matchAll(/PRODUCT\('([^']+)'/g)].map(m=>m[1]).slice(0,25);
  let b64='';const bytes=new Uint8Array(buf);for(let i=0;i<bytes.length;i+=8192)b64+=String.fromCharCode(...bytes.subarray(i,i+8192));
  uploadedStep={filename:file.name,sizeBytes:file.size,sha256:hash,entities,contentBase64:btoa(b64)};
  $('command-product-bom').textContent='Uploaded STEP: '+file.name+' ('+entities.length+' entities \u00b7 SHA '+hash.slice(0,12)+')';
  $('command-product-upload-status').textContent='STEP ready for FreeCAD check: '+file.name+(entities.length?' \u00b7 '+entities.slice(0,5).join(', '):'');
  try{setWorkspaceTab('product');const occtRes=await scene?.showStepBuffer?.(buf,file.name);if(occtRes?.ok){$('command-product-upload-status').textContent='3D STEP rendered in-browser: '+file.name+' ('+occtRes.parts+' parts \u00b7 '+occtRes.triangles.toLocaleString()+' tris)';}}catch(err){$('command-product-upload-status').textContent='STEP parsed (FreeCAD ready); in-browser 3D skipped: '+String(err?.message||err);}
 });
 $('command-product-upload-datasheet')?.addEventListener('change',async e=>{
  const file=e.target.files?.[0],epoch=++uploadEpoch;invalidateCustom();uploadedMaterials=Object.create(null);if(!file)return;
  try{
   if(file.size>2_000_000)throw Error('Material file too large');
   const buf=await file.arrayBuffer(),hash=await sha256Hex(buf);if(epoch!==uploadEpoch)return;
   if(/\.pdf$/i.test(file.name)){ $('command-product-upload-status').textContent='PDF reference SHA '+hash.slice(0,12)+' · no elastic constants admitted.';return;}
   const txt=new TextDecoder().decode(buf),raw=/\.json$/i.test(file.name)?JSON.parse(txt):parseCsvRows(txt);
   const list=Array.isArray(raw)?raw:[raw];if(!list.length||list.length>100)throw Error('Explicit material cards required');
   const admitted=Object.create(null);for(const row of list){const id=row?.materialId;if(typeof id!=='string'||!id.trim()||Object.hasOwn(admitted,id))throw Error('Unique materialId required');admitted[id]=parseMaterial(row);}
   uploadedMaterials=admitted;
   $('command-product-upload-status').textContent=Object.keys(admitted).length+' development material card(s) · SHA '+hash.slice(0,12)+' · upload matching explicit layup next. No qualification claim.';
  }catch(err){if(epoch===uploadEpoch)$('command-product-upload-status').textContent='HOLD — '+err.message;}
 });
 $('command-product-upload-layup')?.addEventListener('change',async e=>{
  const file=e.target.files?.[0],epoch=++uploadEpoch;invalidateCustom();if(!file)return;
  try{
   if(file.size>2_000_000)throw Error('Layup file too large');const txt=await file.text();if(epoch!==uploadEpoch)return;
   const raw=/\.json$/i.test(file.name)?JSON.parse(txt):parseCsvRows(txt),list=Array.isArray(raw)?raw:raw.plies;
   if(!Array.isArray(list)||!list.length||list.some((r,i)=>Number(r.layupOrder)!==i+1||!['OML','MID','IML'].includes(r.surface))||list[0].surface!=='OML'||list.at(-1).surface!=='IML'||list.some((r,i)=>i&&['OML','MID','IML'].indexOf(r.surface)<['OML','MID','IML'].indexOf(list[i-1].surface)))throw Error('Explicit sequential layupOrder and OML-to-IML surfaces required');
   uploadedLayupPlies=parseLayup(list,uploadedMaterials);
   $('command-product-upload-status').textContent='Development layup loaded · '+uploadedLayupPlies.length+' physical plies. Calculate explicitly; no release.';
  }catch(err){if(epoch===uploadEpoch)$('command-product-upload-status').textContent='HOLD — '+err.message;}
 });
 if($('command-product-freecad-btn')&&!$('command-product-fea-btn')){
  const feaBtn=document.createElement('button');feaBtn.type='button';feaBtn.id='command-product-fea-btn';feaBtn.textContent='Run Zone FEA';
  $('command-product-freecad-btn').after(feaBtn);
  feaBtn.addEventListener('click',async()=>{
   const st=$('command-product-stress')||$('command-product-upload-status');
   const zoneId=$('command-product-zone')?.value||'DT';
   const grade=$('command-product-grade')?.value||'T700S';
   if(st)st.textContent='Running CalculiX zone FEA for '+zoneId+' ('+grade+')...';
   try{
    const tok=localStorage.getItem('vaos_companion_token')||'';
    const r=await fetch('http://127.0.0.1:47831/api/fea/solve-zone',{method:'POST',headers:{'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:JSON.stringify({zone:zoneId,grade}),signal:AbortSignal.timeout(45000)});
    const data=await r.json();
    if(!r.ok||data.ok!==true)throw new Error(data.error||'CalculiX solve failed');
    if(st)st.textContent=zoneResult(data,zoneId,grade);
   }catch(err){
    if(st)st.textContent='HOLD \u2014 no verified solver evidence ('+String(err?.message||err)+')';
   }
  });
 }
 $('command-product-freecad-btn')?.addEventListener('click',async()=>{
  if(!uploadedStep){$('command-product-upload-status').textContent='Upload a .step/.stp file first.';return;}
  if(uploadedStep.sizeBytes>11_000_000){$('command-product-upload-status').textContent='Rendered in-browser; exceeds 11 MB local FreeCAD companion limit.';return;}
  const inspected=uploadedStep;
  const st=$('command-product-upload-status');st.textContent='Running local FreeCAD check on '+uploadedStep.filename+'...';
  try{
   const tok=localStorage.getItem('vaos_companion_token')||'';
   const r=await fetch('http://127.0.0.1:47831/api/freecad/inspect-step',{method:'POST',headers:{'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:JSON.stringify({filename:uploadedStep.filename,contentBase64:uploadedStep.contentBase64,role:'frame'}),signal:AbortSignal.timeout(75000)});
   const data=await r.json();
   if(!r.ok||data.ok!==true||uploadedStep!==inspected||data.sha256!==inspected.sha256)throw new Error(data.error||'Inspection identity or response invalid');
   const screening=evaluateFreecadInspection(data);st.textContent=screening.status+' · '+data.solids+' solids · '+data.faces+' faces · '+data.volume_mm3+' mm³ · no release.';
  }catch(err){st.textContent='FreeCAD companion unavailable ('+String(err?.message||err)+') \u00b7 start VAOS Companion on 127.0.0.1:47831 with FreeCAD installed.';}
 });
 $('command-product-open').addEventListener('click',()=>{setWorkspaceTab(productTab?'overview':'product');$('command-stage').scrollIntoView({block:'start'});});
 $('command-product-return').addEventListener('click',()=>{setWorkspaceTab('overview');$('command-stage').scrollIntoView({block:'start'});});
 function setWorkspaceTab(tab){
  if(tab!=='all'&&!Object.hasOwn(workspaceMap,tab))return;
  if(tab==='product'){closeWalkthrough();productTab=true;}else if(productTab){productTab=false;scene?.reset();}
  for(const btn of $('command-workspace-tabs')?.querySelectorAll('button[data-tab]')??[]){
   btn.setAttribute('aria-pressed',String(btn.dataset.tab===tab));
  }
  for(const [key,selectors] of Object.entries(workspaceMap)){
   const show=tab==='all'||tab===key;
   for(const selector of selectors){
    const node=document.querySelector(selector);
    if(node)node.hidden=!show;
   }
  }
  if(productTab)renderProduct();
 }
 $('command-workspace-tabs')?.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-tab]');
  if(btn)setWorkspaceTab(btn.dataset.tab);
 });
 // Preserve all existing specialist deep links, including JARVIS evidence links.
 function revealWorkspaceTarget(hash){
  if(typeof hash!=='string'||!hash.startsWith('#')||hash.length>160)return null;
  let id;try{id=decodeURIComponent(hash.slice(1));}catch{return null;}
  const target=document.getElementById(id);
  if(!target)return null;
  for(const [tab,selectors] of Object.entries(workspaceMap)){
   if(selectors.some(selector=>target.closest(selector))){setWorkspaceTab(tab);for(let node=target;node;node=node.parentElement){if(node.tagName==='DETAILS')node.open=true;}return target;}
  }
  if(target.closest('#command-stage,.command-center')){setWorkspaceTab('overview');for(let node=target;node;node=node.parentElement){if(node.tagName==='DETAILS')node.open=true;}return target;}
  return null;
 }
 setWorkspaceTab('overview');
 function restoreWorkcell(hash){
  const view=factoryViewFromHash(hash);
  if(!view)return false;
  setWorkspaceTab('overview');
  selectFacility(view.selection);
  $('command-stage')?.scrollIntoView({block:'start'});
  return true;
 }
 const initialTarget=restoreWorkcell(location.hash)?null:revealWorkspaceTarget(location.hash);
 if(initialTarget)requestAnimationFrame(()=>initialTarget.scrollIntoView({block:'start'}));
 addEventListener('hashchange',()=>{
  const target=restoreWorkcell(location.hash)?null:revealWorkspaceTarget(location.hash);
  if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
 });
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href^="#"]');
  if(link)revealWorkspaceTarget(link.getAttribute('href'));
 });
 const onHashChange=()=>{if(restoreWorkcell(location.hash))return;const target=revealWorkspaceTarget(location.hash);if(target)target.scrollIntoView({block:'start'});};
 window.addEventListener('hashchange',onHashChange);
 // Capture before the existing BI scroll handler; no duplicate source request.
 $('command-bi-jump')?.addEventListener('click',()=>setWorkspaceTab('bi'),true);
 // Factory-local palette (Ctrl+Shift+K / Cmd+Shift+K); global search retains Ctrl+K.
 const palette=$('command-palette'),paletteInput=$('command-palette-input'),paletteList=$('command-palette-list');
 const paletteItems=[
  ...COMMAND_FACILITIES.map(f=>({label:f.name,meta:'Workcell · '+f.wing,keywords:f.id+' '+f.label+' '+f.wing,run:()=>focusWorkcell(f.id)})),
  ...['DEMO-F001','DEMO-F002','DEMO-F003','DEMO-F004'].map(code=>({label:code,meta:'Frame serial · Operations Lab',keywords:code+' frame genealogy qa',run:()=>{setWorkspaceTab('operations');const sel=$('ops-frame');if(sel){sel.value=code;sel.dispatchEvent(new Event('change'))}$('command-operations-lab')?.scrollIntoView()}})),
  ...[['flow','Flow mode'],['bottleneck','Bottleneck heat mode'],['quality','Quality / NCR mode'],['ehs','Clean & EHS mode']].map(([mode,label])=>({label,meta:'3D visualization mode',keywords:'3d mode '+mode+' '+label,run:()=>{if($('command-3d-mode'))$('command-3d-mode').value=mode;applyOverlay(mode);$('command-stage').scrollIntoView()}})),
  ...[['all','Show all workspaces'],['overview','Overview & Floor Plan'],['operations','Operations Lab (MES/QA)'],['workbench','Factory Workbench'],['product','Product & composites'],['bi','Operational Business BI']].map(([tab,label])=>({label,meta:'Workspace tab',keywords:'tab workspace '+tab+' '+label,run:()=>setWorkspaceTab(tab)}))
 ];
 function renderPalette(query=''){
  if(!paletteList)return;
  const q=query.trim().toLowerCase();
  const hits=q?paletteItems.filter(it=>(it.label+' '+it.meta+' '+it.keywords).toLowerCase().includes(q)):paletteItems.slice(0,12);
  paletteList.replaceChildren(...hits.slice(0,12).map(item=>{
   const li=document.createElement('li');
   const btn=el('button',null);btn.type='button';
   btn.append(el('span',null,item.label),el('small',null,item.meta));
   btn.onclick=()=>{palette?.close?.();item.run()};
   li.append(btn);return li;
  }));
 }
 const openPalette=()=>{if(!palette)return;renderPalette('');palette.showModal?.();paletteInput?.focus()};
 $('command-palette-btn')?.addEventListener('click',openPalette);
 $('command-palette-close')?.addEventListener('click',()=>palette?.close?.());
 paletteInput?.addEventListener('input',e=>renderPalette(e.target.value));
 palette?.addEventListener('click',e=>{if(e.target===palette)palette.close()});
 const clock=setInterval(setTime,1000);
 let refreshClock=null;
 $('command-pause').addEventListener('click',togglePause);
 $('command-immersive').addEventListener('click',toggleImmersive);
 $('command-exit-immersive').addEventListener('click',toggleImmersive);
 $('command-retry-render').addEventListener('click',()=>{void restartScene()});
 $('command-walk-toggle').addEventListener('click',()=>{
  if(walkthroughIndex>=0){selectFacility(selected);return}
  renderWalkStop(0);
 });
 $('command-walk-prev').addEventListener('click',()=>renderWalkStop(walkthroughIndex-1));
 $('command-walk-next').addEventListener('click',()=>renderWalkStop(walkthroughIndex+1));
 $('command-walk-inspect').addEventListener('click',()=>{
  if (walkthroughIndex>=0) {
   const id=COMMAND_MATERIAL_FLOW[walkthroughIndex];
   showEquipment(id);
   inspectEquipment(id);
  }
 });
 $('command-walk-close').addEventListener('click',()=>{selectFacility(selected);$('command-walk-toggle').focus()});
 $('command-camera-reset').addEventListener('click',()=>{closeWalkthrough();scene?.reset();selected='overview';showFacility(null);
  if(factoryMemory.recall()?.tab==='factory')factoryMemory.clear();
  for(const b of deptButtons.values())b.setAttribute('aria-pressed','false')});
 $('command-3d-mode')?.addEventListener('change',e=>applyOverlay(e.target.value));
 $('command-3d-light')?.addEventListener('change',e=>scene?.setLightingMode?.(e.target.value));
 $('command-quality').addEventListener('change',e=>scene?.setQuality(e.target.value));
 $('command-source-refresh').addEventListener('click',refreshSource);
 const renderNextTwinPanel=(layer='SIMULATED')=>{
  const statusNode=$('command-next-status'),summaryNode=$('command-next-summary');
  if(!statusNode||!summaryNode)return;
  const passport=buildTraceabilityPassportView({lotId:'LOT-T700S-01',serialId:'FRAME-V1-004',bomRevision:'VEDM-REV-C',ncrIds:[],capaIds:[],dataLayer:layer,signedGatewayVerified:false});
  const cmp=compareFactoryScenarios({throughputPerShift:412,wipUnits:128,utilizationPct:82,curingWaitMinutes:18,unitCostInr:42000},{throughputPerShift:465,wipUnits:104,utilizationPct:89,curingWaitMinutes:9,unitCostInr:39800});
  statusNode.textContent=`Layer: ${passport.dataLayer} · Status: ${passport.status} · Physical actuation: disabled`;
  summaryNode.replaceChildren();
  const v8Saved=(()=>{try{return JSON.parse(localStorage.getItem('vaos_v8_params')||'{}');}catch{return {};}})();
  const urlParams=new URLSearchParams(window.location?.search||'');
  if(urlParams.get('embed')==='v8'&&!document.getElementById('vaos-v8-embed-style')){
   const st=document.createElement('style');st.id='vaos-v8-embed-style';
   st.textContent='body>.command-topbar,body>header,.command-topbar{display:none!important}';
   document.head.appendChild(st);
  }
  const initZone=urlParams.get('zone')||v8Saved.zone;
  const initGrade=urlParams.get('grade')||v8Saved.grade;
  if(initZone&&$('command-product-zone'))$('command-product-zone').value=initZone;
  if(initGrade&&$('command-product-grade'))$('command-product-grade').value=initGrade;
  const mcKnobState=window.__vaosMcKnobs||(window.__vaosMcKnobs={...originalTaskBaseline(),...(v8Saved.knobs||{})});
  const mcBase=evaluateCapacityBalance(mcKnobState,{n:100});
  const mcSweep=sweepCapacityBalance(mcKnobState,[{shiftHours:10,kitsPerShift:18},{shiftHours:12,kitsPerShift:20,utilizationPercent:85},{shifts:26,shiftHours:10,kitsPerShift:20,utilizationPercent:85}],{n:100});
  const stageZoneMap={cutting:'prepreg-laser',layup:'layup-cleanroom',curing:'curing',dressing:'cnc-trim',paint:'paint-booth',assembly:'final-assembly',finalQA:'frame-qa'};
  const wipMap={};for(const st of mcBase.stages||[])if(stageZoneMap[st.id])wipMap[stageZoneMap[st.id]]=st.meanUtilizationPercent;
  scene?.setWipLevels?.(wipMap);
  const bestP50=mcSweep.best?.percentiles?.p50??'--';
  const bestProb=Math.round((mcSweep.best?.pAtLeastTarget??0)*100);
  const baseProb=Math.round((mcBase.pAtLeastTarget??0)*100);
  if(!summaryNode.parentElement.querySelector('#command-mc-whatif')){
   const bar=el('div','command-bi-toolbar');bar.id='command-mc-whatif';
   for(const [id,lbl,min,max,val] of [['shifts','Shifts/mo',18,28,mcKnobState.shifts],['shiftHours','Shift hrs',6,12,mcKnobState.shiftHours],['kitsPerShift','Kits/shift',10,25,mcKnobState.kitsPerShift],['utilizationPercent','Util %',60,95,mcKnobState.utilizationPercent]]){
    const wrap=el('label',null,lbl+' ');const inp=document.createElement('input');inp.type='number';inp.min=String(min);inp.max=String(max);inp.value=String(val);inp.style.width='4.2rem';
    inp.addEventListener('change',()=>{mcKnobState[id]=Math.max(min,Math.min(max,Number(inp.value)||val));renderNextTwinPanel(layer);});
    wrap.append(inp);bar.append(wrap);
   }
   summaryNode.after(bar);
  }
  for(const [k,v] of [
   ['Scenario B vs A throughput',`+${cmp.throughputDelta} units/shift`],
   ['MC What-If (P10/P50/P90)',`${mcBase.percentiles?.p10}/${mcBase.percentiles?.p50}/${mcBase.percentiles?.p90}/mo (${baseProb}% >= 300)`],
   ['Best Sweep (N=100)',`${bestP50}/mo (${bestProb}% >= 300)`],
   ['Primary Bottleneck',`${mcBase.bottleneckStageName||'--'}`],
   ['Curing wait delta',`${cmp.curingWaitMinutesDelta} min`],
   ['Lot / Serial',`${passport.lotId} / ${passport.serialId}`],
   ['Live OT verified',passport.liveVerified?'YES':'HOLD (no gateway)']
  ]){
   const box=el('article','command-kpi');
   box.append(el('div','kpi-title',k),el('div','kpi-number',v));
   summaryNode.append(box);
  }
 };
 $('command-next-layer')?.addEventListener('change',e=>renderNextTwinPanel(e.target.value));
 renderNextTwinPanel('SIMULATED');
 const spatialCtrl=createSpatialFloorController();
 let heatmapEnabled=true;
 const renderSpatialFloorSvg=(feedback='')=>{
  const svg=$('command-next-floor-svg');if(!svg)return;
  const snap=spatialCtrl.snapshot();const hm=spatialCtrl.heatmap();
  const cellMap=new Map(hm.cells.map(c=>[c.id,c]));
  const ns='http://www.w3.org/2000/svg';
  const rect=document.createElementNS(ns,'rect');
  rect.setAttribute('x','-24');rect.setAttribute('y','-16');rect.setAttribute('width','48');rect.setAttribute('height','32');
  rect.setAttribute('fill','#071828');rect.setAttribute('stroke','#265a7d');rect.setAttribute('stroke-width','0.35');
  const kids=[rect];
  const sel=$('command-next-station')?.value;
  for(const st of snap.stations){
   const g=document.createElementNS(ns,'g');
   const box=document.createElementNS(ns,'rect');
   const cell=cellMap.get(st.id);
   box.setAttribute('x',String(st.x-st.width/2));box.setAttribute('y',String(st.z-st.depth/2));
   box.setAttribute('width',String(st.width));box.setAttribute('height',String(st.depth));
   box.setAttribute('rx','0.5');
   box.setAttribute('fill',heatmapEnabled&&cell?cell.color:'#165680');
   box.setAttribute('fill-opacity',heatmapEnabled?'0.38':'0.55');
   box.setAttribute('stroke',st.id===sel?'#80e7f5':(heatmapEnabled&&cell?cell.color:'#48b8dc'));
   box.setAttribute('stroke-width',st.id===sel?'0.5':'0.25');
   const lbl=document.createElementNS(ns,'text');
   lbl.setAttribute('x',String(st.x));lbl.setAttribute('y',String(st.z+0.5));
   lbl.setAttribute('text-anchor','middle');lbl.setAttribute('font-size','1.65');lbl.setAttribute('fill','#edf7ff');
   lbl.textContent=`${st.id.split('-')[0]} (${cell?.utilizationPct??70}%)`;
   g.append(box,lbl);kids.push(g);
  }
  svg.replaceChildren(...kids);
  if(feedback&&$('command-next-status'))$('command-next-status').textContent=feedback;
 };
 const moveSel=(dx,dz)=>{
  const id=$('command-next-station')?.value;if(!id)return;
  const r=spatialCtrl.nudge(id,dx,dz);
  const msg=r.status==='MOVED'?`Moved ${id} (rev ${r.snapshot.revision}) · Simulation only`:`Blocked ${id}: ${r.reason} · Previous safe floor layout retained`;
  renderSpatialFloorSvg(msg);
  window?.vaosNotify?.(msg,{level:r.status==='MOVED'?'info':'hold'});
 };
 $('command-next-x-minus')?.addEventListener('click',()=>moveSel(-2,0));
 $('command-next-x-plus')?.addEventListener('click',()=>moveSel(2,0));
 $('command-next-z-minus')?.addEventListener('click',()=>moveSel(0,-2));
 $('command-next-z-plus')?.addEventListener('click',()=>moveSel(0,2));
 $('command-next-station')?.addEventListener('change',()=>renderSpatialFloorSvg());
 $('command-next-undo')?.addEventListener('click',()=>{spatialCtrl.undo();renderSpatialFloorSvg('Undid floor layout step · Simulation only');});
 $('command-next-redo')?.addEventListener('click',()=>{spatialCtrl.redo();renderSpatialFloorSvg('Redid floor layout step · Simulation only');});
 $('command-next-heatmap-toggle')?.addEventListener('click',e=>{heatmapEnabled=!heatmapEnabled;e.currentTarget.setAttribute('aria-pressed',String(heatmapEnabled));renderSpatialFloorSvg();});
 $('command-next-export')?.addEventListener('click',()=>{const bytes=spatialCtrl.exportJson().length;window?.vaosNotify?.(`Exported layout JSON snapshot (${bytes} chars, non-authorizing).`,{level:'success'});});
 renderSpatialFloorSvg();
 const inspectorPanel=$('command-next-panel'),inspectorToggle=$('command-inspector-toggle'),inspectorClose=$('command-next-close');
 const setInspectorOpen=open=>{
  if(!inspectorPanel)return;
  inspectorPanel.classList.toggle('is-drawer-open',open);
  inspectorToggle?.setAttribute('aria-expanded',String(open));
  if(open)inspectorPanel.scrollTop=0;
 };
 inspectorToggle?.addEventListener('click',()=>setInspectorOpen(!inspectorPanel?.classList.contains('is-drawer-open')));
 inspectorClose?.addEventListener('click',()=>{setInspectorOpen(false);inspectorToggle?.focus()});
 const onKey=e=>{
  if(!e.defaultPrevented&&!e.repeat&&!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'&&!e.target?.closest?.('input,textarea,select,[contenteditable="true"]')){e.preventDefault();openPalette();return}
  if(e.key==='Escape'&&inspectorPanel?.classList.contains('is-drawer-open')){setInspectorOpen(false);inspectorToggle?.focus();return}
  if(e.key==='Escape'&&document.body.classList.contains('command-immersive'))toggleImmersive();
 };
 document.addEventListener('keydown',onKey);
 await restartScene();
 await refreshSource();
 refreshClock=setInterval(()=>{if(!document.hidden)void refreshSource()},120000);
 window.addEventListener('pagehide',()=>{
  disposed=true;stopFactoryJarvis();stopOperations();stopIntegratedOps?.();stopReferenceSimulation();stopRobotSimulation();clearInterval(clock);if(refreshClock)clearInterval(refreshClock);
  document.removeEventListener('keydown',onKey);window.removeEventListener('hashchange',onHashChange);scene?.dispose();businessBI?.dispose();
 },{once:true});
}
init().catch(error=>{
 const node=$('command-auth');node.hidden=false;
 $('command-auth-status').textContent='Factory command could not initialize: '+String(error?.message||error).slice(0,140)+'. ';
 const a=el('a',null,'Open advanced Factory Twin');a.href='/factory-twin.html';node.append(a);
});
