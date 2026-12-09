// Local, ephemeral scenario controller. No network, PLC, motion command or hardware adapter.
export const ROBOT_CATALOG=Object.freeze([
 Object.freeze({id:'ROBOT-PLY-01',model:'FANUC LR Mate 200iD/7LC',kind:'ply',zoneId:'prepreg-laser',anchor:'CLEAN-01',payloadKg:7,reachM:.911,physicalAuthorized:false}),
 Object.freeze({id:'ROBOT-PAINT-01',model:'FANUC P-40iA',kind:'paint',zoneId:'paint-booth',anchor:'PAINTING-1',payloadKg:5,reachM:1.3,physicalAuthorized:false}),
 Object.freeze({id:'ROBOT-STORE-01',model:'FANUC M-20iD/25',kind:'material',zoneId:'stores',anchor:'STORE-01',payloadKg:25,reachM:1.831,physicalAuthorized:false})
]);
const fields=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const token=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(v);
const quantity=v=>Number.isSafeInteger(v)&&v>0&&v<=100000;
const validKind=v=>v==='ply'||v==='material';
const fail=code=>({ok:false,code});
const copy=v=>JSON.parse(JSON.stringify(v));
export function createRobotSimulation(){
 const inventory=[],jobs=[],used=new Set();let bin=0;
 const record=(id,kind,state,extra)=>{const j={id,kind,state,...extra,physicalAuthorized:false};jobs.push(j);used.add(id);return {ok:true,job:copy(j)};};
 function receive(v){
  if(!fields(v,['id','kind','sku','qty'])||!token(v.id)||!token(v.sku)||!validKind(v.kind)||!quantity(v.qty))return fail('INVALID_RECEIPT');
  if(used.has(v.id))return fail('DUPLICATE_ID');
  if(bin>=96)return fail('SCENARIO_BIN_CAPACITY');
  const location=(v.kind==='ply'?'PLY-':'STORE-')+String(++bin).padStart(3,'0');
  inventory.push({...v,bin:location,reserved:0});
  return record(v.id,v.kind,'SIMULATED_STORED',{sku:v.sku,qty:v.qty,bin:location});
 }
 function request(v){
  if(!fields(v,['id','kind','sku','qty'])||!token(v.id)||!token(v.sku)||!validKind(v.kind)||!quantity(v.qty))return fail('INVALID_REQUEST');
  if(used.has(v.id))return fail('DUPLICATE_ID');
  const stock=inventory.filter(x=>x.kind===v.kind&&x.sku===v.sku);
  if(stock.reduce((n,x)=>n+x.qty-x.reserved,0)<v.qty)return fail('INSUFFICIENT_MATCHING_STOCK');
  let remaining=v.qty;const allocations=[];
  for(const x of stock){const qty=Math.min(remaining,x.qty-x.reserved);if(qty>0){x.reserved+=qty;allocations.push({lot:x.id,bin:x.bin,qty});remaining-=qty;}if(!remaining)break;}
  return record(v.id,v.kind,'SIMULATED_RESERVED',{sku:v.sku,qty:v.qty,allocations});
 }
 function handover(id){
  const j=jobs.find(x=>x.id===id&&x.state==='SIMULATED_RESERVED');
  if(!j)return fail('NO_RESERVED_REQUEST');
  for(const a of j.allocations){const x=inventory.find(x=>x.id===a.lot);if(!x||x.qty<a.qty||x.reserved<a.qty)return fail('INVENTORY_MISMATCH');}
  for(const a of j.allocations){const x=inventory.find(x=>x.id===a.lot);x.qty-=a.qty;x.reserved-=a.qty;}
  j.state='SIMULATED_HANDED_OVER';return {ok:true,job:copy(j)};
 }
 function coat(v){
  if(!fields(v,['id','part','fixtureReady','boothReady','recipe'])||!token(v.id)||!token(v.part)||v.recipe!=='DEMO')return fail('INVALID_SCENARIO_RECIPE');
  if(used.has(v.id))return fail('DUPLICATE_ID');
  if(v.fixtureReady!==true||v.boothReady!==true)return fail('SIMULATED_INTERLOCK_HOLD');
  return record(v.id,'paint','SIMULATED_COMPLETE',{part:v.part,recipe:v.recipe});
 }
 return Object.freeze({receive,request,handover,coat,snapshot:()=>copy({scope:'SCENARIO_ONLY',physicalAuthorized:false,inventory,jobs})});
}
