import {COMMAND_MATERIAL_FLOW} from './factory-command-v5-facilities.mjs';
import {proposedDeviceById} from './factory-twin-commissioning.mjs';

/** Compressed illustrative shift, distinct from reference frame genealogy. Never an observed event log. */
const a='DEMO-REPLAY-001',b='DEMO-REPLAY-002';
const start=(minute,serial)=>({minute,type:'START',serial,workcell:'receiving'});
const move=(minute,serial,workcell)=>({minute,type:'MOVE',serial,workcell});
export const REFERENCE_FACTORY_EVENTS=Object.freeze([
 start(5,a),start(20,b),move(25,a,'prepreg-storage'),move(35,b,'prepreg-storage'),
 move(40,a,'prepreg-laser'),move(50,b,'prepreg-laser'),move(55,a,'preparation'),move(65,b,'preparation'),
 move(75,a,'jigs-moulds'),move(85,b,'jigs-moulds'),move(100,a,'curing'),move(110,b,'curing'),
 {minute:120,type:'DOWN',assetId:'CURE-01',workcell:'curing'},
 {minute:150,type:'UP',assetId:'CURE-01',workcell:'curing'},
 move(200,a,'frame-dressing'),move(210,b,'frame-dressing'),move(215,a,'frame-qa'),move(225,b,'frame-qa'),move(230,a,'paint-booth'),move(240,b,'paint-booth'),
 move(260,a,'production'),move(270,b,'production'),move(310,a,'quality'),move(320,b,'quality'),
 {minute:330,type:'HOLD',serial:b}, {minute:340,type:'HOLD',serial:a},
 {minute:350,type:'RELEASE',serial:a},move(370,a,'finished'),move(380,a,'dispatch'),
 {minute:390,type:'DISPATCH',serial:a}
].map(Object.freeze));

export function replayFactoryTimeline(minute,events=REFERENCE_FACTORY_EVENTS){
 const authority={physicalFactoryVerified:false,productionWriteAuthorized:false};
 const hold=()=>({status:'HOLD',reason:'INVALID_REPLAY_INPUT',...authority});
 if(!Number.isInteger(minute)||minute<0||minute>480||!Array.isArray(events)||events.length>1000)return hold();
 const frames=new Map(),down=new Map();let totalDowntime=0,lastMinute=-1,snapshot=null;
 function capture(){
  const active=[...frames.values()].map(x=>({...x}));
  return {status:'SCENARIO',...authority,provenance:'SYNTHETIC_REFERENCE_TIMELINE',minute,
   started:active.length,wip:active.filter(x=>!x.dispatched).length,
   dispatched:active.filter(x=>x.dispatched).length,qualityHolds:active.filter(x=>x.quality==='HOLD').length,
   frames:active,downAssets:[...down.keys()],downtimeMinutes:totalDowntime+[...down.values()].reduce((s,t)=>s+minute-t,0),
   events:events.filter(e=>e.minute<=minute).map(({minute,type,serial,workcell,assetId})=>({minute,type,serial,workcell,assetId}))};
 }
 for(const e of events){
  if(!e||!Number.isInteger(e.minute)||e.minute<lastMinute||e.minute<0||e.minute>480)return hold();
  lastMinute=e.minute;
  if(e.minute>minute&&snapshot===null)snapshot=capture();
  if(e.type==='DOWN'||e.type==='UP'){
   if(!proposedDeviceById(e.assetId)||!COMMAND_MATERIAL_FLOW.includes(e.workcell))return hold();
   if(e.type==='DOWN'){if(down.has(e.assetId))return hold();down.set(e.assetId,e.minute)}
   else{if(!down.has(e.assetId))return hold();totalDowntime+=e.minute-down.get(e.assetId);down.delete(e.assetId)}
   continue;
  }
  if(typeof e.serial!=='string'||!/^DEMO-REPLAY-[0-9]{3}$/.test(e.serial))return hold();
  const f=frames.get(e.serial);
  if(e.type==='START'){
   if(f||e.workcell!=='receiving')return hold();
   frames.set(e.serial,{serial:e.serial,workcell:e.workcell,quality:'PENDING',dispatched:false});continue;
  }
  if(!f||f.dispatched)return hold();
  if(e.type==='MOVE'){
   const i=COMMAND_MATERIAL_FLOW.indexOf(f.workcell);
   if(i<0||COMMAND_MATERIAL_FLOW[i+1]!==e.workcell||f.quality==='HOLD'||
    (e.workcell==='finished'&&f.quality!=='SCENARIO_RELEASE'))return hold();
   f.workcell=e.workcell;
  }else if(e.type==='HOLD'){
   if(f.workcell!=='quality'||f.quality==='HOLD')return hold();f.quality='HOLD';
  }else if(e.type==='RELEASE'){
   if(f.workcell!=='quality'||f.quality!=='HOLD')return hold();f.quality='SCENARIO_RELEASE';
  }else if(e.type==='DISPATCH'){
   if(f.workcell!=='dispatch'||f.quality!=='SCENARIO_RELEASE')return hold();f.dispatched=true;
  }else return hold();
 }
 return snapshot??capture();
}
