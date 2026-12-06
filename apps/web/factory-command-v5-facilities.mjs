// One conceptual coordinate system for the interactive plan and the 3D scene.
// Two wings share one hall: the composite wing (columns 1–3) and the finishing
// and assembly wing (columns 5–7), joined by a transfer spine (column 4).
const colors={logistics:0x58b6ed,clean:0x48d5c3,production:0xe2b678,finish:0xc98dae,quality:0xa99ef2,support:0x91a7bb};
export const COMMAND_SPINE_COLUMN=4;
const wingOf=column=>column<COMMAND_SPINE_COLUMN?'composite':column>COMMAND_SPINE_COLUMN?'finishing':'spine';
const boundsOf=(x,z,w,d)=>Object.freeze({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
const room=(id,name,label,column,row,group,detail)=>Object.freeze({
 id,name,label,column,row,color:colors[group],group,wing:wingOf(column),
 x:(column-4)*4.1,z:[-4.5,.4,5.3][row-1],w:3.85,d:3.15,detail
});

export const COMMAND_WINGS=Object.freeze([
 Object.freeze({id:'composite',name:'Composite wing',columns:[1,3]}),
 Object.freeze({id:'spine',name:'Transfer spine',columns:[4,4]}),
 Object.freeze({id:'finishing',name:'Finishing & assembly wing',columns:[5,7]})
]);

export const COMMAND_FACILITIES=Object.freeze([
 // Composite wing: inbound dock on the west gable, clean rooms grouped together.
 room('prepreg-storage','Carbon prepreg storage clean room','Prepreg storage',1,1,'clean','Controlled cold storage beside receiving, with staging for sealed rolls.'),
 room('prepreg-laser','Carbon prepreg laser cutting clean room','Laser cutting',2,1,'clean','Separate enclosed cutter, local extraction and cut-ply staging, next to prepreg storage.'),
 room('curing','Curing / Autoclave','Curing',3,1,'production','Autoclave cures loaded moulds. Cured parts cross the transfer spine to frame dressing.'),
 room('receiving','Receiving & GRN','Receiving',1,2,'logistics','West gable inbound dock, goods receipt and material quarantine.'),
 room('preparation','Preparation area','Ply preparation',2,2,'clean','Ply inspection and kit preparation between laser cutting and layup.'),
 room('jigs-moulds','Working jigs and moulds','Jigs & moulds',3,2,'production','Layup and mould loading on frame fixtures, beside the autoclave and tool booth.'),
 room('store01','Store room','Store room',1,3,'logistics','General supplies, hardware and consumables beside receiving. Prepreg goes to dedicated cold storage.'),
 room('office-room','Office room','Office',2,3,'support','Office and production records at the front entrance.'),
 // Transfer spine between the wings.
 room('tool-booth','Tool booth','Tool booth',4,2,'support','Tool issue and service bench in the spine, opening onto jigs and moulds and bicycle assembly.'),
 // Finishing and assembly wing: outbound dock on the front of the east bay.
 room('frame-dressing','Frame dressing room','Frame dressing',5,1,'finish','Demould, trim, deburr and dress cured frames in a separate extraction room.'),
 room('frame-qa','Frame QA','Frame QA',6,1,'quality','Inspect dressed frames before paint and route test samples to the ISO 4210 lab.'),
 room('paint-booth','Paint booth','Paint booth',7,1,'finish','Enclosed paint cell with a frame stand and filtration, fed by frame QA.'),
 room('production','Bicycle Assembly','Assembly',5,2,'production','Assemble painted frames, fit components and stage bicycles for final inspection.'),
 room('quality','Final inspection & QA','Final inspection',6,2,'quality','Inspect assembled bicycles, hold or release them and route samples to the adjacent ISO 4210 lab.'),
 room('iso-lab','ISO 4210 quality test lab','ISO 4210 lab',7,2,'quality','Separate enclosed lab beside QA, reached from final inspection, for applicable qualification and periodic testing.'),
 room('finished','Finished Goods','Finished goods',6,3,'logistics','Buffer released bicycles between final inspection and packing.'),
 room('dispatch','Packing & Dispatch','Pack & dispatch',7,3,'logistics','Pack released bicycles and stage orders at the east outbound dock.')
]);

export const COMMAND_MATERIAL_FLOW=Object.freeze([
 'receiving','prepreg-storage','prepreg-laser','preparation','jigs-moulds','curing',
 'frame-dressing','frame-qa','paint-booth','production','quality','finished','dispatch'
]);

export const COMMAND_EQUIPMENT=Object.freeze({
 receiving:'Receiving dock and pallet staging',store01:'Parts and consumables rack',
 'prepreg-storage':'Prepreg cold-storage cabinets','prepreg-laser':'Enclosed laser cutter',
 preparation:'Ply preparation bench','jigs-moulds':'Frame jig and mould bench',
 curing:'Autoclave and control cabinet','office-room':'Production planning desks',
 'tool-booth':'Tool cabinets','frame-qa':'Frame inspection bench','iso-lab':'ISO 4210 test fixtures',
 quality:'Final inspection bench',production:'Bicycle assembly stand','paint-booth':'Spray booth and frame stand',
 'frame-dressing':'Dressing bench and extraction unit',dispatch:'Packing bench and loading dock',
 finished:'Finished bicycle staging'
});

export const COMMAND_AISLES=Object.freeze([-2.05,2.85]);
export const getCommandFacility=id=>COMMAND_FACILITIES.find(room=>room.id===id);

const enclosedRooms=['prepreg-storage','prepreg-laser','preparation','frame-dressing','paint-booth','office-room','iso-lab'];
const dockPoints=[
 Object.freeze({id:'receiving',kind:'dock',label:'West inbound dock',x:-14.83,z:.4}),
 Object.freeze({id:'dispatch',kind:'dock',label:'Front outbound dock',x:12.3,z:7.22})
];
// Selected equipment base proxies in the Three concept, not OEM footprints.
const serviceBases={curing:[2.9,1.45,0,0],'prepreg-laser':[2.7,1.31,0,-.19],'frame-dressing':[2.35,1.61,-.24,-.32]};
const planningMargin=.35; // In model units, illustrative only.
export const COMMAND_OPERATIONAL_PLAN=Object.freeze({
 departments:Object.freeze(COMMAND_FACILITIES.map(room=>Object.freeze({...room,bounds:boundsOf(room.x,room.z,room.w,room.d)}))),
 aisles:Object.freeze(COMMAND_AISLES.map(z=>Object.freeze({x:0,z,w:28.8,d:1.35}))),
 accessPoints:Object.freeze([...dockPoints,...enclosedRooms.map(id=>{
  const {x,z,d,label}=getCommandFacility(id);
  return Object.freeze({id,kind:'opening',label:label+' enclosure opening',x,z:z+d/2});
 })]),
 envelopes:Object.freeze(Object.entries(serviceBases).map(([id,[w,d,dx,dz]])=>{
  const room=getCommandFacility(id),x=room.x+dx,z=room.z+dz;
  return Object.freeze({id,label:COMMAND_EQUIPMENT[id],status:'planning-only',footprint:boundsOf(x,z,w,d),
   bounds:boundsOf(x,z,w+2*planningMargin,d+2*planningMargin)});
 }))
});

export const COMMAND_ISO_TEST_STATIONS=Object.freeze([
 ['ISO 4210-3','Common methods','Fastener torque tools, force gauges and measurement fixtures'],
 ['ISO 4210-4','Braking','Brake performance and heat-resistance rigs, lever loading fixture'],
 ['ISO 4210-5','Steering','Handlebar and stem torque, static load and fatigue fixtures'],
 ['ISO 4210-6','Frame and fork','Frame impact, pedalling, horizontal and vertical fatigue rigs, fork bending, impact and fatigue fixtures'],
 ['ISO 4210-7','Wheels and rims','Wheel load and retention fixtures, rim and tyre compatibility gauges'],
 ['ISO 4210-8','Pedal and drive system','Pedal static load, impact and durability rigs, crank and drive-system fixtures'],
 ['ISO 4210-9','Saddles and seat-posts','Saddle and seat-post security, static strength and fatigue rigs']
]);

export function buildCommandShell({box,material}){
 const concrete=material(0xb8c1c5,{kind:'concrete',roughness:.88,metalness:.04});
 const apron=material(0x17232d,{kind:'apron',roughness:.92,metalness:.02});
 const cladding=material(0x64717a,{kind:'metal',roughness:.52,metalness:.38});
 const structure=material(0x3a4b55,{roughness:.44,metalness:.58});
 const glazing=material(0x89cde0,{kind:'glass',transparent:true,opacity:.42,depthWrite:false});
 const stripe=material(0xd6b456,{kind:'hazard',roughness:.58,metalness:.08});
 const rubber=material(0x1f252a,{roughness:.92,metalness:.04});
 const lampHousing=material(0x29363d,{roughness:.45,metalness:.55});
 const lampGlow=material(0xf2fbff,{emissive:0xdbf3ff,emissiveIntensity:1.55,roughness:.18,metalness:0});
 box(34.4,.18,18,0,-.25,.25,apron);
 box(29.4,.24,13.3,0,-.145,.42,concrete);
 // Rear wall and end returns are full height. The front and roof are cut away.
 const back=-6.16;
 // The west rear bay is glazed like the others; the inbound dock is on the west gable.
 box(4.5,1,.14,-12.33,.48,back,cladding);
 box(4.5,.51,.14,-12.33,2.53,back,cladding);
 box(4.48,1.29,.07,-12.33,1.63,back,glazing);
 for(const dx of [-1.12,0,1.12])box(.04,1.33,.12,-12.33+dx,1.63,back,structure);
 for(const x of [-8,-4,0,4,8,12]){
  box(3.96,1,.14,x,.48,back,cladding);
  box(3.96,.51,.14,x,2.53,back,cladding);
  box(3.94,1.29,.07,x,1.63,back,glazing);
  for(const dx of [-1.28,0,1.28])box(.04,1.33,.12,x+dx,1.63,back,structure);
 }
 // East gable is closed. The west gable opens at Receiving for the inbound dock.
 const westDock={z:dockPoints[0].z,half:1.55};
 box(.15,2.8,6.1,14.65,1.38,-3.08,cladding);
 box(.15,.53,6.5,14.65,.24,3.2,cladding);
 for(const z of [0,6.58])box(.18,2.83,.18,14.65,1.4,z,structure);
 const westFullEnd=westDock.z-westDock.half,westLowStart=westDock.z+westDock.half;
 box(.15,2.8,westFullEnd+6.13,-14.65,1.38,(westFullEnd-6.13)/2,cladding);
 box(.15,.53,6.45-westLowStart,-14.65,.24,(6.45+westLowStart)/2,cladding);
 for(const z of [westFullEnd,westLowStart,6.58])box(.18,2.83,.18,-14.65,1.4,z,structure);
 box(.15,.41,westDock.half*2,-14.65,2.58,westDock.z,cladding);
 for(const x of [-14.65,-10,-6,-2,2,6,10,14.65]){
  box(.16,2.83,.18,x,1.4,back,structure);
  box(.13,.18,2.4,x,2.69,-4.96,structure);
 }
 box(29.5,.22,.22,0,2.73,back,structure);
 box(29.5,.11,.16,0,2.68,-3.84,structure);
 // Overhead high-bay LED bars hung from the cutaway roof purlin.
 for(const x of [-12,-8,-4,0,4,8,12]){
  box(1.55,.07,.24,x,2.58,-3.84,lampHousing);
  box(1.42,.03,.16,x,2.54,-3.84,lampGlow);
 }
 // Dock pads, levelers, bumpers and guide stripes. `side` docks sit on a gable.
 const dock=(x,z,direction,side=false)=>{
  const at=(along,out,width,height,depth,y,mat)=>side?
   box(depth,height,width,x+direction*out,y,z+along,mat):
   box(width,height,depth,x+along,y,z+direction*out,mat);
  at(0,0,3,.16,1.08,-.08,concrete);
  at(0,.24,2.71,.055,.52,.025,structure);
  for(const offset of [-1.46,1.46]){
   at(offset,.42,.12,.43,.12,.21,stripe);
   at(offset*.7,.53,.105,.19,.16,-.035,rubber);
   at(offset,1.19,.045,.018,1.42,-.15,stripe);
  }
 };
 dock(dockPoints[0].x,dockPoints[0].z,-1,true);
 dock(dockPoints[1].x,dockPoints[1].z,1);
}

export function buildCommandFacilities({box,cylinder,segment,wheel,material,zones,selectable}){
 const machineEnamel=material(0xd7dfe1,{metalness:.18,roughness:.28});
 const cuttingBelt=material(0x1f597a,{metalness:0,roughness:.78});
 const steel=material(0x95a4a8,{kind:'metal',roughness:.38,metalness:.62});
 const dark=material(0x2a363d,{roughness:.48,metalness:.46});
 const anodized=material(0xc4d0d2,{kind:'metal',roughness:.26,metalness:.76});
 const epoxy=material(0xaebfc1,{kind:'epoxy',roughness:.58,metalness:.06});
 const cleanEpoxy=material(0xc5e2e2,{kind:'epoxy',roughness:.44,metalness:.08});
 const timber=material(0x9c8262,{roughness:.84,metalness:0});
 const cardboard=material(0xb28a5e,{roughness:.9,metalness:0});
 const rubber=material(0x1f2629,{roughness:.9,metalness:.04});
 const glass=material(0x88d8f0,{kind:'glass',transparent:true,opacity:.24,depthWrite:false});
 const lightBar=material(0xe8fbff,{emissive:0xcdf4ff,emissiveIntensity:1.35,roughness:.2,metalness:0});
 for(const {id,x,z,w,d,color,group} of zones){
  const accent=material(color,{roughness:.36,metalness:.32});
  const glowAccent=material(color,{emissive:color,emissiveIntensity:.45,roughness:.32,metalness:.2});
  let equipment=false;
  const prop=(width,height,depth,dx,y,dz,mat=steel)=>{
   const mesh=box(width,height,depth,x+dx,y,z+dz,mat,group);
   if(equipment){mesh.userData.zoneId=id;mesh.userData.equipment=true;selectable.push(mesh)}
   return mesh;
  };
  const robot=(dx,dz,direction)=>{
   const pivot=[x+dx,.52,z+dz];
   const elbow=[x+dx+direction*.36,.99,z+dz];
   const wrist=[x+dx+direction*.67,.79,z+dz+.22];
   prop(.43,.16,.43,dx,.08,dz,dark);
   prop(.25,.38,.25,dx,.35,dz,accent);
   segment(pivot,elbow,.105,accent,group);
   segment(elbow,wrist,.075,anodized,group);
   prop(.12,.12,.23,wrist[0]-x,wrist[1],wrist[2]-z,dark);
  };
  const isClean=id==='prepreg-storage'||id==='prepreg-laser'||id==='preparation';
  const floor=prop(w,.035,d,0,-.026,0,isClean?cleanEpoxy:epoxy);
  prop(w,.018,.055,0,.008,d/2-.06,glowAccent);
  floor.userData.zoneId=id;
  selectable.push(floor);
  const bench=(width,depth,dx=0,dz=0)=>{
   prop(width,.075,depth,dx,.68,dz,steel);
   for(const offset of [-1,1])prop(.07,.65,depth-.1,dx+offset*(width/2-.1),.325,dz,dark);
   prop(width-.14,.045,depth-.15,dx,.25,dz,steel);
  };
  const cabinet=(width,height,dx,dz,finish=steel)=>{
   prop(width,height,.49,dx,height/2,dz,finish);
   prop(width*.055,.24,.035,dx+width*.30,height*.58,dz+.26,dark);
  };
  const enclosed=enclosedRooms.includes(id);
  if(enclosed){
   prop(w,.52,.10,0,.26,-d/2,steel);
   prop(w,.83,.06,0,.94,-d/2,glass);
   prop(w,.08,.10,0,1.38,-d/2,anodized);
   for(const side of [-1,1]){
    prop(.10,.52,d,side*w/2,.26,0,steel);
    prop(.06,.83,d,side*w/2,.94,0,glass);
    prop(.10,.08,d,side*w/2,1.38,0,anodized);
    for(const dz of [-d/2,0,d/2])prop(.07,1.39,.07,side*w/2,.695,dz,anodized);
   }
   for(const dx of [-1.46,1.46]){
    prop(.87,1.39,.075,dx,.695,d/2,glass);
    prop(.89,.08,.10,dx,1.38,d/2,anodized);
   }
   if(isClean||id==='paint-booth'){
    prop(w-.35,.06,.16,0,1.36,-.6,anodized);
    prop(w-.55,.025,.10,0,1.32,-.6,lightBar);
   }
  }
  equipment=true;
  if(id==='jigs-moulds'){
   prop(2.25,.08,.54,0,.53,.91,dark);
   for(const dx of [-.86,.86])prop(.10,.54,.49,dx,.27,.91,steel);
   for(let dx=-1;dx<=1;dx+=.16)segment([x+dx,.61,z+.69],[x+dx,.61,z+1.13],.043,anodized,group);
  }
  if(id==='curing'){
   const crane=material(0xe5af42,{roughness:.45,metalness:.37});
   for(const dx of [-1.62,1.62])prop(.12,2.38,.15,dx,1.19,-.82,crane);
   prop(3.37,.16,.22,0,2.36,-.82,crane);
   prop(.36,.22,.30,.63,2.22,-.82,dark);
   prop(.025,.43,.025,.63,1.92,-.82,dark);
   prop(.35,.05,.08,.63,1.70,-.82,anodized);
   const [width,depth,dx,dz]=serviceBases[id];
   prop(width,.3,depth,dx,.15,dz,dark);
   const vessel=material(0xbac6ca,{kind:'metal',roughness:.22,metalness:.85});
   const body=cylinder(1.48,2.75,x,.92,z,vessel,group);
   if(body){body.userData.zoneId=id;body.userData.equipment=true;selectable.push(body)}
   cylinder(1.55,.16,x+1.44,.92,z,anodized,group);
   cylinder(1.34,.07,x+1.55,.92,z,dark,group);
   for(const dx of [-1.04,1.05])cylinder(1.51,.085,x+dx,.92,z,anodized,group);
   prop(.28,.24,.49,1.26,.89,.60,dark);
   prop(.30,1,.38,-1.56,.5,.82,steel);
   prop(.23,.18,.07,-1.56,.83,1.04,glowAccent);
   continue;
  }
  if(id==='receiving'||id==='dispatch'||id==='finished'){
   if(id==='dispatch')bench(2.6,.56,0,-.79);
   for(const [index,dx] of [-.89,0,.89].entries()){
    for(const runner of [-.24,0,.24])prop(.7,.078,.075,dx,.04,runner+.20,timber);
    prop(.66,.34+index*.095,.55,dx,.25+index*.0475,.20,cardboard);
    prop(.045,.012,.56,dx,.43+index*.095,.20,anodized);
   }
   continue;
  }
  if(id==='iso-lab'){
   COMMAND_ISO_TEST_STATIONS.forEach((_,index)=>{
    const dx=-1.35+(index%4)*.9;
    const dz=index<4?-.58:.57;
    prop(.66,.12,.63,dx,.08,dz,dark);
    if(index===1||index===4){
     wheel(x+dx,.51,z+dz,rubber,group);
     prop(.08,.46,.1,dx-.22,.32,dz,steel);
    }else{
     const height=index===3?.96:.67;
     for(const side of [-1,1])prop(.062,height,.07,dx+side*.25,height/2+.15,dz,steel);
     prop(.56,.092,.13,dx,height+.15,dz,anodized);
     prop(.08,.28,.08,dx,height-.03,dz,accent);
    }
    prop(.12,.16,.18,dx+.23,.24,dz+.19,dark);
   });
   continue;
  }
  if(id==='frame-dressing'){
   const [width,depth,dx,dz]=serviceBases[id];
   prop(width,.30,depth,dx,.15,dz,dark);
   prop(2.25,1.38,.10,-.24,.98,-1.04,machineEnamel);
   for(const x of [-1.33,.85]){
    prop(.13,1.38,1.48,x,.98,-.32,machineEnamel);
   }
   prop(2.25,.18,1.48,-.24,1.7,-.32,machineEnamel);
   prop(1.66,.06,.98,-.24,.47,-.32,steel);
   for(const x of [-.67,.19]){
    prop(.85,1.06,.045,x,.99,.43,dark);
    prop(.55,.63,.048,x,1.06,.461,glass);
   }
   prop(.31,.47,.26,1.09,1.09,.24,dark);
   prop(.24,.15,.07,1.09,1.19,.38,glowAccent);
   continue;
  }
  if(['production','jigs-moulds'].includes(id)){
   if(id==='production'){
    prop(2.9,.052,1.12,0,.028,0,rubber);
    bench(2.3,.46,0,-.91);
   }else{
    bench(2.75,.96);
    prop(1.73,.10,.36,0,.76,0,dark);
   }
   prop(.10,.67,.10,0,.36,0,anodized);
   const assembled=id==='production';
   const points=[[-.65,.55],[-.26,1.06],[-.09,.57],[.36,1.13],[.65,.55]];
   for(const [a,b] of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4]]){
    const point=index=>[x+points[index][0],points[index][1]+(assembled?0:.33),z];
    segment(point(a),point(b),.037,accent,group);
   }
   if(assembled)for(const dx of [-.65,.65])wheel(x+dx,.55,z,rubber,group);
   continue;
  }
  if(id==='prepreg-storage'||id==='tool-booth'){
   for(const dx of [-1,0,1]){
    cabinet(.81,1.37,dx,-.63,id==='prepreg-storage'?anodized:steel);
    if(id==='tool-booth')for(const y of [.22,.42,.62,.82])prop(.72,.025,.016,dx,y,-.375,dark);
   }
   if(id==='prepreg-storage')prop(1.65,.19,.46,0,.10,.45,dark);
   continue;
  }
  if(id==='store01'){
   for(const dx of [-1.03,1.03])for(const dz of [-1.01,-.45]){
    prop(.06,1.44,.06,dx,.72,dz,steel);
   }
   for(const y of [.17,.64,1.11]){
    prop(2.14,.052,.64,0,y,-.73,timber);
    for(const dx of [-.64,.02,.64])prop(.45,.26,.39,dx,y+.15,-.73,cardboard);
   }
   continue;
  }
  if(id==='prepreg-laser'){
   const [width,depth,dx,dz]=serviceBases[id];
   prop(width,.70,depth,dx,.35,dz,anodized);
   prop(2.56,.34,1.22,0,.87,-.19,dark);
   prop(2.38,.035,.99,0,1.055,-.19,cuttingBelt);
   prop(.15,.20,1.31,.27,1.22,-.19,machineEnamel);
   prop(.25,.24,.25,.27,1.10,-.25,dark);
   prop(1.68,.042,.88,-.17,1.055,-.19,glass);
   prop(.33,.10,.14,1,1.06,.24,glowAccent);
   prop(.24,1.34,.24,.97,.69,-.93,steel);
   continue;
  }
  if(id==='dispatch')robot(-1.12,.62,1);
  if(id==='store01')robot(-1.12,.62,1);
  if(id==='paint-booth'){
   robot(-.91,-.46,1);
   for(const dx of [-1.34,1.34])prop(.09,1.70,1.68,dx,.85,-.41,anodized);
   prop(2.68,1.67,.08,0,.835,-1.21,steel);
   for(const dx of [-.61,0,.61])prop(.48,.89,.06,dx,1.06,-1.15,dark);
   prop(2.61,.08,1.62,0,.05,-.41,rubber);
   prop(2.68,.08,.48,0,1.68,-.41,anodized);
   prop(2.35,.03,.32,0,1.63,-.41,lightBar);
   prop(.09,1.18,.09,0,.63,-.38,anodized);
   prop(.73,.065,.065,0,1.22,-.38,anodized);
   continue;
  }
  bench(2.65,.81,0,-.28);
  if(id==='office-room'){
   for(const dx of [-.69,.69]){
    prop(.36,.23,.045,dx,.85,-.4,dark);
    prop(.29,.08,.31,dx,.41,.58,dark);
    prop(.29,.25,.065,dx,.54,.72,dark);
   }
  }else if(id==='preparation'){
   for(const dx of [-.68,.08,.74])prop(.42,.035,.57,dx,.74,-.27,rubber);
  }else{
   prop(.74,.05,.42,-.59,.745,-.28,dark);
   prop(.22,.28,.16,.72,.86,-.29,glowAccent);
   // Inspection light gantry for Frame QA and Final inspection.
   for(const side of [-1,1])prop(.055,.88,.055,side*1.22,1.12,-.28,anodized);
   prop(2.5,.06,.12,0,1.56,-.28,anodized);
   prop(2.3,.025,.07,0,1.52,-.28,lightBar);
  }
 }
}
