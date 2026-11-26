// Concept layout coordinates are visualization units. Equipment represents planned test capability.
const facility=(id,name,x,z,color,detail)=>Object.freeze({id,name,x,z,w:3.8,d:2.3,color,detail});

export const COMMAND_FACILITIES=Object.freeze([
 facility('prepreg-storage','Carbon prepreg storage clean room',-8,7.75,0x62d0ef,
  'Temperature-controlled prepreg cabinets and staging for sealed rolls.'),
 facility('prepreg-laser','Carbon prepreg laser cutting clean room',-4,7.75,0x62d0ef,
  'Enclosed laser cutting cell, local extraction and ply staging.'),
 facility('preparation','Preparation area',0,7.75,0x67d6bb,
  'Kitting, ply inspection and layup preparation benches.'),
 facility('jigs-moulds','Working jigs and moulds',4,7.75,0xf3b75d,
  'Frame fixtures, mould stands and active tooling benches.'),
 facility('tool-booth','Tool booth',8,7.75,0xf3b75d,
  'Tool cabinets and a service bench.'),
 facility('store-room','Store room',-8,10.35,0xb596ef,
  'General parts, consumables and spare tooling racks.'),
 facility('frame-dressing','Frame dressing room',-4,10.35,0xe783a2,
  'Trim, deburr and finish cured frames at extraction benches.'),
 facility('paint-booth','Paint booth',0,10.35,0xe783a2,
  'Enclosed spray booth with a frame stand and filtration.'),
 facility('iso-lab','ISO 4210 quality test lab',4,10.35,0xffd379,
  'Planned equipment coverage by test family. Applicable methods depend on bicycle category and configuration.'),
 facility('office-room','Office room',8,10.35,0xb596ef,
  'Production planning and quality records desks.')
]);

export const COMMAND_ISO_TEST_STATIONS=Object.freeze([
 ['ISO 4210-3','Common methods','Fastener torque tools, force gauges and measurement fixtures'],
 ['ISO 4210-4','Braking','Brake performance and heat-resistance rigs, lever loading fixture'],
 ['ISO 4210-5','Steering','Handlebar and stem torque, static load and fatigue fixtures'],
 ['ISO 4210-6','Frame and fork','Frame impact, pedalling, horizontal and vertical fatigue rigs, fork bending, impact and fatigue fixtures'],
 ['ISO 4210-7','Wheels and rims','Wheel load and retention fixtures, rim and tyre compatibility gauges'],
 ['ISO 4210-8','Pedal and drive system','Pedal static load, impact and durability rigs, crank and drive-system fixtures'],
 ['ISO 4210-9','Saddles and seat-posts','Saddle and seat-post security, static strength and fatigue rigs']
]);

export function buildCommandFacilities({box,material,zones,selectable}){
 const steel=material(0x7596ae);
 const dark=material(0x223c55);
 const glass=material(0x75cdeb,{transparent:true,opacity:.35});
 for(const {id,x,z,w,d,color,group} of zones){
  const accent=material(color);
  const prop=(width,height,depth,dx,y,dz,mat=steel)=>box(width,height,depth,x+dx,y,z+dz,mat,group);
  const floor=prop(w,.14,d,0,-.08,0,accent);
  floor.userData.zoneId=id;
  selectable.push(floor);
  const enclosed=['prepreg-storage','prepreg-laser','frame-dressing','paint-booth','office-room'].includes(id);
  if(enclosed){
   prop(w,.85,.08,0,.42,-1.1,glass);
   for(const side of [-1,1])prop(.08,.85,d,side*1.86,.42,0,glass);
  }
  if(id==='iso-lab'){
   COMMAND_ISO_TEST_STATIONS.forEach((_,index)=>{
    const dx=-1.35+(index%4)*.9;
    const dz=index<4?-.58:.57;
    prop(.66,.22,.63,dx,.11,dz,dark);
    prop(.1,.75,.1,dx-.24,.48,dz,steel);
    prop(.56,.12,.1,dx,.8,dz,accent);
    prop(.21,.35,.23,dx,.4,dz,steel);
   });
   continue;
  }
  if(id==='prepreg-storage'||id==='store-room'||id==='tool-booth'){
   for(const dx of [-1,0,1]){
    prop(.68,.92,.52,dx,.46,-.32,dark);
    for(const y of [.2,.48,.77])prop(.59,.085,.06,dx,y,-.04,accent);
   }
   continue;
  }
  prop(2.65,.55,.92,0,.28,0,dark);
  prop(2.7,.1,.97,0,.6,0,steel);
  if(id==='prepreg-laser'||id==='paint-booth'){
   prop(2.25,.52,.74,0,.89,0,accent);
   prop(1.76,.27,.05,0,.94,.39,glass);
  }else{
   for(const dx of [-.78,.78])prop(.42,.3,.35,dx,.8,0,accent);
  }
 }
}
