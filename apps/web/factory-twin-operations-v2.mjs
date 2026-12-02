import {STARTER_EQUIPMENT_LAYOUT,proposeEquipmentMove,validateEquipmentLayout,
 createLayoutRevision,compareEquipmentLayouts} from './factory-twin-layout-v2.mjs';
import {FACTORY_SOURCE_BINDINGS,projectFactoryThread,createFactoryInvestigation,buildFounderDraft} from './factory-twin-intelligence-v2.mjs';
import {simulateCarbonFactory} from './factory-twin-carbon-sim-v2.mjs';
const $=id=>document.getElementById(id);
const number=id=>Number($(id).value);
export function setupFactoryOperationsV2({scenarioValues,materialScenarioInputs,
  getFlow,getZoneId,onLayoutChanged=()=>{}}){
 let equipmentLayout=STARTER_EQUIPMENT_LAYOUT.map(x=>({...x}));
 let baseline=equipmentLayout.map(x=>({...x}));
 let revIndex=0;
 const select=$('ft-v2-equipment');
 for(const d of equipmentLayout){
  const o=document.createElement('option');o.value=d.id;o.textContent=d.id+' · '+d.zoneId;
  select.append(o);
 }
 function populate(){
  const current=equipmentLayout.find(x=>x.id===select.value);
  if(!current)return;
  $('ft-v2-x').value=String(current.x);
  $('ft-v2-z').value=String(current.z);
 }
 select.addEventListener('change',populate);populate();
 function moveAsset(id,{x,z}){
  const move=proposeEquipmentMove(equipmentLayout,id,{x,z});
  if(move.status!=='SCENARIO'){
   $('ft-v2-layout-result').textContent='HOLD · '+move.reason+'; no location changed.';
   populate();return move;
  }
  equipmentLayout=move.layout;
  if(select.value===id)populate();
  const comparison=compareEquipmentLayouts(baseline,equipmentLayout);
  $('ft-v2-layout-result').textContent='SCENARIO · Virtual layout updated. '+
   comparison.changeCount+' equipment changes; '+
   (comparison.travelComparable?'indicated travel '+comparison.newTravelUnits+' visual units.':'Travel comparison unavailable: incomplete conceptual route.')+
   ' Physical aisle and clearance approval NOT established.';
  onLayoutChanged(equipmentLayout);
  return move;
 }
 $('ft-v2-place').addEventListener('click',()=>{
  moveAsset(select.value,{x:number('ft-v2-x'),z:number('ft-v2-z')});
 });
 function revision(){
  return createLayoutRevision(equipmentLayout,{revision:'V2-'+(++revIndex),note:'Founder virtual factory design alternative'});
 }
 $('ft-v2-save').addEventListener('click',()=>{
  const doc=revision();
  if(doc.status!=='SCENARIO'){$('ft-v2-layout-result').textContent='HOLD · Invalid scenario revision';return}
  try{
   // Local-only persistence. No ERP, server or physical work order mutation.
   const key='vaos-factory-layout-revision-v2';
   localStorage.setItem(key,JSON.stringify(doc));
   baseline=equipmentLayout.map(x=>({...x}));
   $('ft-v2-layout-result').textContent='Saved locally in this browser: '+doc.revision+
    '. Not an approved or published engineering baseline.';
  }catch{$('ft-v2-layout-result').textContent='Local storage unavailable; export the revision instead.'}
 });
 $('ft-v2-export').addEventListener('click',()=>{
  const doc=revision();if(doc.status!=='SCENARIO')return;
  const blob=new Blob([JSON.stringify(doc,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='vayushastr-factory-layout-'+doc.revision+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
 const thread=projectFactoryThread();
 const sources=$('ft-v2-source-list');
 for(const src of thread.sources){
  const p=document.createElement('p');p.className='ft-v2-source';
  const k=document.createElement('strong');k.textContent=src.object;
  const v=document.createElement('span');v.textContent=src.owner+' · '+src.status;
  p.append(k,v);sources.append(p);
 }
 $('ft-v2-source-status').textContent=thread.reason+' · '+thread.verifiedRecords+' verified records.';
 $('ft-v2-investigate').addEventListener('click',()=>{
  const result=createFactoryInvestigation({question:$('ft-v2-question').value,
   zoneId:getZoneId(),flow:getFlow()});
  $('ft-v2-answer').textContent=result.status+' · '+result.source+
   ' · '+result.answer+' Execution: disabled.';
 });
 $('ft-v2-draft').addEventListener('click',()=>{
  const result=buildFounderDraft($('ft-v2-question').value,getFlow());
  $('ft-v2-answer').textContent=result.status+' · '+result.message+
   ' Founder approval required before any real purchase or external communication.';
 });
 function renderCarbon(){
  const data=simulateCarbonFactory({...scenarioValues(),materialStock:materialScenarioInputs(),
   cureBatchSize:number('ft-v2-batch'),cureCycleMinutes:number('ft-v2-cure'),
   availableOperators:number('ft-v2-operators'),qaYieldPercent:number('ft-v2-qa')});
  for(const [id,value] of Object.entries({
   'ft-v2-good':data.goodBicyclesPerShift,'ft-v2-cured':data.curedFramesPerShift,
   'ft-v2-quality':data.qualityHolds,'ft-v2-cost':data.indicativeUnitCost
  }))$(id).textContent=data.status==='SCENARIO'?(value??'—'):'HOLD';
  $('ft-v2-sim-result').textContent=data.status==='SCENARIO'
   ?'SCENARIO · '+data.constraint+' · '+data.energyKwhPerShift+
    ' modeled kWh/shift · '+data.projectedGoodPerMonth+
    ' good bicycles / 22 assumed shifts. No verified real factory costs or quality records.'
   :'HOLD · '+data.reason;
 }
 for(const id of ['ft-v2-batch','ft-v2-cure','ft-v2-operators','ft-v2-qa'])
  $(id).addEventListener('change',renderCarbon);
 renderCarbon();
 return {refresh:renderCarbon,moveAsset,getEquipmentLayout:()=>equipmentLayout.map(x=>({...x}))};
}
