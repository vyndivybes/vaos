import {setupEnhancedReplay} from './factory-twin-enhanced-replay.mjs';
import {FACTORY_ZONES,describeZone} from './factory-twin-model.mjs';
import {buildFactoryHud,animatedFlowPosition} from './factory-twin-hud-model.mjs';
import {buildIndustrialFactory} from './factory-twin-industrial-scene.mjs';
import {buildSceneDetails} from './factory-twin-scene-details.mjs';
import {assessFactoryFirstFrame,describeFactoryFirstFrame} from './factory-twin-frame-health.mjs';
import {makeFactoryAtmosphere} from './factory-twin-atmosphere.mjs';
import {setupTruthTrustTime} from './factory-twin-truth-time.mjs';
import {setupFactoryOperationsV2} from './factory-twin-operations-v2.mjs';
import {setupFutureFactorySystems} from './factory-twin-future-ui.mjs';
import {STARTER_EQUIPMENT_LAYOUT} from './factory-twin-layout-v2.mjs';
import {CAMERA_PRESETS,RENDER_QUALITY,stepFactoryCamera,clampFactoryCamera,resolveCameraTarget,factoryPixelRatio} from './factory-twin-cinematic.mjs';
import {starterLayout,validateFactoryLayout,calculateFactoryScenario,factoryReview,FACTORY_PROCESS,zoneAgents} from './factory-twin-planning.mjs';
import {readFactorySourceHealth} from './factory-twin-source.mjs';
import {setupFactoryCommandV4} from './factory-twin-command-v4.mjs';
import {FACTORY_STANDARDS,assessFactoryReadiness} from './factory-twin-standards.mjs';
import {ACTIVE_FACTORY_BASELINE} from './factory-twin-baseline.mjs';
import {simulateMultiStageFactory,DEFAULT_PROCESS_STAGES} from './factory-twin-flow.mjs';
import {PROPOSED_EQUIPMENT,makeSyntheticTelemetry,assessMaintenance,
 reviewVisualInspection,evaluateRobotCommissioning,evaluateArCommissioning,simulateWorkcell} from './factory-twin-commissioning.mjs';
const $=id=>document.getElementById(id);
const reportGraphicsStatus=message=>{
 for(const id of ['ft-graphics-status','ft-viewport-diagnostic']){const node=$(id);if(node)node.textContent=message}
};
let activeId='production',teardown=()=>{},focus3d=()=>{},relocate3d=()=>{};
let layout=starterLayout();
let editableStages=DEFAULT_PROCESS_STAGES.map(s=>({...s}));
let virtualFlowRunning=true;
let simulatedClockStart=0;
let simulatedElapsed=0;
let requestFactoryDraw=()=>{};
let replayEquipmentState = new Map();
let drawReplayEquipment = () => {};
const replayMarkerIds = new Map([
 ['PLY_CUTTING-1', 'CUT-01'], ['FRAME_LAYUP-1', 'LAY-01'],
 ['FRAME_MOULDING-1', 'CURE-01'], ['MACHINING-1', 'TRIM-01'],
 ['INSPECTION-1', 'QC-01'], ['PAINTING-1', 'PAINT-01'], ['ASSEMBLY-1', 'ASSY-01']
]);
const replayMarkerColors = new Map([
 ['Running', 0x45dfbb], ['Paused', 0xf7ad56], ['Failed', 0xff627d], ['Maintenance', 0xf7ad56]
]);
let factoryOperationsV2=null;
let relocateFactoryEquipment=()=>{};
let teardownTruthTime=()=>{},teardownImmersive=()=>{};
function choose(id){
 const state=describeZone(id);
 if(!state)return;
 activeId=id;
 $('ft-zone-title').textContent=state.name;
 $('ft-zone-system').textContent=state.system;
 $('ft-zone-status').textContent=state.status;
 $('ft-zone-detail').textContent=state.explanation;
 $('ft-zone-source').textContent='Source: '+state.source;
 const focusLabel=$('ft-scene-focus-label');
 if(focusLabel)focusLabel.textContent='FOCUS / '+state.name+' · hypothetical layout';
 for(const button of $('ft-zone-buttons').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.zone===id));
 focus3d(id);
 updatePlannerSelection();renderReview();
}
function setupDirectory(){
 for(const zone of FACTORY_ZONES){
  const button=document.createElement('button');button.type='button';button.dataset.zone=zone.id;
  button.textContent=zone.name;button.addEventListener('click',()=>choose(zone.id));
  $('ft-zone-buttons').append(button);
 }
}
function setupImmersiveView(){
 const button=$('ft-immersive');if(!button)return ()=>{};
 const open=value=>{
  document.body.classList.toggle('ft-immersive-mode',value);
  button.setAttribute('aria-pressed',String(value));
  button.textContent=value?'Exit immersive':'Enter immersive';
  // ResizeObserver and viewport listeners both recalibrate canvas aspect ratio.
  window.dispatchEvent(new Event('resize'));
  requestFactoryDraw();
 };
 const onClick=()=>open(!document.body.classList.contains('ft-immersive-mode'));
 const onKey=e=>{if(e.key==='Escape'&&document.body.classList.contains('ft-immersive-mode')){
  open(false);button.focus();
 }};
 button.addEventListener('click',onClick);
 document.addEventListener('keydown',onKey);
 return ()=>{document.body.classList.remove('ft-immersive-mode');
  button.removeEventListener('click',onClick);document.removeEventListener('keydown',onKey)};
}
async function mountFactory3D(){
 const THREE=await import('./vendor/three.module.min.js');
 const host=$('ft-canvas');
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 const quality=$('ft-render-quality');
 const lightingButton=$('ft-scene-lighting'),lightingStatus=$('ft-light-status');
 const prefersReducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
 let renderProfile=window.matchMedia?.('(max-width: 700px)').matches?'eco':'balanced';
 if(quality)quality.value=renderProfile;
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.2;
 renderer.domElement.setAttribute('aria-hidden','true');
 renderer.domElement.tabIndex=-1;host.append(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a1830);
 const sceneZones=FACTORY_ZONES.map(zone=>({...zone,group:new THREE.Group()}));
 const camera=new THREE.PerspectiveCamera(42,1,.1,100);
 let cameraState={...CAMERA_PRESETS.overview},cameraTarget={...CAMERA_PRESETS.overview};
 let drag=null,disposed=false,frame=0,lastFrameTime=0,animationFrameSeen=false,contextLost=false;
 let resolveFirstFrame,rejectFirstFrame,firstFrameTimeout=null,firstFrameSettled=false;
 let firstFrameStartedAt=performance.now();
 const firstFrame=new Promise((resolve,reject)=>{resolveFirstFrame=resolve;rejectFirstFrame=reject});
 const markFrameFailed=error=>{
  console.error('Factory Twin frame failed',error);
  $('ft-print-plan')?.classList.add('ft-screen-fallback');
  reportGraphicsStatus('3D failed: '+String(error?.message||error).slice(0,140)+
   '. Factory floor diagram shown instead; open browser Console for error details.');
  if(!firstFrameSettled){firstFrameSettled=true;rejectFirstFrame(error)}
  if(frame){cancelAnimationFrame(frame);frame=0}
 };

 const geometries=[],materials=[],selectable=[];
 const add=(geometry,material,x,y,z,group=scene)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);
  geometries.push(geometry);materials.push(material);return mesh;
 };
 const hemi=new THREE.HemisphereLight(0xc5efff,0x132235,1.8);scene.add(hemi);
 const light=new THREE.DirectionalLight(0xffffff,2.3);light.position.set(-5,18,10);scene.add(light);
 add(new THREE.BoxGeometry(25,.18,14),new THREE.MeshStandardMaterial({color:0x182c41,roughness:1}),0,-.23,0);
 const grid=new THREE.GridHelper(24,24,0x2a647b,0x214054);scene.add(grid);
 geometries.push(grid.geometry);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])materials.push(m);
 for(const zone of sceneZones){
  const group=zone.group;scene.add(group);
  const body=add(new THREE.BoxGeometry(zone.w,.48,zone.d),
   new THREE.MeshStandardMaterial({color:zone.color,transparent:true,opacity:.8,roughness:.48,metalness:.13}),
   zone.x,.25,zone.z,group);
  const line=add(new THREE.BoxGeometry(zone.w+.12,.035,zone.d+.12),
   new THREE.MeshBasicMaterial({color:0xd8f7ff}),zone.x,.02,zone.z,group);
  line.material.transparent=true;line.material.opacity=.28;
  body.userData.zoneId=zone.id;selectable.push(body);
  if(zone.id==='store01'||zone.id==='finished'){
   for(let i=0;i<3;i++)add(new THREE.BoxGeometry(.42,.85,zone.d*.64),
    new THREE.MeshStandardMaterial({color:0x536d84,roughness:.7}),zone.x-zone.w*.28+i*zone.w*.28,.8,zone.z,group);
  }
  if(zone.id==='production'){
   for(let i=0;i<4;i++)add(new THREE.BoxGeometry(1,.4,.8),
    new THREE.MeshStandardMaterial({color:0xc5dce9,metalness:.3,roughness:.48}),
    zone.x-3+i*2, .72,zone.z,group);
  }
 }
 // Symbolic asset markers: conceptual objects, never a surveyed or certified 3D machine model.
 const perZone=new Map(),equipmentMarkers=new Map();
 for(const device of PROPOSED_EQUIPMENT){
  const zone=sceneZones.find(z=>z.id===device.zoneId);
  if(!zone)continue;
  const index=perZone.get(zone.id)||0;perZone.set(zone.id,index+1);
  const columns=Math.max(2,Math.ceil(Math.sqrt(PROPOSED_EQUIPMENT.filter(d=>d.zoneId===zone.id).length)));
  const saved=STARTER_EQUIPMENT_LAYOUT.find(x=>x.id===device.id);
  const x=saved?.x??zone.x-zone.w*.34+(index%columns)*zone.w*.42;
  const z=saved?.z??zone.z-zone.d*.23+Math.floor(index/columns)*zone.d*.37;
  const marker=add(new THREE.CylinderGeometry(.16,.22,.7,8),
   new THREE.MeshStandardMaterial({color:0xffe9a5,metalness:.5,roughness:.35}),
   x,.97,z,zone.group);
  marker.userData.zoneId=zone.id;marker.userData.deviceId=device.id;
  equipmentMarkers.set(device.id,marker);
  selectable.push(marker);
 }
 const industrial=buildIndustrialFactory({THREE,add,scene,zones:sceneZones});
 buildSceneDetails({THREE,add,scene,zones:sceneZones});
 const atmosphere=makeFactoryAtmosphere({THREE,scene,add,hemi,key:light});
 const focusRing=add(new THREE.TorusGeometry(.85,.038,8,56),
  new THREE.MeshBasicMaterial({color:0x95ffeb,transparent:true,opacity:.83}),
  0,.67,0);
 focusRing.rotation.x=-Math.PI/2;
 const marker=add(new THREE.SphereGeometry(.16,12,8),
  new THREE.MeshBasicMaterial({color:0x8afde1}),industrial.route[0][0],.3,industrial.route[0][1]);
 const animationAllowed=!prefersReducedMotion;
 simulatedClockStart=performance.now();
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 function render(){
  frame=0;if(disposed||document.hidden||contextLost)return;
  try{
  const now=performance.now(),dt=lastFrameTime?Math.min(.05,(now-lastFrameTime)/1000):.016;
  lastFrameTime=now;
  cameraState=stepFactoryCamera(cameraState,cameraTarget,dt,prefersReducedMotion);
  const {azimuth,elevation,distance,targetX,targetZ}=cameraState;
  camera.position.set(targetX+distance*Math.sin(azimuth)*Math.cos(elevation),
   distance*Math.sin(elevation),targetZ+distance*Math.cos(azimuth)*Math.cos(elevation));
  const t=simulatedElapsed+(virtualFlowRunning&&animationAllowed?performance.now()-simulatedClockStart:0);
  const pos=animatedFlowPosition(t),a=industrial.route[pos.segment],b=industrial.route[pos.segment+1];
  marker.position.set(a[0]+(b[0]-a[0])*pos.progress,.38,b[1]+(b[1]-a[1])*pos.progress);
  if($('ft-run-clock')){
   const seconds=Math.floor(t/1000);
   $('ft-run-clock').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  }
  camera.lookAt(targetX,0,targetZ);renderer.render(scene,camera);
  if(!animationFrameSeen){
   const gl=renderer.getContext();
   const verdict=assessFactoryFirstFrame({
    contextAvailable:!!gl,contextLost:contextLost||!!gl?.isContextLost?.(),
    viewportWidth:host.clientWidth,viewportHeight:host.clientHeight,
    canvasWidth:renderer.domElement.width,canvasHeight:renderer.domElement.height,
    drawCalls:renderer.info.render.calls,elapsedMs:performance.now()-firstFrameStartedAt
   });
   if(verdict.status==='WAIT'){
    reportGraphicsStatus('3D preparing · '+describeFactoryFirstFrame(verdict)+
     ' · schematic visible until the first real draw.');
    requestDraw();
    return;
   }
   if(verdict.status==='FAIL')
    throw new Error('WebGL initialization did not produce a usable first frame: '+
     describeFactoryFirstFrame(verdict));
   animationFrameSeen=true;
   if(lightingButton)lightingButton.disabled=false;
   $('ft-print-plan')?.classList.remove('ft-screen-fallback');
   reportGraphicsStatus('3D frame verified · Three.js scene rendered · simulation only');
   if(!firstFrameSettled){firstFrameSettled=true;resolveFirstFrame()}
  }
  const moving=Object.keys(cameraState).some(k=>Math.abs(cameraState[k]-cameraTarget[k])>.003);
  if(moving||(virtualFlowRunning&&animationAllowed&&RENDER_QUALITY[renderProfile].animatedIndicators))requestDraw();
  }catch(error){markFrameFailed(error)}
 }
 function requestDraw(){if(!frame&&!disposed&&!contextLost)frame=requestAnimationFrame(render)}
 requestFactoryDraw=requestDraw;
 drawReplayEquipment = () => {
  for (const [machine, device] of replayMarkerIds) {
   const equipmentMarker = equipmentMarkers.get(device);
   const state = replayEquipmentState.get(machine);
   equipmentMarker.material.color.setHex(replayMarkerColors.get(state) ?? 0xffe9a5);
   if (state) equipmentMarker.userData.scenarioState = state;
   else delete equipmentMarker.userData.scenarioState;
  }
  requestDraw();
 };
 drawReplayEquipment();
 relocateFactoryEquipment=entries=>{for(const item of entries){const marker=equipmentMarkers.get(item.id);if(marker)marker.position.set(item.x,.97,item.z)}requestDraw()};
 function resize(){
  const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
  if(disposed||contextLost)return;
  const gl=renderer.getContext(),dims=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),dims[0],dims[1]);
  if(!Number.isFinite(limit)||limit<=0)return;
  renderer.setPixelRatio(factoryPixelRatio(renderProfile,window.devicePixelRatio,width,height,limit));
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();requestDraw();
 }
 let equipmentDrag=null;
 const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 const cursorPoint=new THREE.Vector3();
 function pick(e){
  const rect=host.getBoundingClientRect();
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height*2-1));
  raycaster.setFromCamera(pointer,camera);
  return raycaster.intersectObjects(selectable)[0]?.object||null;
 }
 function down(e){
  const target=(e.altKey||e.shiftKey)?pick(e):null;
  if(target?.userData.deviceId){
   equipmentDrag={id:target.userData.deviceId};
   if($('ft-v2-equipment')){$('ft-v2-equipment').value=equipmentDrag.id;
    $('ft-v2-equipment').dispatchEvent(new Event('change'))}
   host.setPointerCapture?.(e.pointerId);return;
  }
  drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
  host.setPointerCapture?.(e.pointerId);
 }
 function move(e){
  if(equipmentDrag){
   pick(e);
   if(raycaster.ray.intersectPlane(floorPlane,cursorPoint)){
    const x=Math.round(cursorPoint.x*10)/10,z=Math.round(cursorPoint.z*10)/10;
    factoryOperationsV2?.moveAsset(equipmentDrag.id,{x,z});
   }
   return;
  }
  if(!drag)return;
  cameraTarget=clampFactoryCamera({...cameraTarget,
   azimuth:cameraTarget.azimuth-(e.clientX-drag.x)*.008,
   elevation:cameraTarget.elevation+(e.clientY-drag.y)*.007});
  drag.x=e.clientX;drag.y=e.clientY;requestDraw();
 }
 function up(e){
  if(equipmentDrag){equipmentDrag=null;return}
  if(!drag)return;const wasClick=Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5;drag=null;
  if(!wasClick)return;
  const rect=host.getBoundingClientRect();
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height*2-1));
  raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(selectable)[0];
  if(hit?.object.userData.zoneId){
   choose(hit.object.userData.zoneId);
   if(hit.object.userData.deviceId&&$('ft-device')){
    $('ft-device').value=hit.object.userData.deviceId;
    $('ft-device').dispatchEvent(new Event('change'));
   }
  }
 }
 function wheel(e){e.preventDefault();cameraTarget=clampFactoryCamera({...cameraTarget,
  distance:cameraTarget.distance+Math.sign(e.deltaY)*1.1});requestDraw()}
 function setCameraPreset(name){
  const preset=CAMERA_PRESETS[name];if(!preset)return;
  cameraTarget={...preset};
  for(const key of Object.keys(CAMERA_PRESETS)){
   const button=$('ft-camera-'+key);if(button)button.setAttribute('aria-pressed',String(key===name));
  }
  requestDraw();
 }
 function reset(){setCameraPreset('overview')}
 function toggleLighting(){
  const next=atmosphere.setLighting(atmosphere.mode==='studio'?'night':'studio');
  renderer.toneMappingExposure=next.exposure;
  if(lightingButton)lightingButton.setAttribute('aria-pressed',String(next.mode==='night'));
  if(lightingStatus)lightingStatus.textContent=next.mode==='night'?'Night simulation':'Studio lighting';
  requestDraw();
 }
 lightingButton?.addEventListener('click',toggleLighting);
 const cameraHandlers=new Map();
 for(const name of Object.keys(CAMERA_PRESETS)){
  const handler=()=>setCameraPreset(name);
  cameraHandlers.set(name,handler);
  $('ft-camera-'+name)?.addEventListener('click',handler);
 }
 function onQualityChange(){
  renderProfile=Object.hasOwn(RENDER_QUALITY,quality.value)?quality.value:'balanced';
  resize();
 }
 quality?.addEventListener('change',onQualityChange);
 function onContextLost(e){e.preventDefault();contextLost=true;if(frame)cancelAnimationFrame(frame);frame=0;
  $('ft-print-plan')?.classList.add('ft-screen-fallback');
  reportGraphicsStatus('Graphics device lost; showing factory plan while WebGL recovers.');
 }
 function onContextRestored(){contextLost=false;animationFrameSeen=false;
  firstFrameStartedAt=performance.now();
  $('ft-print-plan')?.classList.add('ft-screen-fallback');
  reportGraphicsStatus('Recovering Three.js factory scene…');resize();}
 renderer.domElement.addEventListener('webglcontextlost',onContextLost);
 renderer.domElement.addEventListener('webglcontextrestored',onContextRestored);
 const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
 host.addEventListener('pointerdown',down);host.addEventListener('pointermove',move);
 host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);
 host.addEventListener('wheel',wheel,{passive:false});$('ft-reset').addEventListener('click',reset);
 observer?.observe(host);window.addEventListener('resize',resize);
 focus3d=id=>{for(const body of selectable)body.scale.y=body.userData.zoneId===id?1.45:1;
  const selected=layout.find(zone=>zone.id===id);
  if(selected)focusRing.position.set(selected.x,.67,selected.z);
  const target=selected?{targetX:selected.x,targetZ:selected.z}:resolveCameraTarget(id);
  cameraTarget={...cameraTarget,...target};requestDraw()};
 relocate3d=next=>{for(const z of next){const original=sceneZones.find(item=>item.id===z.id);
  if(original?.group)original.group.position.set(z.x-original.x,0,z.z-original.z);
 }focus3d(activeId);requestDraw()};
 resize();focus3d(activeId);
 const cleanup=()=>{
  if(disposed)return;
  disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();
  window.removeEventListener('resize',resize);host.removeEventListener('pointerdown',down);
  host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',up);
  host.removeEventListener('pointercancel',up);host.removeEventListener('wheel',wheel);
  $('ft-reset').removeEventListener('click',reset);
  for(const [name,handler] of cameraHandlers)
   $('ft-camera-'+name)?.removeEventListener('click',handler);
  quality?.removeEventListener('change',onQualityChange);
  lightingButton?.removeEventListener('click',toggleLighting);
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
  requestFactoryDraw=()=>{};relocateFactoryEquipment=()=>{};
  focus3d=()=>{};relocate3d=()=>{};
  renderer.domElement.removeEventListener('webglcontextlost',onContextLost);
  renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored);
  renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();
 };
 firstFrameTimeout=setTimeout(()=>markFrameFailed(new Error('WebGL first frame timed out')),8000);
 try{await firstFrame}catch(error){cleanup();throw error}
 finally{clearTimeout(firstFrameTimeout)}
 return cleanup;
}

function updatePlannerSelection(){
 const zone=layout.find(z=>z.id===activeId);if(!zone)return;
 $('ft-x').value=String(zone.x);$('ft-z').value=String(zone.z);
 $('ft-x-value').textContent=String(zone.x);$('ft-z-value').textContent=String(zone.z);
}
function changeLayout(){
 const candidate=layout.map(z=>z.id===activeId?{...z,x:Number($('ft-x').value),z:Number($('ft-z').value)}:z);
 const checked=validateFactoryLayout(candidate);
 if(!checked.ok){
  $('ft-layout-message').textContent='Rejected: '+checked.reason+'. Preserve separation between zones.';
  updatePlannerSelection();return;
 }
 layout=checked.layout;relocate3d(layout);updatePlannerSelection();
 $('ft-layout-message').textContent='Session-only layout updated. No CAD or physical clearance validation.';
}
function downloadLayout(){
 const checked=validateFactoryLayout(layout);if(!checked.ok)return;
 const blob=new Blob([JSON.stringify({schemaVersion:'VAOS_FACTORY_LAYOUT_SCENARIO_V1',
  readOnly:true,unit:'visual-not-meters',zones:checked.layout},null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');
 a.href=url;a.download='vaos-factory-layout-scenario.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function scenarioValues(){
 const ids={stations:'ft-stations',cycleMinutes:'ft-cycle',shiftHours:'ft-shift',utilizationPercent:'ft-utilization',
 materialAvailabilityPercent:'ft-material',firstPassYieldPercent:'ft-yield',demandPerMonth:'ft-demand'};
 return Object.fromEntries(Object.entries(ids).map(([key,id])=>[key,Number($(id).value)]));
}
function renderReview(){
 if(!$('ft-review-headline'))return;
 const review=factoryReview(activeId,scenarioValues());
 const inputs=scenarioValues();
 const stages=editableStages.map(stage=>stage.id==='assembly'
  ?{...stage,parallelStations:inputs.stations,cycleMinutes:inputs.cycleMinutes}:stage);
 const flow=simulateMultiStageFactory({...inputs,stages,materialStock:materialScenarioInputs()});
 $('ft-review-headline').textContent=flow.status==='SCENARIO'
  ?'Hypothetical finished output: '+flow.completedPerShift+' bicycles/shift; '+
   flow.wipAtShiftEnd+' kits still in process.'
  :'Factory planning HOLD — correct invalid scenario inputs.';
 const findings=$('ft-review-findings');findings.replaceChildren();
 const messages=flow.status==='SCENARIO'
  ?['Nominal constraint: '+flow.constraint.description+'.',
    'Complete kits released: '+flow.releasedKits+'; modeled monthly finished: '+
      flow.projectedMonthlyFinished+'.',
    'Monthly demand shortfall: '+flow.monthlyShortage+'.',
    'Scenario only; no verified inventory, MES or machine telemetry.']
  :['No usable simulation result.'];
 for(const item of messages){const li=document.createElement('li');li.textContent=item;findings.append(li)}
 const agents=$('ft-agent-list');agents.replaceChildren();
 for(const agent of zoneAgents(activeId)){
  const li=document.createElement('li');li.textContent=agent.name+' — '+agent.scope;agents.append(li);
 }
}
function materialScenarioInputs(){
 return {frames:Number($('ft-stock-frames').value),
 wheelsets:Number($('ft-stock-wheels').value),
 drivetrainKits:Number($('ft-stock-drive').value),
 brakeSets:Number($('ft-stock-brakes').value),
 packingSets:Number($('ft-stock-packing').value)};
}
function updateFactoryHud(state){
 if(!$('ft-hud-finished'))return;
 const hud=buildFactoryHud(state,{activeZone:activeId});
 for(const [id,value] of [
  ['ft-hud-finished',hud.completed],['ft-hud-kits',hud.released],
  ['ft-hud-wip',hud.wip],['ft-hud-util',hud.utilization==null?null:hud.utilization+'%'],
  ['ft-hud-constraint',hud.bottleneck],
  ['ft-side-finished',hud.completed],['ft-side-wip',hud.wip]
 ])$(id).textContent=value==null?'HOLD':String(value);
 const alerts=$('ft-hud-alerts');alerts.replaceChildren();
 for(const alert of hud.alerts){
  const item=document.createElement('div');item.className='ft-alert ft-alert--'+alert.severity;
  const heading=document.createElement('strong');heading.textContent=alert.title;
  const description=document.createElement('span');description.textContent=alert.detail;
  item.append(heading,description);alerts.append(item);
 }
 const bars=$('ft-hud-stages');bars.replaceChildren();
 const max=Math.max(1,...hud.stages.map(x=>x.completed));
 for(const stage of hud.stages){
  const row=document.createElement('div');row.className='ft-stagebar';
  const label=document.createElement('span');label.textContent=stage.label;
  const track=document.createElement('div');track.className='ft-stagebar-track';
  const bar=document.createElement('i');bar.style.width=(stage.completed/max*100).toFixed(1)+'%';
  track.append(bar);
  const value=document.createElement('strong');value.textContent=String(stage.completed);
  row.append(label,track,value);bars.append(row);
 }
 // Stage completion is a snapshot of the deterministic model, not a time-series observation.
 const points=hud.stages.map((stage,index)=>[15+index*78,108-stage.completed/max*85]);
 $('ft-trend-path').setAttribute('d',points.length?points.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' '):'');
}
function setupFactoryHud(){
 $('ft-print').addEventListener('click',()=>window.print());
 $('ft-play').addEventListener('click',()=>{
  if(virtualFlowRunning){
   simulatedElapsed+=performance.now()-simulatedClockStart;
  }else simulatedClockStart=performance.now();
  virtualFlowRunning=!virtualFlowRunning;
  $('ft-play').textContent=virtualFlowRunning?'Pause flow':'Resume flow';
  $('ft-play').setAttribute('aria-pressed',String(virtualFlowRunning));
  requestFactoryDraw();
 });
}
function renderMultiStage(){
 const inputs=scenarioValues();
 const stages=editableStages.map(stage=>stage.id==='assembly'
  ?{...stage,parallelStations:inputs.stations,cycleMinutes:inputs.cycleMinutes}:stage);
 const state=simulateMultiStageFactory({...inputs,stages,materialStock:materialScenarioInputs()});
 const rowHost=$('ft-stage-output');rowHost.replaceChildren();
 if(state.status!=='SCENARIO'){
  $('ft-flow-health').textContent='HOLD · Invalid planning inputs. '+state.reason;
  updateFactoryHud(state);
  for(const id of ['ft-flow-completed','ft-flow-wip','ft-flow-started','ft-flow-constraint'])$(id).textContent='HOLD';
  return;
 }
 $('ft-flow-completed').textContent=String(state.completedPerShift);
 $('ft-flow-wip').textContent=String(state.wipAtShiftEnd);
 $('ft-flow-started').textContent=String(state.releasedKits);
 $('ft-flow-constraint').textContent=state.constraint.description;
 $('ft-flow-health').textContent='SCENARIO · '+state.effectiveMinutes.toFixed(1)+
  ' effective minutes per shift · '+state.projectedMonthlyFinished+' hypothetical finished/month · '+
  state.monthlyShortage+' monthly demand shortfall. No live MES or stock source.';
 for(const stage of state.stages){
  const tr=document.createElement('tr');
  const label=document.createElement('td');label.textContent=stage.name;tr.append(label);
  for(const key of ['cycleMinutes','parallelStations']){
   const td=document.createElement('td');
   if(stage.id==='assembly'){td.textContent=String(stage[key]);tr.append(td);continue}
   const input=document.createElement('input');input.type='number';
   input.min='1';input.max=key==='cycleMinutes'?'1440':'60';input.step='1';
   input.value=String(stage[key]);
   input.setAttribute('aria-label',stage.name+' '+(key==='cycleMinutes'?'cycle minutes':'parallel stations'));
   input.addEventListener('change',()=>{
    const value=Number(input.value);
    if(!Number.isSafeInteger(value)||value<1||value>(key==='cycleMinutes'?1440:60)){
     $('ft-flow-health').textContent='HOLD · Invalid '+stage.name+' value; correct the process assumptions.';
     return;
    }
    editableStages=editableStages.map(x=>x.id===stage.id?{...x,[key]:value}:x);
    renderMultiStage();renderReview();
   });
   td.append(input);tr.append(td);
  }
  const throughput=document.createElement('td');
  throughput.textContent=String(stage.completedWithinShift);tr.append(throughput);
  rowHost.append(tr);
 }
 updateFactoryHud(state);
}
function renderScenario(){
 const projection=calculateFactoryScenario(scenarioValues());
 $('ft-per-shift').textContent=String(projection.goodPerShift);
 $('ft-per-month').textContent=String(projection.goodPerMonth);
 $('ft-shortage').textContent=String(projection.shortage);
 $('ft-bottleneck').textContent=projection.constraint;
 renderMultiStage();renderReview();factoryOperationsV2?.refresh();
}
function setupPlanning(){
 $('ft-x').addEventListener('change',changeLayout);
 $('ft-z').addEventListener('change',changeLayout);
 $('ft-layout-reset').addEventListener('click',()=>{
  layout=starterLayout();relocate3d(layout);updatePlannerSelection();
  $('ft-layout-message').textContent='Starter geometry restored.';
 });
 $('ft-layout-export').addEventListener('click',downloadLayout);
 $('ft-source-refresh').addEventListener('click',async()=>{
  const button=$('ft-source-refresh');button.disabled=true;
  $('ft-enterprise-source').textContent='Checking authenticated enterprise aggregates…';
  try{
   const result=await readFactorySourceHealth();
   $('ft-enterprise-source').textContent='Enterprise source: '+result.status+
    ' · '+result.observedFamilies+'/'+result.expectedFamilies+' aggregate families observed. Dispatch: '+
    (result.dispatchStatus==='OBSERVED'?String(result.dispatchRecords)+' source records':'HOLD')+
    '. These do not establish live factory telemetry.';
  }finally{button.disabled=false}
 });
 for(const id of ['ft-stations','ft-cycle','ft-shift','ft-utilization','ft-material','ft-yield','ft-demand'])
  $(id).addEventListener('input',renderScenario);
 for(const id of ['ft-stock-frames','ft-stock-wheels','ft-stock-drive','ft-stock-brakes','ft-stock-packing'])
  $(id).addEventListener('input',()=>{renderMultiStage();renderReview()});
 for(const [from,to,label] of FACTORY_PROCESS){
  const li=document.createElement('li');
  const a=FACTORY_ZONES.find(z=>z.id===from),b=FACTORY_ZONES.find(z=>z.id===to);
  li.textContent=a.name+' → '+b.name+' · '+label;$('ft-flow').append(li);
 }
 updatePlannerSelection();renderScenario();
}


function setupCommissioning(){
 const select=$('ft-device');
 for(const device of PROPOSED_EQUIPMENT){
  const option=document.createElement('option');option.value=device.id;
  option.textContent=device.id+' · '+device.name;select.append(option);
 }
 function renderDevice(){
  const device=PROPOSED_EQUIPMENT.find(d=>d.id===select.value);
  if(!device)return;
  $('ft-device-description').textContent=device.name+' · '+device.stage+
   ' · '+device.zoneId+' · PROPOSED; not installed, no production authority.';
  $('ft-device-sensors').textContent='Proposed sensors: '+device.sensorPlan.join(', ');
  $('ft-device-hazards').textContent='Hazards for qualified integrator review: '+device.hazards.join(', ');
  const maintenance=assessMaintenance(device.id,[]);
  $('ft-maintenance-status').textContent=maintenance.status+' · '+maintenance.reason;
  $('ft-device-telemetry').textContent='No physical feed for '+device.id+'. Select synthetic sample to preview telemetry schema.';
 }
 select.addEventListener('change',renderDevice);renderDevice();
 $('ft-sample-telemetry').addEventListener('click',()=>{
  const sample=makeSyntheticTelemetry(select.value);
  $('ft-device-telemetry').textContent=JSON.stringify(sample,null,2);
 });
 $('ft-inspect-preview').addEventListener('click',()=>{
  const review=reviewVisualInspection({defect:$('ft-defect').value,
   confidence:Number($('ft-confidence').value),assetId:'ILLUSTRATIVE_ONLY'});
  $('ft-inspect-result').textContent=review.status+
   ' · '+review.decision+' · verified AI model: NO · physical release: DISABLED.';
 });
 $('ft-robot-preview').addEventListener('click',()=>{
  const run=simulateWorkcell({reachMm:Number($('ft-reach').value),
   targetDistanceMm:Number($('ft-distance').value)});
  $('ft-robot-result').textContent=(run.reachFeasible?'Geometric distance may fit.':'Target outside illustrative reach.')+
   ' Collision validation: NO · robot commands: '+run.externalCommands+'.';
 });
 const robot=evaluateRobotCommissioning();
 $('ft-robot-gates').textContent='Required independent gates: '+
  robot.evidenceChecklist.map(x=>x.key).join(', ')+'. Status: HOLD.';
 const ar=evaluateArCommissioning();
 $('ft-ar-gates').textContent='AR status: '+ar.status+
  ' · Required commissioning: '+ar.evidenceChecklist.map(x=>x.key).join(', ')+'.';
}

function setupStandards(){
 const body=$('ft-standard-register');body.replaceChildren();
 for(const standard of FACTORY_STANDARDS){
  const tr=document.createElement('tr');
  for(const value of [standard.reference,standard.owner,standard.scope,'REFERENCE ONLY']){
   const td=document.createElement('td');td.textContent=value;tr.append(td);
  }
  body.append(tr);
 }
 const readiness=assessFactoryReadiness();
 const host=$('ft-standard-gates');host.replaceChildren();
 for(const gate of readiness.gates){
  const item=document.createElement('div');item.className='ft-gate-item';
  const heading=document.createElement('strong');heading.textContent=gate.id+' · HOLD';
  const description=document.createElement('p');description.textContent=gate.evidence;
  const related=document.createElement('small');related.textContent=gate.standardIds.join(' · ');
  item.append(heading,description,related);host.append(item);
 }
 $('ft-standards-status').textContent='HOLD · No certified machinery, independent safety acceptance, or bicycle product release evidence exists in this simulation.';
 $('ft-baseline-status').textContent='Vāyú Shastr standard '+ACTIVE_FACTORY_BASELINE.version+
 ' · '+ACTIVE_FACTORY_BASELINE.status+' · '+ACTIVE_FACTORY_BASELINE.architecture+
 ' · equipment not commissioned; physical control disabled.';
}

async function start(){
 const response=await fetch('/api/session',{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
 if(!response.ok||(await response.json()).authenticated!==true)throw Error('AUTH_REQUIRED');
 $('ft-session').hidden=true;$('ft-main').hidden=false;
 const replay = $('ft-enhanced-replay');
 if (replay) setupEnhancedReplay(replay, states => {
  replayEquipmentState = states;
  drawReplayEquipment();
 });
 setupDirectory();setupPlanning();setupCommissioning();setupStandards();setupFactoryHud();choose(activeId);
 teardownImmersive=setupImmersiveView();
 teardownTruthTime=setupTruthTrustTime({readSourceHealth:readFactorySourceHealth});
 try{setupFactoryCommandV4({onSelectZone:choose,readSourceHealth:readFactorySourceHealth})}
 catch(error){console.error('Factory Twin V4 command navigation failed',error)}
 try{
  teardown=await mountFactory3D();
 }catch(error){
  console.error('Factory Twin 3D initialization failed',error);
  reportGraphicsStatus('3D unavailable: '+String(error?.message||'renderer initialization failed').slice(0,160)+
   '. Illustrative floor plan remains visible; no physical telemetry connected.');
  $('ft-print-plan')?.classList.add('ft-screen-fallback');
 }
 // Optional business panels must not prevent the main 3D factory from mounting.
 try{setupFutureFactorySystems()}
 catch(error){console.error('Factory Twin future-system panel failed',error)}
 try{
  factoryOperationsV2=setupFactoryOperationsV2({scenarioValues,materialScenarioInputs,
   getFlow:()=>{const inputs=scenarioValues();return simulateMultiStageFactory({...inputs,
    stages:editableStages.map(x=>x.id==='assembly'?
     {...x,parallelStations:inputs.stations,cycleMinutes:inputs.cycleMinutes}:x),
    materialStock:materialScenarioInputs()})},
   getZoneId:()=>activeId,onLayoutChanged:entries=>relocateFactoryEquipment(entries)});
 }catch(error){console.error('Factory Twin operations panel failed',error)}
 window.addEventListener('pagehide',()=>{
  teardown();teardownTruthTime();teardownImmersive();
 },{once:true});
}
start().catch(()=>{$('ft-session').textContent='VAOS authentication required. Sign in to access the factory workspace.';
 const link=document.createElement('a');link.href='/login';link.textContent='Sign in';$('ft-session').append(' ',link);});
