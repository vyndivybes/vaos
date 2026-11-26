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

export const COMMAND_EQUIPMENT=Object.freeze({
 receiving:'Receiving dock and pallet staging',store01:'Parts and consumables rack',
 'prepreg-storage':'Prepreg cold-storage cabinets','prepreg-laser':'Enclosed laser cutter',
 preparation:'Ply preparation bench','jigs-moulds':'Frame jig and mould bench',
 curing:'Autoclave and control cabinet','office-room':'Production planning desks',
 'tool-booth':'Tool cabinets','iso-lab':'ISO 4210 test fixtures',quality:'Inspection bench',
 production:'Bicycle assembly stand','paint-booth':'Spray booth and frame stand',
 'frame-dressing':'Dressing bench and extraction unit',dispatch:'Packing bench and loading dock',
 finished:'Finished bicycle staging'
});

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

export function buildCommandShell({box,material}){
 const concrete=material(0x78838a,{roughness:.93,metalness:.02});
 const apron=material(0x424a51,{roughness:.94,metalness:0});
 const cladding=material(0x87979d,{roughness:.68});
 const structure=material(0x495b64);
 const glazing=material(0x79b8ca,{transparent:true,opacity:.46,depthWrite:false});
 const stripe=material(0xc5ac62);
 const rubber=material(0x242b30);
 box(31.6,.18,18,0,-.25,.25,apron);
 box(29.4,.24,13.3,0,-.145,.42,concrete);
 // Rear wall and end returns are full height. The front and roof are cut away.
 const back=-6.16;
 // The inbound dock replaces a rear window bay.
 for(const x of [-13.78,-10.82])box(.64,2.44,.16,x,1.19,back,cladding);
 for(const x of [-13.43,-11.17])box(.11,2.44,.14,x,1.19,back,structure);
 box(4,.41,.15,-12.3,2.58,back,cladding);
 for(const x of [-8,-4,0,4,8,12]){
  box(3.96,1,.14,x,.48,back,cladding);
  box(3.96,.51,.14,x,2.53,back,cladding);
  box(3.94,1.29,.07,x,1.63,back,glazing);
  for(const dx of [-1.28,0,1.28])box(.04,1.33,.12,x+dx,1.63,back,structure);
 }
 for(const x of [-14.65,14.65]){
  box(.15,2.8,6.1,x,1.38,-3.08,cladding);
  box(.15,.53,6.5,x,.24,3.2,cladding);
  for(const z of [0,6.58])box(.18,2.83,.18,x,1.4,z,structure);
 }
 for(const x of [-14.65,-10,-6,-2,2,6,10,14.65]){
  box(.16,2.83,.18,x,1.4,back,structure);
  box(.13,.18,2.4,x,2.69,-4.96,structure);
 }
 box(29.5,.22,.22,0,2.73,back,structure);
 box(29.5,.11,.16,0,2.68,-3.84,structure);
 for(const [x,z,direction] of [[-12.3,-6.34,-1],[-4.1,7.22,1]]){
  box(3,.16,1.08,x,-.08,z,concrete);
  box(2.71,.055,.52,x,.025,z+direction*.24,structure);
  for(const dx of [-1.46,1.46]){
   box(.12,.43,.12,x+dx,.21,z+direction*.42,stripe);
   box(.105,.19,.16,x+dx*.7,-.035,z+direction*.53,rubber);
   box(.045,.018,1.42,x+dx,-.15,z+direction*1.19,stripe);
  }
 }
}

export function buildCommandFacilities({box,cylinder,segment,wheel,material,zones,selectable}){
 const steel=material(0x909d9f,{roughness:.54,metalness:.32});
 const dark=material(0x323f45);
 const anodized=material(0xb8c3c2,{roughness:.36});
 const epoxy=material(0x778982,{roughness:.88,metalness:0});
 const timber=material(0xa28a6b,{roughness:.88,metalness:0});
 const cardboard=material(0xae8760,{roughness:.92,metalness:0});
 const rubber=material(0x222a2b,{roughness:.94,metalness:0});
 const glass=material(0x75cdeb,{transparent:true,opacity:.4,depthWrite:false});
 for(const {id,x,z,w,d,color,group} of zones){
  const accent=material(color);
  let equipment=false;
  const prop=(width,height,depth,dx,y,dz,mat=steel)=>{
   const mesh=box(width,height,depth,x+dx,y,z+dz,mat,group);
   if(equipment){mesh.userData.zoneId=id;mesh.userData.equipment=true;selectable.push(mesh)}
   return mesh;
  };
  const floor=prop(w,.035,d,0,-.026,0,epoxy);
  prop(w,.018,.045,0,.008,d/2-.06,accent);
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
  const enclosed=['prepreg-storage','prepreg-laser','frame-dressing','paint-booth','office-room','iso-lab'].includes(id);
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
  }
  equipment=true;
  if(id==='curing'){
   prop(2.9,.3,1.45,0,.15,0,dark);
   const vessel=material(0xa2acae,{roughness:.36,metalness:.46});
   const body=cylinder(1.48,2.75,x,.92,z,vessel,group);
   if(body){body.userData.zoneId=id;body.userData.equipment=true;selectable.push(body)}
   cylinder(1.55,.16,x+1.44,.92,z,anodized,group);
   cylinder(1.34,.07,x+1.55,.92,z,dark,group);
   for(const dx of [-1.04,1.05])cylinder(1.51,.085,x+dx,.92,z,anodized,group);
   prop(.28,.24,.49,1.26,.89,.60,dark);
   prop(.30,1,.38,-1.56,.5,.82,steel);
   prop(.23,.18,.07,-1.56,.83,1.04,accent);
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
  if(['production','jigs-moulds','frame-dressing'].includes(id)){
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
   if(id==='frame-dressing'){
    prop(.55,1.36,.44,1.38,.68,-.91,dark);
    prop(.21,.18,.92,1.38,1.25,-.39,anodized);
    prop(.31,.13,.28,1.38,1.16,.12,steel);
   }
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
   prop(2.7,.70,1.31,0,.35,-.19,anodized);
   prop(2.56,.34,1.22,0,.87,-.19,dark);
   prop(1.68,.042,.88,-.17,1.055,-.19,glass);
   prop(.33,.10,.14,1,1.06,.24,accent);
   prop(.24,1.34,.24,.97,.69,-.93,steel);
   continue;
  }
  if(id==='paint-booth'){
   for(const dx of [-1.34,1.34])prop(.09,1.70,1.68,dx,.85,-.41,anodized);
   prop(2.68,1.67,.08,0,.835,-1.21,steel);
   for(const dx of [-.61,0,.61])prop(.48,.89,.06,dx,1.06,-1.15,dark);
   prop(2.61,.08,1.62,0,.05,-.41,rubber);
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
   prop(.22,.28,.16,.72,.86,-.29,accent);
  }
 }
}
