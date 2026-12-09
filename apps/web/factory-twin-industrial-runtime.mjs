import {INDUSTRIAL_LIBRARY} from './factory-twin-industrial-library.mjs';
import {createIndustrialGeometry,createIndustrialGlb} from './factory-twin-industrial-glb.mjs';
import {INDUSTRIAL_HALL,INDUSTRIAL_LAYOUT,validateIndustrialLayout,industrialPlacementPose} from './factory-twin-industrial-layout.mjs';
const S=INDUSTRIAL_HALL.displayMetresPerUnit;
// Preserve the established Three.js command-view framing across renderer units.
export const INDUSTRIAL_THREE_INITIAL=Object.freeze({azimuth:.28,elevation:.92,distance:26.5,targetX:0,targetZ:.4});
export function industrialOverview(aspect=1.5){
 const a=Number.isFinite(aspect)&&aspect>0?aspect:1.5;
 return {...INDUSTRIAL_THREE_INITIAL,distance:Math.max(INDUSTRIAL_THREE_INITIAL.distance,37/Math.max(.8,a))};
}
export function industrialThreeEye({azimuth,elevation,distance,targetX,targetZ}){
 return [targetX+distance*Math.sin(azimuth)*Math.cos(elevation),distance*Math.sin(elevation)+1.8,targetZ+distance*Math.cos(azimuth)*Math.cos(elevation)];
}
export function industrialBabylonOverview(aspect){
 const state=industrialOverview(aspect),eye=industrialThreeEye(state).map(n=>n*S);
 const target=[state.targetX*S,.55*S,state.targetZ*S];
 const [x,y,z]=eye.map((n,i)=>n-target[i]),radius=Math.hypot(x,y,z);
 return {alpha:Math.atan2(z,x),beta:Math.acos(y/radius),radius,target,fov:Math.PI/4};
}
export function industrialThreePlacement(placement,bounds){
 const p=industrialPlacementPose(placement,bounds);
 return {x:p.x/S,y:p.y/S,z:p.z/S,yaw:p.yaw};
}
export function prepareIndustrialFactory(){
 const geometry=createIndustrialGeometry(),models={},bounds={};
 for(const [id,asset] of Object.entries(INDUSTRIAL_LIBRARY.assets)){
  const model=createIndustrialGlb(asset,INDUSTRIAL_LIBRARY.materials,geometry);
  models[id]=model;bounds[id]=model.bounds;
 }
 const layout=validateIndustrialLayout(INDUSTRIAL_LAYOUT,bounds,INDUSTRIAL_HALL);
 if(layout.status!=='SCENARIO')throw Error('Industrial layout held: '+JSON.stringify(layout.issues));
 return {models,bounds,layout};
}
export function industrialDisplayZones(rooms,bounds){
 return rooms.map(room=>{
  const candidates=INDUSTRIAL_LAYOUT.filter(p=>p.zoneId===room.id);
  const p=candidates.find(p=>p.id==='MACHINING-1'||p.id==='ASSEMBLY-1'||p.id==='TOOLS-01')??candidates[0];
  if(!p)return {...room};
  const b=bounds[p.assetId].size;
  return {...room,x:p.x/S,z:p.z/S,w:(b[0]+.5)/S,d:(b[2]+.5)/S};
 });
}
// Only the deterministic local GLB subset emitted by our own exporter is accepted.
export function decodeIndustrialGlb(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.byteLength<28||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.byteLength)throw Error('Invalid local GLB');
 const n=v.getUint32(12,true),off=n+28;
 if(n%4||off>bytes.byteLength||v.getUint32(16,true)!==0x4e4f534a||v.getUint32(n+24,true)!==0x004e4942||v.getUint32(n+20,true)!==bytes.byteLength-off)throw Error('Invalid local GLB chunks');
 const json=JSON.parse(decodeURIComponent(Array.from(bytes.subarray(20,20+n),b=>'%'+b.toString(16).padStart(2,'0')).join('')));
 if(json.buffers.length!==1||json.buffers[0].uri||json.images?.length||json.buffers[0].byteLength!==bytes.byteLength-off)throw Error('External or invalid buffer');
 function read(i){
  const a=json.accessors[i],b=json.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null;
  const k={SCALAR:1,VEC3:3,VEC4:4}[a.type];
  if(!C||!k||b.buffer!==0||b.byteStride||a.sparse||a.byteOffset||b.byteOffset<0||a.count*k*C.BYTES_PER_ELEMENT>b.byteLength||b.byteOffset+b.byteLength>json.buffers[0].byteLength)throw Error('Unsupported GLB accessor');
  return new C(bytes.buffer.slice(bytes.byteOffset+off+b.byteOffset,bytes.byteOffset+off+b.byteOffset+a.count*k*C.BYTES_PER_ELEMENT));
 }
 return {json,read};
}
export function mountIndustrialFactory({THREE,prepared,facilities,selectable,geometrySet,materialSet}){
 const caches={},mixers=[],instances=new Map(),rooms=new Map(facilities.map(f=>[f.id,f]));
 for(const p of INDUSTRIAL_LAYOUT){
  const room=rooms.get(p.zoneId);if(!room)throw Error('Unmapped workcell '+p.zoneId);
  if(!caches[p.assetId]){
   const {json,read}=decodeIndustrialGlb(prepared.models[p.assetId].bytes);
   const mats=json.materials.map(m=>{const f=m.pbrMetallicRoughness,c=f.baseColorFactor;const mat=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(c[0],c[1],c[2]),metalness:f.metallicFactor,roughness:f.roughnessFactor,transparent:c[3]<1,opacity:c[3],depthWrite:c[3]===1,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide});materialSet.add(mat);return mat});
   const geos=json.meshes.map(m=>{const a=m.primitives[0],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(read(a.attributes.POSITION),3));g.setAttribute('normal',new THREE.BufferAttribute(read(a.attributes.NORMAL),3));g.setIndex(new THREE.BufferAttribute(read(a.indices),1));g.computeBoundingSphere();geometrySet.add(g);return {g,mat:mats[a.material]}});
   caches[p.assetId]={json,read,geos};
  }
  const {json,read,geos}=caches[p.assetId];
  const nodes=json.nodes.map(n=>{const mesh=n.mesh===undefined?new THREE.Group():new THREE.Mesh(geos[n.mesh].g,geos[n.mesh].mat);mesh.name=n.name;if(n.translation)mesh.position.fromArray(n.translation);if(n.rotation)mesh.quaternion.fromArray(n.rotation);if(n.scale)mesh.scale.fromArray(n.scale);if(mesh.isMesh){mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=true;mesh.userData={zoneId:p.zoneId,equipment:true,equipmentId:p.id,assetId:p.assetId,partId:n.extras?.partId,simulatedOnly:true,representation:p.representation};selectable.push(mesh)}return mesh});
  json.nodes.forEach((n,i)=>{for(const child of n.children??[])nodes[i].add(nodes[child])});
  const root=new THREE.Group();root.name=p.id;root.add(nodes[0]);root.scale.setScalar(1/S);
  const pose=industrialThreePlacement(p,prepared.bounds[p.assetId]);root.rotation.y=pose.yaw;root.position.set(pose.x,pose.y,pose.z);
  room.group.add(root);instances.set(p.id,root);
  for(const anim of json.animations??[]){const tracks=anim.channels.map(c=>{const sampler=anim.samplers[c.sampler],n=nodes[c.target.node],times=read(sampler.input),values=read(sampler.output);return c.target.path==='rotation'?new THREE.QuaternionKeyframeTrack(n.uuid+'.quaternion',times,values):new THREE.VectorKeyframeTrack(n.uuid+'.position',times,values)});const mixer=new THREE.AnimationMixer(root);mixer.clipAction(new THREE.AnimationClip(anim.name,-1,tracks)).play();mixers.push(mixer)}
 }
 return {instances,update:dt=>{for(const m of mixers)m.update(dt)},dispose:()=>{for(const m of mixers){m.stopAllAction();m.uncacheRoot(m.getRoot())}},animatedInstances:mixers.length};
}
export function buildIndustrialHall({box,material}){
 const w=44/S,d=28/S,h=2.6,wall=material(0x9daab0,{roughness:.8}),floor=material(0x788b91,{kind:'concrete'}),aisle=material(0x435661,{roughness:.9}),line=material(0xd8b44c,{roughness:.7}),metal=material(0x5b727e,{metalness:.55});
 box(w,.2,d,0,-.13,0,floor);box(w,h,.12,0,h/2,-d/2,wall);box(.12,h,d,-w/2,h/2,0,wall);
 const a=2.4/S;box(w,.014,a,0,-.015,0,aisle);box(a,.014,d,0,-.015,0,aisle);
 for(const sign of [-1,1]){box(w,.012,.045,0,.001,sign*a/2,line);box(.045,.012,d,sign*a/2,.001,0,line)}
 for(const x of [-w/2+.2,-w/4,0,w/4,w/2-.2]){box(.16,h,.16,x,h/2,-d/2+.15,metal);box(.15,.18,.65,x,h-.1,-d/2+.5,metal)}
}
