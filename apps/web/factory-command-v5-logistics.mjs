import {Vector3} from './vendor/babylon-factory-9.38.1.mjs';
import {INDUSTRIAL_TRANSFER_LINES, INDUSTRIAL_TRANSFER_MODULES, INDUSTRIAL_LAYOUT, INDUSTRIAL_CRANE_ANCHOR} from './factory-twin-industrial-layout.mjs';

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
 const {x:cx,z:cz}=INDUSTRIAL_CRANE_ANCHOR;
 const crane=(name,w,h,d,x,y,z,mat)=>tag(box(name,w,h,d,cx+x,y,cz+z,mat),'BRIDGE_CRANE','curing',craneId);
 // Scenario-only local crane enclosure over the relocated cure cell.
 for(const x of [-3.25,3.25]){
  for(const z of [-1.55,1.55]){
   crane('crane runway column',.16,4.12,.16,x,2.06,z,steel);
   crane('crane baseplate',.22,.07,.22,x,.035,z,graphite);
  }
  crane('runway rail',.22,.20,3.26,x,4.11,0,steel);
  crane('end carriage',.38,.20,.68,x,4.35,0,yellow);
 }
 crane('overhead girder',6.66,.36,.27,0,4.48,0,yellow);
 for(const y of [4.28,4.69])crane('girder flange',6.66,.062,.47,0,y,0,yellow);
 crane('hoist trolley',.62,.34,.55,0,4.03,0,graphite);
 for(const dx of [-.12,.12])crane('hoist rope',.030,1.09,.030,dx,3.36,0,steel);
 crane('hook block',.43,.25,.25,0,2.72,0,yellow);
 crane('hook keeper',.14,.18,.10,0,2.51,0,graphite);

 // Perimeter glazing stays around the cold/ply cutting cells, with a clear front opening.
 const front=-9.13;
 for(const [id,width] of [['COLD_STORAGE-1',4.10],['PLY_CUTTING-1',4.68]]) {
  const {x}=INDUSTRIAL_LAYOUT.find(p=>p.id===id);
  box('cleanroom window',width,2.12,.05,x,1.39,front,glass);
  for(const y of [.32,2.46]) box('cleanroom sill',width,.068,.09,x,y,front,trim);
  for(const offset of [-width/2,0,width/2])box('cleanroom mullion',.07,2.58,.08,x+offset,1.29,front,trim);
  box('cleanroom task strip',width-.15,.05,.11,x,2.43,front-.11,lamp);
 }
 // Prep worktop stacks and a dispatch carton add material cues without consuming aisle clearance.
 for(const {x,z} of INDUSTRIAL_LAYOUT.filter(p=>['KITTING-1','FRAME_LAYUP-1','FRAME_LAYUP-2'].includes(p.id))) {
  for(let layer=0;layer<3;layer++)box('prepreg ply on workstation',.67,.024,.40,x,.89+layer*.026,z,layer===1?raw:carbon);
 }
 const kraft=material('kraft cartons','#a37445',0,.8);
 const dispatch=INDUSTRIAL_LAYOUT.find(p=>p.id==='DISPATCH-1');
 for(const [dx,dz,y] of [[.51,-.11,.87],[-.31,.14,.87]])
  box('packed shipment carton',.48,.32,.41,dispatch.x+dx,y,dispatch.z+dz,kraft);
}
