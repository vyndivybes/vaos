import {createCommandXR} from './factory-command-v5-xr.mjs';
import {COMMAND_AISLES,COMMAND_FACILITIES,COMMAND_MATERIAL_FLOW,buildCommandFacilities,buildCommandShell,getCommandFacility} from './factory-command-v5-facilities.mjs';
import {assessFactoryFirstFrame,describeFactoryFirstFrame} from './factory-twin-frame-health.mjs';
import {stepFactoryCamera,clampFactoryCamera} from './factory-twin-cinematic.mjs';

const INITIAL=Object.freeze({azimuth:.28,elevation:.92,distance:26.5,targetX:0,targetZ:.4});
const setDiagnostic=(node,status,message)=>{
 if(!node)return;node.textContent=message;node.dataset.render=status;
};
const fallbackControls=({fallback,focus})=>{
 fallback?.classList.add('ft-screen-fallback');
 const place=id=>{
  const room=getCommandFacility(id);
  if(focus)focus.textContent=room?room.name+' · Floor plan':'Factory overview · Floor plan';
  for(const node of fallback?.querySelectorAll('[data-room]')??[]){
   node.classList.toggle('is-selected',node.dataset.room===id);
  }
 };
 return {select:place,setQuality:()=>{},setPlaying:()=>{},reset:()=>place('overview'),dispose:()=>{}};
};
/**
 * Camera-controlled local Three.js scene with a permanently viable SVG fallback.
 * This scene contains no physical equipment feed, no OT action, no MES write and
 * no external texture or asset request.
 */
export async function mountCommandScene({host,fallback,diagnostic,focus,xrOverlay,onXRStatus=()=>{},onSelect=()=>{},onInspect=()=>{},reducedMotion=false}={}){
 const safe=fallbackControls({fallback,focus});
 safe.reset();
 if(!host||!fallback||!diagnostic)return safe;
 let THREE,renderer;
 try{
  THREE=await import('./vendor/three.module.min.js');
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 }catch(error){
  setDiagnostic(diagnostic,'FAIL','3D unavailable · '+String(error?.message||error).slice(0,95)+' · Blueprint mode');
  return safe;
 }
 let disposed=false,raf=0,playing=true,quality='balanced',contextLost=false,ready=false;
 let cameraState={...INITIAL},cameraTarget={...INITIAL},last=0,start=performance.now();
 let lastPointer=null,dragging=false;
 const scene=new THREE.Scene();
 scene.background=new THREE.Color(0x142630);
 const facilities=COMMAND_FACILITIES.map(z=>({...z,group:new THREE.Group()}));
 const camera=new THREE.PerspectiveCamera(45,1,.1,130);
 const geometrySet=new Set(),materialSet=new Set(),selectable=[];
 const material=(color,opt={})=>new THREE.MeshStandardMaterial({color,metalness:.36,roughness:.5,...opt});
 const add=(geometry,mat,x,y,z,group=scene)=>{
  const mesh=new THREE.Mesh(geometry,mat);
  mesh.position.set(x,y,z);group.add(mesh);
  geometrySet.add(geometry);materialSet.add(mat);
  mesh.castShadow=y>.05&&!mat.transparent;
  mesh.receiveShadow=!mat.transparent;
  return mesh;
 };
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.04;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.autoUpdate=false;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.38));
 renderer.domElement.setAttribute('aria-hidden','true');
 renderer.domElement.tabIndex=-1;
 host.append(renderer.domElement);
 const ambient=new THREE.HemisphereLight(0xe1ecf1,0x3a4247,1.65);
 scene.add(ambient);
 const key=new THREE.DirectionalLight(0xffefd6,2.15);
 key.position.set(-6,18,12);scene.add(key);
 key.castShadow=true;
 key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-17,right:17,top:11,bottom:-11,near:.5,far:48});
 key.shadow.camera.updateProjectionMatrix();
 key.shadow.normalBias=.04;
 const fill=new THREE.DirectionalLight(0xacc9dc,.52);
 fill.position.set(11,9,-6);scene.add(fill);
 const box=(w,h,d,x,y,z,mat,g=scene)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,g);
 const cylinder=(diameter,length,x,y,z,mat,g)=>{
  const geometry=new THREE.CylinderGeometry(diameter/2,diameter/2,length,24);
  geometry.rotateZ(Math.PI/2);
  return add(geometry,mat,x,y,z,g);
 };
 buildCommandShell({box,material});
 const aisle=material(0x57666b,{roughness:.9,metalness:0});
 const line=material(0xc4a257);
 for(const z of COMMAND_AISLES){
  box(28.8,.018,1.35,0,-.015,z,aisle);
  for(const side of [-1,1])box(28.8,.014,.032,0,.002,z+side*.64,line);
  for(const x of [-11,-6,-1,4,9,13])box(.37,.012,.027,x,.003,z,line);
 }
 const segment=(a,b,radius,mat,group)=>{
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b);
  const direction=to.clone().sub(from);
  const center=from.clone().lerp(to,.5);
  const mesh=add(new THREE.CylinderGeometry(radius,radius,direction.length(),8),mat,...center.toArray(),group);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
 };
 const wheel=(x,y,z,mat,group)=>add(new THREE.TorusGeometry(.34,.034,6,20),mat,x,y,z,group);
 for(const facility of facilities)scene.add(facility.group);
 buildCommandFacilities({box,cylinder,segment,wheel,material,zones:facilities,selectable});
 const labels=[];
 for(const room of facilities){
  const label=document.createElement('canvas');
  label.width=512;label.height=84;
  const ctx=label.getContext('2d');
  if(!ctx)continue;
  const step=COMMAND_MATERIAL_FLOW.indexOf(room.id)+1;
  ctx.fillStyle='#27343a';ctx.fillRect(0,0,label.width,label.height);
  ctx.fillStyle='#eef9ff';ctx.font='600 41px system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText((step?step+'  ':'')+room.label,256,42,485);
  const texture=new THREE.CanvasTexture(label);
  texture.colorSpace=THREE.SRGBColorSpace;
  const sign=add(new THREE.PlaneGeometry(3.47,.43),new THREE.MeshBasicMaterial({map:texture}),
   room.x,.016,room.z+1.22,room.group);
  sign.rotation.x=-Math.PI/2;
  labels.push(texture);
 }
 const signal=material(0x83fff4,{emissive:0x2ed2c8,emissiveIntensity:.75});
 const marker=add(new THREE.SphereGeometry(.10,10,8),signal,-12,.03,COMMAND_AISLES[0]);
 marker.castShadow=false;
 const outline=new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints([
   [-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1]
  ].map(point=>new THREE.Vector3(...point))),
  new THREE.LineBasicMaterial({color:0xffe397})
 );
 scene.add(outline);
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
 let selected='overview',walkStop=null;
 function markZone(id,{walk=false}={}){
  selected=id;
  const zone=getCommandFacility(id);
  walkStop=walk?zone:null;
  safe.select(id);
  outline.visible=Boolean(zone);
  if(zone){
   cameraTarget={...INITIAL,targetX:zone.x,targetZ:zone.z,elevation:1.02,distance:12};
   outline.position.set(zone.x,.04,zone.z);
   outline.scale.set(zone.w/2+.04,1,zone.d/2+.04);
   focus.textContent=zone.name+' · Concept layout';
  }else{
   cameraTarget={...INITIAL,distance:Math.max(INITIAL.distance,37/Math.max(.8,camera.aspect))};
   focus.textContent='Factory overview · Concept layout';
  }
  drawRequested();
 }
 function draw(){
  raf=0;if(disposed||contextLost||document.hidden||xr.active)return;
  const now=performance.now(),dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
  cameraState=stepFactoryCamera(cameraState,cameraTarget,dt,reducedMotion);
  const {azimuth,elevation,distance,targetX,targetZ}=cameraState;
  camera.position.set(targetX+distance*Math.sin(azimuth)*Math.cos(elevation),
   distance*Math.sin(elevation)+1.8,targetZ+distance*Math.cos(azimuth)*Math.cos(elevation));
  camera.lookAt(targetX,.55,targetZ);
  if(walkStop){
   const aisle=COMMAND_AISLES[walkStop.row===1?0:1];
   camera.position.set(walkStop.x-.28,1.56,aisle);
   camera.lookAt(walkStop.x,1.02,walkStop.z);
  }
  if(playing&&!reducedMotion){
   const phase=(now-start)%8500/8500;
   marker.position.x=-12+24*phase;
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

  }catch(error){
   contextLost=true;
   fallback.classList.add('ft-screen-fallback');
   setDiagnostic(diagnostic,'FAIL','3D unavailable · '+String(error?.message||error).slice(0,125)+' · Blueprint shown');
   cancelAnimationFrame(raf);raf=0;return;
  }
  const moving=Object.keys(cameraState).some(k=>Math.abs(cameraState[k]-cameraTarget[k])>.004);
  if(moving||(!ready)||(playing&&!reducedMotion))drawRequested();
 }
 function drawRequested(){if(!raf&&!disposed&&!contextLost&&!document.hidden&&!xr.active)raf=requestAnimationFrame(draw)}
 function resize(){
  if(disposed||xr.active)return;
  const width=Math.max(2,host.clientWidth),height=Math.max(2,host.clientHeight);
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  if(selected==='overview')cameraTarget.distance=Math.max(INITIAL.distance,37/Math.max(.8,camera.aspect));
  drawRequested();
 }
 const plant=new THREE.Group();
 for(const object of [...scene.children])if(!object.isLight)plant.add(object);
 scene.add(plant);
 const xr=createCommandXR({THREE,renderer,scene,plant,camera,selectable,
  renderDesktop:drawRequested,notify:onXRStatus,inspect:id=>{markZone(id);onInspect(id)},overlay:xrOverlay});
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
 const pointer=e=>{const rect=host.getBoundingClientRect();
  ndc.set((e.clientX-rect.left)/Math.max(1,rect.width)*2-1,-((e.clientY-rect.top)/Math.max(1,rect.height)*2-1));
  ray.setFromCamera(ndc,camera);
  return ray.intersectObjects(selectable)[0]?.object?.userData;
 };
 function onDown(e){
  if(e.button!==0)return;
  lastPointer={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan:e.shiftKey};
  dragging=false;host.setPointerCapture?.(e.pointerId);
 }
 function onMove(e){
  if(!lastPointer||walkStop)return;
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
  if(e.type==='pointerup'&&lastPointer&&!dragging){
   const hit=pointer(e);
   if(hit?.equipment)onInspect(hit.zoneId);
   else if(hit?.zoneId&&!walkStop)onSelect(hit.zoneId);
  }
  lastPointer=null;dragging=false;
 }
 function onWheel(e){
  e.preventDefault();
  if(walkStop)return;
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
  renderer.shadowMap.needsUpdate=true;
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
 renderer.shadowMap.needsUpdate=true;
 resize();
 markZone('overview');
 return {
  select:markZone,
  startXR:mode=>xr.start(mode),
  reset:()=>markZone('overview'),
  setPlaying:next=>{playing=!!next;if(playing)start=performance.now();drawRequested()},
  setQuality:next=>{
   quality=next==='eco'?'eco':'balanced';
   renderer.shadowMap.enabled=quality==='balanced';
   renderer.shadowMap.needsUpdate=true;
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
   xr.dispose();
   scene.traverse(o=>{
    if(o.isMesh||o.isLine){
     if(o.geometry?.dispose)geometrySet.add(o.geometry);
     const ms=Array.isArray(o.material)?o.material:[o.material];
     for(const m of ms)if(m?.dispose)materialSet.add(m);
    }
   });
   for(const g of geometrySet)g.dispose();
   for(const m of materialSet)m.dispose();
   for(const texture of labels)texture.dispose();
   key.shadow.dispose();
   renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();
  }
 };
}
