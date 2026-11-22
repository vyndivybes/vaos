// Conceptual starter layout only. Coordinates are visualization units, not factory measurements.
export const FACTORY_ZONES=Object.freeze([
 {id:'receiving',name:'Receiving & GRN',x:-7,z:-3,w:4,d:3,color:0x4cb8ff,system:'VYNDI OS procurement / GRN'},
 {id:'store01',name:'Store 01 · Raw materials',x:-2,z:-3,w:5,d:3,color:0xf3b75d,system:'VYNDI OS inventory'},
 {id:'quality',name:'Inspection & quarantine',x:4,z:-3,w:5,d:3,color:0xe783a2,system:'VYNDI OS QA / NCR'},
 {id:'production',name:'Bicycle assembly',x:-4,z:2,w:9,d:5,color:0x67d6bb,system:'VYNDI OS MES'},
 {id:'finished',name:'Finished goods',x:4,z:2,w:5,d:3,color:0xb596ef,system:'VYNDI OS finished inventory'},
 {id:'dispatch',name:'Packing & dispatch',x:8,z:2,w:3,d:3,color:0x62d0ef,system:'VYNDI OS dispatch'}
]);
export function getZone(id){return FACTORY_ZONES.find(zone=>zone.id===id)||null}
export function describeZone(id,observation=null){
 const zone=getZone(id);if(!zone)return null;
 const trusted=observation?.schemaVersion==='VAOS_FACTORY_TWIN_OBSERVATION_V1'&&observation.readOnly===true
  &&observation.zoneId===id&&observation.status==='OBSERVED'&&observation.sourceVerified===true
  &&typeof observation.observedAt==='string'&&Number.isFinite(Date.parse(observation.observedAt));
 return {id:zone.id,name:zone.name,system:zone.system,status:trusted?'OBSERVED':'HOLD',
  source:trusted?String(observation.source||'Verified source'):'No verified physical factory feed',
  observedAt:trusted?observation.observedAt:null,productionWriteAuthorized:false,
  explanation:trusted?'Source observation only; does not grant execution authority.':'Illustrative geometry only. Physical equipment, throughput and stocks are not verified.'};
}
