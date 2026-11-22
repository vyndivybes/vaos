import {FACTORY_ZONES,describeZone} from './factory-twin-model.mjs';
const $=id=>document.getElementById(id);
let activeId='production',teardown=()=>{},focus3d=()=>{};
function choose(id){
 const state=describeZone(id);
 if(!state)return;
 activeId=id;
 $('ft-zone-title').textContent=state.name;
 $('ft-zone-system').textContent=state.system;
 $('ft-zone-status').textContent=state.status;
 $('ft-zone-detail').textContent=state.explanation;
 $('ft-zone-source').textContent='Source: '+state.source;
 for(const button of $('ft-zone-buttons').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.zone===id));
 focus3d(id);
}
function setupDirectory(){
 for(const zone of FACTORY_ZONES){
  const button=document.createElement('button');button.type='button';button.dataset.zone=zone.id;
  button.textContent=zone.name;button.addEventListener('click',()=>choose(zone.id));
  $('ft-zone-buttons').append(button);
 }
}
async function mountFactory3D(){
 const THREE=await import('./vendor/three.module.min.js');
 const host=$('ft-canvas');
 const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.domElement.setAttribute('aria-hidden','true');
 renderer.domElement.tabIndex=-1;host.append(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a1830);
 const camera=new THREE.PerspectiveCamera(42,1,.1,100);
 let azimuth=-.72,elevation=.82,distance=29,drag=null,disposed=false,frame=0;
 const geometries=[],materials=[],selectable=[];
 const add=(geometry,material,x,y,z,group=scene)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);group.add(mesh);
  geometries.push(geometry);materials.push(material);return mesh;
 };
 scene.add(new THREE.HemisphereLight(0xc5efff,0x132235,2.4));
 const light=new THREE.DirectionalLight(0xffffff,2.3);light.position.set(-5,18,10);scene.add(light);
 add(new THREE.BoxGeometry(25,.18,14),new THREE.MeshStandardMaterial({color:0x182c41,roughness:1}),0,-.23,0);
 const grid=new THREE.GridHelper(24,24,0x2a647b,0x214054);scene.add(grid);
 geometries.push(grid.geometry);for(const m of Array.isArray(grid.material)?grid.material:[grid.material])materials.push(m);
 for(const zone of FACTORY_ZONES){
  const group=new THREE.Group();scene.add(group);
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
  zone.group=group;
 }
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 function render(){
  frame=0;if(disposed||document.hidden)return;
  camera.position.set(distance*Math.sin(azimuth)*Math.cos(elevation),
   distance*Math.sin(elevation),distance*Math.cos(azimuth)*Math.cos(elevation));
  camera.lookAt(0,0,0);renderer.render(scene,camera);
 }
 function requestDraw(){if(!frame&&!disposed)frame=requestAnimationFrame(render)}
 function resize(){
  const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();requestDraw();
 }
 function down(e){drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};host.setPointerCapture?.(e.pointerId)}
 function move(e){if(!drag)return;azimuth-=(e.clientX-drag.x)*.008;elevation=Math.max(.22,Math.min(1.4,elevation+(e.clientY-drag.y)*.007));drag.x=e.clientX;drag.y=e.clientY;requestDraw()}
 function up(e){
  if(!drag)return;const wasClick=Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5;drag=null;
  if(!wasClick)return;
  const rect=host.getBoundingClientRect();
  pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height*2-1));
  raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(selectable)[0];
  if(hit?.object.userData.zoneId)choose(hit.object.userData.zoneId);
 }
 function wheel(e){e.preventDefault();distance=Math.max(16,Math.min(48,distance+Math.sign(e.deltaY)*1.1));requestDraw()}
 function reset(){azimuth=-.72;elevation=.82;distance=29;requestDraw()}
 const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
 host.addEventListener('pointerdown',down);host.addEventListener('pointermove',move);
 host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);
 host.addEventListener('wheel',wheel,{passive:false});$('ft-reset').addEventListener('click',reset);
 observer?.observe(host);window.addEventListener('resize',resize);
 focus3d=id=>{for(const body of selectable)body.scale.y=body.userData.zoneId===id?1.45:1;requestDraw()};
 resize();focus3d(activeId);
 return ()=>{
  disposed=true;if(frame)cancelAnimationFrame(frame);observer?.disconnect();
  window.removeEventListener('resize',resize);host.removeEventListener('pointerdown',down);
  host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',up);
  host.removeEventListener('pointercancel',up);host.removeEventListener('wheel',wheel);
  $('ft-reset').removeEventListener('click',reset);
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
  renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();
 };
}
async function start(){
 const response=await fetch('/api/session',{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
 if(!response.ok||(await response.json()).authenticated!==true)throw Error('AUTH_REQUIRED');
 $('ft-session').hidden=true;$('ft-main').hidden=false;setupDirectory();choose(activeId);
 try{teardown=await mountFactory3D();$('ft-graphics-status').textContent='Conceptual 3D model active · no physical telemetry connected';}
 catch{$('ft-graphics-status').textContent='3D unavailable. Accessible station directory remains operational.';}
 window.addEventListener('pagehide',()=>teardown(),{once:true});
}
start().catch(()=>{$('ft-session').textContent='VAOS authentication required. Sign in to access the factory workspace.';
 const link=document.createElement('a');link.href='/login';link.textContent='Sign in';$('ft-session').append(' ',link);});
