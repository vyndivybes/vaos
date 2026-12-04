// Deterministic GLB 2.0 export of the same parametric meshes used in the VAOS runtime. No third-party asset bytes.
export function createIndustrialGeometry(){
 const out={};
 function mesh(name,positions,normals,indices){
  // Guarantee outward winding for all non-degenerate triangles.
  for(let i=0;i<indices.length;i+=3){const [a,b,c]=indices.slice(i,i+3).map(x=>x*3);const u=[positions[b]-positions[a],positions[b+1]-positions[a+1],positions[b+2]-positions[a+2]],v=[positions[c]-positions[a],positions[c+1]-positions[a+1],positions[c+2]-positions[a+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(n[0]*normals[a]+n[1]*normals[a+1]+n[2]*normals[a+2]<0)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]]}
  out[name]={positions:new Float32Array(positions),normals:new Float32Array(normals),indices:new Uint16Array(indices)};
 }
 {const p=[],n=[],ind=[];for(const [axis,sign] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const other=[0,1,2].filter(x=>x!==axis),idx=p.length/3;for(const [a,b] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const pos=[0,0,0],normal=[0,0,0];pos[axis]=sign*.5;pos[other[0]]=a;pos[other[1]]=b;normal[axis]=sign;p.push(...pos);n.push(...normal);}ind.push(idx,idx+1,idx+2,idx,idx+2,idx+3)}mesh("box",p,n,ind)}
 {const p=[],n=[],ind=[],s=24;for(let i=0;i<=s;i++){const a=i*2*Math.PI/s,x=Math.cos(a),z=Math.sin(a);for(const y of [-.5,.5]){p.push(x*.5,y,z*.5);n.push(x,0,z)}if(i<s){const k=i*2;ind.push(k,k+1,k+2,k+1,k+3,k+2)}}for(const y of [-.5,.5]){const c=p.length/3;p.push(0,y,0);n.push(0,Math.sign(y),0);for(let i=0;i<=s;i++){const a=i*2*Math.PI/s;p.push(.5*Math.cos(a),y,.5*Math.sin(a));n.push(0,Math.sign(y),0);if(i<s)ind.push(c,c+i+1,c+i+2)}}mesh("cylinder",p,n,ind)}
 {const p=[],n=[],ind=[],lat=12,lon=20;for(let j=0;j<=lat;j++)for(let i=0;i<=lon;i++){const th=j*Math.PI/lat,ph=i*2*Math.PI/lon,x=Math.sin(th)*Math.cos(ph),y=Math.cos(th),z=Math.sin(th)*Math.sin(ph);p.push(.5*x,.5*y,.5*z);n.push(x,y,z);if(i<lon&&j<lat){const k=j*(lon+1)+i;ind.push(k,k+1,k+lon+1,k+1,k+lon+2,k+lon+1)}}mesh("sphere",p,n,ind)}
 {const p=[],n=[],ind=[],major=24,minor=10;for(let j=0;j<=major;j++)for(let i=0;i<=minor;i++){const a=j*2*Math.PI/major,b=i*2*Math.PI/minor,c=Math.cos(a),s=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);p.push((.45+.05*cb)*c,(.45+.05*cb)*s,.05*sb);n.push(cb*c,cb*s,sb);if(i<minor&&j<major){const k=j*(minor+1)+i;ind.push(k,k+1,k+minor+1,k+1,k+minor+2,k+minor+1)}}mesh("torus",p,n,ind)}
 return out;
}

export function rotateIndustrialVector(v,q){const [x,y,z,w]=q,[a,b,c]=v;const tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx]}

export function getIndustrialAssetBounds(asset,geometry=createIndustrialGeometry()){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 const jointMap=new Map((asset.joints??[]).flatMap(j=>j.partIds.map(id=>[id,j])));
 for(const part of asset.parts){const positions=geometry[part.shape].positions,j=jointMap.get(part.id);for(let i=0;i<positions.length;i+=3){const v=rotateIndustrialVector([positions[i]*part.size[0],positions[i+1]*part.size[1],positions[i+2]*part.size[2]],part.q).map((x,k)=>x+part.p[k]);const poses=[v];if(part.motion?.translation)poses.push(v.map((x,k)=>x+part.motion.translation[k]));if(j){const q=[...j.axis.map(x=>x*Math.sin(j.angle/2)),Math.cos(j.angle/2)];poses.push(rotateIndustrialVector(v.map((x,k)=>x-j.pivot[k]),q).map((x,k)=>x+j.pivot[k]))}for(const pose of poses)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],pose[k]);hi[k]=Math.max(hi[k],pose[k])}}}
 return {min:lo,max:hi,size:hi.map((x,i)=>x-lo[i])};
}

export function createIndustrialGlb(asset,materials,geometry=createIndustrialGeometry()){
 const j={asset:{version:"2.0",generator:"VAOS Industrial Library v1"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:asset.id,children:[],extras:{assetId:asset.id,provenance:asset.provenance,engineeringCertified:false,units:"m",motionBasis:asset.motionBasis}}],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]};
 const chunks=[];let offset=0;
 function accessor(data,type,componentType,count,target,bounds){const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);const view={buffer:0,byteOffset:offset,byteLength:bytes.byteLength};if(target)view.target=target;const vi=j.bufferViews.push(view)-1;chunks.push({offset,bytes});offset=(offset+bytes.byteLength+3)&~3;const a={bufferView:vi,componentType,count,type};if(bounds)Object.assign(a,bounds);return j.accessors.push(a)-1;}
 const geo={};for(const shape of new Set(asset.parts.map(p=>p.shape))){const g=geometry[shape];const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<g.positions.length;i++){min[i%3]=Math.min(min[i%3],g.positions[i]);max[i%3]=Math.max(max[i%3],g.positions[i])}geo[shape]={POSITION:accessor(g.positions,"VEC3",5126,g.positions.length/3,34962,{min,max}),NORMAL:accessor(g.normals,"VEC3",5126,g.normals.length/3,34962),indices:accessor(g.indices,"SCALAR",5123,g.indices.length,34963)};}
 const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,matMap={};
 for(const name of new Set(asset.parts.map(p=>p.mat))){const [hex,metallic,roughness,alpha=1]=materials[name];const m={name,pbrMetallicRoughness:{baseColorFactor:[linear(((hex>>16)&255)/255),linear(((hex>>8)&255)/255),linear((hex&255)/255),alpha],metallicFactor:metallic,roughnessFactor:roughness}};if(alpha<1){m.alphaMode="BLEND";m.doubleSided=true;}matMap[name]=j.materials.push(m)-1;}
 const meshMap={};for(const part of asset.parts){const k=part.shape+":"+part.mat;if(meshMap[k]!==undefined)continue;const g=geo[part.shape];meshMap[k]=j.meshes.push({name:k,primitives:[{attributes:{POSITION:g.POSITION,NORMAL:g.NORMAL},indices:g.indices,material:matMap[part.mat],mode:4}]})-1;}
 const jointMap=new Map(),jointNodes=[];for(const joint of asset.joints??[]){const index=j.nodes.push({name:joint.id,translation:joint.pivot,children:[]})-1;j.nodes[0].children.push(index);jointNodes.push({joint,index});for(const id of joint.partIds)jointMap.set(id,{joint,index});}
 const animated=[];let triangles=0;
 for(const p of asset.parts){const parent=jointMap.get(p.id),pos=parent?p.p.map((x,k)=>x-parent.joint.pivot[k]):p.p;const node={name:p.id+" "+p.name,mesh:meshMap[p.shape+":"+p.mat],translation:pos,rotation:p.q,scale:p.size,extras:{partId:p.id,partName:p.name}};const index=j.nodes.push(node)-1;j.nodes[parent?.index??0].children.push(index);triangles+=geometry[p.shape].indices.length/3;if(p.motion?.translation)animated.push({index,path:"translation",values:[...pos,...pos.map((x,k)=>x+p.motion.translation[k]),...pos],type:"VEC3"});}
 for(const {joint,index} of jointNodes){animated.push({index,path:"rotation",values:[0,0,0,1,...joint.axis.map(x=>x*Math.sin(joint.angle/2)),Math.cos(joint.angle/2),0,0,0,1],type:"VEC4"});}
 if(animated.length){const times=accessor(new Float32Array([0,1.2,2.4]),"SCALAR",5126,3,undefined,{min:[0],max:[2.4]});const animation={name:"ILLUSTRATIVE_KINEMATICS",samplers:[],channels:[]};for(const a of animated){const output=accessor(new Float32Array(a.values),a.type,5126,3);const sampler=animation.samplers.push({input:times,output,interpolation:"LINEAR"})-1;animation.channels.push({sampler,target:{node:a.index,path:a.path}});}j.animations=[animation];}
 j.buffers[0].byteLength=offset;const bin=new Uint8Array(offset);for(const c of chunks)bin.set(c.bytes,c.offset);
 const raw=encodeURIComponent(JSON.stringify(j)),ascii=[];for(let i=0;i<raw.length;i++){if(raw[i]==="%"){ascii.push(parseInt(raw.slice(i+1,i+3),16));i+=2;}else ascii.push(raw.charCodeAt(i))}
 const jsonLen=(ascii.length+3)&~3,total=12+8+jsonLen+8+bin.length,bytes=new Uint8Array(total),dv=new DataView(bytes.buffer);dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,jsonLen,true);dv.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jsonLen);bytes.set(ascii,20);dv.setUint32(20+jsonLen,bin.length,true);dv.setUint32(24+jsonLen,0x004e4942,true);bytes.set(bin,28+jsonLen);
 return {bytes,json:j,triangles,animationChannels:animated.length,bounds:getIndustrialAssetBounds(asset,geometry)};
}
