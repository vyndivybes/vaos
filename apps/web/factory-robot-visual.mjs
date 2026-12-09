import {Vector3} from './vendor/babylon-factory-9.38.1.mjs';
import {INDUSTRIAL_LAYOUT} from './factory-twin-industrial-layout.mjs';
import {ROBOT_CELLS,robotSimulation} from './factory-robot-simulation.mjs';
// Articulated, representative render geometry: NOT OEM CAD, IK, or collision-qualified trajectories.
export function buildRobotVisuals({box,material,shadow,reducedMotion=false}){
 const shell=material('robot enamel','#e5b12c',.26,.36),white=material('clean robot enamel','#eef1f2',.18,.28);
 const dark=material('robot joints','#26313a',.35,.45),tray=material('indexed tray','#45758d',.15,.45);
 const carbon=material('synthetic handled material','#3b484d',.12,.48);
 const byId=new Map(INDUSTRIAL_LAYOUT.map(p=>[p.id,p]));
 const anchors={ply:['CLEAN-01',.55,.28,'PLY_ROBOT'],paint:['PAINTING-1',-.50,-.25,'PAINT_ROBOT'],store:['STORE-01',1.65,.5,'STORE_ROBOT']};
 const cells=ROBOT_CELLS.map(spec=>{
  const [anchor,dx,dz,assetId]=anchors[spec.id],p=byId.get(anchor),x=p.x+dx,z=p.z+dz;
  const meta={id:spec.equipmentId,equipmentId:spec.equipmentId,assetId,zoneId:spec.zone,x,z,label:spec.model,detail:'Representative robot; simulated tasks only. Vendor CAD, EOAT, reach and cell safety qualification pending.'};
  const color=spec.id==='ply'?white:shell,scale=spec.reachM;
  const part=(name,w,h,d,px,py,pz,mat)=>{const m=box(spec.equipmentId+' '+name,w,h,d,x+px,py,z+pz,mat);m.metadata=meta;m.isPickable=true;shadow.addShadowCaster(m);return m;};
  part('base',.35*scale,.12,.35*scale,0,.06,0,dark);
  part('pedestal',.24*scale,.46,.24*scale,0,.29,0,color);
  const links=Array.from({length:3},(_,i)=>part('arm link '+(i+1),.11*scale,.12*scale,1,0,.55,0,color));
  const joints=Array.from({length:4},(_,i)=>part('joint '+(i+1),.18*scale,.18*scale,.18*scale,0,.55,0,dark));
  const tool=part(spec.id==='paint'?'spray tool':'gripper',.16*scale,.10*scale,.19*scale,0,.55,0,dark);
  const fingers=spec.id==='paint'?[]:[-1,1].map(side=>part('gripper finger',.035,.13,.045,side*.08,.5,0,dark));
  const parcel=spec.id==='paint'?null:part('simulated handled item',.19,.045,.14,0,.7,0,carbon);
  if(parcel)parcel.setEnabled(false);
  const trays=spec.id==='paint'?[]:[-1,1].map((side,i)=>{
   const px=side*scale*.5,pz=scale*.42;
   part('indexed bin '+(i+1),.27*scale,.10,.27*scale,px,.73,pz,tray);
   const stock=part('stored material '+(i+1),.18*scale,.045,.16*scale,px,.81,pz,carbon);stock.setEnabled(false);return stock;
  });
  return {spec,meta,scale,links,joints,tool,fingers,parcel,trays};
 });
 let state=robotSimulation.snapshot(),sample=-Infinity;
 function tick(now){
  if(now-sample>100){state=robotSimulation.snapshot();sample=now;}
  for(const c of cells){
   const s=state[c.spec.id],job=s.job,phase=s.phase;
   const side=job?.action==='issue'?-1:1;
   const motion=job&&!reducedMotion?.06*Math.sin(now/230):0;
   const angle=job?[-.8,-.5,.6,.85][phase]*side+motion:-.75;
   const l=c.scale,base=new Vector3(c.meta.x,.54,c.meta.z);
   const pts=[base,base.add(new Vector3(Math.cos(angle)*l*.18,l*.32,Math.sin(angle)*l*.18)),base.add(new Vector3(Math.cos(angle)*l*.5,l*.35,Math.sin(angle)*l*.5)),base.add(new Vector3(Math.cos(angle)*l*.72,l*.18,Math.sin(angle)*l*.72))];
   c.joints.forEach((m,i)=>m.position.copyFrom(pts[i]));
   c.links.forEach((m,i)=>{const a=pts[i],b=pts[i+1];m.position.copyFrom(a.add(b).scale(.5));m.scaling.z=Vector3.Distance(a,b);m.lookAt(b);});
   c.tool.position.copyFrom(pts[3]);
   c.fingers.forEach((m,i)=>m.position.copyFrom(pts[3].add(new Vector3((i===0?-1:1)*.075,-.08,0))));
   if(c.parcel){c.parcel.setEnabled(!!job&&phase>=1&&phase<=3);c.parcel.position.copyFrom(pts[3].add(new Vector3(0,-.13,0)));}
   c.trays.forEach((m,i)=>m.setEnabled(s.inventory.some(v=>v.bin.endsWith(i===0?'A01':'B01'))));
  }
 }
 tick(0);
 return {assets:cells.map(c=>c.meta),tick};
}
