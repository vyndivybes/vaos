import {createCommandXR} from './factory-command-v5-xr.mjs';
import {COMMAND_AISLES,COMMAND_FACILITIES,COMMAND_MATERIAL_FLOW,buildCommandFacilities,buildCommandShell,getCommandFacility} from './factory-command-v5-facilities.mjs';
import {assessFactoryFirstFrame,describeFactoryFirstFrame} from './factory-twin-frame-health.mjs';
import {stepFactoryCamera,clampFactoryCamera} from './factory-twin-cinematic.mjs';

function addTwoLineEquipmentPack(THREE,plant){
 const pack=new THREE.Group();pack.name='twoLineEquipmentPack';
 const craneMat=new THREE.MeshStandardMaterial({color:0xf59e0b,metalness:0.45,roughness:0.35});
 const steelMat=new THREE.MeshStandardMaterial({color:0x64748b,metalness:0.75,roughness:0.3});
 const robotMat=new THREE.MeshStandardMaterial({color:0xea580c,metalness:0.35,roughness:0.32});
 const rollerMat=new THREE.MeshStandardMaterial({color:0x94a3b8,metalness:0.8,roughness:0.25});
 const girder=new THREE.Mesh(new THREE.BoxGeometry(8.5,0.28,0.42),craneMat);girder.position.set(-0.5,4.15,-5.2);pack.add(girder);
 const trolley=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.35,0.65),steelMat);trolley.position.set(0.4,3.92,-5.2);pack.add(trolley);
 const hoist=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.3,8),steelMat);hoist.position.set(0.4,3.15,-5.2);pack.add(hoist);
 for(const z of [-1.2,1.6]){
  const bed=new THREE.Mesh(new THREE.BoxGeometry(11.5,0.12,0.95),steelMat);bed.position.set(-1.5,0.72,z);pack.add(bed);
  for(let x=-6.8;x<=3.8;x+=0.65){
   const r=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.88,8),rollerMat);
   r.rotation.x=Math.PI/2;r.position.set(x,0.81,z);pack.add(r);
  }
 }
 for(const [rx,rz] of [[6.8,-3.2],[9.4,2.8]]){
  const base=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.4,0.35,12),steelMat);base.position.set(rx,0.18,rz);pack.add(base);
  const arm1=new THREE.Mesh(new THREE.BoxGeometry(0.22,1.15,0.22),robotMat);arm1.position.set(rx,0.88,rz);arm1.rotation.z=0.22;pack.add(arm1);
  const arm2=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.18,0.18),robotMat);arm2.position.set(rx+0.35,1.42,rz);arm2.rotation.z=-0.35;pack.add(arm2);
 }
 for(let i=0;i<3;i++){
  const rig=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.35,0.75),steelMat);
  rig.position.set(5.2+i*1.6,0.68,5.6);pack.add(rig);
 }
 plant.add(pack);
}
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
 return {select:place,mountCadMesh:()=>({mounted:false,reason:'FALLBACK_BLUEPRINT'}),setQuality:()=>{},setPlaying:()=>{},setOverlayMode:()=>{},setLightingMode:()=>{},reset:()=>place('overview'),dispose:()=>{}};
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
 scene.background=new THREE.Color(0x0f1e27);
 scene.fog=new THREE.FogExp2(0x0f1e27,.011);
 const facilities=COMMAND_FACILITIES.map(z=>({...z,group:new THREE.Group()}));
 const camera=new THREE.PerspectiveCamera(45,1,.1,130);
 const geometrySet=new Set(),materialSet=new Set(),textureSet=new Set(),selectable=[];
 const maxAnisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);
 const makeCanvasTexture=(size,drawFn,{repeatX=1,repeatY=1,color=true}={})=>{
  const canvas=document.createElement('canvas');
  canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  drawFn(ctx,size);
  const tex=new THREE.CanvasTexture(canvas);
  if(color)tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=THREE.RepeatWrapping;tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(repeatX,repeatY);
  tex.anisotropy=maxAnisotropy;
  textureSet.add(tex);
  return tex;
 };
 const concreteTex=makeCanvasTexture(256,(ctx,s)=>{
  const pixels=ctx.createImageData(s,s);
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
   const fine=((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)%19;
   const coarse=((Math.imul((x>>3)+1,83492791)^Math.imul((y>>3)+1,2971215073))>>>0)%13;
   const v=113+fine+coarse,offset=(y*s+x)*4;
   pixels.data[offset]=v;pixels.data[offset+1]=v+3;pixels.data[offset+2]=v+5;pixels.data[offset+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  ctx.strokeStyle='rgba(36,46,52,0.34)';ctx.lineWidth=2;
  ctx.strokeRect(1,1,s-2,s-2);
  ctx.beginPath();ctx.moveTo(0,s/2);ctx.lineTo(s,s/2);ctx.moveTo(s/2,0);ctx.lineTo(s/2,s);ctx.stroke();
 },{repeatX:7,repeatY:4});
 // Worn Concrete Floor 001 by Poly Haven (CC0). Keep the procedural map as fallback.
 if(concreteTex){
  const image=new Image();
  image.onload=()=>{
   const canvas=concreteTex.image;
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
   concreteTex.needsUpdate=true;
  };
  image.src=new URL('./assets/factory-concrete-polyhaven.jpg',import.meta.url).href;
 }
 const epoxyTex=makeCanvasTexture(128,(ctx,s)=>{
  ctx.fillStyle='#869a94';ctx.fillRect(0,0,s,s);
  for(let i=0;i<220;i++){
   ctx.fillStyle=i%2?'rgba(255,255,255,0.06)':'rgba(18,34,36,0.08)';
   ctx.fillRect((i*41)%s,(i*89)%s,2,2);
  }
  ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1;
  ctx.strokeRect(.5,.5,s-1,s-1);
 },{repeatX:4,repeatY:3});
 const metalBump=makeCanvasTexture(128,(ctx,s)=>{
  const pixels=ctx.createImageData(s,s);
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
   const fine=((Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0)%9;
   const v=116+((y*19)%23)+fine,offset=(y*s+x)*4;
   pixels.data[offset]=pixels.data[offset+1]=pixels.data[offset+2]=v;pixels.data[offset+3]=255;
  }
  ctx.putImageData(pixels,0,0);
 },{repeatX:2,repeatY:2,color:false});
 const hazardTex=makeCanvasTexture(128,(ctx,s)=>{
  ctx.fillStyle='#d8b44c';ctx.fillRect(0,0,s,s);
  ctx.fillStyle='#232a2e';
  for(let i=-s;i<s*2;i+=32){
   ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+16,0);ctx.lineTo(i-s+16,s);ctx.lineTo(i-s,s);ctx.closePath();ctx.fill();
  }
 },{repeatX:2,repeatY:1});
 // Procedural industrial skylight/high-bay environment for crisp PBR reflections.
 let envRT=null;
 try{
  const pmrem=new THREE.PMREMGenerator(renderer);
  const envScene=new THREE.Scene();
  envScene.background=new THREE.Color(0x162732);
  const ceilMat=new THREE.MeshBasicMaterial({color:0xdff4ff});
  const warmMat=new THREE.MeshBasicMaterial({color:0xffebd2});
  const coolMat=new THREE.MeshBasicMaterial({color:0x66b8d8});
  const stripGeo=new THREE.PlaneGeometry(14,1.8);
  for(const z of [-6,0,6]){
   const s=new THREE.Mesh(stripGeo,ceilMat);s.position.set(0,10,z);s.rotation.x=Math.PI/2;envScene.add(s);
  }
  const sideGeo=new THREE.PlaneGeometry(18,5);
  const wPanel=new THREE.Mesh(sideGeo,warmMat);wPanel.position.set(-14,4,2);wPanel.rotation.y=Math.PI/2;envScene.add(wPanel);
  const cPanel=new THREE.Mesh(sideGeo,coolMat);cPanel.position.set(14,4,-2);cPanel.rotation.y=-Math.PI/2;envScene.add(cPanel);
  envRT=pmrem.fromScene(envScene,.04);
  scene.environment=envRT.texture;
  if('environmentIntensity' in scene)scene.environmentIntensity=.72;
  stripGeo.dispose();sideGeo.dispose();ceilMat.dispose();warmMat.dispose();coolMat.dispose();pmrem.dispose();
 }catch{}
 const material=(color,opt={})=>{
  const {kind,...rest}=opt;
  if(kind==='glass'&&THREE.MeshPhysicalMaterial){
   return new THREE.MeshPhysicalMaterial({
    color,roughness:.12,metalness:.06,clearcoat:1,clearcoatRoughness:.08,reflectivity:.9,
    transparent:true,opacity:.36,depthWrite:false,...rest
   });
  }
  const params={color,metalness:.36,roughness:.5,...rest};
  if(kind==='concrete'&&concreteTex){params.map=concreteTex;params.bumpMap=concreteTex;params.bumpScale=.018}
  else if(kind==='epoxy'&&epoxyTex){params.map=epoxyTex;params.bumpMap=epoxyTex;params.bumpScale=.008}
  else if(kind==='metal'&&metalBump){params.bumpMap=metalBump;params.bumpScale=.012}
  else if(kind==='hazard'&&hazardTex){params.map=hazardTex}
  return new THREE.MeshStandardMaterial(params);
 };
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
 renderer.toneMappingExposure=1.08;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 renderer.domElement.setAttribute('aria-hidden','true');
 renderer.domElement.tabIndex=-1;
 host.append(renderer.domElement);
 const ambient=new THREE.HemisphereLight(0xe5edf2,0x30383c,1.1);
 scene.add(ambient);
 const key=new THREE.DirectionalLight(0xfff5e9,2.55);
 key.position.set(-7,19,11);scene.add(key);
 key.castShadow=true;
 key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-17.5,right:17.5,top:11.5,bottom:-11.5,near:.5,far:48});
 key.shadow.camera.updateProjectionMatrix();
 key.shadow.bias=-.0004;
 key.shadow.normalBias=.025;
 const fill=new THREE.DirectionalLight(0xb9d5e0,.86);
 fill.position.set(13,10,-8);scene.add(fill);
 // Wing accent lighting: crisp cool clean-room bounce + warm finishing bay bounce.
 const cleanLight=new THREE.PointLight(0x8be8e0,3.2,16,1.6);
 cleanLight.position.set(-8.2,4.4,-2.5);scene.add(cleanLight);
 const finishLight=new THREE.PointLight(0xffdfb8,2.8,16,1.6);
 finishLight.position.set(8.2,4.4,-1.2);scene.add(finishLight);
 const box=(w,h,d,x,y,z,mat,g=scene)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,g);
 const cylinder=(diameter,length,x,y,z,mat,g)=>{
  const geometry=new THREE.CylinderGeometry(diameter/2,diameter/2,length,32);
  geometry.rotateZ(Math.PI/2);
  return add(geometry,mat,x,y,z,g);
 };
 buildCommandShell({box,material});
 const aisle=material(0x4b5960,{kind:'concrete',roughness:.84,metalness:.04});
 const line=material(0xd8b454,{roughness:.5,metalness:.1});
 for(const z of COMMAND_AISLES){
  box(28.8,.018,1.35,0,-.015,z,aisle);
  for(const side of [-1,1])box(28.8,.014,.036,0,.002,z+side*.64,line);
  for(const x of [-11,-6,-1,4,9,13])box(.42,.012,.03,x,.003,z,line);
 }
 const segment=(a,b,radius,mat,group)=>{
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b);
  const direction=to.clone().sub(from);
  const center=from.clone().lerp(to,.5);
  const mesh=add(new THREE.CylinderGeometry(radius,radius,direction.length(),12),mat,...center.toArray(),group);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
 };
 const wheel=(x,y,z,mat,group)=>add(new THREE.TorusGeometry(.34,.034,10,24),mat,x,y,z,group);
 for(const facility of facilities)scene.add(facility.group);
 const trim=facilities.find(zone=>zone.id==='frame-dressing');
 let trimModel=null,trimMixer=null,trimClock=0,trimState=null,trimClipTime=null;
 const trimActions=new Map();
 if(trim){
  try{
   const trimAsset=await import('./factory-command-v5-trim-asset.mjs');
   trimClipTime=trimAsset.trimClipTime;
   const {scene:model,animations}=await trimAsset.loadTrimAsset();
   const bounds=new THREE.Box3().setFromObject(model);
   const size=bounds.getSize(new THREE.Vector3());
   const centre=bounds.getCenter(new THREE.Vector3());
   if(!bounds.isEmpty()&&size.x<=trim.w-.2&&size.z<=trim.d-.2){
    model.name=trimAsset.TRIM_ASSET_LABEL;
    model.position.set(trim.x-centre.x,-bounds.min.y,trim.z-centre.z);
    model.traverse(part=>{
     if(!part.isMesh)return;
     part.castShadow=part.receiveShadow=true;
     part.userData={zoneId:trim.id,equipment:true,representative:true};
     selectable.push(part);
    });
    trim.group.add(model);
    trimModel=model;
    trimMixer=new THREE.AnimationMixer(model);
    for(const clip of animations){
     const action=trimMixer.clipAction(clip);
     action.play();action.paused=true;
     trimActions.set(clip.name,action);
    }
   }
  }catch{/* The procedural dressing station remains available. */}
 }
 host.dataset.trimAsset=trimModel?'representative':'procedural';
 buildCommandFacilities({box,cylinder,segment,wheel,material,zones:facilities,selectable,trimModel});

 const labels=[];
 for(const room of facilities){
  const label=document.createElement('canvas');
  label.width=512;label.height=88;
  const ctx=label.getContext('2d');
  if(!ctx)continue;
  const step=COMMAND_MATERIAL_FLOW.indexOf(room.id)+1;
  const hex='#'+room.color.toString(16).padStart(6,'0');
  ctx.fillStyle='#16242c';
  ctx.fillRect(0,0,label.width,label.height);
  ctx.fillStyle=hex;
  ctx.fillRect(0,0,14,label.height);
  ctx.strokeStyle='rgba(170,218,238,0.28)';ctx.lineWidth=3;
  ctx.strokeRect(2,2,label.width-4,label.height-4);
  ctx.fillStyle='#eef9ff';ctx.font='600 38px system-ui,sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText((step?step+' · ':'')+room.label,264,44,470);
  const texture=new THREE.CanvasTexture(label);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=maxAnisotropy;
  const sign=add(new THREE.PlaneGeometry(3.47,.44),new THREE.MeshBasicMaterial({map:texture}),
   room.x,.018,room.z+1.22,room.group);
  sign.rotation.x=-Math.PI/2;
  sign.castShadow=false;
  labels.push(texture);
 }
 // 13-stage material-flow route and luminous carrier pulses.
 const flowPoints=[];
 for(const id of COMMAND_MATERIAL_FLOW){
  const r=getCommandFacility(id);
  if(r)flowPoints.push(new THREE.Vector3(r.x,.032,r.z));
 }
 const flowLengths=[0];
 for(let i=1;i<flowPoints.length;i++){
  flowLengths.push(flowLengths[i-1]+flowPoints[i-1].distanceTo(flowPoints[i]));
 }
 const totalFlowLength=flowLengths[flowLengths.length-1]||1;
 const sampleFlow=t=>{
  const target=((t%1)+1)%1*totalFlowLength;
  let i=1;
  while(i<flowLengths.length-1&&flowLengths[i]<target)i++;
  const segLen=Math.max(.001,flowLengths[i]-flowLengths[i-1]);
  const alpha=(target-flowLengths[i-1])/segLen;
  return flowPoints[i-1].clone().lerp(flowPoints[i],alpha);
 };
 if(flowPoints.length>1){
  const rail=new THREE.Line(
   new THREE.BufferGeometry().setFromPoints(flowPoints),
   new THREE.LineBasicMaterial({color:0x4ce0d4,transparent:true,opacity:.32})
  );
  scene.add(rail);
 }
 const signal=material(0x9bfff6,{emissive:0x36e6d8,emissiveIntensity:1.6,roughness:.2,metalness:.1});
 const pulses=[0,.33,.66].map(()=>{
  const m=add(new THREE.SphereGeometry(.11,14,10),signal,-12,.04,COMMAND_AISLES[0]);
  m.castShadow=false;return m;
 });
 // Translucent 3D overlay pads driven by active scenario bottleneck, QA holds, or EHS zones.
 const EHS_COLORS={
  'prepreg-storage':0x38d9a9,'prepreg-laser':0x38d9a9,preparation:0x63e6be,
  'frame-dressing':0xffa94d,'paint-booth':0xff6b6b,receiving:0x4dabf7,dispatch:0x4dabf7
 };
 const overlayPads=new Map();
 for(const room of facilities){
  const padMat=new THREE.MeshBasicMaterial({color:room.color,transparent:true,opacity:0,depthWrite:false});
  const pad=add(new THREE.PlaneGeometry(room.w-.08,room.d-.08),padMat,room.x,.009,room.z,room.group);
  pad.rotation.x=-Math.PI/2;pad.castShadow=false;pad.receiveShadow=false;pad.visible=false;
  overlayPads.set(room.id,{mesh:pad,mat:padMat});
 }
 let lastOverlayMode='flow';
 function setOverlayMode(mode,state={}){
  if(mode)lastOverlayMode=mode;
  const activeMode=lastOverlayMode;
  let palette=null;
  if(activeMode==='bottleneck'&&state.bottleneckStage){
   const bottleneck=state.bottleneckStage;
   palette={[bottleneck]:0xff5a5f};
   const idx=COMMAND_MATERIAL_FLOW.indexOf(bottleneck);
   if(idx>0)palette[COMMAND_MATERIAL_FLOW[idx-1]]=0xffa94d;
   if(idx>=0&&idx<COMMAND_MATERIAL_FLOW.length-1)palette[COMMAND_MATERIAL_FLOW[idx+1]]=0xffd166;
  }else if(activeMode==='quality'){
   const held=new Set(state.heldStages??['quality']);
   palette={'frame-qa':0x38d9a9,quality:0x38d9a9,'iso-lab':0x74c0fc};
   for(const id of held)palette[id]=0xff5a5f;
  }else if(activeMode==='ehs'){
   palette=EHS_COLORS;
  }
  for(const [id,{mesh,mat}] of overlayPads){
   const tint=palette?.[id];
   if(tint){mat.color.setHex(tint);mat.opacity=.28;mesh.visible=true}
   else{mat.opacity=0;mesh.visible=false}
  }
  drawRequested();
 }
 function setLightingMode(mode){
  if(mode==='night'){
   scene.background.setHex(0x071018);scene.fog.color.setHex(0x071018);
   ambient.intensity=.55;key.intensity=.85;key.color.setHex(0x9dc7e8);
   fill.intensity=.42;fill.color.setHex(0x8ec2de);cleanLight.intensity=5.2;finishLight.intensity=4.6;
   renderer.toneMappingExposure=.96;
  }else if(mode==='thermal'){
   scene.background.setHex(0x0d0a1a);scene.fog.color.setHex(0x0d0a1a);
   ambient.intensity=.65;key.intensity=1.2;key.color.setHex(0xff7a45);
   fill.intensity=.9;fill.color.setHex(0x5468ff);cleanLight.intensity=4.5;finishLight.intensity=5.5;
   renderer.toneMappingExposure=1.12;
  }else{
   scene.background.setHex(0x0f1e27);scene.fog.color.setHex(0x0f1e27);
   ambient.intensity=1.35;key.intensity=2.25;key.color.setHex(0xfff0d8);
   fill.intensity=.68;fill.color.setHex(0x8ec2de);cleanLight.intensity=3.2;finishLight.intensity=2.8;
   renderer.toneMappingExposure=1.08;
  }
  drawRequested();
 }
 // Soft glowing selection halo around the active room.
 const outline=new THREE.Group();
 const haloMat=new THREE.MeshBasicMaterial({color:0xffe397,transparent:true,opacity:.82});
 materialSet.add(haloMat);
 const barGeo=new THREE.BoxGeometry(2,.04,.06);
 geometrySet.add(barGeo);
 for(const [px,pz,ry] of [[0,-1,0],[0,1,0],[-1,0,Math.PI/2],[1,0,Math.PI/2]]){
  const bar=new THREE.Mesh(barGeo,haloMat);
  bar.position.set(px,0,pz);bar.rotation.y=ry;outline.add(bar);
 }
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
   outline.position.set(zone.x,.045,zone.z);
   outline.scale.set(zone.w/2+.06,1,zone.d/2+.06);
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
  if(playing&&!reducedMotion&&flowPoints.length>1){
   const phase=((now-start)%14000)/14000;
   pulses.forEach((pulse,index)=>{
    const pos=sampleFlow(phase+index/pulses.length);
    pulse.position.set(pos.x,.045+Math.sin(phase*Math.PI*8+index)*.012,pos.z);
   });
   if(outline.visible)haloMat.opacity=.62+.28*Math.sin((now-start)*.004);
  }
  if(playing&&trimState?.running&&!reducedMotion){trimClock+=dt;applyTrimPose();}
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
 addTwoLineEquipmentPack(THREE,plant);
 import('https://unpkg.com/three@0.170.0/examples/jsm/loaders/GLTFLoader.js').then(({GLTFLoader})=>{
  new GLTFLoader().load('/assets/vaos-training.glb',gltf=>{
   if(disposed||!gltf?.scene)return;
   gltf.scene.name='vaosTrainingGlb';
   plant.add(gltf.scene);
   drawRequested();
  },undefined,()=>{});
 }).catch(()=>{});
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
 let customCadMesh=null;
 function mountCadMesh(cadGeo,zoneId='curing'){
  if(disposed||!cadGeo||cadGeo.status!=='SCENARIO'||!(cadGeo.positions instanceof Float32Array))
   return {mounted:false,reason:'INVALID_CAD_GEOMETRY'};
  const target=facilities.find(z=>z.id===zoneId)||facilities.find(z=>z.id==='curing')||facilities[0];
  if(!target)return {mounted:false,reason:'TARGET_WORKCELL_MISSING'};
  if(customCadMesh){
   customCadMesh.parent?.remove(customCadMesh);
   customCadMesh.geometry?.dispose?.();
   geometrySet.delete(customCadMesh.geometry);
   customCadMesh=null;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(cadGeo.positions,3));
  if(cadGeo.indices)geo.setIndex(new THREE.BufferAttribute(cadGeo.indices,1));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const bb=geo.boundingBox;
  const span=bb?Math.max(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z,.001):1;
  const scale=Math.min(1.6/span,4);
  const cadMat=material(0x38bdf8,{metalness:.48,roughness:.28});
  const mesh=new THREE.Mesh(geo,cadMat);
  mesh.scale.setScalar(scale);
  if(bb){
   const cx=(bb.min.x+bb.max.x)/2,cy=bb.min.y,cz=(bb.min.z+bb.max.z)/2;
   mesh.position.set(target.x-cx*scale,0.92-cy*scale,target.z-cz*scale);
  }else{
   mesh.position.set(target.x,1.05,target.z);
  }
  mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.userData={zoneId:target.id,cadPreview:true,simulatedOnly:true};
  geometrySet.add(geo);
  target.group.add(mesh);
  customCadMesh=mesh;
  markZone(target.id);
  drawRequested();
  return {mounted:true,zoneId:target.id,vertexCount:cadGeo.vertexCount,triangleCount:cadGeo.triangleCount};
 }
 function applyTrimPose(){
  if(!trimMixer||reducedMotion)return;
  for(const [name,action] of trimActions){
   action.time=trimClipTime(trimState,name,action.getClip().duration,trimClock);
  }
  trimMixer.update(0);
 }
 function setTrimMotion(motion){
  trimState=motion;trimClock=0;
  host.dataset.trimPhase=motion?.phase??'Idle';
  if(playing)applyTrimPose();
  drawRequested();
 }
 return {
  setTrimMotion,
  select:markZone,
  mountCadMesh,
  startXR:mode=>xr.start(mode),
  reset:()=>markZone('overview'),
  setOverlayMode,
  setLightingMode,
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
   trimMixer?.stopAllAction();
   if(trimModel)trimMixer?.uncacheRoot(trimModel);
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
   for(const texture of textureSet)texture.dispose();
   envRT?.dispose();
   key.shadow.dispose();
   renderer.dispose();renderer.forceContextLoss?.();renderer.domElement.remove();
  }
 };
}
