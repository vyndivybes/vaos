/** Decorative, read-only visualization of the existing voice UI state. */
export function hologramProfile(state, reduced=false){
 const profiles={
  listening:{color:0x36e3cf,speed:.45,scale:1.08,active:true},
  working:{color:0x9aaaff,speed:.8,scale:1.05,active:true},
  speaking:{color:0x6cdaff,speed:.65,scale:1.12,active:true},
  ready:{color:0x70d5e5,speed:0,scale:1,active:false}
 };
 const selected=Object.hasOwn(profiles,state)?profiles[state]:profiles.ready;
 return reduced?{...selected,active:false,speed:0}:selected;
}

export function commandRoomProfile(quality='auto'){
 const profiles={auto:{stations:8,particles:12000,segments:64},high:{stations:8,particles:18000,segments:96},ultra:{stations:8,particles:24000,segments:128}};
 return {...(Object.hasOwn(profiles,quality)?profiles[quality]:profiles.auto)};
}
/** Procedural command-room architecture, not a surveyed facility or live telemetry. */
function buildCommandRoom(THREE,profile){
 const room=new THREE.Group();
 const metal=new THREE.MeshStandardMaterial({color:0x26384a,metalness:.72,roughness:.36});
 const dark=new THREE.MeshStandardMaterial({color:0x0b1825,metalness:.4,roughness:.58});
 const glass=new THREE.MeshStandardMaterial({color:0x154b64,metalness:.25,roughness:.35,emissive:0x0c3c56,emissiveIntensity:.65});
 const cyan=new THREE.MeshBasicMaterial({color:0x74dfff});
 const amber=new THREE.MeshBasicMaterial({color:0xffd395});
 const faint=new THREE.MeshBasicMaterial({color:0x254c60,transparent:true,opacity:.6});
 function mesh(g,m,x,y,z){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);room.add(o);return o;}
 function disc(radius,height,y,material){return mesh(new THREE.CylinderGeometry(radius,radius,height,profile.segments),material,0,y,0);}
 function ring(radius,tube,y,material,arc=Math.PI*2,angle=0){
  const o=mesh(new THREE.TorusGeometry(radius,tube,6,profile.segments,arc),material,0,y,0);o.rotation.set(-Math.PI/2,0,angle);return o;
 }
 disc(5.25,.22,-1.24,metal);disc(5.05,.04,-1.1,dark);
 for(const rad of [1.95,2.12,3.35,3.42,4.55,4.63,4.92])ring(rad,rad===2.12?.035:.012,-1.065,rad===2.12?cyan:faint);
 disc(1.9,.20,-.99,metal);disc(1.62,.12,-.83,dark);disc(1.3,.10,-.72,metal);
 ring(1.85,.027,-.87,amber);ring(1.55,.035,-.75,cyan);ring(1.26,.025,-.65,cyan);
 const projector=new THREE.MeshBasicMaterial({color:0x63cfff,transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide});
 mesh(new THREE.CylinderGeometry(.12,.68,1.35,32,1,true),projector,0,.03,0);
 const columns=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,2.6,.13),metal,profile.stations);
 const desks=new THREE.InstancedMesh(new THREE.BoxGeometry(1.28,.16,.72),metal,profile.stations);
 const screens=new THREE.InstancedMesh(new THREE.BoxGeometry(1.25,.54,.05),glass,profile.stations);
 const rails=new THREE.InstancedMesh(new THREE.BoxGeometry(1.18,.025,.035),cyan,profile.stations);
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1),axis=new THREE.Vector3(0,1,0);
 function place(obj,i,a,r,y){position.set(Math.sin(a)*r,y,Math.cos(a)*r);q.setFromAxisAngle(axis,a);matrix.compose(position,q,scale);obj.setMatrixAt(i,matrix);}
 for(let i=0;i<profile.stations;i++){
  const a=(i+.5)*Math.PI*2/profile.stations;
  place(columns,i,a,4.9,.22);place(desks,i,a,3.7,-.52);place(screens,i,a,3.98,-.14);place(rails,i,a,3.93,.15);
  const panel=mesh(new THREE.BoxGeometry(1.9,1.24,.09),glass,Math.sin(a)*4.82,.8,Math.cos(a)*4.82);
  panel.rotation.y=a;
  // These lines are decorative architectural detail, not measured values.
  const trim=mesh(new THREE.BoxGeometry(1.78,.026,.05),cyan,Math.sin(a)*4.75,1.42,Math.cos(a)*4.75);trim.rotation.y=a;
  const glow=mesh(new THREE.BoxGeometry(1.55,.025,.05),faint,Math.sin(a)*4.75,.4,Math.cos(a)*4.75);glow.rotation.y=a;
 }
 for(const o of [columns,desks,screens,rails]){o.instanceMatrix.needsUpdate=true;room.add(o);}
 // Open ceiling halo and warm architectural lighting.
 ring(3.65,.085,2.15,metal,Math.PI*1.45,Math.PI*.275);
 ring(3.61,.025,2.11,amber,Math.PI*1.45,Math.PI*.275);
 ring(2.18,.06,2.32,metal);ring(2.08,.024,2.26,cyan);
 const hemi=new THREE.HemisphereLight(0xc1e7ff,0x243140,2.0);room.add(hemi);
 const light=new THREE.DirectionalLight(0xffead1,2.4);light.position.set(4,8,6);room.add(light);
 const fill=new THREE.PointLight(0x72d9ff,18,12);fill.position.set(0,2,0);room.add(fill);
 return room;
}
function disposeCommandRoom(room){
 const geometries=new Set(),materials=new Set();
 room?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);if(o.isInstancedMesh)o.dispose();});
 for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
}

function bindHologram(){
 const root=document.getElementById('vaos-main-voice');
 const stage=document.getElementById('jarvis-hologram-stage');
 const toggle=document.getElementById('jarvis-hologram-toggle');
 const notice=document.getElementById('jarvis-hologram-notice');
 if(!root||!stage||!toggle||!notice)return;
 const quality=document.getElementById('jarvis-room-quality');
 const fullscreen=document.getElementById('jarvis-room-fullscreen');
 const hero=stage.closest('[data-jarvis-scene]');
 const shell=document.getElementById('control-shell');
 const viewport=hero?.closest('main')||hero;
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let manuallyOff=false,startedAutomatically=false;

 if(fullscreen&&viewport){fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement===viewport)await document.exitFullscreen();else await viewport.requestFullscreen();}catch{notice.textContent='Fullscreen is unavailable; the command room remains usable.';}});document.addEventListener('fullscreenchange',()=>{fullscreen.textContent=document.fullscreenElement===viewport?'Exit full screen':'Full screen';});if(!viewport.requestFullscreen)fullscreen.disabled=true;}
 let disposeScene=null,revision=0;
 function stop(message='3D off. Voice controls are unchanged.'){
  revision++;
  disposeScene?.();disposeScene=null;
  toggle.disabled=false;
  toggle.setAttribute('aria-pressed','false');
  toggle.textContent='Enter 3D command room';
  notice.textContent=message;
 }
 async function startRoom(){
  if(toggle.disabled)return;
  if(disposeScene){stop();return;}
  const current=++revision;
  toggle.disabled=true;
  notice.textContent='Loading local 3D visualization…';
  let renderer,geometry,material,ringGeometry,ringMaterial,room,core;
  let frame=0,observer,resizeObserver,intersection;
  let disposed=false,inView=true;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  function dispose(){
   if(disposed)return;
   disposed=true;
   if(frame)cancelAnimationFrame(frame);
   observer?.disconnect();resizeObserver?.disconnect();intersection?.disconnect();
   document.removeEventListener('visibilitychange',drawSoon);
   reduce.removeEventListener?.('change',drawSoon);
   window.removeEventListener('resize',resize);
   stage.removeEventListener('pointermove',pointer);stage.removeEventListener('pointerleave',resetPointer);
   renderer?.domElement.removeEventListener('webglcontextlost',lost);
   disposeCommandRoom(room);geometry?.dispose();material?.dispose();ringGeometry?.dispose();ringMaterial?.dispose();
   if(renderer){renderer.dispose();renderer.domElement.remove();}
  }
  function lost(event){event.preventDefault();stop('3D unavailable; the static visualization and voice controls remain available.');}
  let scene,camera,orb,rings,lastTime=null;
  let targetX=0,targetY=0,angleX=0,angleY=0,elapsed=0;
  function pointer(event){if(reduce.matches)return;const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;targetY=((event.clientX-b.left)/b.width-.5)*.9;targetX=((event.clientY-b.top)/b.height-.5)*-.65;drawSoon();}
  function resetPointer(){targetX=targetY=0;drawSoon();}
  function drawSoon(){
   if(!disposed&&inView&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);
  }
  function draw(time){
   frame=0;
   if(disposed||document.hidden||!inView)return;
   const profile=hologramProfile(root.dataset.voiceState,reduce.matches);
   const dt=lastTime===null?0:Math.min(.05,(time-lastTime)/1000);
   if(reduce.matches){angleX=angleY=targetX=targetY=0;}
   else{angleX+=(targetX-angleX)*.16;angleY+=(targetY-angleY)*.16;}
   const moving=!reduce.matches&&(Math.abs(targetX-angleX)>.002||Math.abs(targetY-angleY)>.002);
   lastTime=profile.active||moving?time:null;
   if(profile.active)elapsed+=dt*profile.speed;
   material.uniforms.uColor.value.setHex(profile.color);
   material.uniforms.uTime.value=elapsed;
   core.rotation.x=angleX;core.rotation.y=angleY;
   ringMaterial.color.setHex(profile.color);
   orb.scale.setScalar(profile.scale);
   if(profile.active){orb.rotation.y+=dt*profile.speed;rings.rotation.z+=dt*profile.speed*.45;}
   renderer.render(scene,camera);
   if(profile.active||moving)drawSoon();
  }
  function resize(){
   if(disposed||!renderer)return;
   const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);
   const gl=renderer.getContext(),dims=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
   const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),dims[0],dims[1]);
   if(!Number.isFinite(limit)||limit<=0)return;
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,limit/Math.max(width,height)));
   renderer.setSize(width,height,false);material.uniforms.uPixelRatio.value=renderer.getPixelRatio();camera.aspect=width/height;camera.updateProjectionMatrix();drawSoon();
  }
  try{
   const THREE=await import('./vendor/three.module.min.js');
   if(current!==revision)return;
   renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
   renderer.domElement.setAttribute('aria-hidden','true');
   const profile=commandRoomProfile(quality?.value);
   scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(46,1,.1,60);
   camera.position.set(0,3.7,9.7);camera.lookAt(0,.25,0);
   room=buildCommandRoom(THREE,profile);scene.add(room);
   core=new THREE.Group();core.position.y=.66;scene.add(core);
   const count=profile.particles,points=new Float32Array(count*3);
   for(let i=0;i<count;i++){
    const y=1-2*(i+.5)/count,angle=i*2.399963229728653,r=Math.sqrt(1-y*y);
    points.set([Math.cos(angle)*r,y,Math.sin(angle)*r],i*3);
   }
   geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
   material=new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0x70d5e5)},uTime:{value:0},uPixelRatio:{value:1}},
    vertexShader:`uniform float uTime;uniform float uPixelRatio;varying float vGlow;
     void main(){float wave=sin(position.y*9.0+position.x*5.0+uTime*2.0);vec3 p=position*(1.0+0.045*wave);vec4 mv=modelViewMatrix*vec4(p,1.0);vGlow=0.55+0.45*wave;gl_PointSize=clamp(12.0*uPixelRatio/max(1.0,-mv.z),1.0,12.0*uPixelRatio);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uColor;varying float vGlow;
     void main(){float r=length(gl_PointCoord-vec2(0.5));float a=1.0-smoothstep(0.04,0.5,r);gl_FragColor=vec4(uColor*(0.8+vGlow*0.45),a*(0.4+vGlow*0.5));}`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
   });
   orb=new THREE.Points(geometry,material);core.add(orb);
   ringGeometry=new THREE.TorusGeometry(1.35,.008,8,160);
   ringMaterial=new THREE.MeshBasicMaterial({color:0x70d5e5,transparent:true,opacity:.45});
   rings=new THREE.Group();
   for(const tilt of [.35,1.1,1.8]){
    const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.rotation.set(tilt,tilt*.7,0);rings.add(ring);
   }
   core.add(rings);stage.append(renderer.domElement);
   disposeScene=dispose;
   renderer.domElement.addEventListener('webglcontextlost',lost);
   observer=new MutationObserver(drawSoon);observer.observe(root,{attributes:true,attributeFilter: ['data-voice-state']});
   if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);}
   if(typeof IntersectionObserver!=='undefined'){intersection=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;lastTime=null;if(inView)drawSoon();});intersection.observe(stage);}
   document.addEventListener('visibilitychange',drawSoon);
   reduce.addEventListener?.('change',drawSoon);
   window.addEventListener('resize',resize,{passive:true});
   stage.addEventListener('pointermove',pointer,{passive:true});stage.addEventListener('pointerleave',resetPointer);
   resize();
   toggle.setAttribute('aria-pressed','true');toggle.textContent='Exit 3D room';
   notice.textContent='Conceptual room · visual core follows voice status. No microphone activation or live facility claim.';
  }catch{
   dispose();if(current===revision)stop('3D unavailable; the static visualization and voice controls remain available.');
  }finally{if(current===revision)toggle.disabled=false;}
 }
 function syncRoomVisibility(){
  const visible=!!shell&&!shell.hidden&&document.body.hasAttribute('data-jarvis-home');
  if(!visible){if(disposeScene||toggle.disabled)stop();startedAutomatically=false;return;}
  if(!reduceMotion.matches&&!manuallyOff&&!startedAutomatically&&!disposeScene&&!toggle.disabled){
   startedAutomatically=true;void startRoom();
  }
 }
 toggle.addEventListener('click',()=>{manuallyOff=!!disposeScene;void startRoom();});
 quality?.addEventListener('change',()=>{if(disposeScene){stop();void startRoom();}});
 const roomVisibility=new MutationObserver(syncRoomVisibility);
 if(shell)roomVisibility.observe(shell,{attributes:true,attributeFilter:['hidden']});
 roomVisibility.observe(document.body,{attributes:true,attributeFilter:['data-jarvis-home']});
 syncRoomVisibility();
 window.addEventListener('pagehide',()=>{roomVisibility.disconnect();stop();});
 window.addEventListener('pageshow',event=>{if(event.persisted){startedAutomatically=false;if(shell)roomVisibility.observe(shell,{attributes:true,attributeFilter:['hidden']});roomVisibility.observe(document.body,{attributes:true,attributeFilter:['data-jarvis-home']});syncRoomVisibility();}});
}
if(typeof document!=='undefined')bindHologram();
