import {FACTORY_ZONES} from './factory-twin-model.mjs';
import {PROPOSED_EQUIPMENT} from './factory-twin-commissioning.mjs';
const devices=[
 ['CUT-01','store01',-3.3,-3.1,1.1,.9],['ENV-01','store01',-.7,-3.1,.8,.7],
 ['LAY-01','production',-6.6,1.1,1.1,.9],['CURE-01','production',-4.8,1.1,1.4,1],
 ['ASSY-01','production',-2,2.8,1.2,.9],['TRIM-01','production',-6.5,3.1,1.1,.9],
 ['QC-01','quality',2.5,-3,.9,.8],['NDT-01','quality',4.5,-3,.9,.8],
 ['FG-01','finished',4,2,.9,.9],['BOND-01','production',-4,3.2,.8,.8],
 ['PAINT-01','quality',5.6,-3,.8,.8],['TEST-01','quality',3.5,-3,.8,.8]
];
export const STARTER_EQUIPMENT_LAYOUT=Object.freeze(devices.map(([id,zoneId,x,z,w,d])=>Object.freeze({
 id,zoneId,x,z,w,d,installed:false,mode:'PROPOSED'
})));
const finite=(x)=>typeof x==='number'&&Number.isFinite(x);
const problem=(reason,details={})=>({ok:false,reason,...details});
export function validateEquipmentLayout(input,{clearance=.12}={}){
 if(!Array.isArray(input)||input.length<1||input.length>100||!finite(clearance)||clearance<0||clearance>2)
  return problem('INVALID_LAYOUT');
 const ids=new Set(),accepted=[];
 for(const item of input){
  if(!item||typeof item.id!=='string'||ids.has(item.id)||!PROPOSED_EQUIPMENT.some(d=>d.id===item.id))
   return problem('INVALID_ASSET_ID');
  ids.add(item.id);
  const zone=FACTORY_ZONES.find(z=>z.id===item.zoneId);
  if(!zone||![item.x,item.z,item.w,item.d].every(finite)||item.w<.2||item.d<.2||item.w>10||item.d>10)
   return problem('INVALID_GEOMETRY');
  if(Math.abs(item.x-zone.x)+(item.w/2)+clearance>zone.w/2||
   Math.abs(item.z-zone.z)+(item.d/2)+clearance>zone.d/2)
   return problem('OUTSIDE_ZONE',{id:item.id});
  if(item.installed!==false||item.mode!=='PROPOSED')return problem('UNVERIFIED_INSTALLATION');
  for(const other of accepted){
   if(item.zoneId===other.zoneId &&
    Math.abs(item.x-other.x)<(item.w+other.w)/2+clearance &&
    Math.abs(item.z-other.z)<(item.d+other.d)/2+clearance)
     return problem('EQUIPMENT_OVERLAP',{id:item.id,otherId:other.id});
  }
  accepted.push({id:item.id,zoneId:item.zoneId,x:item.x,z:item.z,w:item.w,d:item.d,
    installed:false,mode:'PROPOSED'});
 }
 return {ok:true,layout:accepted,units:'VISUAL_NOT_METRES',physicalApproved:false};
}
export function proposeEquipmentMove(layout,id,{x,z}={}){
 const current=validateEquipmentLayout(layout);
 if(!current.ok)return {status:'HOLD',reason:current.reason,physicalClearanceApproved:false};
 const next=current.layout.map(d=>d.id===id?{...d,x,z}:d);
 if(!layout.some(d=>d.id===id))return {status:'HOLD',reason:'ASSET_UNKNOWN'};
 const r=validateEquipmentLayout(next);
 return r.ok?{status:'SCENARIO',layout:r.layout,physicalClearanceApproved:false,
  note:'Digital collision estimate only; measured plant geometry and formal aisle/egress approval required'}
  :{status:'HOLD',reason:r.reason,physicalClearanceApproved:false};
}
export function compareEquipmentLayouts(a,b){
 const v=validateEquipmentLayout(a),w=validateEquipmentLayout(b);
 if(!v.ok||!w.ok)return {status:'HOLD',changed:[],isPhysicalDesign:false};
 const previous=new Map(a.map(x=>[x.id,x]));
 const removed=a.filter(x=>!b.some(y=>y.id===x.id)).map(x=>x.id);
 const added=b.filter(x=>!previous.has(x.id)).map(x=>x.id);
 const moved=b.filter(x=>{
  const p=previous.get(x.id);
  return p&&['zoneId','x','z','w','d'].some(k=>x[k]!==p[k])
 }).map(x=>x.id);
 const changed=[...added,...moved,...removed];
 const oldTravelUnits=materialTravelDistance(a),newTravelUnits=materialTravelDistance(b);
 return {status:'SCENARIO',changed,added,moved,removed,changeCount:changed.length,
  travelComparable:oldTravelUnits!==null&&newTravelUnits!==null,
  oldTravelUnits,newTravelUnits,
  isPhysicalDesign:false};
}
export function materialTravelDistance(layout){
 const checked=validateEquipmentLayout(layout);
 if(!checked.ok)return null;
 const map=new Map(checked.layout.map(x=>[x.id,x]));
 const route=['CUT-01','LAY-01','CURE-01','TRIM-01','QC-01','ASSY-01','FG-01'];
 if(route.some(id=>!map.has(id)))return null;
 let distance=0;
 for(let i=1;i<route.length;i++){
  const a=map.get(route[i-1]),b=map.get(route[i]);
  if(a&&b)distance+=Math.hypot(a.x-b.x,a.z-b.z);
 }
 return Number(distance.toFixed(2));
}
export function createLayoutRevision(layout,{revision,note}={}){
 const r=validateEquipmentLayout(layout);
 if(!r.ok)return {status:'HOLD',reason:r.reason};
 if(typeof revision!=='string'||!/^[A-Z][A-Z0-9.-]{0,11}$/.test(revision)||
 typeof note!=='string'||note.trim().length<5||note.length>300)
  return {status:'HOLD',reason:'REVISION_METADATA_INVALID'};
 return {schemaVersion:'VAOS_FACTORY_EQUIPMENT_LAYOUT_V2',status:'SCENARIO',revision,note,
  units:'VISUAL_NOT_METRES',equipment:r.layout,source:'FOUNDER_HYPOTHETICAL_INPUT',
  physicalApproved:false,productionWriteAuthorized:false};
}
