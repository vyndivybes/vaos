import {Vector3} from './vendor/babylon-factory-9.38.1.mjs';
import {INDUSTRIAL_TRANSFER_LINES, INDUSTRIAL_TRANSFER_MODULES} from './factory-twin-industrial-layout.mjs';

export function buildFactoryLogistics({assetContainer,bounds,box,material,shadow}) {
 const steel=material('craneway steel','#49575f',.58,.29);
 const yellow=material('crane safety enamel','#f5b928',.20,.31);
 const graphite=material('hoist and carrier graphite','#151f27',.29,.45);
 const carbon=material('carbon laminate','#18282f',.18,.24);
 const raw=material('prepreg backing','#b1d6d9',.06,.43);
 const glass=material('cleanroom panels','#9ed2d9',.1,.20,null,.22);
 const trim=material('cleanroom aluminium','#9baab1',.52,.27);
 const lamp=material('workcell task light','#e4fdfe',.07,.42,'#89c0d2');

 function tag(mesh,assetId,zoneId,equipmentId) {
  mesh.metadata={assetId,zoneId,equipmentId};
  mesh.isPickable=true;
  if(mesh.material?.alpha===1)shadow.addShadowCaster(mesh);
  return mesh;
 }
 function beam(label,a,b,width,mat) {
  const start=Vector3.FromArray(a),end=Vector3.FromArray(b);
  const middle=start.add(end).scale(.5);
  const mesh=box(label,width,width,Vector3.Distance(start,end),middle.x,middle.y,middle.z,mat);
  mesh.lookAt(end);
  return mesh;
 }
 const roller=bounds.CONVEYOR;
 const moduleWidth=roller.size[0];
 for(const line of INDUSTRIAL_TRANSFER_LINES) {
  const tagRoller=mesh=>tag(mesh,line.assetId,line.zoneId,line.id);
  for(let index=0;index<INDUSTRIAL_TRANSFER_MODULES;index++){
   const x=line.x+(index-(INDUSTRIAL_TRANSFER_MODULES-1)/2)*moduleWidth;
   const clone=assetContainer.instantiateModelsToScene(name=>line.id+'/'+index+'/'+name,false,{doNotInstantiate:true});
   for(const root of clone.rootNodes){
    root.position.addInPlace(new Vector3(x-(roller.min[0]+roller.max[0])/2,-roller.min[1],line.z-(roller.min[2]+roller.max[2])/2));
    for(const part of root.getChildMeshes())if(part.getTotalVertices()>0)tagRoller(part);
   }
   const frame=[[ -.53,-.27],[.49,-.21],[.14,.29],[-.53,-.27],[.57,.24],[.14,.29]];
   const fork=[[-.42,-.27],[.37,-.12],[-.42,.27],[.37,-.12],[.58,.04]];
   const profile=line.id.startsWith('FRAME')?frame:fork;
   const y=roller.max[1]-roller.min[1]+.06;
   const world=([dx,dz])=>[x+dx,y,line.z+dz];
   box('laminate carrier',1.25,.045,.75,x,y-.047,line.z,graphite);
   for(let j=1;j<profile.length;j++)tagRoller(beam('carbon part profile',world(profile[j-1]),world(profile[j]),.055,carbon));
  }
 }

 const craneId='CRANE-CURE-01';
 const crane=(name,w,h,d,x,y,z,mat)=>tag(box(name,w,h,d,x,y,z,mat),'BRIDGE_CRANE','curing',craneId);
 for(const x of [-15.65,-2.75]) {
  for(const z of [-8.95,-5.25]){
   crane('crane runway column',.23,4.12,.23,x,2.06,z,steel);
   crane('crane baseplate',.44,.07,.39,x,.035,z,graphite);
   crane('column guarding',.29,.74,.29,x,.40,z,yellow);
  }
  crane('runway rail',.30,.20,4.05,x,4.11,-7.1,steel);
  crane('end carriage',.48,.20,1.26,x,4.35,-7.55,yellow);
 }
 crane('overhead girder',13.14,.36,.27,-9.2,4.48,-7.55,yellow);
 for(const y of [4.28,4.69])crane('girder flange',13.14,.062,.47,-9.2,y,-7.55,yellow);
 crane('hoist trolley',.62,.34,.55,-8.6,4.03,-7.55,graphite);
 for(const dx of [-.12,.12])crane('hoist rope',.030,1.09,.030,-8.6+dx,3.36,-7.55,steel);
 crane('hook block',.43,.25,.25,-8.6,2.72,-7.55,yellow);
 crane('hook keeper',.14,.18,.10,-8.6,2.51,-7.55,graphite);

 // Perimeter glazing stays around the cold/ply cutting cells, with a clear front opening.
 const front=-9.13;
 for(const [x,width] of [[-19.15,4.10],[-12.63,4.68]]) {
  box('cleanroom window',width,2.12,.05,x,1.39,front,glass);
  for(const y of [.32,2.46]) box('cleanroom sill',width,.068,.09,x,y,front,trim);
  for(const offset of [-width/2,0,width/2])box('cleanroom mullion',.07,2.58,.08,x+offset,1.29,front,trim);
  box('cleanroom task strip',width-.15,.05,.11,x,2.43,front-.11,lamp);
 }
 // Prep worktop stacks and a dispatch carton add material cues without consuming aisle clearance.
 for(const [x,z] of [[-18.6,-2.92],[-13,-3.29],[-8.9,-3.24]]) {
  for(let layer=0;layer<3;layer++)box('prepreg ply on workstation',.67,.024,.40,x,.89+layer*.026,z,layer===1?raw:carbon);
 }
 const kraft=material('kraft cartons','#a37445',0,.8);
 for(const [dx,dz,y] of [[.51,-.11,.87],[-.31,.14,.87]])
  box('packed shipment carton',.48,.32,.41,14+dx,y,3.5+dz,kraft);
}
