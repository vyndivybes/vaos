/** Founder executive dashboard: existing signed read-only APIs and pinned reference plan.
 * No duplicate authority, business write, or simulated actual. */
import { CONSTRAINED_300_EVIDENCE } from './factory-twin-constrained-evidence.mjs';
export const DESIGN_CAPACITY=300;
export const REFERENCE_PLAN_SHA='eecade11d419f41a73eb237dc07586866239e7a3';
export const REFERENCE_PLAN_URL='https://github.com/vyndivybes/vyndios/blob/'+REFERENCE_PLAN_SHA+'/src/lib/planning/operating-plan.ts';
const ramp=[3,3,4,4,5,5,6,6,8,8,10,10,12,12,14,14,16,16,18,18,20,20,22,22,24,24,26,26,28,28,30,30,32,32,34,34];
export function benchmarkPlan(){
 return Array.from({length:36},(_,i)=>({month:new Date(Date.UTC(2026,8+i,1)).toISOString().slice(0,7),relativeMonth:i+1,demand:i<13?0:ramp[i-13],capacity:DESIGN_CAPACITY}));
}
const num=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
export const capacityAttainment=x=>Number.isSafeInteger(x)&&x>=0?100*x/DESIGN_CAPACITY:null;
export function projectBusinessOverview(finance,enterprise,from,to){
 const f=finance?.schemaVersion==='VAOS_FINANCIAL_SCORECARD_V1'&&finance.readOnly===true&&finance.source==='VYNDI_OS_POSTED_FINANCIAL_STATEMENTS'&&finance.status==='POSTED_ACTUALS'&&finance.from===from&&finance.to===to?finance:null;
 const e=enterprise?.schemaVersion==='VYNDI_ENTERPRISE_BI_V1'&&enterprise.readOnly===true&&enterprise.scope==='all'&&enterprise.period?.from===from&&enterprise.period?.to===to&&Array.isArray(enterprise.departments)?enterprise:null;
 const comparison=e?.businessPlanComparison;
 return {revenue:num(f?.revenueInr),profit:num(f?.netProfitInr),grossMargin:num(f?.grossMarginPct),cash:num(f?.closingCashInr),workingCapital:num(f?.workingCapitalInr),unitCost:num(f?.unitManufacturingCostInr),cogs:num(f?.costOfGoodsSoldInr),grossProfit:num(f?.grossProfitInr),financialObservedAt:f?.observedAt??null,sourceObservedAt:e?.observedAt??null,observed:e?e.departments.filter(x=>x.status==='OBSERVED').length:null,departments:e?.departments??[],closedDemand:comparison?.status==='CLOSED_PERIOD_COMPARISON'?comparison:null,actualSaleable:null};
}
const rupees=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
const fmt=(v,kind)=>v===null||v===undefined?'—':kind==='money'?rupees.format(v):kind==='pct'?v.toFixed(1)+'%':String(v);
const el=(tag,label,cls)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=String(label);if(cls)n.className=cls;return n;};
const link=(label,href)=>{const a=el('a',label);a.href=href;return a;};
const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
const quality=[
 ['ISO 9001:2026','Supplier controls','Approved suppliers; incoming acceptance; supplier defect and delivery history','procurement'],
 ['ISO 9001:2026','Production controls','Released BOM/routing; batch and serial traceability; cure and torque records','production'],
 ['ISO 9001:2026','Release & nonconformity','Inspection, test evidence, quarantine, disposition and authorized release','qa'],
 ['ISO 9001:2026','TQM & CAPA','FPY, scrap, rework, Pareto, SPC and effectiveness review','qa'],
 ['ISO 4210 series','Bicycle safety','Applicable frame/fork, brake, steering, wheel and drivetrain test records','release'],
 ['ISO 2859-1:2026','Acceptance sampling','Approved lot definition, AQL, sampling level and acceptance/rejection evidence','qa'],
 ['ISO 9001:2026','Measurement assurance','Gauge identification, calibration and measurement traceability','maintenance'],
 ['ISO 45001:2018 / ISO 14001:2026','EHS readiness','Hazards, ventilation, chemical storage, waste and environmental records','risk']
];
const departments=[['commercial','Commercial'],['finance','Finance'],['procurement','Procurement'],['inventory','Inventory'],['production','Production'],['qa','Quality'],['release','Release'],['maintenance','Maintenance'],['project','Projects'],['vibpe','Engineering'],['people','People'],['risk','Risk'],['orchestrator','Governance'],['knowledge','Knowledge'],['engineering-configuration','Configuration'],['security','Security']];
export function mountEnterpriseDashboard(root){
 const shell=document.getElementById('control-shell');if(!root||!shell)return;
 const header=el('div',undefined,'ved-head');const heading=el('div');heading.append(el('small','VĀYÚ SHASTR / VYNDI'),el('h2','Enterprise intelligence'),el('p','36-month plan · 300 saleable bicycles/month · ISO/TQM readiness'));header.append(heading,link('Full BI studio ↗','/workforce-analytics.html'));
 const filter=el('form',undefined,'ved-filter');
 const to=el('input'),from=el('input');from.type=to.type='date';const today=date.format(new Date());from.value=today.slice(0,7)+'-01';to.value=today;from.max=to.max=today;
 for(const [label,input] of [['From',from],['To',to]]){const l=el('label',label);l.append(input);filter.append(l);}
 const refresh=el('button','Refresh business sources');refresh.type='submit';filter.append(refresh);
 const state=el('p','Awaiting authenticated source reads.','ved-status');state.setAttribute('role','status');
 const tabs=el('div',undefined,'ved-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Business dashboard views');
 const panel=el('div',undefined,'ved-panel');let active=0,sequence=0;
 let data=projectBusinessOverview(null,null,from.value,to.value);
 const buttons=['Executive','36-month plan','Factory 300','ISO / TQM'].map((name,index)=>{const b=el('button',name);b.type='button';b.addEventListener('click',()=>{active=index;render();});tabs.append(b);return b;});
 root.append(header,filter,state,tabs,panel);
 function tile(host,label,value,note){const t=el('div',undefined,'ved-tile');t.append(el('small',label),el('strong',value),el('small',note));host.append(t);}
 function table(host,cols,rows){const wrap=el('div',undefined,'ved-scroll'),t=el('table'),h=el('thead'),hr=el('tr');for(const c of cols)hr.append(el('th',c));h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');for(const c of row)tr.append(el('td',c));b.append(tr);}t.append(b);wrap.append(t);host.append(wrap);}
 function render(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));panel.replaceChildren();
  const grid=el('div',undefined,'ved-grid');
  if(active===0){
   for(const [name,value,kind] of [['Revenue',data.revenue,'money'],['Net profit',data.profit,'money'],['Closing cash',data.cash,'money'],['Gross margin',data.grossMargin,'pct'],['Unit manufacturing cost',data.unitCost,'money'],['Working capital',data.workingCapital,'money']])tile(grid,name,fmt(value,kind),value===null?'Unavailable / not reconciled':'Posted financial source');
   panel.append(grid);
   const financial=[['Revenue',data.revenue],['COGS',data.cogs],['Gross profit',data.grossProfit],['Net profit',data.profit]].filter(([,v])=>v!==null);
   panel.append(el('h3','Financial performance · selected period'));
   if(financial.length){const max=Math.max(1,...financial.map(([,v])=>Math.abs(v)));for(const [label,value] of financial){const row=el('div',undefined,'ved-bar-row');const track=el('div',undefined,'ved-track'),bar=el('div');bar.style.width=(100*Math.abs(value)/max)+'%';if(value<0)bar.className='ved-negative';track.append(bar);row.append(el('span',label),track,el('strong',fmt(value,'money')));panel.append(row);}}
   else panel.append(el('p','No qualified posted amounts. Missing values are not zero.'));
   panel.append(el('h3','Departmental intelligence'));
   table(panel,['Department','Evidence','Current attention flags'],departments.map(([id,name])=>{const d=data.departments.find(x=>x.employeeId===id);return [name,d?.status==='OBSERVED'?'Observed':'Unavailable',d?.status==='OBSERVED'&&Number.isSafeInteger(d.currentAttentionCount)?String(d.currentAttentionCount):'—'];}));
   panel.append(link('Investigate departmental records and decisions ↗','/workforce-analytics.html'));
  }else if(active===1){
   panel.append(el('p','Reference only: repository default plan, September 2026–August 2029. The current approved database revision and overrides are not exposed by the existing bridge. Do not treat this reference as current approved demand.'),link('Pinned planning reference ↗',REFERENCE_PLAN_URL));
   const rows=benchmarkPlan();
   tile(grid,'Planning horizon','36 months','Reference default');
   tile(grid,'Commercial launch','M14 · Oct 2027','Default reference, not achieved');
   tile(grid,'Cash floor','₹3 lakh','Default planning reserve');
   panel.append(grid,el('h3','Reference demand vs design ceiling'));
   const bars=el('div',undefined,'ved-plan-bars');bars.setAttribute('aria-label','36-month reference demand, with 300-unit scale');for(const r of rows){const col=el('div',undefined,'ved-month');const track=el('div',undefined,'ved-month-track');const bar=el('div');bar.style.height=(100*r.demand/DESIGN_CAPACITY)+'%';track.append(bar);col.title=r.month+': '+r.demand+' planned units / 300 design capacity';col.append(track,el('small','M'+r.relativeMonth));bars.append(col);}panel.append(bars);
   table(panel,['Gate','Reference month'],[['Foundation','M1 · Sep 2026'],['Engineering baseline','M3 · Nov 2026'],['Prototype validation','M6 · Feb 2027'],['Tooling/pilot','M10 · Jun 2027'],['Commercial launch','M14 · Oct 2027'],['Altitude launch','M16 · Dec 2027']]);
   panel.append(el('h3','Governed closed-period plan versus actual demand'));
   if(data.closedDemand){const d=data.closedDemand;table(panel,['Approved planned units','Closed actual units','Variance'],[[fmt(num(d.planUnits)),fmt(num(d.actualUnits)),fmt(num(d.varianceUnits))]]);}
   else panel.append(el('p','No comparable approved vintage and closed actuals returned for this period.'));
  }else if(active===2){
   tile(grid,'Design target','300 / month','Saleable bicycles; not actual output');
   tile(grid,'Required per working day',(300/22).toFixed(2),'22-day design assumption');
   tile(grid,'Actual saleable output','—','Qualified release-based actual unavailable');
   tile(grid,'Capacity attainment','—','Requires qualified monthly saleable output');
   panel.append(grid,el('h3','Existing constrained Monte Carlo evidence'),el('p','Scenario only · 200 runs per scenario · not physical factory acceptance'));
   table(panel,['Scenario','P10','P50','P90','Runs ≥300'],CONSTRAINED_300_EVIDENCE.results.map(r=>[r.id.replace('_300_CONSTRAINED',''),r.p10,r.p50,r.p90,r.hits+'/'+r.runs]));
   panel.append(link('Inspect factory simulation and process controls ↗','/factory-command-v5.html'));
  }else{
   panel.append(el('p','Proposed quality-control register aligned to management-system and bicycle safety topics; exact clause conformity and edition applicability require review. Observation of departmental records is not ISO compliance, certification, or a validated sampling plan.'));
   table(panel,['Reference','Control','Evidence required','Record availability'],quality.map(([standard,control,evidence,id])=>[standard,control,evidence,data.departments.some(d=>d.employeeId===id&&d.status==='OBSERVED')?'Department observed; control not qualified':'Not verified']));
   panel.append(link('Inspect source evidence ↗','/visual-intelligence.html?viz=evidence'));
  }
 }
 async function load(){
  if(shell.hidden||!document.body.hasAttribute('data-jarvis-home'))return;
  const f=from.value,t=to.value;
  if(!f||!t||f>t||t>today||Date.parse(t)-Date.parse(f)>366*86400000){state.textContent='Choose a valid reporting window up to 367 days.';return;}
  const ticket=++sequence;refresh.disabled=true;data=projectBusinessOverview(null,null,f,t);render();state.textContent='Reading existing signed business sources…';
  const get=async path=>{const r=await fetch(path,{credentials:'same-origin',cache:'no-store'});if(!r.ok)return null;return (await r.json())?.data??null;};
  const q=new URLSearchParams({from:f,to:t});
  const result=await Promise.allSettled([get('/api/finance-scorecard?'+q),get('/api/enterprise-bi?'+q+'&limit=5')]);
  if(ticket!==sequence)return;
  const [finance,enterprise]=result.map(r=>r.status==='fulfilled'?r.value:null);
  data=projectBusinessOverview(finance,enterprise,f,t);
  state.textContent='Finance: '+(data.financialObservedAt?'posted · '+data.financialObservedAt:'unavailable')+' | Departmental sources: '+(data.observed===null?'unavailable':data.observed+'/16 observed · '+data.sourceObservedAt)+'. No unknowns inferred as zero.';
  render();refresh.disabled=false;
 }
 filter.addEventListener('submit',event=>{event.preventDefault();void load();});
 let started=false;const sync=()=>{if(!started&&!shell.hidden&&document.body.hasAttribute('data-jarvis-home')){started=true;void load();}};
 new MutationObserver(sync).observe(shell,{attributes:true,attributeFilter:['hidden']});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-jarvis-home']});render();sync();
}
if(typeof document!=='undefined')mountEnterpriseDashboard(document.getElementById('vyndi-enterprise-dashboard'));
