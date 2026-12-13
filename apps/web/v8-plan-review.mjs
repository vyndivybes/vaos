import {MONTHLY_TARGET_SALEABLE} from './factory-twin-capacity-balance.mjs';
import {mountReviewRecords,materialPlan} from './v8-review-records.mjs';
import {THREAD_KEY,verifyDefinition} from './engineering-thread.mjs';

export function describeDemand(e,capacity){
 if(!['OBSERVED','PLANNED'].includes(e?.status)||!e.outlook)return 'Current approved demand unavailable. Read signed sales evidence again.';
 const {month,units,scenario,next,complete,end}=e.outlook;
 const lines=[month+' · approved '+scenario+' plan '+units+' units · revision '+e.planRevision,
  'Factory target '+MONTHLY_TARGET_SALEABLE+' · target minus plan '+(MONTHLY_TARGET_SALEABLE-units)+' units'];
 if(units===0)lines.push('Zero planned demand. The factory target is a planning scenario, not a production order.');
 if(capacity!==null)lines.push('Simulated median minus plan '+(capacity-units)+' units');
 lines.push(!complete?'Future demand incomplete':next?'Next positive plan '+next.month+' · '+next.units+' units':'No later positive demand through '+end);
 lines.push(e.status==='OBSERVED'?'Latest closed sales '+e.month+' · '+e.closedSalesUnits+' units · variance '+e.varianceUnits+' against that month’s plan':'Closed sales unavailable');
 return lines.join(' · ');
}

export function reviewEconomics({price,cost,fixed,demand,capacity}){
 if(![price,cost,fixed,demand,capacity].every(x=>Number.isFinite(x)&&x>=0&&x<=1e12)||
    !price||![demand,capacity].every(Number.isSafeInteger))throw Error('Invalid assumptions');
 const units=Math.min(capacity,demand);
 const margin=Math.round(price*100)-Math.round(cost*100);
 const overhead=Math.round(fixed*100);
 if(![price,cost,fixed].every(x=>Math.abs(x*100-Math.round(x*100))<.00001)||
    !Number.isSafeInteger(units*margin)||!Number.isSafeInteger(units*margin-overhead))throw Error('Invalid monetary precision');
 return {units,contribution:margin/100,breakEven:margin>0?Math.ceil(overhead/margin):null,
   balance:(units*margin-overhead)/100,productionAuthorized:false};
}

const salesViews=new WeakMap();
export function showSalesReference(doc,evidence){
 salesViews.get(doc)?.(evidence);
}

export function mountPlanReview(doc,panel){
 const add=(tag,value,parent=panel)=>{
  const el=doc.createElement(tag);el.textContent=value;parent.appendChild(el);return el;
 };
 add('h3','Monthly decision review');
 add('p','Planning only · assumes one product and sales up to median output. No inventory carryover, financing or tax. Inputs stay on this page.');
 const fields={};
 const form=add('div','');
 let capacity=null,epoch=0;
 for(const [key,label] of Object.entries({price:'Selling price per bicycle (₹)',cost:'Variable cost per bicycle (₹)',fixed:'Monthly fixed cost (₹)',demand:'Monthly demand (bicycles)'})){
  const wrap=add('label',label,form);wrap.className='row';
  const input=add('input','',wrap);input.type='number';input.min='0';input.step=key==='demand'?'1':'0.01';
  input.id='v8-review-'+key;fields[key]=input;
  input.addEventListener('input',()=>{summary.textContent='Assumptions changed. Recalculate.';});
 }
 const calc=add('button','Calculate break-even');calc.type='button';
 const summary=add('p','Run capacity and enter all four assumptions.');summary.setAttribute('role','status');
 calc.addEventListener('click',()=>{
  if(capacity===null){summary.textContent='Run a valid capacity scenario first.';return;}
  try{
   const inputs=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()?Number(v.value):NaN]));
   const r=reviewEconomics({...inputs,capacity});
   const money=x=>x.toLocaleString('en-IN',{style:'currency',currency:'INR'});
   summary.textContent='Scenario · '+r.units+' sales · contribution per bicycle '+money(r.contribution)+' · '+
    (r.breakEven===null?'No positive unit contribution':'Break-even '+r.breakEven+' bicycles · '+(r.units>=r.breakEven?'covered':'short by '+(r.breakEven-r.units)))+
    ' · contribution after fixed cost '+money(r.balance);
  }catch{summary.textContent='Enter a positive price, nonnegative costs in rupees and paise, and whole demand.';}
 });
 const label=add('label','Planned gross starts for BOM quantities',add('div',''));label.className='row';
 const starts=add('input','',label);starts.type='number';starts.min='1';starts.max='100000';
 const quantities=add('ul','');
 starts.addEventListener('input',()=>{epoch++;quantities.textContent='';revision.textContent='Recheck revision for the new quantity.';});
 const check=add('button','Check DesignStudio revision');check.type='button';
 const revision=add('p','No revision checked. Capacity and costs are independent assumptions.');
 revision.setAttribute('role','status');
 check.addEventListener('click',async()=>{
  const request=++epoch;quantities.textContent='';
  revision.textContent='Checking session snapshot…';
  try{
   const store=doc.defaultView.sessionStorage,raw=store.getItem(THREAD_KEY);
   if(!raw||raw.length>2000000)throw Error();
   const packet=JSON.parse(raw),d=await verifyDefinition(packet);
   if(request!==epoch)return;
   if(raw!==store.getItem(THREAD_KEY))throw Error();
   revision.textContent='Development snapshot at check · '+d.configurationId+' / '+d.revision+' · ply '+d.plyRevision+
    ' · '+d.plies.length+' ply records · '+d.bom.length+' BOM rows · SHA-256 '+packet.sha256.slice(0,16)+
    '… · '+(d.cadSha256?'CAD digest declared':'CAD digest absent')+'. No geometry or release approval inferred.';
   try{
    const plan=materialPlan(d,Number(starts.value));
    add('li','Development quantities · assumes one complete BOM per gross start. No scrap allowance or inventory deduction.',quantities);
    for(const row of plan)add('li',row.id+' × '+row.qty,quantities);
   }catch{add('li','Quantities on hold · require confirmed scope, a CAD digest, BOM rows and whole gross starts.',quantities);}
  }catch{if(request===epoch)revision.textContent='HOLD · publish a valid DesignStudio snapshot in this tab.';}
 });
 for(const [name,hash] of [['Engineering thread','tool/engineering-thread'],['Sales evidence','factory/6/sales'],['Market pricing','tool/market-intelligence/pricing'],['BI','tool/visual-intelligence'],['Source graph','tool/neural-knowledge/graph']]){
  const a=add('a',name);a.href='#'+hash;a.className='row';
 }
 const gap=add('p','');
 const sales=add('p','Read signed sales evidence to compare approved demand with simulated capacity.');
 let reference=null;
 function renderSales(){
  sales.textContent=describeDemand(reference,capacity);
 }
 salesViews.set(doc,e=>{reference=['OBSERVED','PLANNED'].includes(e?.status)?e:null;renderSales();});
 mountReviewRecords(doc,panel,add);
 return r=>{
  capacity=r?.percentiles.p50??null;renderSales();
  summary.textContent=capacity===null?'Run a valid capacity scenario first.':'Capacity updated. Recalculate with your assumptions.';
  gap.textContent=r?'Interactive model · median '+Math.abs(capacity-r.target)+' bicycles '+(capacity<r.target?'below':capacity>r.target?'above':'from')+' target. Compare model inputs before using stored results.':'';
 };
}
