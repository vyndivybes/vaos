import {
 FUTURE_FACTORY_SYSTEMS,makePurchaseSpecification,assessInstallationReadiness,
 simulateFutureFactoryDevices,selectPhasedAcquisition
} from './factory-twin-future-systems.mjs';
const $=id=>document.getElementById(id);
function addLines(host,items){
 host.replaceChildren();
 for(const value of items){
  const li=document.createElement('li');li.textContent=value;host.append(li);
 }
}
export function setupFutureFactorySystems(){
 const phase=$('ft-future-phase'),equipment=$('ft-future-device');
 const catalogue=new Map(FUTURE_FACTORY_SYSTEMS.map(x=>[x.id,x]));
 function render(){
  const selection=selectPhasedAcquisition({phase:phase.value});
  const previous=equipment.value;
  equipment.replaceChildren();
  for(const id of selection.assets){
   const item=catalogue.get(id);
   const option=document.createElement('option');
   option.value=item.id;option.textContent=item.id+' · '+item.name;
   equipment.append(option);
  }
  if(selection.assets.includes(previous))equipment.value=previous;
  renderDetail();
 }
 function renderDetail(){
  const item=catalogue.get(equipment.value);
  if(!item)return;
  const rfq=makePurchaseSpecification(item.id);
  const readiness=assessInstallationReadiness(item.id);
  $('ft-future-selection').textContent=item.name+' · '+item.domain+
   ' · '+item.phase.toUpperCase()+' · '+item.purchaseState+' · '+item.physicalStatus;
  $('ft-future-quote-status').textContent='Supplier: unspecified · Price: unknown · '+
   'Founder authorization required before purchasing. '+readiness.status+' physical qualification.';
  addLines($('ft-future-requirements'),rfq.requirements);
  addLines($('ft-future-evidence'),readiness.missing);
 }
 phase.addEventListener('change',render);
 equipment.addEventListener('change',renderDetail);
 $('ft-future-rfq').addEventListener('click',()=>{
  const draft=makePurchaseSpecification(equipment.value);
  if(draft.status!=='DRAFT_FOR_REVIEW')return;
  const blob=new Blob([JSON.stringify(draft,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;
  a.download='vayushastr-'+draft.equipmentId+'-rfq-draft.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('ft-future-quote-status').textContent='Draft specification exported locally. '+
   'No RFQ transmitted, order issued, vendor chosen or expenditure authorized.';
 });
 $('ft-future-virtual').addEventListener('click',()=>{
  const result=simulateFutureFactoryDevices();
  $('ft-future-virtual-status').textContent=result.virtualAcceptance+
   ' · '+result.results.length+' synthetic industrial telemetry schemas checked. '+
   'LIVE SOURCE: NOT VERIFIED. OT COMMISSIONING: HOLD. No machine control or writes.';
 });
 render();
}
