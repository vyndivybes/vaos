/**
 * Low-poly conceptual equipment visualizer. All geometry is illustrative:
 * no CAD tolerances, tool paths, process safety or physical-machine state.
 * Uses vendored Three.js and the main scene's tracked-mesh factory.
 */
export function buildIndustrialFactory({THREE,add,scene,zones}){
 const byId=id=>zones.find(z=>z.id===id);
 const colors={steel:0x557387,body:0xc5d5d9,dark:0x263c4f,rail:0xf5b852,
  glass:0x55bfd0,safety:0xf5c36f,carbon:0x111b28,green:0x6eebd4,metal:0x8b9fab};
 const mat=(color,options={})=>new THREE.MeshStandardMaterial({color,roughness:.55,metalness:.3,...options});
 const steel=mat(colors.steel),carbon=mat(colors.carbon),light=mat(colors.body),safety=mat(colors.safety),
  screen=mat(colors.glass,{emissive:0x145569,emissiveIntensity:.55}),dark=mat(colors.dark),glow=mat(colors.green,{emissive:0x2fb89a,emissiveIntensity:.5});
 const box=(x,y,z,w,h,d,m,g=scene)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,g);
 const cyl=(x,y,z,r,h,m,g=scene)=>add(new THREE.CylinderGeometry(r,r,h,16),m,x,y,z,g);
 const tube=(x,y,z,r,len,m,g=scene)=>{const mesh=add(new THREE.CylinderGeometry(r,r,len,12),m,x,y,z,g);mesh.rotation.z=Math.PI/2;return mesh};
 // The factory shell conveys scale and roof lighting, without being a measured building.
 for(const x of [-11.6,-6,-.4,5.2,11.3])for(const z of [-6.5,6.5]){
  box(x,2.5,z,.18,5,.18,steel);
 }
 for(const x of [-11.6,-6,-.4,5.2,11.3]){
  box(x,5.1,0,.16,.18,13,steel);
  box(x,4.7,0,.09,.05,12.6,screen);
 }
 for(let z=-5;z<=5;z+=2.5){
  box(0,5.25,z,23,.13,.13,dark);
  box(0,5.05,z,15,.04,.09,screen);
 }
 // Industrial perimeter, yellow floor safety lanes and transfer routes.
 for(const z of [-5.75,5.8]){
  box(0,.045,z,22,.025,.06,safety);
 }
 for(const x of [-10.7,10.8])box(x,.045,0,.06,.025,11.5,safety);
 const addRack=(x,z,g,rows=3)=>{
  for(const dx of [-.65,.65])for(const dz of [-.55,.55])box(x+dx,.85,z+dz,.08,1.7,.08,steel,g);
  for(let h=0;h<rows;h++){
   box(x,.38+h*.52,z,1.5,.09,1.22,safety,g);
   for(let j=0;j<3;j++){
    const roll=tube(x-.44+j*.43,.53+h*.52,z,.18,.34,carbon,g);
    roll.rotation.y=Math.PI/2;
   }
  }
 };
 const storage=byId('store01');if(storage)for(let i=0;i<3;i++)addRack(storage.x-1.15+i*1.1,storage.z,storage.group,3);
 const finished=byId('finished');if(finished){
  for(let i=0;i<4;i++){
   const x=finished.x-1.5+i*.9,z=finished.z;
   box(x,.7,z,.1,1.4,1.1,steel,finished.group);
   addBicycle(x,.9,z,finished.group,.6);
  }
 }
 // Bicycle and station props: simple recognizable frame triangles and round wheels.
 function addBicycle(x,y,z,g,scale=1){
  const group=new THREE.Group();group.position.set(x,y,z);group.scale.setScalar(scale);g.add(group);
  const rim=mat(0xb4ced8,{metalness:.8});
  for(const dx of [-.68,.68]){
   const wheel=new THREE.Mesh(new THREE.TorusGeometry(.46,.055,6,24),rim);
   wheel.position.set(dx,.1,0);group.add(wheel);
  }
  const points=[[-.68,.1],[-.18,.6],[.24,.08],[-.68,.1],[-.18,.6],[.23,.65],[.68,.1],[.24,.08],[-.18,.6]];
  for(let i=0;i<points.length-1;i+=2){
   const a=new THREE.Vector3(points[i][0],points[i][1],0);
   const b=new THREE.Vector3(points[i+1][0],points[i+1][1],0);
   const d=b.clone().sub(a);
   const piece=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,d.length(),8),carbon);
   piece.position.copy(a.clone().add(b).multiplyScalar(.5));piece.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());group.add(piece);
  }
  return group;
 }
 const receiving=byId('receiving');if(receiving){
  box(receiving.x,.26,receiving.z,3,.28,1.8,safety,receiving.group);
  for(let i=0;i<3;i++)box(receiving.x-1+i,.53,receiving.z,.68,.42,.62,light,receiving.group);
  box(receiving.x-1.35,.53,receiving.z-.9,.95,.75,.6,steel,receiving.group);
 }
 const quality=byId('quality');if(quality){
  for(let i=0;i<2;i++){
   const x=quality.x-1+i*2.2;
   box(x,.72,quality.z,1.55,.1,1.1,light,quality.group);
   box(x,.38,quality.z,.14,.65,.14,steel,quality.group);
   box(x,1.2,quality.z-.35,.85,.6,.09,screen,quality.group);
   addBicycle(x,.94,quality.z+.2,quality.group,.42);
  }
 }
 const production=byId('production');if(production){
  for(let i=0;i<4;i++){
   const x=production.x-3.1+i*1.95,z=production.z;
   box(x,.72,z,1.45,.12,1.04,light,production.group);
   for(const dx of [-.53,.53])box(x+dx,.38,z,.08,.65,.08,steel,production.group);
   box(x,1.64,z-.43,.85,.54,.09,screen,production.group);
   box(x,2,z-.43,.1,.26,.1,safety,production.group);
   addBicycle(x,.95,z+.1,production.group,.47);
   box(x,.08,z+1.2,1.6,.03,.045,safety,production.group);
  }
 }
 const dispatch=byId('dispatch');if(dispatch){
  for(let i=0;i<4;i++){
   const x=dispatch.x-1+i*.55;
   box(x,.61,dispatch.z,.46,.32,.78,light,dispatch.group);
   box(x,.28,dispatch.z,.52,.08,.88,safety,dispatch.group);
  }
  for(const dz of [-.7,.7])box(dispatch.x,.44,dispatch.z+dz,2.4,.08,.06,steel,dispatch.group);
 }
 // Carbon composite process cluster: virtual CNC, layup and guarded cure vessel.
 if(production){
  const g=production.group;
  const cx=production.x-2.7,cz=production.z-1.5;
  box(cx,.99,cz,1.7,1.45,1.15,dark,g);
  box(cx,1.15,cz+.6,1.13,.7,.08,screen,g);
  for(let i=0;i<3;i++)box(cx-.55+i*.55,1.75,cz,.36,.1,1.3,steel,g);
  const lx=production.x+.4,lz=production.z-1.5;
  box(lx,.68,lz,2.4,.13,1.1,light,g);
  for(let i=0;i<3;i++)box(lx-.7+i*.67,.78,lz,.4,.1,.65,carbon,g);
  const ox=production.x+3.1,oz=production.z-1.5;
  tube(ox,1.1,oz,.62,1.8,steel,g);
  for(const dx of [-.75,.75])tube(ox+dx,1.1,oz,.65,.09,safety,g);
  box(ox,1.86,oz,1.85,.1,1.55,steel,g);
 }
 // Low-cost luminous route dotted on floor; only a visual simulation path.
 const route=Object.freeze([
  [-7,-3],[-2,-3],[4,-3],[-4,2],[4,2],[8,2]
 ]);
 const dots=[];
 for(let i=0;i<route.length-1;i++){
  const a=route[i],b=route[i+1];
  for(let j=0;j<11;j++){
   const t=(j+.5)/11;
   const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
   const dot=cyl(x,.09,z,.055,.03,glow);dots.push(dot);
  }
 }
 return {dots,route};
}
