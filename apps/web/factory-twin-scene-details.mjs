/**
 * VAOS factory detail layer — illustrative proposed machines, not OEM CAD.
 * Geometry is authored locally from Three.js primitives; no expensive post-processing.
 */
export function buildSceneDetails({THREE,add,scene,zones}){
 const byId=id=>zones.find(z=>z.id===id);
 const material=(color,extra={})=>new THREE.MeshStandardMaterial({
  color,metalness:.35,roughness:.56,...extra
 });
 const steel=material(0x728fa1), dark=material(0x1b2c3c), ceramic=material(0xd6e5e8),
  orange=material(0xe5a857),safety=material(0xefc15b), carbon=material(0x142331),
  mint=material(0x5ee5c7,{emissive:0x125945,emissiveIntensity:.5}),
  cobalt=material(0x3e91c2,{emissive:0x0b3657,emissiveIntensity:.35});
 const box=(w,h,d,x,y,z,m,g=scene)=>{
  return add(new THREE.BoxGeometry(w,h,d),m,x,y,z,g);
 };
 const cylinder=(radius,height,x,y,z,m,g=scene)=>{
  return add(new THREE.CylinderGeometry(radius,radius,height,12),m,x,y,z,g);
 };
 // Factory structure: matte steel bays, luminous ceiling fixtures, overhead cable trays.
 for(const x of [-9,-4,1,6]){
  for(const z of [-5.5,5.5])box(.16,4.2,.16,x,2.03,z,steel);
  box(.12,.16,11,x,4.1,0,dark);
  box(.075,.038,9,x,3.98,0,mint);
 }
 for(const z of [-5,0,5]){
  box(21,.11,.12,0,4.25,z,steel);
  for(const x of [-7,-1,5])box(1.1,.04,.28,x,4.12,z,cobalt);
 }
 // Structural wall silhouettes stay see-through to protect navigation.
 for(const z of [-6.2,6.2]){
  for(const x of [-9,-4,1,6,10])box(.12,2,.12,x,.95,z,steel);
  box(21,.11,.1,0,2.05,z,dark);
 }
 // Painted operational floor with safety aisle patterns.
 const floor=box(23,.07,12,0,-.15,0,material(0x253845,{roughness:.94}));
 floor.receiveShadow=false;
 for(const z of [-5.7,5.7])box(20,.016,.075,0,-.09,z,safety);
 for(const x of [-10.8,10.8])box(.075,.016,10,x,-.09,0,safety);
 for(let i=0;i<19;i++){
  const x=-9.4+i*1.02;
  box(.52,.018,.045,x,-.085,-.2,ceramic);
 }
 // Carbon rolls at CUT-01 and identifiable CNC cutting envelope.
 const store=byId('store01');
 if(store){
  const g=store.group,x=store.x+.75,z=store.z+.55;
  box(2.5,.12,1.2,x,.65,z,steel,g);
  box(2.5,.83,.08,x,1.14,z-.58,dark,g);
  for(let i=0;i<4;i++){
   const roll=cylinder(.17,.55,x-1+i*.65,.93,z,carbon,g);
   roll.rotation.z=Math.PI/2;
  }
  box(.65,.5,.06,x+.8,1.33,z-.61,cobalt,g);
  box(2.7,.04,.055,x,.13,z+1.05,safety,g);
 }
 const prod=byId('production');
 if(prod){
  const g=prod.group;
  // CURE-01: guarded cylindrical pressure/heat vessel with hinged face and warning beacon.
  const cx=prod.x+2.9,cz=prod.z-1.35;
  const drum=cylinder(.65,1.65,cx,1.14,cz,steel,g);
  drum.rotation.z=Math.PI/2;
  cylinder(.62,.06,cx+.9,1.14,cz,orange,g).rotation.z=Math.PI/2;
  cylinder(.62,.06,cx-.9,1.14,cz,dark,g).rotation.z=Math.PI/2;
  for(const offset of [-.65,.65])box(.18,.8,.8,cx+offset,.51,cz,dark,g);
  box(1.95,.15,1.35,cx,.12,cz,steel,g);
  box(.34,.62,.15,cx+1.25,1.32,cz-.2,cobalt,g);
  cylinder(.09,.12,cx+1.25,1.7,cz-.2,mint,g);
  // LAY-01: a padded table with a frame mould and tool trolley.
  const lx=prod.x-.2,lz=prod.z-1.35;
  box(2.05,.11,1.06,lx,.75,lz,ceramic,g);
  for(const side of [-.8,.8])for(const depth of [-.35,.35])
   box(.1,.6,.1,lx+side,.4,lz+depth,steel,g);
  box(1.65,.04,.32,lx,.83,lz,carbon,g);
  box(.55,.76,.75,lx+1.5,.46,lz+.4,dark,g);
  for(let i=0;i<3;i++)box(.12,.06,.18,lx+1.3+i*.15,.9,lz+.4,orange,g);
  // ASSY-01: four stations with delineated workcells and vertical tool racks.
  for(let i=0;i<4;i++){
   const x=prod.x-3.2+i*1.85,z=prod.z+1.4;
   box(1.65,.025,1.5,x,.058,z,material(i%2?0x2c6170:0x30586b,{roughness:.88}),g);
   box(.08,1.5,.07,x-.69,.86,z-.48,steel,g);
   box(.08,1.5,.07,x+.69,.86,z-.48,steel,g);
   box(1.48,.06,.065,x,1.63,z-.48,steel,g);
   cylinder(.09,.12,x+.58,1.7,z-.48,mint,g);
  }
 }
 // NDT-01: enclosed visual QA portal and guarded testing fixtures.
 const qc=byId('quality');
 if(qc){
  const g=qc.group,qx=qc.x+.8,qz=qc.z+.1;
  for(const dx of [-.65,.65])box(.09,1.75,.1,qx+dx,.94,qz,steel,g);
  box(1.5,.09,.11,qx,1.83,qz,steel,g);
  box(1.2,.12,.9,qx,.14,qz,ceramic,g);
  box(.35,.3,.08,qx,1.55,qz-.1,cobalt,g);
  cylinder(.09,.12,qx+.65,1.98,qz,mint,g);
  for(let i=0;i<3;i++){
   const x=qc.x-1.65+i*.48,z=qc.z+.72;
   box(.34,.38,.68,x,.33,z,dark,g);
   box(.34,.03,.68,x,.54,z,orange,g);
  }
 }
 // Finished goods and dispatch: pallet lanes and sealed carton outlines.
 const dispatch=byId('dispatch');
 if(dispatch){
  for(const dx of [-.65,.65]){
   box(.95,.09,1.42,dispatch.x+dx,.13,dispatch.z,orange,dispatch.group);
   box(.82,.75,1.08,dispatch.x+dx,.57,dispatch.z,ceramic,dispatch.group);
   box(.82,.04,1.08,dispatch.x+dx,.95,dispatch.z,dark,dispatch.group);
  }
 }
 return {detailLevel:'ILLUSTRATIVE',source:'LOCAL_THREEJS_GEOMETRY',physicalVerified:false};
}
