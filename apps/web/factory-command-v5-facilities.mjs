// One conceptual coordinate system for the interactive plan and the 3D scene.
const colors={logistics:0x58b6ed,clean:0x48d5c3,production:0xe2b678,finish:0xc98dae,quality:0xa99ef2,support:0x91a7bb};
const room=(id,name,label,column,row,group,detail)=>Object.freeze({
 id,name,label,column,row,color:colors[group],group,
 x:(column-4)*4.1,z:[-4.5,.4,5.3][row-1],w:3.85,d:3.15,detail
});

export const COMMAND_FACILITIES=Object.freeze([
 room('receiving','Receiving & GRN','Receiving',1,1,'logistics','Inbound dock, goods receipt and material quarantine.'),
 room('store01','Store room','Store room',2,1,'logistics','General supplies, hardware and consumables. Prepreg goes to dedicated cold storage.'),
 room('prepreg-storage','Carbon prepreg storage clean room','Prepreg storage',3,1,'clean','Controlled cold storage, with staging for sealed rolls.'),
 room('prepreg-laser','Carbon prepreg laser cutting clean room','Laser cutting',4,1,'clean','Separate enclosed cutter, local extraction and cut-ply staging.'),
 room('preparation','Preparation area','Ply preparation',5,1,'clean','Ply inspection and kit preparation ahead of layup.'),
 room('jigs-moulds','Working jigs and moulds','Jigs & moulds',6,1,'production','Layup and mould loading on frame fixtures and active tooling stands.'),
 room('curing','Curing / Autoclave','Curing',7,1,'production','Load prepared moulds into the autoclave and stage cured parts for demoulding.'),
 room('office-room','Office room','Office',1,2,'support','Office and production records near the receiving entrance.'),
 room('tool-booth','Tool booth','Tool booth',5,3,'support','Tool issue and service bench accessible from the assembly and finishing aisle.'),
 room('iso-lab','ISO 4210 quality test lab','ISO 4210 lab',3,2,'quality','Separate lab for applicable qualification and periodic testing, with samples routed from inspection.'),
 room('quality','Inspection & QA','Inspection & QA',4,2,'quality','Inspect assembled bicycles and route samples to the adjacent test lab before release to finished goods.'),
 room('production','Bicycle Assembly','Assembly',5,2,'production','Assemble finished frames, fit components and stage bicycles for inspection.'),
 room('paint-booth','Paint booth','Paint booth',6,2,'finish','Enclosed paint cell with a frame stand and filtration.'),
 room('frame-dressing','Frame dressing room','Frame dressing',7,2,'finish','Demould, trim, deburr and dress cured frames in a separate extraction room.'),
 room('dispatch','Packing & Dispatch','Pack & dispatch',3,3,'logistics','Pack released bicycles and stage orders at the outbound dock.'),
 room('finished','Finished Goods','Finished goods',4,3,'logistics','Buffer released bicycles between final inspection and packing.')
]);

export const COMMAND_MATERIAL_FLOW=Object.freeze([
 'receiving','prepreg-storage','prepreg-laser','preparation','jigs-moulds','curing',
 'frame-dressing','paint-booth','production','quality','finished','dispatch'
]);

export const COMMAND_AISLES=Object.freeze([-2.05,2.85]);
export const getCommandFacility=id=>COMMAND_FACILITIES.find(room=>room.id===id);

export const COMMAND_ISO_TEST_STATIONS=Object.freeze([
 ['ISO 4210-3','Common methods','Fastener torque tools, force gauges and measurement fixtures'],
 ['ISO 4210-4','Braking','Brake performance and heat-resistance rigs, lever loading fixture'],
 ['ISO 4210-5','Steering','Handlebar and stem torque, static load and fatigue fixtures'],
 ['ISO 4210-6','Frame and fork','Frame impact, pedalling, horizontal and vertical fatigue rigs, fork bending, impact and fatigue fixtures'],
 ['ISO 4210-7','Wheels and rims','Wheel load and retention fixtures, rim and tyre compatibility gauges'],
 ['ISO 4210-8','Pedal and drive system','Pedal static load, impact and durability rigs, crank and drive-system fixtures'],
 ['ISO 4210-9','Saddles and seat-posts','Saddle and seat-post security, static strength and fatigue rigs']
]);

export function buildCommandFacilities({box,cylinder,segment,wheel,material,zones,selectable}){
 const steel=material(0x7596ae);
 const dark=material(0x223c55);
 const glass=material(0x75cdeb,{transparent:true,opacity:.35});
 for(const {id,x,z,w,d,color,group} of zones){
  const accent=material(color);
  const prop=(width,height,depth,dx,y,dz,mat=steel)=>box(width,height,depth,x+dx,y,z+dz,mat,group);
  const floor=prop(w,.14,d,0,-.08,0,accent);
  floor.userData.zoneId=id;
  selectable.push(floor);
  const wall=material(color,{transparent:true,opacity:.36});
  prop(w,.24,.08,0,.11,-d/2,wall);
  for(const side of [-1,1])prop(.08,.24,d,side*w/2,.11,0,wall);
  const enclosed=['prepreg-storage','prepreg-laser','frame-dressing','paint-booth','office-room','iso-lab'].includes(id);
  if(enclosed){
   prop(w,.85,.08,0,.42,-d/2,glass);
   for(const side of [-1,1])prop(.08,.85,d,side*w/2,.42,0,glass);
  }
  if(id==='curing'){
   prop(2.9,.3,1.45,0,.15,0,dark);
   const vessel=material(0xd3ac72);
   cylinder(1.48,2.75,x,.92,z,vessel,group);
   cylinder(1.55,.16,x+1.44,.92,z,steel,group);
   continue;
  }
  if(id==='receiving'||id==='dispatch'||id==='finished'){
   prop(2.7,.28,1.5,0,.14,0,dark);
   for(const dx of [-.8,0,.8])prop(.58,.55,.69,dx,.54,0,accent);
   continue;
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
  if(['production','jigs-moulds','frame-dressing'].includes(id)){
   prop(2.9,.2,1.24,0,.12,0,dark);
   prop(.16,.48,.16,0,.36,0,steel);
   const assembled=id==='production';
   const points=[[-.65,.55],[-.26,1.06],[-.09,.57],[.36,1.13],[.65,.55]];
   for(const [a,b] of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4]]){
    const point=index=>[x+points[index][0],points[index][1],z];
    segment(point(a),point(b),.037,accent,group);
   }
   if(assembled)for(const dx of [-.65,.65])wheel(x+dx,.55,z,dark,group);
   continue;
  }
  if(id==='prepreg-storage'||id==='store01'||id==='tool-booth'){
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
