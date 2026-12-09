import {Vector3} from './vendor/babylon-factory-9.38.1.mjs';
import {INDUSTRIAL_LAYOUT,INDUSTRIAL_TOOL_CONTROL,INDUSTRIAL_PANEL_ANCHOR} from './factory-twin-industrial-layout.mjs';

export function buildFactoryCellSupport({box,material,shadow}) {
 const steel=material('service aluminium','#99abb6',.55,.32);
 const dark=material('control graphite','#20313c',.3,.4);
 const cabinet=material('cabinet enamel','#d0dce0',.15,.45);
 const orange=material('robot enamel','#ed9c3d',.28,.34);
 const warning=material('guard yellow','#f0bd43',.15,.48);
 const red=material('stop switch','#ba3038',.03,.38);
 const display=material('illustrative HMI display','#64cde0',.1,.31,'#388da2');
 const green=material('vacuum header','#54ad9b',.27,.42);
 const air=material('air service header','#589fd5',.27,.42);
 const byId=new Map(INDUSTRIAL_LAYOUT.map(instance=>[instance.id,instance]));
 const paint=byId.get('PAINTING-1');
 const cnc=byId.get('MACHINING-1');
 const cure=byId.get('AUTOCLAVE-1');
 const trimRobot=byId.get('ROBOT-01');
 const assets=[];
 function asset(equipmentId,assetId,zoneId,x,z,label,detail) {
  const item={equipmentId,id:equipmentId,assetId,zoneId,x,z,label,detail};
  assets.push(item);
  return (name,w,h,d,dx,y,dz,mat)=>{
   const mesh=box(name,w,h,d,x+dx,y,z+dz,mat);
   mesh.isPickable=true;
   mesh.metadata=item;
   shadow.addShadowCaster(mesh);
   return mesh;
  };
 }
 function tube(part,label,a,b,thickness,mat) {
  const start=Vector3.FromArray(a),end=Vector3.FromArray(b);
  const mid=start.add(end).scale(.5);
  const mesh=part(label,thickness,thickness,Vector3.Distance(start,end),mid.x,mid.y,mid.z,mat);
  const center=mesh.position.subtract(mid);
  mesh.lookAt(end.add(center));
 }
 function controlPanel(part) {
  part('cabinet plinth',.59,.12,.41,0,.06,0,dark);
  part('electrical control enclosure',.55,1.34,.37,0,.79,0,cabinet);
  part('cabinet door seam',.49,1.25,.025,0,.8,.196,steel);
  part('cabinet door',.445,1.20,.028,0,.8,.211,cabinet);
  part('cabinet handle',.035,.18,.04,.16,.72,.244,dark);
  part('HMI bezel',.32,.24,.050,-.025,1.16,.238,dark);
  part('HMI display',.27,.18,.019,-.025,1.16,.27,display);
  part('operator stop housing',.11,.11,.042,.13,1,.247,warning);
  part('stop switch',.065,.065,.036,.13,1,.279,red);
  for(let i=0;i<5;i++)part('cabinet ventilation grille',.24,.013,.012,-.07,.28+i*.032,.232,dark);
 }
 const spray=asset('ROBOT-PAINT-01','PAINT_ROBOT','paint-booth',paint.x-.50,paint.z-.25,'Paint robot',
  'Proposed spray robot inside the booth. Controller, applicator, reach study, ventilation interlock and hazardous-area suitability need vendor confirmation.');
 spray('robot mounting plate',.59,.09,.58,0,.19,0,steel);
 spray('robot pedestal',.34,.38,.35,0,.39,0,orange);
 const joints=[[0,.56,0],[.05,.78,-.07],[.27,1.27,-.02],[.62,1.48,.13],[.79,1.26,.28]];
 for(let i=1;i<joints.length;i++){
  tube(spray,'robot link',joints[i-1],joints[i],i<3?.16:.108,orange);
  const [x,y,z]=joints[i];
  spray('joint housing',i<3?.21:.135,i<3?.21:.135,.19,x,y,z,dark);
 }
 tube(spray,'paint applicator',joints.at(-1),[.99,1.23,.38],.063,steel);
 tube(spray,'applicator dress pack',[.02,.64,-.09],[.38,1.25,-.13],.033,dark);
 const paintPanel=asset('CTRL-PAINT-01','CONTROL_PANEL','paint-booth',paint.x+1.62,paint.z+.63,'Paint booth control cabinet',
  'Control enclosure and operator interface. Electrical drawings, board part numbers, field I/O and safety validation are pending.');
 controlPanel(paintPanel);
 controlPanel(asset('CTRL-ROBOT-01','CONTROL_PANEL','frame-dressing',trimRobot.x-1.27,trimRobot.z+.82,
  'Robot controller and safety I/O','Proposed controller and operator interface for the guarded CNC tending workcell.'));
 controlPanel(asset('PDB-01','CONTROL_PANEL','tool-booth',INDUSTRIAL_PANEL_ANCHOR.x,INDUSTRIAL_PANEL_ANCHOR.z,'Electrical distribution panel',
  'Incoming load schedule, feeder schedule, protection, bonding and panel drawings are pending site engineering.'));

 const tool=asset(INDUSTRIAL_TOOL_CONTROL.id,'TOOL_CONTROL','tool-booth',INDUSTRIAL_TOOL_CONTROL.x,INDUSTRIAL_TOOL_CONTROL.z,'Central tool-control console','Scenario tool issue and instrumentation console. Select the tool booth and virtual equipment boards for diagnostics; no physical I/O.');
 tool('control desk base',1.3,.12,.65,0,.08,0,dark);
 for(const dx of [-.57,.57])tool('console pedestal',.16,.78,.58,dx,.49,0,steel);
 tool('tool control worktop',1.4,.08,.7,0,.91,0,cabinet);
 for(const dx of [-.38,.38]){
  tool('control screen bezel',.55,.34,.08,dx,1.30,-.20,dark);
  tool('control screen',.48,.27,.018,dx,1.30,-.15,display);
 }
 tool('console stop housing',.13,.06,.13,.57,1.00,.16,warning);
 tool('console stop button',.07,.055,.07,.57,1.05,.16,red);
 const dust=asset('EXTRACT-CNC-01','PROCESS_UTILITY','frame-dressing',cnc.x-.93,cnc.z-.46,'Carbon dust extraction',
  'Proposed CNC source-capture branch. Airflow, filtration, duct design and safe maintenance access require engineering review.');
 dust('capture duct',.22,.22,1.35,0,2.98,.20,steel);
 dust('riser',.24,1.01,.24,0,2.5,.79,steel);
 dust('cleanout flange',.28,.065,.28,0,2.91,.79,dark);

 const utility=asset('UTIL-CURE-01','PROCESS_UTILITY','curing',cure.x, cure.z-1.35,'Curing air and vacuum services',
  'Illustrative services for the cure bay. Sizing, pressure, vacuum performance, instrumentation and route approval are pending.');
 utility('plant air distribution',5.4,.085,.085,0,3.24,0,air);
 utility('vacuum distribution',5.4,.085,.085,0,3.08,0,green);
 for(const x of [-1.88,1.85]){
  utility('service drop',.065,1.03,.065,x,2.64,0,steel);
  utility('service isolator enclosure',.185,.27,.22,x,2.13,0,dark);
 }

 const safety=asset('SAFE-ROBOT-01','SAFETY_STATION','frame-dressing',trimRobot.x+.74,trimRobot.z+1.08,'Robot cell safety station',
  'Illustrative guard protection and emergency-stop station. Interlock design, safe restart and acceptance remain unverified.');
 safety('guard post',.078,1.29,.078,0,.65,0,warning);
 safety('stop switch housing',.18,.18,.11,0,1.17,.067,warning);
 safety('stop switch',.089,.089,.061,0,1.17,.145,red);
 return assets;
}
