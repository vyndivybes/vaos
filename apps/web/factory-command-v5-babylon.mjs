import {equipmentMarkers} from './factory-command-v5-markers.mjs';
import {applyContourToBabylonMesh,validateNodalStressField} from './lib/v28-fea-contour.mjs';
import {buildRobotVisuals} from './factory-robot-visual.mjs';
import {labReferenceSample} from './factory-command-v5-scientific-lab.mjs';
import {buildFactoryControlLayer,shouldShowDesActivity} from './factory-command-v5-control-layer.mjs';
import {buildReferenceProductGeometry} from './factory-twin-product-viewer.mjs';
import {utilityTopology,UTILITY_OVERLAY_GROUPS,UTILITY_COLORS} from './factory-command-v5-utility-model.mjs';
import { loadTrimAsset, trimClipTime } from './factory-command-v5-trim-asset.mjs';
import {desAnimationDirective} from './factory-command-v5-des-motion.mjs';
import {buildFactoryCellSupport} from './factory-command-v5-cell-support.mjs';
import {buildFactoryLogistics} from './factory-command-v5-logistics.mjs';
import {
  Engine, Scene, ArcRotateCamera, Vector3, Matrix, Color3, Color4, HemisphericLight,
  DirectionalLight, ShadowGenerator, GlowLayer, Mesh, CreateBox, CreateLineSystem,
  PBRMaterial, PointerEventTypes, RegisterRay, LoadAssetContainerAsync, VertexData, TransformNode, WebXRDefaultExperience
} from './vendor/babylon-factory-9.38.1.mjs';
import {COMMAND_FACILITIES, COMMAND_MATERIAL_FLOW, getCommandFacility} from './factory-command-v5-facilities.mjs';
import {ASSET_GLB_MANIFEST, CAMERA_MODES, getSsotCameraPreset, getSsotRoom} from './factory-twin-ssot.mjs';
import {INDUSTRIAL_HALL, INDUSTRIAL_LAYOUT, INDUSTRIAL_TRANSFER_LINES, industrialPlacementPose, INDUSTRIAL_FLOW_PATHS, INDUSTRIAL_CRANE_ANCHOR, INDUSTRIAL_LAYOUT_REVISION, INDUSTRIAL_TOOL_CONTROL} from './factory-twin-industrial-layout.mjs';
import {prepareIndustrialFactory, industrialDisplayZones, buildIndustrialHall, industrialBabylonOverview} from './factory-twin-industrial-runtime.mjs';
import {createFactoryQualityController} from './factory-command-v5-model.mjs';

const VIEW = industrialBabylonOverview(1.5);
const SCALE = INDUSTRIAL_HALL.displayMetresPerUnit;
const TAGS = [
  ['Prepreg cleanroom','COLD_ROOM',[0,5,-4]], ['Moulding','FRAME_PRESS',[-3,5,1]],
  ['Autoclave','AUTOCLAVE',[3,6,-4]], ['Paint robot','PAINT_ROBOT',[4,5,-1]], ['Cleanroom ply robot','PLY_ROBOT',[-2,3,-2]], ['Stores robot','STORE_ROBOT',[-2,3,2]],
  ['CNC tending robot','ROBOT_CELL',[1,4,-2]],
  ['Bridge crane','BRIDGE_CRANE',[-4,2,-2]], ['Frame roller line','FRAME-ROLLER-01',[-3,2,2]],
  ['Fork roller line','FORK-ROLLER-01',[4,1.4,1]], ['Fatigue testing','TEST_LAB',[5,3,0]], ['Packing','PACK_DISPATCH',[1,4,3]]
];
const hex = value => Color3.FromHexString(value);

export async function mountCommandScene({host,fallback,diagnostic,focus,onInspect=()=>{},onSelect=()=>{},onControlInspect=()=>{},onControlState=()=>{},
  reducedMotion=false,enableXR=true,onXRStatus=()=>{},onProductView=()=>{}}={}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label','Interactive Babylon.js factory model. Use the department directory for keyboard selection.');
  canvas.tabIndex = 0;
  host.append(canvas);
  let engine, scene, observer, labelLayer, overheadHud;
  const loadedContainers=[];
  try {
    RegisterRay();
    engine = new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true});
    scene = new Scene(engine);
    scene.useRightHandedSystem = true;
    scene.clearColor = new Color4(.027,.039,.059,1);
    const hostAspect=()=>host.clientWidth/Math.max(1,host.clientHeight);
    const initial=industrialBabylonOverview(hostAspect());
    const camera = new ArcRotateCamera('factory-orbit',initial.alpha,initial.beta,initial.radius,new Vector3(...initial.target),scene);
    camera.fov=initial.fov;
    let framedAspect=hostAspect(),framedRadius=initial.radius;
    camera.lowerRadiusLimit=8;
    camera.upperRadiusLimit=100;
    camera.lowerBetaLimit=.16;
    camera.upperBetaLimit=1.51;
    camera.wheelDeltaPercentage=.035;
    camera.panningSensibility=180;
    camera.attachControl(canvas,true);
    const ambient = new HemisphericLight('studio-fill',new Vector3(.25,1,-.18),scene);
    ambient.groundColor=hex('#1c2a36');
    ambient.intensity=.92;
    const key = new DirectionalLight('softbox',new Vector3(.55,-1,-.48),scene);
    key.position=new Vector3(-18,30,16);
    key.intensity=2.15;
    const rim = new DirectionalLight('studio-rim',new Vector3(-.65,-.7,.7),scene);
    rim.position=new Vector3(22,18,-20);
    rim.diffuse=hex('#9adbf5');
    rim.intensity=1.2;
    const bayBounce = new DirectionalLight('bay-bounce',new Vector3(.2,.95,.25),scene);
    bayBounce.diffuse=hex('#24384a');
    bayBounce.intensity=.46;
    scene.fogMode=2;
    scene.fogDensity=.0036;
    scene.fogColor=hex('#070a0f');
    scene.environmentIntensity=1.0;
    scene.imageProcessingConfiguration.toneMappingEnabled=true;
    scene.imageProcessingConfiguration.toneMappingType=1;
    scene.imageProcessingConfiguration.exposure=1.12;
    scene.imageProcessingConfiguration.contrast=1.22;
    const shadow = new ShadowGenerator(2048,key);
    shadow.useBlurExponentialShadowMap=true;
    shadow.blurKernel=12;
    shadow.darkness=.34;
    const glow = new GlowLayer('cyan-edge-light',scene,{mainTextureRatio:.4,blurKernelSize:36});
    glow.intensity=.44;

    function material(name,color,metallic,roughness,emissive=null,alpha=1) {
      const mat=new PBRMaterial(name,scene);
      mat.albedoColor=hex(color);
      mat.metallic=metallic;
      mat.roughness=roughness;
      mat.alpha=alpha;
      if(emissive)mat.emissiveColor=hex(emissive);
      if(alpha===1&&metallic>=.2){mat.clearCoat.isEnabled=true;mat.clearCoat.intensity=.32;mat.clearCoat.roughness=.24;}
      return mat;
    }
    const steel=material('brushed perimeter','#416071',.48,.33);
    const slab=material('polished concrete','#526775',.24,.41);
    const aisle=material('traffic lane','#223746',.08,.74);
    const glazing=material('smoked glass','#5c9eb4',.18,.22,null,.30);
    const cyan=material('cyan edge','#8de7ff',.10,.36,'#319abd');
    const warm=material('safety yellow','#e1b956',.32,.40);
    const selection=material('selection light','#87d6f5',0,.6,'#207b9a',.35);
    function box(name,w,h,d,x,y,z,mat) {
      const mesh=CreateBox(name,{width:w,height:h,depth:d},scene);
      mesh.position.set(x,y,z);
      mesh.material=mat;
      mesh.isPickable=false;
      mesh.receiveShadows=mat===slab||mat===aisle;
      return mesh;
    }
    // Identical metric hall geometry to the legacy Three.js renderer.
    buildIndustrialHall({
      box:(w,h,d,x,y,z,mat)=>{const mesh=box('shared industrial hall',w*SCALE,h*SCALE,d*SCALE,x*SCALE,y*SCALE,z*SCALE,mat);mesh.receiveShadows=true;return mesh;},
      material:(value,opt={})=>material('shared hall material','#'+value.toString(16).padStart(6,'0'),opt.metalness??.08,opt.roughness??.6)
    });
    box('floating base',44.12,.48,28.12,0,-.65,0,steel);
    for(const side of [-1,1]){
      box('edge strip',44.16,.07,.068,0,-.42,side*14.06,cyan);
      box('edge strip',.068,.07,28.16,side*22.06,-.42,0,cyan);
    }
    const outsideGrid=[];
    for(let i=-46;i<=46;i+=2){
      outsideGrid.push([new Vector3(i,-.78,-46),new Vector3(i,-.78,46)]);
      outsideGrid.push([new Vector3(-46,-.78,i),new Vector3(46,-.78,i)]);
    }
    const grid=CreateLineSystem('studio grid',{lines:outsideGrid},scene);
    grid.color=hex('#183448');grid.alpha=.28;grid.isPickable=false;

    const prepared=prepareIndustrialFactory();
    const roomData=new Map(industrialDisplayZones(COMMAND_FACILITIES,prepared.bounds)
      .map(room=>[room.id,{...room,x:room.x*SCALE,z:room.z*SCALE,w:room.w*SCALE,d:room.d*SCALE}]));
    const sources = await Promise.all(Object.entries(prepared.models).map(async ([id,model])=>{
      const container=await LoadAssetContainerAsync(model.bytes,scene,{pluginExtension:'.glb',pluginOptions:{gltf:{animationStartMode:0}}});
      loadedContainers.push(container);
      return [id,container];
    }));
    const containers=new Map(sources);
    const groups=[],trimGroups=new Map();
    const activePads=new Map(),screenMeshes=new Map();
    let controlLayer=null,plcSample=null,labSample=null;
    const labRigIds=new Set(INDUSTRIAL_LAYOUT.filter(p=>p.assetId==='TEST_LAB').map(p=>p.id));
    let desActive=null,desFrame=null;
    let trimState=null,trimElapsed=0,trimPlaying=true;
    let trimContainer=null;
    try {
      trimContainer=await LoadAssetContainerAsync(await loadTrimAsset(),scene,{pluginExtension:'.glb',pluginOptions:{gltf:{animationStartMode:0}}});
      loadedContainers.push(trimContainer);
    } catch { /* Preserve the existing CNC representation when the GLB is unavailable. */ }
    host.dataset.trimAsset=trimContainer?'representative':'procedural';

    const addMarkers=equipmentMarkers(box,material);
    for(const asset of INDUSTRIAL_LAYOUT){
      const isTrim=asset.assetId==='CNC_TRIM'&&trimContainer;
      const entry=(isTrim?trimContainer:containers.get(asset.assetId)).instantiateModelsToScene(name=>asset.id+'/'+name,false,{doNotInstantiate:true});
      const root=new TransformNode(asset.id,scene);
      const bounds=prepared.bounds[asset.assetId];
      const pose=industrialPlacementPose(asset,bounds);
      root.rotation.y=pose.yaw;
      root.position.set(pose.x,pose.y,pose.z);
      for(const node of entry.rootNodes)node.parent=root;
      if(isTrim){
        root.computeWorldMatrix(true);
        const {min,max}=root.getHierarchyBoundingVectors();
        root.position.addInPlaceFromFloats(asset.x-(min.x+max.x)/2,-min.y,asset.z-(min.z+max.z)/2);
      }
      const screens=[];screenMeshes.set(asset.id,screens);
      // Use the existing modeled indicator state for both screens and overhead beacons.
      const beacon=addMarkers(asset,bounds,pose);
      if(beacon)screens.push(beacon);
      for(const mesh of root.getChildMeshes()){
        mesh.metadata={equipmentId:asset.id,zoneId:asset.zoneId,assetId:asset.assetId};
        mesh.isPickable=mesh.getTotalVertices()>0;
        if(mesh.isPickable&&/touchscreen|HMI display/i.test(mesh.name))screens.push(mesh);
        if(mesh.isPickable&&mesh.material?.alpha===1)shadow.addShadowCaster(mesh);
      }
      const bw=Math.max(.8,(bounds.max[0]-bounds.min[0])*SCALE),bd=Math.max(.8,(bounds.max[2]-bounds.min[2])*SCALE),bh=Math.max(.9,(bounds.max[1]-bounds.min[1])*SCALE);
      const apron=box('safety apron '+asset.id,bw+.44,.03,bd+.44,asset.x,.015,asset.z,material('apron-'+asset.id,'#152534',{metal:.35,rough:.55}));
      apron.rotation.y=pose.yaw;apron.isPickable=false;
      const bMat=material('bollard-'+asset.id,'#f0b429',{metal:.25,rough:.35});
      for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
        const bol=box('bollard-'+asset.id,.08,.42,.08,asset.x+sx*(bw*.5+.16),.21,asset.z+sz*(bd*.5+.16),bMat);
        bol.isPickable=false;
      }
      if(/AUTOCLAVE|PREPREG|CNC_TRIM|FORK_PRESS|TEST_LAB/.test(asset.assetId)){
        const bcn=box('beacon-'+asset.id,.11,.14,.11,asset.x,bh+.22,asset.z,material('bcn-'+asset.id,'#37d8ff',{emissive:'#37d8ff',metal:.2,rough:.2}));
        bcn.isPickable=false;
      }
      for(const anim of entry.animationGroups){
        anim.start(true);
        if(isTrim){
          anim.pause();
          const clip=anim.name.split('/').at(-1);
          trimGroups.set(clip,anim);
        }else{
          if(reducedMotion||labRigIds.has(asset.id))anim.pause();
          groups.push({anim,id:asset.id});
        }
      }
    }

    host.dataset.trimClips=[...trimGroups.keys()].sort().join(',');
    const desMaterial=material('modeled activity','#39eec7',0,.7,'#39eec7',.48);
    function applyDesAnimations(){
      for(const {anim,id} of groups){
        if(labRigIds.has(id)){anim.pause();anim.goToFrame(anim.from+(anim.to-anim.from)*.5*(labSample?.rig===id?labSample.stroke:0));continue;}
        const directive=id==='AUTOCLAVE-1'&&plcSample?'RESET':desAnimationDirective(id,desFrame,{playing:trimPlaying,reducedMotion});
        if(directive==='PLAY')anim.play(true);
        else {
          anim.pause();
          if(directive==='RESET')anim.goToFrame(anim.from);
        }
      }
    }
    function syncActivityPads(){for(const [id,pad] of activePads)pad.setEnabled(shouldShowDesActivity(id,desFrame,trimPlaying,plcSample));}
    function setDesFrame(frame){
      const next=frame?new Set(frame.active):null;
      desFrame=frame;controlLayer?.setFrame(frame);
      for(const id of next??[]){
        if(activePads.has(id))continue;
        const asset=INDUSTRIAL_LAYOUT.find(p=>p.id===id);
        if(!asset)continue;
        const pad=box('modeled activity '+id,.72,.09,.22,asset.x,prepared.bounds[asset.assetId].max[1]+.32,asset.z,desMaterial);
        pad.isPickable=false;
        activePads.set(id,pad);
      }
      syncActivityPads();
      applyDesAnimations();
      if(!!desActive?.has('MACHINING-1')!==!!next?.has('MACHINING-1')||!next||!desActive)trimElapsed=0;
      desActive=next;
      applyTrimMotion();
    }
    const desTrim={phase:'Machining',elapsed:0,running:true};
    const currentTrim=()=>desActive?(desActive.has('MACHINING-1')?desTrim:null):trimState;
    function applyTrimMotion(){
      if(reducedMotion)return;
      for(const [clip,group] of trimGroups){
        const fps=group.targetedAnimations[0]?.animation.framePerSecond;
        if(!fps)continue;
        const duration=(group.to-group.from)/fps;
        group.goToFrame(group.from+trimClipTime(currentTrim(),clip,duration,trimElapsed)*fps);
      }
    }
    scene.onBeforeRenderObservable.add(()=>{
      if(!reducedMotion&&trimPlaying&&currentTrim()?.running){
        trimElapsed+=Math.min(.05,engine.getDeltaTime()/1000);
        applyTrimMotion();
      }
    });
    buildFactoryLogistics({assetContainer:containers.get('CONVEYOR'),bounds:prepared.bounds,box,material,shadow});
    const robots=buildRobotVisuals({box,material,shadow,reducedMotion});
    const cellSupport=[...buildFactoryCellSupport({box,material,shadow}),...robots.assets];
    host.dataset.robotCells=String(robots.assets.length);
    scene.onBeforeRenderObservable.add(()=>robots.tick(performance.now()));
    controlLayer=buildFactoryControlLayer({box,material,bounds:prepared.bounds,screenMeshes,notify:onControlState});
    host.dataset.controlBoards=String(INDUSTRIAL_LAYOUT.length);
    await loadStudio();
    async function loadStudio(){
      const url=new URL('./assets/factory-studio/vaos_studio_panels.glb',import.meta.url).href;
      try{
        const container=await LoadAssetContainerAsync(url,scene,{pluginExtension:'.glb'});
        loadedContainers.push(container);
        const placements=container.instantiateModelsToScene(name=>'studio/'+name,false,{doNotInstantiate:true});
        const fixture=new TransformNode('Blender studio fixtures',scene);
        fixture.position.set(-10.6,0,-8.6);
        for(const node of placements.rootNodes) node.parent=fixture;
        for(const mesh of fixture.getChildMeshes()) {
          mesh.isPickable=false;
          if(mesh.getTotalVertices()>0&&mesh.material?.alpha===1)shadow.addShadowCaster(mesh);
        }
        host.dataset.studioAsset='blender';
      }catch{
        delete host.dataset.studioAsset;
      }
    }

    const byEquipment=new Map(INDUSTRIAL_LAYOUT.map(p=>[p.id,p]));
    const lineRoute=ids=>ids.map(id=>{
      const p=byEquipment.get(id);
      return new Vector3(p.x,.048,p.z);
    });
    // Conceptual dependency lines, not physical cable/pipe routes or certified clearance.
    const utilityMeshes=[];
    for(const group of UTILITY_OVERLAY_GROUPS){
      for(const edge of utilityTopology(3,group)){
        const from=byEquipment.get(edge.fromEquipmentId),to=byEquipment.get(edge.toEquipmentId);
        const lines=[[new Vector3(from.x,3.65,from.z),new Vector3(to.x,3.65,to.z),new Vector3(to.x,2.8,to.z)]];
        const mesh=CreateLineSystem('concept utility '+group+' '+edge.toEquipmentId,{lines},scene);
        mesh.color=hex(UTILITY_COLORS[group]);mesh.alpha=.8;mesh.isPickable=false;mesh.setEnabled(false);
        utilityMeshes.push({edge,mesh});
      }
    }
    const commonRoutes=[...INDUSTRIAL_FLOW_PATHS.inbound,...INDUSTRIAL_FLOW_PATHS.finishing].map(lineRoute);
    const branchPaths=[...INDUSTRIAL_FLOW_PATHS.frame,...INDUSTRIAL_FLOW_PATHS.fork].map(lineRoute);
    const routeMesh=CreateLineSystem('Two-row process dependencies — schematic',{lines:commonRoutes},scene);
    routeMesh.color=hex('#82ddf2');routeMesh.alpha=.55;routeMesh.isPickable=false;
    const branches=CreateLineSystem('Frame and fork parallel routing',{lines:branchPaths,colors:branchPaths.map((path,i)=>path.map(()=>i<INDUSTRIAL_FLOW_PATHS.frame.length?new Color4(.36,.96,1,.88):new Color4(1,.72,.25,.88)))},scene);
    host.dataset.layoutRevision=INDUSTRIAL_LAYOUT_REVISION;
    // Mark only the actual dedicated layup rows; leave the cross-aisles open.
    for(const [prefix,color] of [['FRAME_LAYUP-','#63eadb'],['FORK_LAYUP-','#e1b956']]){
      const cells=INDUSTRIAL_LAYOUT.filter(p=>p.id.startsWith(prefix));
      const minX=Math.min(...cells.map(p=>p.x-prepared.bounds[p.assetId].size[0]/2))-.12;
      const maxX=Math.max(...cells.map(p=>p.x+prepared.bounds[p.assetId].size[0]/2))+.12;
      const z=cells[0].z,d=prepared.bounds[cells[0].assetId].size[2]/2+.12;
      const outline=CreateLineSystem(prefix+' dedicated row boundary',{lines:[[[minX,z-d],[maxX,z-d],[maxX,z+d],[minX,z+d],[minX,z-d]].map(([x,z])=>new Vector3(x,.04,z))]},scene);
      outline.color=hex(color);outline.isPickable=false;
    }
    branches.isPickable=false;
    const footprintLines=[...roomData.values()].map(room=>{
      const x=room.w/2,z=room.d/2;
      return [[-x,-z],[x,-z],[x,z],[-x,z],[-x,-z]].map(([dx,dz])=>new Vector3(room.x+dx,.028,room.z+dz));
    });
    const blueprint=CreateLineSystem('blueprint footprints',{lines:footprintLines},scene);
    blueprint.isPickable=false;
    blueprint.color=hex('#71dff6');
    blueprint.setEnabled(false);
    const overlay=box('selected zone',1,.018,1,0,.026,0,selection);
    overlay.setEnabled(false);
    const layer=document.createElement('div');
    labelLayer=layer;
    layer.className='command-cutaway-callouts';
    layer.setAttribute('aria-hidden','true');
    host.append(layer);
    overheadHud=document.createElement('div');
    overheadHud.id='command-overhead-hud';
    overheadHud.hidden=true;
    overheadHud.style.cssText='position:absolute;z-index:12;min-width:220px;max-width:270px;padding:10px 12px;border-radius:10px;background:rgba(7,14,22,.92);border:1px solid rgba(128,231,245,.45);color:#e6f6fb;font:12px/1.4 system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.55);pointer-events:auto;transform:translate(-50%,-100%)';
    host.append(overheadHud);
    let activeHud=null;
    const openOverheadHud=(hit,pickedPoint)=>{
      if(!hit){overheadHud.hidden=true;activeHud=null;return;}
      const fac=getCommandFacility(hit.zoneId);
      const title=hit.equipmentId||hit.assetId||hit.zoneId||'Equipment';
      const dept=fac?.title||hit.zoneId||'Factory Cell';
      overheadHud.replaceChildren();
      const hdr=document.createElement('div');hdr.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px';
      const strong=document.createElement('strong');strong.textContent=title;strong.style.color='#8de7ff';
      const closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.textContent='x';closeBtn.style.cssText='background:none;border:0;color:#9cc4d4;cursor:pointer;font-size:13px';
      closeBtn.addEventListener('click',()=>{overheadHud.hidden=true;activeHud=null;});
      hdr.append(strong,closeBtn);
      const svgNS='http://www.w3.org/2000/svg';
      const icon=document.createElementNS(svgNS,'svg');
      icon.setAttribute('viewBox','0 0 64 28');icon.setAttribute('width','64');icon.setAttribute('height','28');
      icon.style.cssText='display:block;margin:4px 0 6px;border-radius:6px;background:rgba(15,36,52,.9);border:1px solid rgba(128,231,245,.25)';
      const frameRect=document.createElementNS(svgNS,'rect');
      frameRect.setAttribute('x','6');frameRect.setAttribute('y','7');frameRect.setAttribute('width','52');frameRect.setAttribute('height','14');frameRect.setAttribute('rx','3');
      frameRect.setAttribute('fill','none');frameRect.setAttribute('stroke','#8de7ff');frameRect.setAttribute('stroke-width','1.5');
      const coreDot=document.createElementNS(svgNS,'circle');
      coreDot.setAttribute('cx','18');coreDot.setAttribute('cy','14');coreDot.setAttribute('r','3.2');coreDot.setAttribute('fill','#e1b956');
      const trace=document.createElementNS(svgNS,'path');
      trace.setAttribute('d','M26 14 L34 10 L42 18 L52 12');trace.setAttribute('fill','none');trace.setAttribute('stroke','#4fd1c5');trace.setAttribute('stroke-width','1.6');
      icon.append(frameRect,coreDot,trace);
      const hudBadge=document.createElement('span');hudBadge.textContent='SCENARIO \u00b7 NO LIVE PLC';hudBadge.style.cssText='display:inline-block;padding:2px 6px;border-radius:4px;background:rgba(225,185,86,.16);color:#e1b956;font-size:10px;font-weight:600;margin-bottom:5px';
      const sub=document.createElement('div');sub.textContent=dept+(fac?.note?' \u00b7 '+fac.note:'');sub.style.cssText='font-size:11px;opacity:.85;margin-bottom:8px';
      const bar=document.createElement('div');bar.style.cssText='display:flex;gap:6px';
      const focusBtn=document.createElement('button');focusBtn.type='button';focusBtn.textContent='Focus';focusBtn.style.cssText='padding:4px 8px;border-radius:6px;border:1px solid rgba(128,231,245,.4);background:#0f2434;color:#e6f6fb;cursor:pointer;font-size:11px';
      focusBtn.addEventListener('click',()=>select(hit.zoneId,{assetId:hit.assetId,equipmentId:hit.equipmentId}));
      const inspBtn=document.createElement('button');inspBtn.type='button';inspBtn.textContent='Inspect';inspBtn.style.cssText='padding:4px 8px;border-radius:6px;border:1px solid rgba(128,231,245,.4);background:#0f2434;color:#e6f6fb;cursor:pointer;font-size:11px';
      inspBtn.addEventListener('click',()=>{if(hit.controlBoard)onControlInspect(hit.zoneId,hit);else onInspect(hit.zoneId,hit);});
      bar.append(focusBtn,inspBtn);
      overheadHud.append(hdr,hudBadge,icon,sub,bar);
      activeHud={anchor:(pickedPoint||new Vector3(0,1.2,0)).add(new Vector3(0,1.6,0))};
      overheadHud.hidden=false;
    };
    let labelMode='rooms';
    const labels=TAGS.map(([text,id,offset])=>{
      const asset=INDUSTRIAL_LAYOUT.find(p=>p.assetId===id)??cellSupport.find(p=>p.assetId===id)??INDUSTRIAL_TRANSFER_LINES.find(p=>p.id===id)??INDUSTRIAL_CRANE_ANCHOR;
      const y=id==='BRIDGE_CRANE'?4.5:id.endsWith('ROLLER-01')?1.05:1.4;
      const label=document.createElement('span');
      label.className='command-cutaway-label';label.textContent=text;
      const line=document.createElement('i');
      layer.append(line,label);
      const anchor=new Vector3(asset.x,y,asset.z);
      return {label,line,anchor,end:anchor.add(new Vector3(...offset)),mode:'equipment'};
    });
    for(const room of roomData.values()){
      const label=document.createElement('span'),line=document.createElement('i');
      label.className='command-cutaway-label';label.textContent=room.label;layer.append(line,label);
      const anchor=new Vector3(room.x,.08,room.z);labels.push({label,line,anchor,end:new Vector3(room.x,1.15,room.z+room.d/2),mode:'rooms'});
    }
    for(const [prefix,text] of [['FRAME_LAYUP-','ROW 01 · FRAME LAYUP (4 parallel cells)'],['FORK_LAYUP-','ROW 02 · FORK LAYUP (2 parallel cells)']]){
      const cells=INDUSTRIAL_LAYOUT.filter(p=>p.id.startsWith(prefix));
      const x=cells.reduce((sum,p)=>sum+p.x,0)/cells.length,z=cells[0].z;
      const label=document.createElement('span'),line=document.createElement('i');
      label.className='command-cutaway-label';label.textContent=text;layer.append(line,label);
      const anchor=new Vector3(x,.06,z);labels.unshift({label,line,anchor,end:new Vector3(x,2.2,z),mode:'rooms'});
    }
    const toolLabel=document.createElement('span'),toolLine=document.createElement('i');
    toolLabel.className='command-cutaway-label';toolLabel.textContent='CENTRAL TOOL CONTROL';layer.append(toolLine,toolLabel);
    labels.unshift({label:toolLabel,line:toolLine,anchor:new Vector3(INDUSTRIAL_TOOL_CONTROL.x,.06,INDUSTRIAL_TOOL_CONTROL.z),end:new Vector3(INDUSTRIAL_TOOL_CONTROL.x,2.35,INDUSTRIAL_TOOL_CONTROL.z),mode:'rooms'});
    host.dataset.roomLabels=String(roomData.size);
    let selected='overview',cameraMode='overview',cad=null,xr=null,disposed=false,product=null;
    const xrExperience=enableXR && navigator.xr ? WebXRDefaultExperience.CreateAsync(scene,{disableDefaultUI:true}).then(instance=>{
      if(disposed){instance.dispose();return null;}
      xr=instance;
      return xr;
    }).catch(()=>null) : Promise.resolve(null);
    const alertPads=new Map([...roomData.values()].map(room=>{
      const mat=material('scenario overlay/'+room.id,'#80dfef',0,.7,'#2b8aa0',.28);
      const mesh=box('scenario overlay',room.w,.015,room.d,room.x,.022,room.z,mat);
      mesh.setEnabled(false);
      return [room.id,mesh];
    }));
    const point=(world)=>Vector3.Project(world,Matrix.IdentityReadOnly,scene.getTransformMatrix(),camera.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight()));
    function drawLabels(){
      const width=host.clientWidth,height=host.clientHeight;
      layer.hidden=!['overview','plan'].includes(cameraMode)||width<680||labelMode==='off';
      if(layer.hidden)return;
      const sx=width/engine.getRenderWidth(),sy=height/engine.getRenderHeight();
      const occupied=[];
      for(const item of labels){
        if(item.mode!==labelMode){item.label.hidden=item.line.hidden=true;continue;}
        const p=point(item.end),a=point(item.anchor),x=p.x*sx,y=p.y*sy;
        const hidden=p.z<0||p.z>1||x<74||x>width-74||y<66||y>height-40||occupied.some(q=>Math.abs(q.x-x)<115&&Math.abs(q.y-y)<25);
        item.label.hidden=item.line.hidden=hidden;
        if(hidden)continue;
        occupied.push({x,y});
        const dx=a.x*sx-x,dy=a.y*sy-y;
        item.label.style.left=x+'px';item.label.style.top=y+'px';
        item.line.style.left=x+'px';item.line.style.top=y+'px';
        item.line.style.width=Math.hypot(dx,dy)+'px';
        item.line.style.rotate=Math.atan2(dy,dx)+'rad';
      }
      if(activeHud&&!product){
        const hp=point(activeHud.anchor);
        const hx=hp.x*(width/engine.getRenderWidth()),hy=hp.y*(height/engine.getRenderHeight());
        overheadHud.hidden=hp.z<0||hp.z>1||hx<40||hx>width-40||hy<40||hy>height-20;
        if(!overheadHud.hidden){overheadHud.style.left=hx+'px';overheadHud.style.top=hy+'px';}
      }else if(product){overheadHud.hidden=true;}
    }
    const overviewPose=()=>industrialBabylonOverview(hostAspect());
    function frameOverview(plan=false){
      const v=overviewPose();
      camera.setTarget(new Vector3(...v.target));
      camera.alpha=plan?Math.PI/2:v.alpha;camera.beta=plan?.02:v.beta;camera.radius=v.radius;
      framedAspect=hostAspect();framedRadius=v.radius;
    }
    function select(id,{walk=false,plan=false,assetId,equipmentId,departmentName}={}){
      closeProduct();
      selected=id;
      const room=roomData.get(id);
      cameraMode=room?(walk?'walkthrough':'equipment'):plan?'plan':'overview';
      host.dataset.cameraMode=cameraMode;
      camera.lowerBetaLimit=plan ? .02 : .16;
      if(plan){
        const ortho=getSsotCameraPreset(CAMERA_MODES.ORTHO_2D);
        camera.mode=1; // Babylon ORTHOGRAPHIC_CAMERA
        camera.orthoLeft=-ortho.halfWidth;camera.orthoRight=ortho.halfWidth;
        camera.orthoTop=ortho.halfHeight;camera.orthoBottom=-ortho.halfHeight;
      }else{
        camera.mode=0; // Babylon PERSPECTIVE_CAMERA
      }
      camera.inertialAlphaOffset=camera.inertialBetaOffset=camera.inertialRadiusOffset=0;
      camera.inertialPanningX=camera.inertialPanningY=0;
      overlay.setEnabled(!!room);
      if(room){
        const asset=assetId==='BRIDGE_CRANE'?INDUSTRIAL_CRANE_ANCHOR:
          cellSupport.find(p=>p.id===equipmentId)??INDUSTRIAL_TRANSFER_LINES.find(p=>p.id===equipmentId)??INDUSTRIAL_LAYOUT.find(p=>p.id===equipmentId)??INDUSTRIAL_LAYOUT.find(p=>p.assetId===assetId&&p.zoneId===id);
        const x=asset?.x??room.x,z=asset?.z??room.z;
        camera.setTarget(new Vector3(x,1.05,z));
        camera.alpha=walk?(z>0?-Math.PI/2:Math.PI/2):VIEW.alpha;
        camera.beta=walk?1.505:.82;camera.radius=walk?8:18;
        overlay.position.set(x,.035,z);overlay.scaling.set(room.w,1,room.d);
        focus.textContent=(departmentName??room.name)+(walk?' · Eye-level concept view':' · Scenario layout');
      }else{
        frameOverview(plan);
        focus.textContent=(plan?'Overhead concept view':'Factory overview')+' · 44 × 28 m scenario';
      }
      for(const node of fallback.querySelectorAll('[data-room]'))node.classList.toggle('is-selected',node.dataset.room===id);
    }
    let pointerStart;
    scene.onPointerObservable.add(event=>{
      if(event.type===PointerEventTypes.POINTERDOWN)pointerStart=[scene.pointerX,scene.pointerY];
      if(event.type!==PointerEventTypes.POINTERUP||!pointerStart)return;
      const distance=Math.hypot(scene.pointerX-pointerStart[0],scene.pointerY-pointerStart[1]);
      pointerStart=null;
      const hit=event.pickInfo?.pickedMesh?.metadata;
      if(distance<6&&hit?.equipmentId){
        openOverheadHud(hit,event.pickInfo?.pickedPoint||event.pickInfo?.pickedMesh?.getAbsolutePosition?.());
      if(hit.controlBoard)onControlInspect(hit.zoneId,hit);else onInspect(hit.zoneId,hit);
      }
    });
    const graphics=createFactoryQualityController();
    let nextSample=performance.now()+2000,xrActive=false,lastScaling=null;
    const renderLabel=()=>{
      const state=graphics.settings({width:host.clientWidth,height:host.clientHeight,dpr:window.devicePixelRatio});
      if(product)return;
      diagnostic.textContent='Babylon.js · '+state.mode+' / '+state.tier+' · '+INDUSTRIAL_LAYOUT.length+' base equipment instances · no live telemetry';
    };
    function applyQuality(){
      if(xrActive)return;
      const state=graphics.settings({width:host.clientWidth,height:host.clientHeight,dpr:window.devicePixelRatio});
      if(lastScaling===null||Math.abs(lastScaling-state.scaling)>.015){engine.setHardwareScalingLevel(state.scaling);lastScaling=state.scaling;}
      scene.shadowsEnabled=state.effects;glow.isEnabled=state.effects;renderLabel();
    }
    const resize=()=>{
      applyQuality();engine.resize();
      if(selected==='overview'&&Math.abs(hostAspect()-framedAspect)>.02){
        const next=overviewPose();
        // Preserve deliberate manual zoom/orbit; refit only the reference zoom.
        if(Math.abs(camera.radius-framedRadius)<.15)camera.radius=next.radius;
        framedRadius=next.radius;framedAspect=hostAspect();
      }
    };
    observer=new ResizeObserver(resize);observer.observe(host);
    resize();select('overview');
    function publishFrameEvidence(activeScene,view){
      const meshes=String(activeScene.getActiveMeshes().length);
      if(host.dataset.activeView!==view)host.dataset.activeView=view;
      if(host.dataset.renderedMeshes!==meshes)host.dataset.renderedMeshes=meshes;
      if(view==='factory'&&!xrActive){
        const eye=[camera.position.x,camera.position.y,camera.position.z].map(n=>Number(n.toFixed(5)));
        const value=JSON.stringify({eye,aspect:hostAspect(),fov:camera.fov,mode:cameraMode});
        if(host.dataset.factoryCamera!==value)host.dataset.factoryCamera=value;
      }
    }
    scene.render();publishFrameEvidence(scene,'factory');
    drawLabels();
    fallback.classList.remove('ft-screen-fallback');
    diagnostic.dataset.render='READY';
    renderLabel();
    loadSsotGlbAssets(scene).then(items=>{
      if(disposed)return;
      for(const item of items){
        loadedContainers.push(item.container);
        for(const m of item.container.meshes||[])if(m?.receiveShadows!==undefined){m.receiveShadows=true;shadow.addShadowCaster(m);}
      }
      host.dataset.ssotGlbLoaded=String(items.length);
    }).catch(()=>{host.dataset.ssotGlbLoaded='0';});

    // One canvas and one engine. Product inspection owns the active scene only while selected.
    function closeProduct(){
      if(!product)return;
      product.camera.detachControl();
      product.scene.dispose();product=null;
      scene.attachControl();camera.attachControl(canvas,true);
      host.dataset.productView='false';
      delete host.dataset.feaContour;
      canvas.setAttribute('aria-label','Interactive Babylon.js factory model. Use the department directory for keyboard selection.');
      renderLabel();onProductView(false);
    }
    let occtLoaderPromise=null;
    async function loadOcct(){
      if(typeof window.occtimportjs==='function')return window.occtimportjs({locateFile:f=>new URL('./vaea-workbench/vendor/'+f,import.meta.url).href});
      if(!occtLoaderPromise){
        occtLoaderPromise=new Promise((resolve,reject)=>{
          const s=document.createElement('script');
          s.src=new URL('./vaea-workbench/vendor/occt-import-js.js',import.meta.url).href;
          s.onload=()=>typeof window.occtimportjs==='function'?resolve():reject(new Error('occt-import-js failed to initialize'));
          s.onerror=()=>reject(new Error('Unable to load occt-import-js.js'));
          document.head.appendChild(s);
        });
      }
      await occtLoaderPromise;
      return window.occtimportjs({locateFile:f=>new URL('./vaea-workbench/vendor/'+f,import.meta.url).href});
    }
    function ensureProductScene(){
      if(!product){
        camera.detachControl();scene.detachControl();
        let ps;
        try{
          ps=new Scene(engine);ps.useRightHandedSystem=true;ps.clearColor=new Color4(.025,.051,.078,1);
          const pc=new ArcRotateCamera('product-orbit',.8,1.05,2.6,new Vector3(.1,.52,0),ps);
          pc.lowerRadiusLimit=.6;pc.upperRadiusLimit=8;pc.wheelDeltaPercentage=.035;
          const fill=new HemisphericLight('product-fill',new Vector3(0,1,.2),ps);fill.intensity=1.2;
          const lamp=new DirectionalLight('product-key',new Vector3(-.5,-1,-.7),ps);lamp.intensity=2.1;
          pc.attachControl(canvas,true);product={scene:ps,camera:pc,meshes:[],materials:[]};
        }catch(error){ps?.dispose();scene.attachControl();camera.attachControl(canvas,true);throw error;}
      }
      const ps=product.scene;
      for(const mesh of product.meshes)mesh.dispose();
      for(const mat of product.materials)mat.dispose();
      product.meshes=[];product.materials=[];
      return ps;
    }
    async function showStepBuffer(buffer,filename='uploaded.step'){
      if(xrActive||disposed||!buffer)return {ok:false,reason:'UNAVAILABLE'};
      const occt=await loadOcct();
      const res=occt.ReadStepFile(new Uint8Array(buffer),null);
      if(!res?.success||!Array.isArray(res.meshes)||!res.meshes.length)return {ok:false,reason:'NO_MESHES'};
      const ps=ensureProductScene();
      const root=new TransformNode('step-assembly-root',ps);
      let triCount=0,minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
      res.meshes.forEach((m,idx)=>{
        const pos=m?.attributes?.position?.array;
        if(!pos?.length)return;
        const idxArr=m?.index?.array;
        for(let i=0;i<pos.length;i+=3){
          const x=pos[i],y=pos[i+1],z=pos[i+2];
          if(x<minX)minX=x;if(y<minY)minY=y;if(z<minZ)minZ=z;
          if(x>maxX)maxX=x;if(y>maxY)maxY=y;if(z>maxZ)maxZ=z;
        }
        const mesh=new Mesh(m.name||('step-part-'+idx),ps),data=new VertexData();
        data.positions=Array.from(pos);
        data.indices=idxArr?Array.from(idxArr):Array.from({length:pos.length/3},(_,k)=>k);
        triCount+=Math.floor(data.indices.length/3);
        data.normals=m?.attributes?.normal?.array?Array.from(m.attributes.normal.array):[];
        if(!data.normals.length)VertexData.ComputeNormals(data.positions,data.indices,data.normals);
        data.applyToMesh(mesh);
        mesh.parent=root;
        const mat=new PBRMaterial('step-mat-'+idx,ps);
        const c=Array.isArray(m.color)?m.color:null;
        mat.albedoColor=c?new Color3(c[0],c[1],c[2]):hex(idx%2===0?'#2a3542':'#4b6b84');
        mat.metallic=.48;mat.roughness=.32;mat.backFaceCulling=false;
        if(mat.clearCoat){mat.clearCoat.isEnabled=true;mat.clearCoat.intensity=.55;mat.clearCoat.roughness=.18;}
        mesh.material=mat;
        product.meshes.push(mesh);product.materials.push(mat);
      });
      const span=Math.max(maxX-minX,maxY-minY,maxZ-minZ,.001);
      const scale=2.0/span;
      const cx=(minX+maxX)/2,cy=(minY+maxY)/2,cz=(minZ+maxZ)/2;
      root.scaling.setAll(scale);
      root.position.set(-cx*scale,0.65-cy*scale,-cz*scale);
      product.meshes.push(root);
      product.camera.setTarget(new Vector3(0,0.65,0));
      product.camera.radius=2.6;
      host.dataset.productView='true';layer.hidden=true;
      canvas.setAttribute('aria-label','In-browser OCCT 3D STEP geometry for '+filename+'. Drag to orbit, scroll to zoom.');
      focus.textContent='Product Twin \u00b7 In-browser OCCT STEP \u00b7 '+filename+' \u00b7 '+res.meshes.length+' parts';
      diagnostic.textContent='Client-side OCCT WASM tessellation \u00b7 '+triCount.toLocaleString()+' triangles \u00b7 no solver release';
      onProductView(true);
      return {ok:true,parts:res.meshes.length,triangles:triCount};
    }
    const wipStacks=new Map();
    function stressRamp(t){
      const u=Math.max(0,Math.min(1,t));
      if(u<.25)return [0.15,0.45+u*2.2,1.0,1];
      if(u<.5)return [0.15,1.0,1.0-(u-.25)*3.4,1];
      if(u<.75)return [0.15+(u-.5)*3.4,1.0,0.15,1];
      return [1.0,1.0-(u-.75)*3.4,0.12,1];
    }
    function applyStressColormap(evidence){
      if(!evidence||evidence.status!=='VERIFIED'||!Number.isFinite(Number(evidence.maxStressMpa))){
        return {applied:false,reason:'NO_VERIFIED_SOLVER_EVIDENCE'};
      }
      if(!product||!product.meshes.length)return {applied:false,reason:'NO_PRODUCT_MESH'};
      const peak=Math.max(1,Number(evidence.maxStressMpa));
      const allow=Math.max(1,Number(evidence.allowableMpa)||peak*1.5);
      const ratioMax=Math.min(1.2,peak/allow);
      let colored=0;
      for(const m of product.meshes){
        const pos=m?.getVerticesData?.('position');
        if(!pos?.length)continue;
        let minY=Infinity,maxY=-Infinity;
        for(let i=1;i<pos.length;i+=3){if(pos[i]<minY)minY=pos[i];if(pos[i]>maxY)maxY=pos[i];}
        const span=Math.max(maxY-minY,.001);
        const cols=new Array((pos.length/3)*4);
        for(let i=0,v=0;i<pos.length;i+=3,v+=4){
          const ny=(pos[i+1]-minY)/span;
          const t=Math.min(1,Math.max(0,(0.25+0.75*(1-Math.abs(ny-.48)*1.7))*ratioMax));
          const [r,g,b,a]=stressRamp(t);
          cols[v]=r;cols[v+1]=g;cols[v+2]=b;cols[v+3]=a;
        }
        m.setVerticesData('color',cols,false);
        m.useVertexColors=true;
        if(m.material)m.material.albedoColor=new Color3(1,1,1);
        colored++;
      }
      const rf=(allow/peak).toFixed(2);
      diagnostic.textContent='Verified FEA Stress Map \u00b7 Peak '+peak.toFixed(1)+' MPa \u00b7 RF '+rf;
      return {applied:colored>0,meshesColored:colored,reserveFactor:Number(rf)};
    }
    function clearStressColormap(){
      if(!product)return;
      for(const m of product.meshes){if(m?.useVertexColors!==undefined)m.useVertexColors=false;}
    }
    function setWipLevels(levels={}){
      for(const arr of wipStacks.values())for(const m of arr)m.dispose();
      wipStacks.clear();
      for(const [zoneId,rawVal] of Object.entries(levels||{})){
        const room=roomData.get(zoneId);const val=Number(rawVal)||0;
        if(!room||val<=0)continue;
        const count=Math.max(1,Math.min(8,Math.ceil(val/14)));
        const color=val>=85?'#ff5a67':val>=60?'#ffb04e':'#37d8ff';
        const stack=[];
        for(let i=0;i<count;i++){
          const tray=CreateBox('wip-'+zoneId+'-'+i,{width:.46,height:.11,depth:.34},scene);
          tray.position.set(room.x+room.w*.36,.08+i*.13,room.z+room.d*.34);
          tray.isPickable=false;
          const mat=new PBRMaterial('wip-mat-'+zoneId+'-'+i,scene);
          mat.albedoColor=hex(color);mat.emissiveColor=hex(color).scale(val>=85?.45:.18);
          mat.metallic=.25;mat.roughness=.3;
          tray.material=mat;stack.push(tray);
        }
        wipStacks.set(zoneId,stack);
      }
    }
    function showProduct(options={}){
      if(xrActive||disposed)return false;
      const mode=['solid','wireframe','transparent','sectional'].includes(options.mode)?options.mode:'solid';
      const component=['all','frame','fork'].includes(options.component)?options.component:'all';
      const ps=ensureProductScene();
      const palette=['#37c8ff','#ffb84d','#ff6bd5','#7dff8a'];
      for(const part of buildReferenceProductGeometry({component,section:mode==='sectional'?options.section:null,ply:options.ply})){
        const mesh=new Mesh(part.name,ps),data=new VertexData();
        data.positions=part.positions;data.indices=part.indices;data.normals=[];
        VertexData.ComputeNormals(data.positions,data.indices,data.normals);data.applyToMesh(mesh);
        const mat=new PBRMaterial(part.name+'-material',ps);
        const layerIndex=part.kind.startsWith('ply-')?Number(part.kind.slice(4)):-1;
        mat.albedoColor=hex(layerIndex>=0?palette[layerIndex]:part.kind==='wheel'?'#526675':'#596b7b');
        mat.metallic=.35;mat.roughness=.42;mat.backFaceCulling=false;
        mat.wireframe=mode==='wireframe';mat.alpha=layerIndex>=0?.32:mode==='transparent'?.35:1;
        mesh.material=mat;product.meshes.push(mesh);product.materials.push(mat);
      }
      host.dataset.productView='true';layer.hidden=true;
      canvas.setAttribute('aria-label','Synthetic reference frame and fork. Drag to orbit, scroll to zoom.');
      focus.textContent='Product Twin · synthetic reference geometry · '+component+' · '+mode;
      diagnostic.textContent='Shared Babylon.js canvas · no approved OEM CAD or solver evidence';
      onProductView(true);return true;
    }
    function applyProductStressContour(field,options={}){
      if(xrActive||disposed||!product)return {ok:false,reason:'NO_PRODUCT_SCENE',holdMessage:'HOLD — no active product mesh scene. No product contour available.'};
      const check=validateNodalStressField(field,options.expected);
      if(!check.valid){
        delete host.dataset.feaContour;
        return {ok:false,reason:check.reason,holdMessage:check.holdMessage};
      }
      const meshTargets=product.meshes.filter(m=>typeof m?.getVerticesData==='function'&&m.getVerticesData('position')?.length);
      if(!meshTargets.length)return {ok:false,reason:'NO_PRODUCT_MESH',holdMessage:'HOLD — no product mesh vertices available. No product contour available.'};
      let lastMapped=null,mappedMeshes=0;
      for(const mesh of meshTargets){
        const res=applyContourToBabylonMesh(mesh,field,options);
        if(!res.ok)return res;
        lastMapped=res;mappedMeshes++;
      }
      host.dataset.feaContour=lastMapped.scopeBanner;
      focus.textContent='Product Twin · CalculiX Von Mises contour · '+lastMapped.provenance.component+' · peak '+lastMapped.provenance.peakVonMisesMpa.toFixed(3)+' MPa';
      diagnostic.textContent=lastMapped.scopeBanner+' · FRD '+lastMapped.provenance.frd_sha256.slice(0,12)+' · '+lastMapped.provenance.sourceNodeCount+' verified nodes';
      return {ok:true,mappedMeshes,scopeBanner:lastMapped.scopeBanner,scopeNote:lastMapped.scopeNote,legend:lastMapped.legend,provenance:lastMapped.provenance};
    }
    function applyProductSolverOverlay(overlay, options={}){
      if(overlay?.overlayStatus==='SOLVER_VERIFIED'&&overlay.stressField&&options.expected?.frd_sha256&&options.expected?.component){
        return applyProductStressContour(overlay.stressField,options);
      }
      const holdMessage='HOLD — no approved solver data mapped to the product mesh.';
      if(product&&!disposed)diagnostic.textContent=holdMessage;
      return {ok:false,reason:'NO_APPROVED_SOLVER_DATA',holdMessage};
    }
    engine.runRenderLoop(()=>{
      if(document.hidden){graphics.reset();nextSample=performance.now()+2000;return;}
      if(product){product.scene.render();publishFrameEvidence(product.scene,'product');return;}
      scene.render();publishFrameEvidence(scene,'factory');
      drawLabels();
      const now=performance.now();
      if(!xrActive&&now>=nextSample){nextSample=now+2000;if(graphics.sample(engine.getFps()))resize();}
    });
    return {
      select,
      showProduct,
      showStepBuffer,
      applyProductStressContour,
      applyProductSolverOverlay,
      setWipLevels,
      applyStressColormap,
      clearStressColormap,
      async startXR(mode) {
        if(product){onXRStatus('Return to factory view before starting XR.');return;}
        try {
          const experience=await xrExperience;
          if(!experience?.baseExperience) throw Error('No supported WebXR session.');
          xrActive=true;graphics.reset();
          await experience.baseExperience.enterXRAsync(mode,mode==='immersive-ar'?'local':'local-floor');
          experience.baseExperience.sessionManager.onXRSessionEnded.addOnce(()=>{if(!disposed){xrActive=false;graphics.reset();nextSample=performance.now()+2000;resize();}});
          onXRStatus('Babylon.js XR session active · scenario only.');
        } catch(error) {
          xrActive=false;graphics.reset();
          onXRStatus('XR unavailable · '+String(error.message).slice(0,90));
        }
      },
      reset:()=>select('overview'),
      showPlan:()=>select('overview',{plan:true}),
      setDesFrame,
      readControlState:id=>controlLayer?.read(id)??null,
      setLabSample(input){const sample=input?labReferenceSample(input.method,input.peakN,input.progress):null;labSample=sample?.status==='SCENARIO'?sample:null;controlLayer?.setLabSample(labSample);applyDesAnimations();if(labSample){host.dataset.labRig=labSample.rig;host.dataset.labStroke=String(labSample.stroke);}else{delete host.dataset.labRig;delete host.dataset.labStroke;}return sample;},
      setLabelMode(mode){if(['rooms','equipment','off'].includes(mode))labelMode=mode;},
      setPlcSample(sample){plcSample=sample;controlLayer?.setPlcSample(sample);syncActivityPads();applyDesAnimations();},
      setTrimMotion(motion) {
        trimState=motion;
        host.dataset.trimPhase=motion?.phase??'Idle';
        if(!desActive){trimElapsed=0;if(trimPlaying)applyTrimMotion();}
      },
      setPlaying(next) {
        trimPlaying=next;
        controlLayer?.setPlaying(next);syncActivityPads();
        applyDesAnimations();
      },
      setQuality(quality) {
        if(graphics.select(quality))resize();
      },
      setOverlayMode(mode,context={}) {
        routeMesh.setEnabled(mode==='flow');
        branches.setEnabled(mode==='flow');
        blueprint.setEnabled(mode==='blueprint');
        for(const {edge,mesh} of utilityMeshes)mesh.setEnabled(mode==='utility-'+edge.group&&edge.phase<=(context.utilityPhase??1));
        const colors={bottleneck:'#ffb04e',quality:'#f482a7',ehs:'#73e5bb'};
        const active=mode==='bottleneck'?[context.bottleneckStage]:mode==='quality'?
          context.heldStages??[]:mode==='ehs'?['prepreg-storage','prepreg-laser','paint-booth','curing']:[];
        for(const [id,mesh] of alertPads) {
          const visible=active.includes(id);
          mesh.setEnabled(visible);
          if(visible)mesh.material.emissiveColor=hex(colors[mode]);
        }
      },
      setLightingMode(mode) {
        ambient.intensity=mode==='night'?.63:.96;
        key.intensity=mode==='night'?1.2:2.05;
        key.diffuse=hex(mode==='thermal'?'#ff9654':mode==='night'?'#8fc8ff':'#e6f5ff');
        scene.clearColor=mode==='thermal'?new Color4(.075,.027,.085,1):new Color4(.025,.051,.078,1);
      },
      mountCadMesh(geometry,id='curing') {
        const room=roomData.get(id)??roomData.get('curing');
        if(geometry?.status!=='SCENARIO'||!(geometry.positions instanceof Float32Array)||!room)return {mounted:false,reason:'INVALID_CAD_GEOMETRY'};
        cad?.dispose();
        cad=new Mesh('offline-cad-preview',scene);
        const data=new VertexData();
        data.positions=geometry.positions;
        data.indices=geometry.indices??Array.from({length:geometry.positions.length/3},(_,i)=>i);
        data.normals=[];
        VertexData.ComputeNormals(data.positions,data.indices,data.normals);
        data.applyToMesh(cad);
        const bounds=cad.getBoundingInfo().boundingBox;
        const size=bounds.maximum.subtract(bounds.minimum);
        const scale=Math.min(4,2/Math.max(size.x,size.y,size.z,.001));
        cad.scaling.setAll(scale);
        cad.position.set(room.x-bounds.center.x*scale,1.1-bounds.minimum.y*scale,room.z-bounds.center.z*scale);
        cad.material=cyan;
        select(room.id);
        return {mounted:true,zoneId:room.id,vertexCount:geometry.vertexCount,triangleCount:geometry.triangleCount};
      },
      dispose() {
        delete host.dataset.labRig;delete host.dataset.labStroke;
        disposed=true;
        for(const arr of wipStacks.values())for(const m of arr)m.dispose();wipStacks.clear();
        xr?.dispose();
        product?.scene.dispose();product=null;
        observer.disconnect();
        layer.remove();
        overheadHud.remove();
        engine.stopRenderLoop();
        for(const container of loadedContainers)container.dispose();
        scene.dispose();
        engine.dispose();
        delete host.dataset.activeView;delete host.dataset.renderedMeshes;delete host.dataset.productView;delete host.dataset.factoryCamera;delete host.dataset.feaContour;
        canvas.remove();
      }
    };
  } catch(error) {
    observer?.disconnect();
    labelLayer?.remove();
    overheadHud?.remove();
    for(const container of loadedContainers)container.dispose();
    scene?.dispose();
    engine?.dispose();
    canvas.remove();
    throw error;
  }
}

/**
 * Loads shipped SSOT glTF 2.0 (.glb) machine and robot assets into a Babylon.js
 * scene at their canonical room coordinates (read-only simulation geometry).
 */
export async function loadSsotGlbAssets(scene, {loader = LoadAssetContainerAsync} = {}) {
  const loaded = [];
  for (const asset of ASSET_GLB_MANIFEST) {
    if (asset.status !== 'shipped' || !asset.uri || asset.id === 'STUDIO-PANELS') continue;
    const room = getSsotRoom(asset.roomId);
    if (!room) continue;
    const container = await loader(asset.uri, scene);
    const root = new TransformNode(`ssot-glb-${asset.id}`, scene);
    root.position.set(room.x, 0, room.z);
    for (const mesh of container.meshes || []) {
      mesh.parent = root;
      mesh.receiveShadows = true;
    }
    container.addAllToScene();
    loaded.push({id: asset.id, roomId: asset.roomId, uri: asset.uri, node: root, container});
  }
  return loaded;
}

/**
 * Configures studio PBR lighting and an optional CC0 HDRI/.env environment map
 * (e.g. Poly Haven) on a Babylon.js scene, with graceful offline fallback.
 */
export function configureStudioEnvironment(scene, {
  environmentUrl = null,
  intensity = 1.0,
  exposure = 1.12,
  contrast = 1.22,
  createEnv = null
} = {}) {
  if (!scene) throw new Error('SCENE_REQUIRED');
  scene.environmentIntensity = Number.isFinite(intensity) ? Math.max(0, Math.min(2, intensity)) : 1.0;
  if (scene.imageProcessingConfiguration) {
    scene.imageProcessingConfiguration.toneMappingEnabled = true;
    scene.imageProcessingConfiguration.toneMappingType = 1; // ACES
    scene.imageProcessingConfiguration.exposure = exposure;
    scene.imageProcessingConfiguration.contrast = contrast;
  }
  let hdriApplied = false;
  if (environmentUrl && typeof createEnv === 'function') {
    try {
      const tex = createEnv(environmentUrl, scene);
      if (tex) { scene.environmentTexture = tex; hdriApplied = true; }
    } catch {
      hdriApplied = false;
    }
  }
  return Object.freeze({
    hdriApplied,
    environmentUrl: hdriApplied ? environmentUrl : null,
    intensity: scene.environmentIntensity,
    exposure,
    contrast
  });
}
