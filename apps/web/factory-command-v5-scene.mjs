import {COMMAND_FACILITIES,buildCommandFacilities} from './factory-command-v5-facilities.mjs';
import {FACTORY_ZONES} from './factory-twin-model.mjs';
import {buildIndustrialFactory} from './factory-twin-industrial-scene.mjs';
import {buildSceneDetails} from './factory-twin-scene-details.mjs';
import {makeFactoryAtmosphere} from './factory-twin-atmosphere.mjs';
import {assessFactoryFirstFrame,describeFactoryFirstFrame} from './factory-twin-frame-health.mjs';
import {stepFactoryCamera,clampFactoryCamera} from './factory-twin-cinematic.mjs';

const INITIAL=Object.freeze({azimuth:-.67,elevation:.68,distance:34,targetX:0,targetZ:2});
const DEFAULT_MARKERS=Object.freeze([
 {id:'receiving',zoneId:'receiving',x:-7,y:2.4,z:-3,left:20,top:31},
 {id:'store01',zoneId:'store01',x:-2,y:2.4,z:-3,left:40,top:38},
 {id:'cutting',zoneId:'production',x:-7,y:2.6,z:.2,left:44,top:48},
 {id:'quality',zoneId:'quality',x:4,y:2.4,z:-3,left:69,top:34},
 {id:'assembly',zoneId:'production',x:-4,y:2.5,z:2,left:51,top:68},
 {id:'curing',zoneId:'production',x:-.9,y:2.6,z:0,left:75,top:44},
 {id:'finished',zoneId:'finished',x:4,y:2.1,z:2,left:65,top:75},
 {id:'dispatch',zoneId:'dispatch',x:8,y:2.3,z:2,left:85,top:67}
]);
const setDiagnostic=(node,status,message)=>{
 if(!node)return;node.textContent=message;node.dataset.render=status;
};
const fallbackControls=({fallback,diagnostic,focus,markers})=>{
 fallback?.classList.add('ft-screen-fallback');
 const place=id=>{
  const zone=[...FACTORY_ZONES,...COMMAND_FACILITIES].find(item=>item.id===id);
  if(focus)focus.textContent='FOCUS: '+(zone?.name??id)+' · Blueprint / scenario';
  for(const [key,button] of markers)button.setAttribute('aria-pressed',String(key===id));
 };
 for(const p of DEFAULT_MARKERS){
  const button=markers.get(p.id);if(!button)continue;
  button.style.left=p.left+'%';button.style.top=p.top+'%';button.dataset.offscreen='false';
 }
 return {select:place,setQuality:()=>{},setPlaying:()=>{},reset:()=>place('overview'),dispose:()=>{}};
};
/**
 * Camera-controlled local Three.js scene with a permanently viable SVG fallback.
 * This scene contains no physical equipment feed, no OT action, no MES write and
 * no external texture or asset request.
 */
export async function mountCommandScene({host,fallback,diagnostic,focus,markers=new Map(),onSelect=()=>{},reducedMotion=false}={}){
 const safe=fallbackControls({fallback,diagnostic,focus,markers});
 if(!host||!fallback||!diagnostic)return safe;
 let THREE,renderer;
 try{
  THREE=await import('./vendor/three.module.min.js');
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 }catch(error){
  setDiagnostic(diagnostic,'FAIL','3D unavailable · '+String(error?.message||error).slice(0,95)+' · Blueprint mode');
  return safe;
 }
 let disposed=false,raf=0,playing=true,quality='balanced',contextLost=false,ready=false;
 let cameraState={...INITIAL},cameraTarget={...INITIAL},last=0,start=performance.now();
 let selected='overview',lastPointer=null,dragging=false;
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0x0a2136);
 const zones=FACTORY_ZONES.map(z=>({...z,group:new THREE.Group()}));
 const facilities=COMMAND_FACILITIES.map(z=>({...z,group:new THREE.Group()}));
 const camera=new THREE.PerspectiveCamera(45,1,.1,130);
 const geometrySet=new Set(),materialSet=new Set(),selectable=[];
 const material=(color,opt={})=>new THREE.MeshStandardMaterial({color,metalness:.36,roughness:.5,...opt});
 const add=(geometry,mat,x,y,z,group=scene)=>{
  const mesh=new THREE.Mesh(geometry,mat);
  mesh.position.set(x,y,z);group.add(mesh);
  geometrySet.add(geometry);materialSet.add(mat);
  mesh.castShadow=false;mesh.receiveShadow=true;
  return mesh;
 };
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.19;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.38));
 renderer.domElement.setAttribute('aria-hidden','true');
 renderer.domElement.tabIndex=-1;
 host.append(renderer.domElement);
 const ambient=new THREE.HemisphereLight(0xd4faff,0x1c2c40,1.9);
 scene.add(ambient);
 const key=new THREE.DirectionalLight(0xe2f5ff,2.3);
 key.position.set(-4,15,12);scene.add(key);
 const fill=new THREE.DirectionalLight(0x49aaff,.72);
 fill.position.set(11,9,-6);scene.add(fill);
 add(new THREE.BoxGeometry(25,.15,14),material(0x19394b,{metalness:.54,roughness:.38}),0,-.25,0);
 const grid=new THREE.GridHelper(24,24,0x218ca2,0x194f67);grid.position.y=-.12;scene.add(grid);
 for(const zone of zones){
  scene.add(zone.group);
  const deck=add(new THREE.BoxGeometry(zone.w,.10,zone.d),
   material(zone.color,{metalness:.18,roughness:.9,transparent:true,opacity:.37}),
   zone.x,-.14,zone.z,zone.group);
  deck.userData.zoneId=zone.id;selectable.push(deck);
  // Selected zone can be ray-cast even when machines obscure the original floor.
  const pad=add(new THREE.BoxGeometry(zone.w,.015,zone.d),
   new THREE.MeshBasicMaterial({color:zone.color,transparent:true,opacity:.045}),
   zone.x,-.035,zone.z,zone.group);
  pad.userData.zoneId=zone.id;selectable.push(pad);
 }
 const industrial=buildIndustrialFactory({THREE,add,scene,zones});
 buildSceneDetails({THREE,add,scene,zones});
 const atmosphere=makeFactoryAtmosphere({THREE,scene,add,hemi:ambient,key});
 const steel=material(0x678ca4,{metalness:.75,roughness:.28});
 const dark=material(0x0d2332,{metalness:.58,roughness:.43});
 const orange=material(0xffa44b,{emissive:0xd66a10,emissiveIntensity:.9,metalness:.43,roughness:.38});
 const cyan=material(0x3ee1e7,{emissive:0x15bcd5,emissiveIntensity:1.0,metalness:.35,roughness:.36});
 const white=material(0xcce7ef,{roughness:.37,metalness:.35});
 const workerBlue=material(0x1274c2,{roughness:.8});
 const helmet=material(0xffca59,{roughness:.67});
 const box=(w,h,d,x,y,z,mat,g=scene)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,g);
 for(const facility of facilities)scene.add(facility.group);
 buildCommandFacilities({box,material,zones:facilities,selectable});
 const tube=(radius,length,x,y,z,mat,g=scene)=>{
  const m=add(new THREE.CylinderGeometry(radius,radius,length,20),mat,x,y,z,g);m.rotation.z=Math.PI/2;return m
 };
 // Structural trusses and realistic factory wall silhouettes, with open front view.
 for(const z of [-6.3,6.3]){
  for(const x of [-11,-7,-3,1,5,9]){
   box(.1,4.2,.1,x,2,z,steel);
   box(.16,.09,1,x,4.2,z,steel);
  }
  box(23,.10,.10,0,4.1,z,steel);
 }
 for(const x of [-10,-6,-2,2,6,10]){
  box(.09,.12,12,x,4.64,0,steel);
  for(const z of [-4,0,4])box(1.2,.035,.17,x,4.47,z,cyan);
 }
 // Guarded oven vessel: unmistakable curing cell with luminous safety rim.
 const furnace=tube(.85,2.55,-.1,1.25,.4,dark);
 box(2.8,.18,2,-.1,.29,.4,steel);
 for(const dx of [-1.25,1.25])tube(.89,.08,dx,1.25,.4,orange);
 tube(.76,.07,1.36,1.25,.4,white);
 box(.28,.9,.31,1.65,.77,.45,steel);
 // Packing conveyance with side rails and staggered cardboard cartons.
 const carton=material(0xc39858,{roughness:.85});
 for(let i=0;i<8;i++){
  const x=5.6+i*.46;
  box(.42,.30,.50,x,.45,4.8,carton);
  box(.46,.04,.55,x,.63,4.8,dark);
 }
 for(const z of [4.18,5.42])box(4.8,.16,.08,7.2,.54,z,steel);
 // Human-scale illustrative operator avatars; not occupancy or HR records.
 for(const [x,z] of [[-5.3,2.75],[-3.1,2.7],[-1.8,3.8],[1.3,-2],[3.5,-3],[6.5,2.5]]){
  box(.27,.65,.18,x,.77,z,workerBlue);
  const h=add(new THREE.SphereGeometry(.16,10,8),helmet,x,1.22,z);
  h.castShadow=false;
  for(const side of [-.09,.09])box(.08,.5,.08,x+side,.28,z,steel);
 }
 // Luminous inlaid aisle with visible arrow-like tracer, demonstrative only.
 const route=industrial.route;
 const marker=add(new THREE.SphereGeometry(.19,14,10),cyan,route[0][0],.14,route[0][1]);
 const focusRing=add(new THREE.TorusGeometry(1.15,.045,7,64),
  new THREE.MeshBasicMaterial({color:0xf2cf75,transparent:true,opacity:.91}),0,.08,0);
 focusRing.rotation.x=-Math.PI/2;
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
 const markerAnchor=new THREE.Vector3();
 function markZone(id){
  selected=id;
  const facility=facilities.find(z=>z.id===id);
  const zone=facility??zones.find(z=>z.id===id);
  if(zone){
   cameraTarget={...cameraTarget,targetX:zone.x,targetZ:zone.z,distance:facility?16:Math.max(15,Math.min(cameraTarget.distance,24))};
   focusRing.visible=true;focusRing.position.set(zone.x,.08,zone.z);
   focus.textContent='FOCUS: '+zone.name+' · Scenario only';
  }else{
   focusRing.visible=false;
   focus.textContent='FOCUS: '+id+' · No installed workcell / scenario only';
  }
  for(const [key,button] of markers)button.setAttribute('aria-pressed',String(key===id));
  drawRequested();
 }
 function placeMarkers(){
  const width=host.clientWidth,height=host.clientHeight;
  if(width<=1||height<=1)return;
  for(const p of DEFAULT_MARKERS){
   const button=markers.get(p.id);if(!button)continue;
   markerAnchor.set(p.x,p.y,p.z).project(camera);
   const behind=markerAnchor.z>1||markerAnchor.z< -1;
   const left=(markerAnchor.x*.5+.5)*100;
   const top=(-markerAnchor.y*.5+.5)*100;
   const off=behind||left<5||left>95||top<16||top>89;
   button.dataset.offscreen=String(off);
   if(!off){button.style.left=left.toFixed(2)+'%';button.style.top=top.toFixed(2)+'%'}
  }
 }
 function draw(){
  raf=0;if(disposed||contextLost||document.hidden)return;
  const now=performance.now(),dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
  cameraState=stepFactoryCamera(cameraState,cameraTarget,dt,reducedMotion);
  const {azimuth,elevation,distance,targetX,targetZ}=cameraState;
  camera.position.set(targetX+distance*Math.sin(azimuth)*Math.cos(elevation),
   distance*Math.sin(elevation)+1.8,targetZ+distance*Math.cos(azimuth)*Math.cos(elevation));
  camera.lookAt(targetX,.55,targetZ);
  if(playing&&!reducedMotion){
   const phase=((now-start)/6200)%1,idx=Math.floor(phase*(route.length-1));
   const a=route[idx],b=route[idx+1],t=phase*(route.length-1)-idx;
   marker.position.set(a[0]+(b[0]-a[0])*t,.16,a[1]+(b[1]-a[1])*t);
  }
  try{
   renderer.render(scene,camera);
   if(!ready){
    const gl=renderer.getContext();
    const result=assessFactoryFirstFrame({contextAvailable:!!gl,
     contextLost:contextLost||!!gl?.isContextLost?.(),viewportWidth:host.clientWidth,
     viewportHeight:host.clientHeight,canvasWidth:renderer.domElement.width,
     canvasHeight:renderer.domElement.height,drawCalls:renderer.info.render.calls,
     elapsedMs:now-start});
    if(result.status==='FAIL')throw new Error(describeFactoryFirstFrame(result));
    if(result.status==='READY'){
     ready=true;fallback.classList.remove('ft-screen-fallback');
     setDiagnostic(diagnostic,'READY','THREE.JS 3D ACTIVE · Simulation only / no machine telemetry');
    }else{
     setDiagnostic(diagnostic,'PREPARING','3D initializing · '+describeFactoryFirstFrame(result));
    }
   }
   if(ready)placeMarkers();
  }catch(error){
   contextLost=true;
   fallback.classList.add('ft-screen-fallback');
   setDiagnostic(diagnostic,'FAIL','3D unavailable · '+String(error?.message||error).slice(0,125)+' · Blueprint shown');
   cancelAnimationFrame(raf);raf=0;return;
  }
  const moving=Object.keys(cameraState).some(k=>Math.abs(cameraState[k]-cameraTarget[k])>.004);
  if(moving||(!ready)||(playing&&!reducedMotion))drawRequested();
 }
 function drawRequested(){if(!raf&&!disposed&&!contextLost&&!document.hidden)raf=requestAnimationFrame(draw)}
 function resize(){
  if(disposed)return;
  const width=Math.max(2,host.clientWidth),height=Math.max(2,host.clientHeight);
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  drawRequested();
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
 const pointer=e=>{const rect=host.getBoundingClientRect();
  ndc.set((e.clientX-rect.left)/Math.max(1,rect.width)*2-1,-((e.clientY-rect.top)/Math.max(1,rect.height)*2-1));
  ray.setFromCamera(ndc,camera);
  return ray.intersectObjects(selectable)[0]?.object?.userData?.zoneId||null;
 };
 function onDown(e){
  if(e.button!==0)return;
  lastPointer={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan:e.shiftKey};
  dragging=false;host.setPointerCapture?.(e.pointerId);
 }
 function onMove(e){
  if(!lastPointer)return;
  const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;
  if(Math.abs(e.clientX-lastPointer.startX)+Math.abs(e.clientY-lastPointer.startY)>4)dragging=true;
  lastPointer.x=e.clientX;lastPointer.y=e.clientY;
  if(lastPointer.pan){
   cameraTarget=clampFactoryCamera({...cameraTarget,targetX:cameraTarget.targetX-dx*.025,targetZ:cameraTarget.targetZ+dy*.025});
  }else{
   cameraTarget=clampFactoryCamera({...cameraTarget,azimuth:cameraTarget.azimuth-dx*.006,
    elevation:cameraTarget.elevation+dy*.004});
  }
  drawRequested();
 }
 function onUp(e){
  if(lastPointer&&!dragging){
   const id=pointer(e);if(id){markZone(id);onSelect(id)}
  }
  lastPointer=null;dragging=false;
 }
 function onWheel(e){
  e.preventDefault();
  cameraTarget=clampFactoryCamera({...cameraTarget,distance:cameraTarget.distance+Math.sign(e.deltaY)*1.35});
  drawRequested();
 }
 function onLost(e){
  e.preventDefault();contextLost=true;fallback.classList.add('ft-screen-fallback');
  setDiagnostic(diagnostic,'FAIL','Graphics context lost · Blueprint mode');
  if(raf)cancelAnimationFrame(raf);raf=0;
 }
 function onRestored(){
  contextLost=false;ready=false;start=performance.now();
  fallback.classList.add('ft-screen-fallback');
  setDiagnostic(diagnostic,'PREPARING','WebGL context restored · Revalidating first frame');
  drawRequested();
 }
 function onVisibility(){if(!document.hidden)drawRequested()}
 host.addEventListener('pointerdown',onDown);
 host.addEventListener('pointermove',onMove);
 host.addEventListener('pointerup',onUp);
 host.addEventListener('pointercancel',onUp);
 host.addEventListener('wheel',onWheel,{passive:false});
 renderer.domElement.addEventListener('webglcontextlost',onLost);
 renderer.domElement.addEventListener('webglcontextrestored',onRestored);
 window.addEventListener('resize',resize);
 document.addEventListener('visibilitychange',onVisibility);
 observer?.observe(host);
 resize();
 markZone('overview');
 return {
  select:markZone,
  reset:()=>{cameraTarget={...INITIAL};selected='overview';focusRing.visible=false;
    focus.textContent='FOCUS: Factory overview · Conceptual 3D';drawRequested()},
  setPlaying:next=>{playing=!!next;if(playing)start=performance.now();drawRequested()},
  setQuality:next=>{
   quality=next==='eco'?'eco':'balanced';
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality==='eco'?1:1.38));resize()
  },
  dispose:()=>{
   disposed=true;if(raf)cancelAnimationFrame(raf);
   observer?.disconnect();window.removeEventListener('resize',resize);
   document.removeEventListener('visibilitychange',onVisibility);
   host.removeEventListener('pointerdown',onDown);host.removeEventListener('pointermove',onMove);
   host.removeEventListener('pointerup',onUp);host.removeEventListener('pointercancel',onUp);
   host.removeEventListener('wheel',onWheel);
   renderer.domElement.removeEventListener('webglcontextlost',onLost);
   renderer.domElement.removeEventListener('webglcontextrestored',onRestored);
   scene.traverse(o=>{
    if(o.isMesh||o.isLineSegments){
     if(o.geometry?.dispose)geometrySet.add(o.geometry);
     const ms=Array.isArray(o.material)?o.material:[o.material];
     for(const m of ms)if(m?.dispose)materialSet.add(m);
    }
   });
   for(const g of geometrySet)g.dispose();
   for(const m of materialSet)m.dispose();
   renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();
  }
 };
}
