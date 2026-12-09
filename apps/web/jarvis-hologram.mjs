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

/** Adaptive GPU budget: bounded physical pixels, optional static architectural shadows. */
export function cinematicRenderBudget(width,height,dpr=1,quality='auto',limit=16384){
 const w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1);
 const tier=['auto','high','ultra'].includes(quality)?quality:'auto';
 const phone=w<600;
 const cap=phone?1.25:tier==='ultra'?2:tier==='high'?1.75:1.5;
 const pixelRatio=Math.min(Math.max(.1,Number(dpr)||1),cap,Math.sqrt(3200000/(w*h)),Math.max(1,Number(limit)||1)/Math.max(w,h));
 return {pixelRatio,shadows:!phone&&tier!=='auto'};
}
export function commandRoomStations(links=[]){
 return Array.from({length:8},(_,i)=>{
  const angle=(i+.5)*Math.PI/4;
  return {index:i,angle,front:Math.cos(angle)>0,label:String(links[i]?.label||'Workspace').slice(0,48),description:String(links[i]?.description||'Open workspace').slice(0,96)};
 });
}
export function commandRoomCamera(width,height){
 const aspect=Math.max(.4,Math.min(4,(Number(width)||1)/Math.max(1,Number(height)||1)));
 return {eye:[0,2.55,12.5],target:[0,.55,0],fov:aspect<1?62:aspect<1.6?48:39};
}
function roomCanvas(width,height){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('ROOM_TEXTURE_UNAVAILABLE');
 return {canvas,ctx};
}
function roomDisplayTexture(THREE,station){
 const {canvas,ctx}=roomCanvas(768,384);
 const bg=ctx.createLinearGradient(0,0,768,384);bg.addColorStop(0,'#102c42');bg.addColorStop(1,'#040d17');
 ctx.fillStyle=bg;ctx.fillRect(0,0,768,384);
 ctx.strokeStyle='#286070';ctx.lineWidth=1;
 for(let x=24;x<768;x+=36){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,384);ctx.stroke();}
 for(let y=24;y<384;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(768,y);ctx.stroke();}
 ctx.fillStyle='#0a1a27';ctx.fillRect(18,18,732,348);
 ctx.strokeStyle='#4a99b2';ctx.lineWidth=2;ctx.strokeRect(18,18,732,348);
 ctx.fillStyle='#87eaff';ctx.font='600 20px sans-serif';ctx.fillText('VAOS / WORKSPACE '+String(station.index+1).padStart(2,'0'),42,62);
 ctx.fillStyle='#e4f5ff';ctx.font='600 42px sans-serif';ctx.fillText(station.label,42,124,680);
 ctx.fillStyle='#a9c7d5';ctx.font='25px sans-serif';ctx.fillText(station.description,42,172,680);
 // Decorative navigation glyph, deliberately not a chart or invented measurement.
 ctx.save();ctx.translate(150,266);ctx.strokeStyle='#5db5cc';ctx.lineWidth=3;
 for(const radius of [31,45,62]){ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(18,0);ctx.lineTo(4,-13);ctx.moveTo(18,0);ctx.lineTo(4,13);ctx.stroke();ctx.restore();
 ctx.fillStyle='#78e4f4';ctx.font='600 26px sans-serif';ctx.fillText('OPEN WORKSPACE',252,274);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function roomEnvironment(THREE,renderer){
 const {canvas,ctx}=roomCanvas(512,256);
 const sky=ctx.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#94b3c0');sky.addColorStop(.37,'#3e647b');sky.addColorStop(.62,'#172432');sky.addColorStop(1,'#08101a');
 ctx.fillStyle=sky;ctx.fillRect(0,0,512,256);
 for(const [x,y,r,color] of [[65,55,78,'#fff1cf'],[290,75,66,'#a5e8ff'],[440,130,55,'#68b9d4']]){
  const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,color);glow.addColorStop(1,'#0000');ctx.fillStyle=glow;ctx.fillRect(0,0,512,256);
 }
 const texture=new THREE.CanvasTexture(canvas);texture.mapping=THREE.EquirectangularReflectionMapping;texture.colorSpace=THREE.SRGBColorSpace;
 const generator=new THREE.PMREMGenerator(renderer);
 try{return generator.fromEquirectangular(texture);}finally{texture.dispose();generator.dispose();}
}
/* Small deterministic, linear-data textures for physically based surface detail.
   No external assets, network requests or simulated operational data. */
function roomMaterialTexture(THREE,kind){
 const {canvas,ctx}=roomCanvas(128,128);
 const pixels=ctx.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const hash=((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)%29;
  const grain=kind==='metal'?118+((y*17)%23)+hash*.22:112+hash*1.3;
  const offset=(y*128+x)*4,value=Math.round(grain);
  pixels.data[offset]=pixels.data[offset+1]=pixels.data[offset+2]=value;
  pixels.data[offset+3]=255;
 }
 ctx.putImageData(pixels,0,0);
 const t=new THREE.CanvasTexture(canvas);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;
 t.repeat.set(kind==='metal'?2:5,kind==='metal'?2:5);
 return t;
}
/** Detailed conceptual architectural scene, not surveyed geometry or live telemetry. */
function buildCommandRoom(THREE,profile,stations){
 const room=new THREE.Group();room.userData.pickables=[];
 const metal=new THREE.MeshStandardMaterial({color:0x687985,metalness:.84,roughness:.37});
 const dark=new THREE.MeshStandardMaterial({color:0x26333e,metalness:.64,roughness:.43});
 const floor=new THREE.MeshStandardMaterial({color:0x37434a,metalness:.28,roughness:.72});
 const trim=new THREE.MeshStandardMaterial({color:0x9aaeb7,metalness:.91,roughness:.34});
 const brushed=roomMaterialTexture(THREE,'metal'),floorGrain=roomMaterialTexture(THREE,'floor');
 for(const surface of [metal,trim]){surface.bumpMap=brushed;surface.bumpScale=.012;}
 floor.bumpMap=floorGrain;floor.bumpScale=.018;
 const seat=new THREE.MeshStandardMaterial({color:0x141c24,metalness:.12,roughness:.85});
 const cyan=new THREE.MeshBasicMaterial({color:0x8be9ff,toneMapped:false});
 const amber=new THREE.MeshBasicMaterial({color:0xffd6a0,toneMapped:false});
 const faint=new THREE.MeshBasicMaterial({color:0x477487,transparent:true,opacity:.58});
 const mesh=(g,m,x,y,z,parent=room)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 const disc=(r,h,y,m)=>mesh(new THREE.CylinderGeometry(r,r,h,profile.segments),m,0,y,0);
 function ring(r,t,y,m,arc=Math.PI*2,angle=0){const o=mesh(new THREE.TorusGeometry(r,t,8,profile.segments,arc),m,0,y,0);o.rotation.set(-Math.PI/2,0,angle);return o;}
 function rounded(w,h,d,r=.04){
  const s=new THREE.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:5});g.translate(0,0,-d/2);return g;
 }
 disc(5.68,.24,-1.28,metal);disc(5.55,.06,-1.13,floor);
 // Radial floor seams and double illuminated walkways.
 const seams=[];
 for(let i=0;i<48;i++){const a=i*Math.PI/24;for(const [inner,outer] of [[2.04,3.22],[3.34,4.38],[4.49,5.49]])seams.push(Math.sin(a)*inner,-1.092,Math.cos(a)*inner,Math.sin(a)*outer,-1.092,Math.cos(a)*outer);}
 const seamGeometry=new THREE.BufferGeometry();seamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(seams,3));
 room.add(new THREE.LineSegments(seamGeometry,new THREE.LineBasicMaterial({color:0x111f2b,transparent:true,opacity:.72})));
 for(const r of [2.02,2.12,3.22,3.32,4.38,4.48,5.48])ring(r,.012,-1.08,r===2.12||r===4.48?cyan:faint);
 disc(1.94,.20,-.96,metal);disc(1.79,.13,-.79,dark);disc(1.55,.12,-.66,trim);disc(1.32,.10,-.55,dark);
 ring(1.88,.035,-.84,amber);ring(1.74,.018,-.70,cyan);ring(1.52,.035,-.58,cyan);ring(1.28,.018,-.49,amber);
 // Soft procedural projection volume. This is a visual effect, not a sensor reading.
 const beam=new THREE.ShaderMaterial({
  uniforms:{uBeamColor:{value:new THREE.Color(0x79dfff)}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform vec3 uBeamColor;varying vec2 vUv;
   void main(){float fade=smoothstep(0.0,0.16,vUv.y)*(1.0-smoothstep(0.60,1.0,vUv.y));
   float rays=0.50+0.50*pow(abs(sin(vUv.x*37.6991)),3.0);
   gl_FragColor=vec4(uBeamColor,fade*(0.025+0.075*rays));}`,
  transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending
 });
 mesh(new THREE.CylinderGeometry(.16,.84,1.72,32,1,true),beam,0,.38,0);
 // Instanced console supports and repeated architectural ribs.
 const legs=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,.52,.20),metal,16);
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3(1,1,1),axis=new THREE.Vector3(0,1,0);
 function place(o,i,p,a){position.set(...p);quaternion.setFromAxisAngle(axis,a);matrix.compose(position,quaternion,scale);o.setMatrixAt(i,matrix);}
 const deskGeo=rounded(1.55,.14,.69),screenGeo=rounded(.82,.40,.055),screenPlane=new THREE.PlaneGeometry(.77,.35),rearGeo=rounded(2.25,1.30,.13),rearPlane=new THREE.PlaneGeometry(2.14,1.19);
 const chairGeo=rounded(.45,.48,.12,.07);
 for(const s of stations){
  const {angle:a,index:i,front}=s,si=Math.sin(a),co=Math.cos(a);
  const desk=new THREE.Group();desk.position.set(si*3.76,-.60,co*3.76);desk.rotation.y=a;room.add(desk);
  mesh(deskGeo,dark,0,0,0,desk);
  mesh(new THREE.BoxGeometry(1.48,.026,.68),trim,0,.083,0,desk);
  mesh(new THREE.BoxGeometry(1.44,.012,.025),amber,0,.10,-.32,desk);
  for(const side of [-1,1]){
   const x=side*.56;place(legs,i*2+(side===1?1:0),[si*3.76+co*x,-.84,co*3.76-si*x],a);
  }
  const display=new THREE.MeshBasicMaterial({map:roomDisplayTexture(THREE,s),toneMapped:false});
  const monitor=new THREE.Group();monitor.position.set(0,front?.20:.31,.20);monitor.rotation.x=front?-.36:-.12;desk.add(monitor);
  mesh(screenGeo,metal,0,0,0,monitor);
  const screen=mesh(screenPlane,display,0,0,-.047,monitor);screen.rotation.y=Math.PI;screen.userData.stationIndex=i;room.userData.pickables.push(screen);
  mesh(new THREE.BoxGeometry(.09,.12,.08),metal,0,-.13,.02,monitor);
  mesh(new THREE.BoxGeometry(.54,.025,.19),seat,0,.10,-.18,desk);
  // Low-profile chair, feet and seat back retain the circular working environment.
  const chair=new THREE.Group();chair.position.set(si*4.47,-.78,co*4.47);chair.rotation.y=a;room.add(chair);
  mesh(new THREE.CylinderGeometry(.21,.25,.05,16),metal,0,-.27,0,chair);
  mesh(new THREE.CylinderGeometry(.045,.055,.27,12),trim,0,-.13,0,chair);
  mesh(new THREE.BoxGeometry(.46,.085,.45),seat,0,0,0,chair);
  mesh(chairGeo,seat,0,.25,.19,chair);
  if(!front){
   const wall=new THREE.Group();wall.position.set(si*5.15,.89,co*5.15);wall.rotation.y=a;room.add(wall);
   mesh(rounded(2.50,2.85,.20,.08),dark,0,.25,.13,wall);
   mesh(rearGeo,trim,0,.18,-.06,wall);
   const panel=mesh(rearPlane,display,0,.18,-.145,wall);panel.rotation.y=Math.PI;panel.userData.stationIndex=i;room.userData.pickables.push(panel);
   for(const x of [-1.16,1.16])mesh(new THREE.BoxGeometry(.055,2.8,.22),metal,x,.25,0,wall);
   for(const y of [-.68,1.03])mesh(new THREE.BoxGeometry(2.26,.022,.035),y>0?cyan:amber,0,y,-.18,wall);
   // Layered architectural ventilation detail beneath the display.
   for(let n=0;n<5;n++)mesh(new THREE.BoxGeometry(1.98,.026,.04),trim,0,-.85-n*.07,-.05,wall);
  }
 }
 legs.instanceMatrix.needsUpdate=true;room.add(legs);
 // Ceiling architecture lifted above the visual core, no heavy ring across its face.
 ring(4.92,.12,3.18,metal,Math.PI*1.45,Math.PI*.275);
 ring(4.80,.026,3.10,amber,Math.PI*1.45,Math.PI*.275);
 ring(3.62,.075,3.30,dark);ring(3.49,.023,3.22,cyan);
 ring(2.23,.09,3.42,trim);ring(2.10,.024,3.34,amber);
 const hemi=new THREE.HemisphereLight(0xe5edf2,0x333b43,1.15);room.add(hemi);
 const key=new THREE.DirectionalLight(0xffefda,2.5);key.position.set(-3,7,4);
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:22});
 key.shadow.normalBias=.035;key.shadow.bias=-.00015;room.add(key);
 const fill=new THREE.PointLight(0x9bd9ec,17,12);fill.position.set(0,2.4,0);room.add(fill);
 const rim=new THREE.DirectionalLight(0xc3e4f0,1.35);rim.position.set(3,3,-6);room.add(rim);
 // Opaque architectural geometry participates in shadows; translucent HUD and display surfaces do not.
 room.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial){o.castShadow=o.material!==floor;o.receiveShadow=true;}});
 return room;
}
function disposeCommandRoom(room){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 room?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const key of ['map','emissiveMap','roughnessMap','normalMap','bumpMap'])if(m[key])textures.add(m[key]);}if(o.isInstancedMesh)o.dispose();if(o.isLight&&o.shadow)o.shadow.dispose();});
 for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const texture of textures)texture.dispose();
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
 // Spatial navigation initializes once on capable desktop layouts; explicit controls remain available.

 if(fullscreen&&viewport){fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement===viewport)await document.exitFullscreen();else await viewport.requestFullscreen();}catch{notice.textContent='Fullscreen is unavailable; the command room remains usable.';}});document.addEventListener('fullscreenchange',()=>{fullscreen.textContent=document.fullscreenElement===viewport?'Exit full screen':'Full screen';});if(!viewport.requestFullscreen)fullscreen.disabled=true;}
 let disposeScene=null,revision=0,autoStarted=false;
 function stop(message='3D off. Voice controls are unchanged.'){
  revision++;
  disposeScene?.();disposeScene=null;
  toggle.disabled=false;
  toggle.setAttribute('aria-pressed','false');
  toggle.textContent='Open 3D navigation';
  notice.textContent=message;
 }
 async function startRoom(){
  if(toggle.disabled)return;
  if(disposeScene){stop();return;}
  const current=++revision;
  toggle.disabled=true;
  notice.textContent='Loading local 3D visualization…';
  let renderer,geometry,material,ringGeometry,ringMaterial,room,core,environmentTarget,raycaster,pointerNdc;
  const stationLinks=[...document.querySelectorAll('.jarvis-room-stations a')];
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
   stage.removeEventListener('pointermove',pointer);stage.removeEventListener('pointerleave',resetPointer);stage.removeEventListener('click',selectStation);stage.style.cursor='';
   renderer?.domElement.removeEventListener('webglcontextlost',lost);
   disposeCommandRoom(room);environmentTarget?.dispose();geometry?.dispose();material?.dispose();ringGeometry?.dispose();ringMaterial?.dispose();
   if(renderer){renderer.dispose();renderer.domElement.remove();}
  }
  function lost(event){event.preventDefault();stop('3D unavailable; dashboard controls remain available.');}
  let scene,camera,orb,rings,lastTime=null;
  let targetX=0,targetY=0,angleX=0,angleY=0,elapsed=0;
  function stationHit(event){
   const b=stage.getBoundingClientRect();if(!raycaster||!b.width||!b.height)return null;
   pointerNdc.set((event.clientX-b.left)/b.width*2-1,-(event.clientY-b.top)/b.height*2+1);
   raycaster.setFromCamera(pointerNdc,camera);return raycaster.intersectObjects(room.userData.pickables,false)[0]?.object||null;
  }
  function selectStation(event){const hit=stationHit(event);if(hit)stationLinks[hit.userData.stationIndex]?.click();}
  function pointer(event){stage.style.cursor=stationHit(event)?'pointer':'';if(reduce.matches)return;const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;targetY=((event.clientX-b.left)/b.width-.5)*.7;targetX=((event.clientY-b.top)/b.height-.5)*-.45;drawSoon();}
  function resetPointer(){stage.style.cursor='';targetX=targetY=0;drawSoon();}
  function drawSoon(){
   if(!disposed&&inView&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);
  }
  function draw(time){
   frame=0;
   if(disposed||document.hidden||!inView)return;
   const profile=hologramProfile(root.dataset.voiceState,reduce.matches);
   const dt=lastTime===null?0:Math.min(.05,(time-lastTime)/1000);
   if(reduce.matches){angleX=angleY=targetX=targetY=0;}
   else{const blend=lastTime===null?.18:1-Math.exp(-Math.max(dt,.001)*11);angleX+=(targetX-angleX)*blend;angleY+=(targetY-angleY)*blend;}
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
   const budget=cinematicRenderBudget(width,height,window.devicePixelRatio||1,quality?.value,limit);
   renderer.shadowMap.enabled=budget.shadows;renderer.shadowMap.needsUpdate=budget.shadows;
   renderer.setPixelRatio(budget.pixelRatio);
   renderer.setSize(width,height,false);material.uniforms.uPixelRatio.value=renderer.getPixelRatio();const framing=commandRoomCamera(width,height);camera.aspect=width/height;camera.fov=framing.fov;camera.position.set(...framing.eye);camera.lookAt(...framing.target);camera.updateProjectionMatrix();drawSoon();
  }
  try{
   const THREE=await import('./vendor/three.module.min.js');
   if(current!==revision)return;
   renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
   renderer.domElement.setAttribute('aria-hidden','true');
   renderer.outputColorSpace=THREE.SRGBColorSpace;
   renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
   renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
   const profile=commandRoomProfile(quality?.value);
   scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0b1018,.022);camera=new THREE.PerspectiveCamera(39,1,.1,60);
   const stations=commandRoomStations(stationLinks.map(link=>({label:link.querySelector('strong')?.textContent,description:link.querySelector('small')?.textContent})));
   try{environmentTarget=roomEnvironment(THREE,renderer);scene.environment=environmentTarget.texture;}catch{/* Direct scene lighting remains available. */}
   room=buildCommandRoom(THREE,profile,stations);scene.add(room);
   raycaster=new THREE.Raycaster();pointerNdc=new THREE.Vector2();
   core=new THREE.Group();core.position.y=.85;scene.add(core);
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
   stage.addEventListener('pointermove',pointer,{passive:true});stage.addEventListener('pointerleave',resetPointer);stage.addEventListener('click',selectStation);
   resize();
   toggle.setAttribute('aria-pressed','true');toggle.textContent='Exit 3D room';
   notice.textContent='Conceptual 3D navigation · select a station to open its workspace.';
  }catch{
   dispose();if(current===revision)stop('3D unavailable; dashboard controls remain available.');
  }finally{if(current===revision)toggle.disabled=false;}
 }
 function syncRoomVisibility(){
  const visible=!!shell&&!shell.hidden&&document.body.hasAttribute('data-jarvis-home');
  if(!visible){if(disposeScene||toggle.disabled)stop();return;}
  if(!autoStarted&&!disposeScene&&!toggle.disabled&&window.matchMedia('(min-width:1100px) and (min-height:650px) and (prefers-reduced-motion: no-preference)').matches){autoStarted=true;void startRoom();}
 }
 toggle.addEventListener('click',()=>{autoStarted=true;void startRoom();});
 quality?.addEventListener('change',()=>{if(disposeScene){stop();void startRoom();}});
 const roomVisibility=new MutationObserver(syncRoomVisibility);
 if(shell)roomVisibility.observe(shell,{attributes:true,attributeFilter:['hidden']});
 roomVisibility.observe(document.body,{attributes:true,attributeFilter:['data-jarvis-home']});
 syncRoomVisibility();
 window.addEventListener('pagehide',()=>{roomVisibility.disconnect();stop();});
 window.addEventListener('pageshow',event=>{if(event.persisted){if(shell)roomVisibility.observe(shell,{attributes:true,attributeFilter:['hidden']});roomVisibility.observe(document.body,{attributes:true,attributeFilter:['data-jarvis-home']});syncRoomVisibility();}});
}
if(typeof document!=='undefined')bindHologram();
