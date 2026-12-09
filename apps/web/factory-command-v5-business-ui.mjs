import {summarizeV3EnterpriseBi} from './v3-evidence.mjs';
import {projectUtilityPhasePlan} from './factory-command-v5-utility-model.mjs';
import {
 VYNDI_BI_DOMAINS,FACTORY_BI_BINDINGS,
 makeFactoryBiProjection,readFactoryEnterpriseBi,factoryOperationalRibbon,
 projectFactorySalesEvidence,describeFactorySalesEvidence
} from './factory-command-v5-business-bi.mjs';

/** The view uses only already-projected aggregate/status fields, never raw PII. */
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(value!==undefined)n.textContent=String(value);
 return n;
};
const formatDate=s=>{
 if(!s)return 'Not checked';
 const stamp=Date.parse(s);
 return Number.isFinite(stamp)?new Intl.DateTimeFormat('en-IN',{
  timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'
 }).format(new Date(stamp))+' IST':'Time unavailable';
};
const sourceStatus=state=>({
 BUSINESS_OBSERVED:'Business source observed; factory unverified',
 CONTEXT_ONLY:'Enterprise source observed; department-specific scope unverified',
 STALE:'Stale business source; refresh required',
 HOLD:'Business source unavailable',
 NOT_COMMISSIONED:'No commissioned source'
})[state]||'Unverified';
const statusVariant=x=>x==='OBSERVED'||x==='BUSINESS_OBSERVED'?'observed':
 x==='CONTEXT_ONLY'?'context':x==='STALE'?'stale':'hold';
const counts=value=>Number.isSafeInteger(value)?value.toLocaleString('en-IN'):'Unknown';
function statCard(label,value,note){
 const card=el('div','command-bi-stat');
 card.append(el('small',null,label),el('strong',null,value),el('span',null,note));
 return card;
}
function statusChip(status){
 const badge=el('span','command-bi-chip',status.replaceAll('_',' '));
 badge.dataset.status=statusVariant(status);
 return badge;
}
function bars(host,distribution){
 const rows=Array.isArray(distribution)?distribution.filter(x=>Number.isSafeInteger(x.count)&&x.count>=0).slice(0,10):[];
 if(!rows.length){host.append(el('p','No dated status distribution recorded. Missing is not zero.','command-bi-empty'));return}
 const max=Math.max(1,...rows.map(x=>x.count));
 for(const r of rows){
  const row=el('div','command-bi-barrow');
  row.append(el('span',null,r.status));
  const track=el('div','command-bi-bartrack'),fill=el('i');
  fill.style.width=Math.round(r.count/max*100)+'%';
  track.append(fill);row.append(track,el('strong',null,counts(r.count)));
  host.append(row);
 }
}
export function setupFactoryBusinessBi({onSelectFactory=()=>{}}={}){
 const needed=['command-business-bi','command-bi-status','command-bi-dept-grid',
  'command-bi-domain-grid','command-bi-detail','command-bi-summary',
  'command-bi-refresh','command-bi-window','command-bi-jump'];
 if(needed.some(id=>!$(id)))return {selectFactory:()=>{},dispose:()=>{}};
 const status=$('command-bi-status'),summary=$('command-bi-summary'),depts=$('command-bi-dept-grid'),
  domains=$('command-bi-domain-grid'),detail=$('command-bi-detail'),
  refreshButton=$('command-bi-refresh'),windowControl=$('command-bi-window'),
  jump=$('command-bi-jump');
 let selectedBusinessDomain='qa',selectedFactory='assembly';
 let lastPacket=null,projection=makeFactoryBiProjection(null),busy=false,disposed=false,readError=null;
 let requestedPeriod=null;
 const readSalesEvidence=()=>projectFactorySalesEvidence(busy||disposed?null:lastPacket,requestedPeriod);
 function renderSalesEvidence(){
  const note=$('command-sales-evidence-status');
  if(note)note.textContent=busy?'Checking signed sales evidence…':describeFactorySalesEvidence(readSalesEvidence());
  const host=$('command-approved-plan');
  if(!host)return;
  const plan=busy||disposed?null:summarizeV3EnterpriseBi(lastPacket,requestedPeriod,VYNDI_BI_DOMAINS.map(d=>d.employeeId));
  host.replaceChildren(el('p',null,plan?.plan?'Approved demand revision '+plan.planRevision+' · source '+plan.observedAt+' · closed sales are not physical output. Unknown is not zero.':'HOLD · approved 36-month projection unavailable or stale.'));
  if(!plan?.plan)return;
  const table=el('table','command-bi-source-table'),head=el('thead'),header=el('tr'),body=el('tbody');
  for(const name of ['Month','Approved demand','Closed sales','Variance']){const th=el('th',null,name);th.scope='col';header.append(th);}
  head.append(header);table.append(head);
  for(const row of plan.plan){
   const tr=el('tr');
   for(const value of [row.month,row.planUnits,row.closedSalesUnits,row.closedSalesUnits===null?null:row.closedSalesUnits-row.planUnits])tr.append(el('td',null,value===null?'—':value));
   body.append(tr);
  }
  table.append(body);host.append(table);
 }
 const domainButtons=new Map(),factoryButtons=new Map();
 function selectDomain(id){
  if(!VYNDI_BI_DOMAINS.some(x=>x.employeeId===id))return;
  selectedBusinessDomain=id;
  for(const [key,button] of domainButtons)
   button.setAttribute('aria-pressed',String(key===id));
  renderDetails();
 }
 function renderDetails(){
  const record=projection.domains.find(x=>x.employeeId===selectedBusinessDomain);
  detail.replaceChildren();
  if(!record){detail.append(el('p','No domain source available.'));return}
  const header=el('div','command-bi-detail-header'),title=el('div');
  title.append(el('span','command-bi-eyebrow','AUTHORITATIVE SOURCE · '+record.employeeId.toUpperCase()),
   el('h4',null,record.name));
  header.append(title,statusChip(record.status));detail.append(header);
  detail.append(el('p','Canonical VYNDI OS source: '+record.primaryTable+
   '. A signed server-side read may contain legitimate business rows but does not verify a machine, an AI execution or a completed audit.'));
  const stats=el('div','command-bi-detail-stats');
  stats.append(statCard('Primary dated records',counts(record.periodCount),'Only this source table'),
   statCard('Current records',counts(record.currentCount),'Present-state rows, all dates'),
   statCard('Attention flags',counts(record.attentionCount),'Source stages; not audited defects'));
  detail.append(stats);
  const dist=el('div','command-bi-detail-dist');
  dist.append(el('h5',null,'Recorded status distribution · selected window'));
  bars(dist,record.distribution);detail.append(dist);
  const table=el('table','command-bi-source-table'),head=el('thead'),headers=el('tr');
  for(const name of ['VYNDI OS source table','Read status','Dated rows','Current rows','Training excluded','Unclassified origin'])
   headers.append(el('th',null,name));
  head.append(headers);table.append(head);
  const tbody=el('tbody');
  if(!record.sourceStates.length){
   const tr=el('tr'),td=el('td',null,'No signed source observation has been returned.');
   td.colSpan=6;tr.append(td);tbody.append(tr);
  }
  for(const row of record.sourceStates){
   const tr=el('tr');
   for(const value of [row.table,row.status,counts(row.periodCount),
    counts(row.currentCount),counts(row.trainingCount),counts(row.unknownOriginCount)])
    tr.append(el('td',null,value));
   tbody.append(tr);
  }
  table.append(tbody);
  const scroll=el('div','command-bi-table-scroll');scroll.append(table);detail.append(scroll);
  if(record.sample.length){
   const samples=el('div','command-bi-samples');
   samples.append(el('h5',null,'Bounded primary source examples · no names or identifiers'));
   for(const row of record.sample)
    samples.append(el('p',null,(row.date||'Undated')+' · '+row.status));
   detail.append(samples);
  }
  detail.append(el('p','Related ledger tables can overlap; their counts must not be added to a production, sales or people KPI. Not a qualified forecast.','command-bi-warning'));
 }
 function updateSidebar(){
  for(const record of projection.factoryDepartments){
   const side=document.querySelector('.command-department[data-department="'+record.id+'"]');
   if(!side)continue;
   const note=side.querySelector('.command-dept-info small');
   if(note){
    note.textContent=(record.status==='BUSINESS_OBSERVED'?'BI OBSERVED':record.status==='CONTEXT_ONLY'?'CONTEXT ONLY':
     record.status==='STALE'?'BI STALE':record.status==='NOT_COMMISSIONED'?'NOT CONNECTED':'BI HOLD')+
     ' · VIRTUAL FACTORY';
    note.dataset.status=statusVariant(record.status);
   }
   side.title=sourceStatus(record.status)+'; percentage remains a demo illustration';
  }
 }
 function renderBusinessBi(){
  renderSalesEvidence();
  document.dispatchEvent(new CustomEvent('vaos:utility-plan',{detail:projectUtilityPhasePlan(busy||disposed?null:lastPacket,requestedPeriod)}));
  const checked=projection.observedAt?formatDate(projection.observedAt):'Not observed';
  const holdReason=readError?' · '+readError:'';
  status.textContent='Enterprise BI: '+projection.status+' · '+projection.observedFamilies+
   '/16 primary sources observed · '+checked+holdReason+
   '. Factory and AI execution remain UNVERIFIED.';
  status.dataset.status=statusVariant(projection.status);
  const operational=$('command-operational-summary');
  if(operational){
   const metrics=factoryOperationalRibbon(projection);
   const plan=statCard('Design capacity',metrics.targetPerMonth+' / month','Saleable bicycles · design target, not achieved output');
   const released=statCard('Actual bicycles released','Unknown','No qualified physical release-based unit count');
   const coverage=statCard('Business source coverage',metrics.observedFamilies===null?'Unknown':metrics.observedFamilies+' / 16',metrics.sourceState+' · signed business sources only');
   const jobs=statCard('Production job cards',counts(metrics.jobCardRows),'Selected BI window · records, not bicycles');
   const horizon=statCard('Startup plan',metrics.horizonMonths+' months','Plan versus actual and financial evidence');
   const link=el('a',null,'Open sales plan vs actual');link.href='#command-sales-evidence';horizon.append(link);
   operational.replaceChildren(plan,released,coverage,jobs,horizon);
  }
  summary.replaceChildren();
  const direct=projection.factoryDepartments.filter(x=>x.status==='BUSINESS_OBSERVED').length;
  summary.append(
   statCard('VYNDI OS primary sources',projection.observedFamilies+' / 16','Independently queried by VYNDI OS'),
   statCard('Factory source mappings',direct+' / 8','Business data only; not physical live'),
   statCard('Physical telemetry','NOT CONNECTED','No PLC/IoT certification'),
   statCard('Bridge write authority','READ ONLY','Purchases and external messages require founder approval')
  );
  depts.replaceChildren();factoryButtons.clear();
  for(const record of projection.factoryDepartments){
   const b=el('button','command-bi-factory');b.type='button';
   b.setAttribute('aria-pressed',String(selectedFactory===record.id));
   b.dataset.biFactory=record.id;
   const title=el('div','command-bi-factory-head');
   title.append(el('strong',null,record.name),statusChip(record.status));
   b.append(title,
    el('p',null,record.primarySource||record.sources[0]?.table||'No commissioned direct source'),
    el('small',null,sourceStatus(record.status)),
    el('span','command-bi-source-note',record.note));
   b.addEventListener('click',()=>{
    selectedFactory=record.id;
    onSelectFactory(record.id);
    const domain=record.sources[0]?.employeeId;
    if(domain)selectDomain(domain);
    for(const [key,button] of factoryButtons)button.setAttribute('aria-pressed',String(key===record.id));
   });
   depts.append(b);factoryButtons.set(record.id,b);
  }
  domains.replaceChildren();domainButtons.clear();
  for(const record of projection.domains){
   const b=el('button','command-bi-domain');b.type='button';b.dataset.biDomain=record.employeeId;
   b.setAttribute('aria-pressed',String(record.employeeId===selectedBusinessDomain));
   b.append(el('strong',null,record.name),statusChip(record.status),
    el('span',null,record.primaryTable),
    el('small',null,record.status==='OBSERVED'?
     'Dated source records: '+counts(record.periodCount):'No qualified signed source read'));
   b.addEventListener('click',()=>selectDomain(record.employeeId));
   domains.append(b);domainButtons.set(record.employeeId,b);
  }
  updateSidebar();renderDetails();
 }
 function selectFactory(id){
  selectedFactory=id;
  const record=FACTORY_BI_BINDINGS.find(x=>x.id===id);
  if(!record)return;
  if(record.sources[0])selectedBusinessDomain=record.sources[0].employeeId;
  for(const [key,b] of factoryButtons)b.setAttribute('aria-pressed',String(key===id));
  for(const [key,b] of domainButtons)b.setAttribute('aria-pressed',String(key===selectedBusinessDomain));
  renderDetails();
 }
 async function refreshBusinessBi(){
  if(disposed||busy)return;
  busy=true;refreshButton.disabled=true;
  renderSalesEvidence();
  document.dispatchEvent(new CustomEvent('vaos:utility-plan',{detail:projectUtilityPhasePlan(null,null)}));
  status.textContent='Checking founder-authenticated VYNDI OS business sources · no writes…';
  const days=Number(windowControl.value);
  const bounded=[7,30,90].includes(days)?days:30;
  const now=new Date(),to=now.toISOString().slice(0,10);
  const from=new Date(now.getTime()-(bounded-1)*86400000).toISOString().slice(0,10);
  requestedPeriod={from,to};
  windowControl.disabled=true;
  try{
   lastPacket=await readFactoryEnterpriseBi(requestedPeriod);
   projection=makeFactoryBiProjection(lastPacket);
   readError=null;
  }catch{
   lastPacket=null;projection=makeFactoryBiProjection(null);
   readError='Signed bridge unavailable, access denied or query not qualified';
  }finally{
   if(!disposed){busy=false;refreshButton.disabled=false;windowControl.disabled=false;renderBusinessBi()}
  }
 }
 function onJump(){ $('command-business-bi').scrollIntoView({behavior:'auto',block:'start'}); }
 const onRefresh=()=>{void refreshBusinessBi()};
 const onWindow=()=>{void refreshBusinessBi()};
 const onVisibility=()=>{if(!document.hidden&&lastPacket&&projection.observedAt){
  projection=makeFactoryBiProjection(lastPacket);renderBusinessBi();
 }};
 jump.addEventListener('click',onJump);
 refreshButton.addEventListener('click',onRefresh);
 windowControl.addEventListener('change',onWindow);
 document.addEventListener('visibilitychange',onVisibility);
 // Stale means stale after 15 minutes even if the browser has not fetched again.
 // There is no recurring 16-department database fanout on a free-tier startup.
 const staleClock=setInterval(()=>{
  if(!disposed&&!document.hidden&&lastPacket){
   const next=makeFactoryBiProjection(lastPacket);
   if(next.status!==projection.status){projection=next;renderBusinessBi()}
  }
 },60_000);
 renderBusinessBi();void refreshBusinessBi();
 return {selectFactory,readSalesEvidence,refresh:refreshBusinessBi,dispose:()=>{
  disposed=true;clearInterval(staleClock);
  jump.removeEventListener('click',onJump);
  refreshButton.removeEventListener('click',onRefresh);
  windowControl.removeEventListener('change',onWindow);
  document.removeEventListener('visibilitychange',onVisibility);
 }};
}
