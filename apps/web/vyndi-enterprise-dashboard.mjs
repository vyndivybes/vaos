/** Founder executive dashboard: existing signed read-only APIs and pinned reference plan.
 * No duplicate authority, business write, or simulated actual. */
import { CONSTRAINED_300_EVIDENCE } from './factory-twin-constrained-evidence.mjs';
import { startSceneParallax } from './scene-parallax.mjs';
export const DESIGN_CAPACITY=300;
export const REFERENCE_PLAN_SHA='eecade11d419f41a73eb237dc07586866239e7a3';
export const REFERENCE_PLAN_URL='https://github.com/vyndivybes/vyndios/blob/'+REFERENCE_PLAN_SHA+'/src/lib/planning/operating-plan.ts';
const ramp=[3,3,4,4,5,5,6,6,8,8,10,10,12,12,14,14,16,16,18,18,20,20,22,22,24,24,26,26,28,28,30,30,32,32,34,34];
export function benchmarkPlan(){
 return Array.from({length:36},(_,i)=>({month:new Date(Date.UTC(2026,8+i,1)).toISOString().slice(0,7),relativeMonth:i+1,demand:i<13?0:ramp[i-13],capacity:DESIGN_CAPACITY}));
}
const num=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
export function planActualVariance(actual,plan){return num(actual)===null||num(plan)===null?null:actual-plan;}
export function normalizeApprovedProjection(p){
 if(p?.schemaVersion!=='VYNDI_APPROVED_OPERATING_PROJECTION_V1'||p.readOnly!==true||p.status!=='MODELED_APPROVED_PLAN'||!Number.isSafeInteger(p.revision)||p.revision<1||typeof p.planId!=='string'||!Number.isFinite(Date.parse(p.approvedAt))||p.horizonMonths!==36||!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.horizonStart??'')||!['base','delayed','stress'].includes(p.approvedScenario)||!Array.isArray(p.scenarios)||p.scenarios.length!==3)return null;
 const [year,month]=p.horizonStart.split('-').map(Number);
 const expected=Array.from({length:36},(_,i)=>new Date(Date.UTC(year,month-1+i,1)).toISOString().slice(0,7));
 if(new Set(p.scenarios.map(s=>s.scenario)).size!==3||p.scenarios.some(s=>!['base','delayed','stress'].includes(s.scenario)||!Array.isArray(s.months)||s.months.length!==36||s.months.some((r,i)=>r?.month!==expected[i]||r.planMonth!==i+1)))return null;
 let closed=[];
 if(p.closedDemandStatus==='OBSERVED'&&Array.isArray(p.closedDemand)&&p.closedDemand.length<=36&&new Set(p.closedDemand.map(r=>r?.month)).size===p.closedDemand.length&&p.closedDemand.every(r=>expected.includes(r?.month)&&num(r?.units)!==null&&r.units>=0&&typeof r.closeId==='string'&&Number.isSafeInteger(r.revision)&&r.revision>0))closed=p.closedDemand;
 const management=p.managementActualsStatus==='OBSERVED'&&Array.isArray(p.managementActuals)&&p.managementActuals.length<=36?p.managementActuals.filter(r=>Number.isSafeInteger(r?.planMonth)&&r.planMonth>=1&&r.planMonth<=36&&Number.isSafeInteger(r.revision)&&r.revision>0&&typeof r.verified==='boolean'):[];
 return {...p,closedDemand:closed,managementActuals:management};
}
// Source-aware analytics. Historical management observations are not period-close actuals.
export function projectionSeries(p,metric,alternate){
 const plan=p.scenarios.find(s=>s.scenario===p.approvedScenario);
 const alt=p.scenarios.find(s=>s.scenario===alternate);
 if(!plan||!alt)return [];
 const keys=new Set(['units','revenueInr','cogsInr','opexInr','closingCashInr']);
 return plan.months.map((r,i)=>{
  const observed=p.managementActuals?.find(m=>m.planMonth===r.planMonth&&m.verified===true);
  return {month:r.month,plan:num(r[metric]),forecast:num(alt.months[i]?.[metric]),actual:metric==='units'?num(p.closedDemand?.find(m=>m.month===r.month)?.units):null,management:keys.has(metric)?num(observed?.[metric]):null};
 });
}
export function estimateFactoryCapacity({stations,days,minutesPerDay,cycleMinutes,utilization,yieldRate}={}){
 if(!Number.isSafeInteger(stations)||stations<1||!Number.isSafeInteger(days)||days<1||![minutesPerDay,cycleMinutes,utilization,yieldRate].every(v=>num(v)!==null)||minutesPerDay<=0||cycleMinutes<=0||utilization<0||utilization>1||yieldRate<0||yieldRate>1)return null;
 return Math.floor(stations*days*minutesPerDay*utilization*yieldRate/cycleMinutes);
}
export function calculateBusinessKpis({revenueInr,cogsInr,closingCashInr,monthlyBurnInr}={}){
 return {grossMarginPct:num(revenueInr)!==null&&revenueInr>0&&num(cogsInr)!==null?(revenueInr-cogsInr)/revenueInr*100:null,runwayMonths:num(closingCashInr)!==null&&closingCashInr>=0&&num(monthlyBurnInr)!==null&&monthlyBurnInr>0?closingCashInr/monthlyBurnInr:null};
}
export function calculateApprovedKpis(p={}){
 const valid=(...xs)=>xs.every(x=>num(x)!==null);
 const ratio=(a,b,scale=1)=>valid(a,b)&&a>=0&&b>0?a/b*scale:null;
 const diff=(a,b)=>valid(a,b)?a-b:null;
 const fractions=[p.availability,p.performance,p.quality];
 const flows=Array.isArray(p.cashFlows)&&p.cashFlows.length>0&&p.cashFlows.every(x=>valid(x));
 const paired=Array.isArray(p.actuals)&&Array.isArray(p.forecasts)&&p.actuals.length>0&&p.actuals.length===p.forecasts.length&&p.actuals.every(x=>valid(x)&&x>=0)&&p.forecasts.every(x=>valid(x)&&x>=0);
 return {oeePct:fractions.every(x=>valid(x)&&x>=0&&x<=1)?100*fractions.reduce((a,b)=>a*b,1):null,
 capacityPct:ratio(p.saleable,300,100),taktMinutes:ratio(p.availableMinutes,p.demand),
 fpyPct:valid(p.firstPass,p.inspected)&&p.firstPass<=p.inspected?ratio(p.firstPass,p.inspected,100):null,
 mtbfHours:ratio(p.operatingHours,p.failures),mttrHours:ratio(p.repairHours,p.repairs),
 grossProfit:diff(p.revenue,p.cogs),ebitda:diff(p.revenue,p.operatingCostsExcludingDA),
 breakEvenUnits:ratio(p.fixedCosts,p.unitContribution),workingCapital:diff(p.currentAssets,p.currentLiabilities),
 runwayMonths:ratio(p.cash,p.burn),npv:flows&&valid(p.initialInvestment,p.discountRate)&&p.initialInvestment>=0&&p.discountRate>-1?p.cashFlows.reduce((sum,x,i)=>sum+x/(1+p.discountRate)**(i+1),-p.initialInvestment):null,
 cpi:ratio(p.earnedValue,p.actualCost),spi:ratio(p.earnedValue,p.plannedValue),
 wapePct:paired?ratio(p.actuals.reduce((s,x,i)=>s+Math.abs(x-p.forecasts[i]),0),p.actuals.reduce((s,x)=>s+x,0),100):null};
}
export const capacityAttainment=x=>Number.isSafeInteger(x)&&x>=0?100*x/DESIGN_CAPACITY:null;
export function projectBusinessOverview(finance,enterprise,from,to){
 const f=finance?.schemaVersion==='VAOS_FINANCIAL_SCORECARD_V1'&&finance.readOnly===true&&finance.source==='VYNDI_OS_POSTED_FINANCIAL_STATEMENTS'&&['POSTED_ACTUALS','NO_POSTED_ACTIVITY'].includes(finance.status)&&finance.from===from&&finance.to===to?finance:null;
 const e=enterprise?.schemaVersion==='VYNDI_ENTERPRISE_BI_V1'&&enterprise.readOnly===true&&enterprise.scope==='all'&&enterprise.period?.from===from&&enterprise.period?.to===to&&Array.isArray(enterprise.departments)?enterprise:null;
 const comparison=e?.businessPlanComparison;
 return {revenue:num(f?.revenueInr),profit:num(f?.netProfitInr),grossMargin:num(f?.grossMarginPct),cash:num(f?.closingCashInr),workingCapital:num(f?.workingCapitalInr),unitCost:num(f?.unitManufacturingCostInr),financialPeriod:f?{from:f.from,to:f.to}:null,cogs:num(f?.costOfGoodsSoldInr),grossProfit:num(f?.grossProfitInr),financialObservedAt:f?.observedAt??null,sourceObservedAt:e?.observedAt??null,observed:e?e.departments.filter(x=>x.status==='OBSERVED').length:null,departments:e?.departments??[],closedDemand:comparison?.status==='CLOSED_PERIOD_COMPARISON'?comparison:null,actualSaleable:null,projection:normalizeApprovedProjection(e?.approvedOperatingProjection),financialSourceStatus:f?.status??'UNAVAILABLE'};
}
const rupees=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0});
const fmt=(v,kind)=>v===null||v===undefined?'—':kind==='money'?rupees.format(v):kind==='pct'?v.toFixed(1)+'%':String(v);
const el=(tag,label,cls)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=String(label);if(cls)n.className=cls;return n;};
const link=(label,href)=>{const a=el('a',label);a.href=href;return a;};
export function dashboardReportingWindow(now=new Date()){const to=now.toISOString().slice(0,10);return {from:to.slice(0,7)+'-01',to};}
const quality=[
 ['ISA-95 / IEC 62264','Enterprise and MES integration','ERP orders, released routing, equipment state and production traceability; no OT actuation','production'],
 ['ISO 22400','Manufacturing performance','Common time/unit grain for availability, performance, quality, throughput and OEE','production'],
 ['ISO 9001:2026','Supplier controls','Approved suppliers; incoming acceptance; supplier defect and delivery history','procurement'],
 ['ISO 9001:2026','Production controls','Released BOM/routing; batch and serial traceability; cure and torque records','production'],
 ['ISO 9001:2026','Release & nonconformity','Inspection, test evidence, quarantine, disposition and authorized release','qa'],
 ['ISO 9001:2026','TQM & CAPA','FPY, scrap, rework, Pareto, SPC and effectiveness review','qa'],
 ['ISO 4210 series','Bicycle safety','Applicable frame/fork, brake, steering, wheel and drivetrain test records','release'],
 ['ISO 2859-1:2026','Acceptance sampling','Approved lot definition, AQL, sampling level and acceptance/rejection evidence','qa'],
 ['ISO 9001:2026','Measurement assurance','Gauge identification, calibration and measurement traceability','maintenance'],
 ['ISO 45001:2018 / ISO 14001:2026','EHS readiness','Hazards, ventilation, chemical storage, waste and environmental records','risk']
];
const KPI_REQUIREMENTS=[
 ['Production','Saleable output & attainment','Released saleable units / 300 × 100 (whole operating month)','MES + serialized quality releases','production'],
 ['Production','OEE','Availability × performance × quality; same work centre and period','Planned production time, run time, ideal cycle, good and total output','production'],
 ['Production','Cycle time / WIP / schedule attainment','Actual operation duration; WIP state; completed scheduled quantity / planned quantity','Released routing, MES events, approved schedule','production'],
 ['Quality','FPY / scrap / rework','First-pass accepted / inspected; scrap and rework quantities / relevant input','Inspection results, lot/serial disposition','qa'],
 ['Quality','SPC / Cp / Cpk','Process stability, valid subgroup, USL/LSL, measured distribution','Calibrated measurement records, approved control plan','qa'],
 ['Quality','CAPA effectiveness / COPQ','Verified corrective-action closure; attributable scrap/rework/failure cost','NCR/CAPA, QA retest, finance ledger','qa'],
 ['Supplier','OTIF / reject PPM','On-time and in-full delivered orders / completed orders; rejects / received × 1,000,000','PO due date, receipt and acceptance evidence','procurement'],
 ['Inventory','Stock turnover / days / expiry','Period COGS / average inventory; traceable stock aging and shelf-life','Stock ledger, lot records, approved COGS','inventory'],
 ['Asset','MTBF / MTTR','Operating hours / failures; elapsed repair hours / repairs','Asset hours, corrective work orders and timestamps','maintenance'],
 ['Engineering','EVM / SPI / CPI','EV / PV; EV / AC at approved WBS baseline; BAC and EAC independently defined','Approved schedule, progress evidence, actual cost','project'],
 ['Commercial','Forecast WAPE / bias','Absolute error sum / actual demand sum; signed bias / actual demand sum','Immutable pre-period vintages and governed closes','commercial'],
 ['Finance','P&L / balance sheet / cash flow','Posted double-entry movements; accrual/cash distinction; reconcile assets, liabilities and equity','Posted ledger, CA review, approved accounting policies','finance'],
 ['Finance','Gross margin / unit cost / working capital','Gross profit / revenue; actual job cost / completed units; current assets minus current liabilities','Reconciled statements and job costs','finance'],
 ['EHS','Incidents / energy / waste','Validated incident counts and consistent production-normalized energy/waste','Incident records, calibrated meters, waste manifests','risk']
];
const departments=[['commercial','Commercial'],['finance','Finance'],['procurement','Procurement'],['inventory','Inventory'],['production','Production'],['qa','Quality'],['release','Release'],['maintenance','Maintenance'],['project','Projects'],['vibpe','Engineering'],['people','People'],['risk','Risk'],['orchestrator','Governance'],['knowledge','Knowledge'],['engineering-configuration','Configuration'],['security','Security']];
export function mountEnterpriseDashboard(root){
 const shell=document.getElementById('control-shell');if(!root||!shell)return;
 const header=el('div',undefined,'ved-head');
 const heading=el('div');
 heading.append(el('small','VYNDI OS'),el('h2','Business dashboard'),el('p','Review financial results, compare 36-month scenarios and track progress toward the factory target.'));
 const capacity=el('div',undefined,'ved-head-capacity');
 capacity.append(el('small','Factory design target'),el('strong',DESIGN_CAPACITY),el('span','saleable bicycles per month'));
 heading.append(link('Explore business reports ↗','/workforce-analytics.html'));
 header.append(heading,capacity);
 const filter=el('form',undefined,'ved-filter');
 const to=el('input'),from=el('input');from.type=to.type='date';const reportingWindow=dashboardReportingWindow();from.value=reportingWindow.from;to.value=reportingWindow.to;from.max=to.max=reportingWindow.to;
 for(const [label,input] of [['From (UTC)',from],['To (UTC)',to]]){const l=el('label',label);l.append(input);filter.append(l);}
 const refresh=el('button','Refresh data');refresh.type='submit';filter.append(refresh);
 const state=el('p','Loading VYNDI OS data…','ved-status');state.setAttribute('role','status');
 const tabs=el('div',undefined,'ved-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Business dashboard views');
 const panel=el('div',undefined,'ved-panel');let active=0,sequence=0,projectionMetric='units',alternateScenario='base',selectedProjectionMonth=0;
 let data=projectBusinessOverview(null,null,from.value,to.value);
 const buttons=['Overview','Business plan','Factory','Quality'].map((name,index)=>{const b=el('button',name);b.type='button';b.addEventListener('click',()=>{active=index;render();});tabs.append(b);return b;});
 const glass=el('div',undefined,'ved-glass');
 glass.setAttribute('aria-hidden','true');
 header.prepend(glass);
 root.append(header,filter,state,tabs,panel);
 startSceneParallax(header);
 function tile(host,label,value,note){const t=el('div',undefined,'ved-tile');t.append(el('small',label),el('strong',value),el('small',note));host.append(t);}
 function table(host,cols,rows){const wrap=el('div',undefined,'ved-scroll'),t=el('table'),h=el('thead'),hr=el('tr');for(const c of cols)hr.append(el('th',c));h.append(hr);t.append(h);const b=el('tbody');for(const row of rows){const tr=el('tr');for(const c of row)tr.append(el('td',c));b.append(tr);}t.append(b);wrap.append(t);host.append(wrap);}
 const metrics=[['units','Demand units','number'],['revenueInr','Revenue','money'],['cogsInr','Cost of goods sold','money'],['grossProfitInr','Gross profit','money'],['opexInr','Operating expense','money'],['ebitdaInr','EBITDA','money'],['netProfitInr','Net profit','money'],['closingCashInr','Closing cash','money'],['capexInr','CAPEX','money'],['fundingInr','Funding','money'],['operatingCashFlowInr','Operating cash flow','money'],['receivablesInr','Receivables','money'],['payablesInr','Payables','money'],['inventoryInr','Inventory','money']];
 function projectionChart(host,projection,{compact=false}={}){
  const controls=el('div',undefined,'ved-filter');
  const metric=el('select');metric.setAttribute('aria-label','Select projection metric');
  for(const [key,label] of metrics){const opt=el('option',label);opt.value=key;metric.append(opt);}metric.value=projectionMetric;
  const scenario=el('select');scenario.setAttribute('aria-label','Compare planning scenarios');
  for(const id of ['base','delayed','stress'].filter(id=>id!==projection.approvedScenario)){const opt=el('option',id+' scenario');opt.value=id;scenario.append(opt);}
  if(alternateScenario===projection.approvedScenario)alternateScenario=scenario.options[0].value;
  scenario.value=alternateScenario;
  const mlabel=el('label','Metric');mlabel.append(metric);const slabel=el('label','Alternative');slabel.append(scenario);controls.append(mlabel,slabel);host.append(controls);
  metric.addEventListener('change',()=>{projectionMetric=metric.value;render();});scenario.addEventListener('change',()=>{alternateScenario=scenario.value;render();});
  const [,label,kind]=metrics.find(x=>x[0]===projectionMetric)??metrics[0];
  const rows=projectionSeries(projection,projectionMetric,alternateScenario);
  const values=rows.flatMap(r=>[r.plan,r.forecast,r.actual,r.management]).filter(x=>x!==null);const min=Math.min(0,...values),max=Math.max(1,...values),span=max-min;
  const svg=(tag,attrs={})=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
  const chart=svg('svg',{viewBox:'0 0 760 245',role:'img','aria-label':label+' approved plan and alternative scenario. Use the month selector for exact values.',class:'ved-projection-chart'});
  const x=i=>75+i*670/35,y=v=>205-(v-min)*175/span;
  for(let k=0;k<=4;k++){const val=min+span*k/4;chart.append(svg('line',{x1:75,y1:y(val),x2:745,y2:y(val),stroke:'currentColor',opacity:.15}));const tick=svg('text',{x:69,y:y(val)+4,'text-anchor':'end',fill:'currentColor','font-size':10});tick.textContent=kind==='money'?(val/100000).toFixed(1)+'L':val.toFixed(0);chart.append(tick);}
  const makePath=(key,color,dash)=>{let d='',started=false;rows.forEach((r,i)=>{const v=r[key];if(v===null){started=false;return;}d+=(started?' L':' M')+x(i)+' '+y(v);started=true;});chart.append(svg('path',{d,fill:'none',stroke:color,'stroke-width':2.5,'stroke-dasharray':dash??''}));};
  makePath('plan','#62c8b9');makePath('forecast','#dfb076','6 4');
  rows.forEach((r,i)=>{if(r.actual!==null){const dot=svg('circle',{cx:x(i),cy:y(r.actual),r:4,fill:'#92b5ef'});const title=svg('title');title.textContent=r.month+' closed demand '+r.actual;dot.append(title);chart.append(dot);}if(r.management!==null){const diamond=svg('path',{d:'M'+x(i)+' '+(y(r.management)-5)+' l5 5 -5 5 -5 -5 Z',fill:'#d6a8fc',stroke:'#142333','stroke-width':1});const title=svg('title');title.textContent=r.month+' historical management record '+fmt(r.management,kind);diamond.append(title);chart.append(diamond);}if(i%6===0||i===35){const text=svg('text',{x:x(i),y:228,'text-anchor':'middle',fill:'currentColor','font-size':10});text.textContent=r.month;chart.append(text);}});
  const legend=el('ul',undefined,'ved-legend');
  for(const [style,caption] of [
   ['plan','Approved plan · '+projection.approvedScenario],
   ['scenario','Alternative scenario · '+alternateScenario],
   ['sales','Closed sales'],
   ['record','Historical management records']
  ]){
   const item=el('li',caption);
   item.dataset.series=style;
   legend.append(item);
  }
  host.append(el('h3',label+' · 36-month plan and forecast'),legend,chart);
  const monthLabel=el('label','Inspect month ');
  const month=el('select');
  rows.forEach((row,i)=>{const option=el('option',row.month);option.value=String(i);month.append(option);});
  month.value=String(selectedProjectionMonth);
  monthLabel.append(month);
  controls.append(monthLabel);

  const guide=svg('line',{y1:30,y2:205,stroke:'currentColor',opacity:.55,'stroke-dasharray':'3 4'});
  chart.append(guide);
  const selected=el('p');
  selected.setAttribute('role','status');
  function showMonth(i){
   selectedProjectionMonth=i;
   const row=rows[i];
   guide.setAttribute('x1',String(x(i)));
   guide.setAttribute('x2',String(x(i)));
   selected.textContent=[
    row.month,
    'Approved plan '+fmt(row.plan,kind),
    'Alternative scenario '+fmt(row.forecast,kind),
    'Closed sales '+(projectionMetric==='units'?fmt(row.actual,kind):'not applicable'),
    'Management record '+fmt(row.management,kind)
   ].join(' · ');
  }
  month.addEventListener('change',()=>showMonth(Number(month.value)));
  chart.addEventListener('click',event=>{
   const matrix=chart.getScreenCTM();
   if(!matrix)return;
   const point=chart.createSVGPoint();
   point.x=event.clientX;
   point.y=event.clientY;
   const index=Math.round((point.matrixTransform(matrix.inverse()).x-75)*35/670);
   if(index<0||index>=rows.length)return;
   month.value=String(index);
   showMonth(index);
  });
  showMonth(selectedProjectionMonth);
  host.append(selected,el('small','Source: VYNDI OS · '+projection.planId+' · approved revision '+projection.revision));
  if(!compact)table(host,['Month','Approved plan','Alternative scenario','Closed sales','Management record','Difference from plan'],rows.map(r=>[r.month,fmt(r.plan,kind),fmt(r.forecast,kind),fmt(r.actual,kind),fmt(r.management,kind),fmt(planActualVariance(r.actual,r.plan),kind)]));
  host.append(el('p','Scenarios are estimates based on the plan. Differences use actual records where available.'));
 }
 function render(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));panel.replaceChildren();
  const grid=el('div',undefined,'ved-grid');
  if(active===0){
   const p=data.projection;
   tile(grid,'Design capacity','300','Bicycles/month · design target');
   tile(grid,'Startup plan',p?p.horizonMonths+' months':'36 months',p?'Approved VYNDI revision '+p.revision:'Required planning horizon');
   const latest=p?.managementActuals?.filter(r=>r.verified&&num(r.closingCashInr)!==null).sort((a,b)=>b.planMonth-a.planMonth)[0];
   tile(grid,'Last recorded cash',fmt(num(latest?.closingCashInr),'money'),latest?'M'+latest.planMonth+' · observed '+String(latest.updatedAt).slice(0,10)+' · not current bank cash':'No verified cash record');
   tile(grid,'Bicycles produced and released','—','No verified production result');
   tile(grid,'Planning scenario',p?p.approvedScenario:'—',p?'Revision '+p.revision:'Plan not loaded');
   tile(grid,'Departments connected',data.observed===null?'—':data.observed+'/16','VYNDI OS records');
   grid.classList.add('ved-summary');
   const overview=el('div',undefined,'ved-overview');
   const forecast=el('section',undefined,'ved-overview-card ved-overview-forecast');
   const factory=el('section',undefined,'ved-overview-card ved-overview-factory');
   const ledger=el('details',undefined,'ved-overview-card ved-overview-ledger');ledger.append(el('summary','Financial results · selected period'));
   const evidence=el('details',undefined,'ved-overview-card ved-overview-evidence');evidence.append(el('summary','Department source coverage'));
   overview.append(forecast,factory,ledger,evidence);
   panel.append(grid,overview);
   if(p){
    projectionChart(forecast,data.projection,{compact:true});
    const selected=p.scenarios.find(s=>s.scenario===p.approvedScenario);
    const cashRows=selected.months.map(r=>({month:r.month,plan:num(r.closingCashInr)}));
    const observed=p.managementActuals.filter(r=>r.verified&&num(r.closingCashInr)!==null);
    const records=el('details',undefined,'ved-department-details');
    records.append(el('summary','Historical management records'));
    forecast.append(records);
    table(records,['Plan month','Revenue (recorded)','Units (recorded)','Cash (recorded)','Observation date'],p.managementActuals.filter(r=>r.verified).map(r=>['M'+r.planMonth,fmt(num(r.revenueInr),'money'),fmt(num(r.units)),fmt(num(r.closingCashInr),'money'),String(r.updatedAt??'').slice(0,10)]));
    if(!observed.length)records.append(el('p','No verified management cash observations.'));
    records.append(el('p','Historical records only. These are not final monthly accounts or a current bank balance.'));
    if(cashRows.length){const cashEnd=cashRows.at(-1);forecast.append(el('p','Projected cash at month 36: '+fmt(cashEnd.plan,'money')+' · estimate, not actual cash.'));}
   }else{
    forecast.append(el('h3','36-month business forecast'),el('p','The approved plan could not be loaded. Try Refresh data.'));
   }
   factory.append(el('h3','Factory capacity'));
   const simulations=el('div',undefined,'ved-grid');
   for(const r of CONSTRAINED_300_EVIDENCE.results)tile(simulations,r.id.replace('_300_CONSTRAINED','')+' median',String(r.p50),'Simulation · '+r.hits+'/'+r.runs+' runs at ≥300');
   factory.append(simulations);
   const compare=[['Design capacity',DESIGN_CAPACITY],...CONSTRAINED_300_EVIDENCE.results.map(r=>[r.id.replace('_300_CONSTRAINED','')+' median (simulation)',r.p50])];
   const ceiling=Math.max(DESIGN_CAPACITY,...compare.map(r=>r[1]));
   const capacityChart=el('div',undefined,'ved-capacity-chart');capacityChart.setAttribute('aria-label','Factory design versus simulation throughput in bicycles per month');
   for(const [label,value] of compare){const row=el('div',undefined,'ved-bar-row');const track=el('div',undefined,'ved-track'),bar=el('div');bar.style.width=(100*value/ceiling)+'%';track.append(bar);row.append(el('span',label),track,el('strong',String(value)+' / mo'));capacityChart.append(row);}
   factory.append(capacityChart,el('p','Actual production is not yet verified. Simulation results are estimates.'),link('Explore the factory ↗','/factory-command-v5.html'));
   const financial=el('div',undefined,'ved-grid');
   const financeMetrics=[
    ['Revenue',data.revenue,'money','Posted revenue'],
    ['Cost of goods sold',data.cogs,'money','Posted cost of goods sold'],
    ['Gross profit',data.grossProfit,'money','Revenue minus cost of goods sold'],
    ['Gross margin',data.grossMargin,'pct','Gross profit divided by revenue'],
    ['Net profit',data.profit,'money','Posted net profit'],
    ['Ledger closing cash',data.cash,'money','Closing cash in the ledger'],
    ['Unit manufacturing cost',data.unitCost,'money','Reconciled manufacturing cost per unit'],
    ['Working capital',data.workingCapital,'money','Current assets minus current liabilities']
   ];
   const noActivity=data.financialSourceStatus==='NO_POSTED_ACTIVITY';
   for(const [name,value,kind,definition] of financeMetrics){
    tile(financial,name,fmt(value,kind),value===null?(noActivity?'No transactions posted':'No verified result'):definition);
   }
   const financeContext=data.financialPeriod
    ? 'VYNDI OS posted financial statements · '+data.financialPeriod.from+' to '+data.financialPeriod.to+' UTC · amounts in INR'
    : 'VYNDI OS posted financial statements unavailable for the selected period.';
   const calculated=calculateApprovedKpis({revenue:data.revenue,cogs:data.cogs});
   tile(financial,'Calculated gross profit',fmt(calculated.grossProfit,'money'),'Selected UTC period · posted revenue minus posted COGS');
   ledger.append(el('p',financeContext),financial);
   evidence.append(el('h3','Department records'));
   if(data.observed===null){
    evidence.append(el('p','Signed department records unavailable for this period.'));
   }else{
    const coverage=el('meter');
    coverage.min=0;coverage.max=departments.length;coverage.value=data.observed;
    coverage.setAttribute('aria-label','Departments with observed records');
    evidence.append(el('strong',data.observed+' of '+departments.length),coverage,el('p','Departments with observed VYNDI OS records'));
   }
   const detail=el('details',undefined,'ved-department-details');detail.append(el('summary','Department details · '+(data.observed??'—')+'/16'));
   table(detail,['Department','Evidence','Current attention flags'],departments.map(([id,name])=>{const d=data.departments.find(x=>x.employeeId===id);return [name,d?.status==='OBSERVED'?'Observed':'Unavailable',d?.status==='OBSERVED'&&Number.isSafeInteger(d.currentAttentionCount)?String(d.currentAttentionCount):'—'];}));
   evidence.append(detail,link('Explore departments ↗','/workforce-analytics.html'));
  }else if(active===1){
   if(data.projection){
    const p=data.projection;
    tile(grid,'Approved revision','Rev. '+p.revision,p.approvedAt.slice(0,10));
    tile(grid,'Selected scenario',p.approvedScenario,'Approved plan');
    tile(grid,'Cash floor',fmt(num(p.cashFloorInr),'money'),'Planning reserve');
    panel.append(grid,el('p','Source: VYNDI approved operating plan '+p.planId+' · '+p.horizonStart+' · '+p.horizonMonths+' months. No duplicate plan or inferred actuals.'));
    if(Array.isArray(p.baselineMilestones)&&p.baselineMilestones.length<=5){
     panel.append(el('h3','Approved baseline milestone dates · before scenario delay'));
     table(panel,['Milestone','Plan month','Calendar month'],p.baselineMilestones.map(r=>[String(r.id),'M'+r.planMonth,String(r.month)]));
    }
    projectionChart(panel,p);
    panel.append(el('h3','VYNDI management actuals register'),el('p','These source-relative management snapshots are distinct from closed-period actuals and posted financial statements. Verified means the source flag is set, not a current bank balance or independently classified physical/business activity. Unknowns are not zero.'));
    if(p.managementActuals.length)table(panel,['Plan month','Revision / observed','Source flag','Recorded units','Revenue','COGS','OPEX','Closing cash'],p.managementActuals.map(r=>['M'+r.planMonth,'R'+r.revision+' · '+String(r.updatedAt??'unknown').slice(0,10),r.verified?'Verified source flag':'Unverified',...['units','revenueInr','cogsInr','opexInr','closingCashInr'].map((k,i)=>fmt(r.verified?num(r[k]):null,i?'money':'number'))]));
    else panel.append(el('p','No recorded results available.'));
   }else{
    panel.append(el('p','Approved plan unavailable. The reference below is not the current approved plan.'),link('Pinned planning reference ↗',REFERENCE_PLAN_URL));
    table(panel,['Reference month','Default demand','Design capacity'],benchmarkPlan().map(r=>[r.month,r.demand,r.capacity]));
   }
   panel.append(el('h3','Monthly plan vs actual sales'));
   if(data.closedDemand){const d=data.closedDemand;table(panel,['Approved planned units','Closed actual units','Variance','Forecast WAPE','Forecast bias'],[[fmt(num(d.planUnits)),fmt(num(d.actualUnits)),fmt(num(d.varianceUnits)),fmt(num(d.forecastAssessment?.wapePct),'pct'),fmt(num(d.forecastAssessment?.biasPct),'pct')]]);panel.append(el('p',d.forecastAssessment?.reason??'Closed-period source comparison.'));}
   else panel.append(el('p','No completed monthly sales records for this comparison.'));
  }else if(active===2){
   tile(grid,'Design target','300 / month','Saleable bicycles; not actual output');
   tile(grid,'Required per working day',(300/22).toFixed(2),'22-day design assumption');
   tile(grid,'Bicycles produced and released','—','Qualified release-based actual unavailable');
   tile(grid,'Capacity attainment','—','Requires qualified monthly saleable output');
   panel.append(grid);const calc=el('details',undefined,'ved-calculator');calc.append(el('summary','Explore factory capacity'));
   const controls=el('div',undefined,'ved-filter'),output=el('p');const fields=[['stations','Parallel stations',4,1,12,1],['days','Days/month',22,1,31,1],['cycleMinutes','Cycle time (min)',90,15,240,1],['utilization','Utilization (%)',75,0,100,1],['yieldRate','Saleable yield (%)',90,0,100,1]];
   const inputs={};for(const [key,label,value,min,max,step] of fields){const l=el('label',label),input=el('input');input.type='number';input.min=min;input.max=max;input.step=step;input.value=value;inputs[key]=input;l.append(input);controls.append(l);}
   const recalc=()=>{const values=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.valueAsNumber]));const n=Object.values(inputs).every(v=>v.validity.valid)?estimateFactoryCapacity({...values,minutesPerDay:480,utilization:values.utilization/100,yieldRate:values.yieldRate/100}):null;output.textContent=n===null?'Enter valid assumptions.':n+' estimated bicycles/month · '+(n/300*100).toFixed(1)+'% of design target. Planning estimate, not actual production.';};controls.addEventListener('input',recalc);output.setAttribute('aria-live','polite');calc.append(controls,output);recalc();panel.append(calc,el('h3','Factory simulation results'),el('p','200 simulation runs per scenario. Not physical factory output.'));
   table(panel,['Scenario','P10','P50','P90','Runs ≥300'],CONSTRAINED_300_EVIDENCE.results.map(r=>[r.id.replace('_300_CONSTRAINED',''),r.p10,r.p50,r.p90,r.hits+'/'+r.runs]));
   panel.append(link('Inspect factory simulation and process controls ↗','/factory-command-v5.html'));
   if(data.projection){const p=data.projection,approved=p.scenarios.find(x=>x.scenario===p.approvedScenario);panel.append(el('h3','Demand-to-design capacity loading · planning only'));table(panel,['Month','Approved demand units','Demand / 300 (not utilization)','Design headroom (units)'],approved.months.map(r=>[r.month,fmt(num(r.units)),fmt(num(r.units)===null?null:100*r.units/DESIGN_CAPACITY,'pct'),fmt(num(r.units)===null?null:DESIGN_CAPACITY-r.units)]));}
  }else{
   panel.append(el('p','Proposed quality-control register aligned to management-system and bicycle safety topics; exact clause conformity and edition applicability require review. Observation of departmental records is not ISO compliance, certification, or a validated sampling plan.'));
   table(panel,['Reference','Control','Evidence required','Record availability'],quality.map(([standard,control,evidence,id])=>[standard,control,evidence,data.departments.some(d=>d.employeeId===id&&d.status==='OBSERVED')?'Department observed; control not qualified':'Not verified']));
   panel.append(el('h3','How performance is measured'),el('p','A connected department does not guarantee that every performance measure is available.'));
   table(panel,['Domain','Metric','Measurement definition','Required evidence','Qualification'],KPI_REQUIREMENTS.map(([domain,metric,definition,evidence,id])=>[domain,metric,definition,evidence,data.departments.some(d=>d.employeeId===id&&d.status==='OBSERVED')?'Source observed · measurement not certified':'Source unavailable / unverified']));
   panel.append(link('Inspect source evidence ↗','/visual-intelligence.html?viz=evidence'));
  }
 }
 async function load(){
  if(shell.hidden||!document.body.hasAttribute('data-jarvis-home'))return;
  const f=from.value,t=to.value;
  if(!f||!t||f>t||t>dashboardReportingWindow().to||Date.parse(t)-Date.parse(f)>366*86400000){state.textContent='Choose a valid reporting window up to 367 days.';return;}
  const ticket=++sequence;refresh.disabled=true;data=projectBusinessOverview(null,null,f,t);render();state.textContent='Loading business data…';
  const get=async path=>{const r=await fetch(path,{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const body=await r.json();if(!body?.data)throw Error('Missing response data');return body.data;};
  const q=new URLSearchParams({from:f,to:t});
  const result=await Promise.allSettled([get('/api/finance-scorecard?'+q),get('/api/enterprise-bi?'+q+'&limit=5')]);
  if(ticket!==sequence)return;
  const [finance,enterprise]=result.map(r=>r.status==='fulfilled'?r.value:null);
  data=projectBusinessOverview(finance,enterprise,f,t);
  const reason=i=>result[i].status==='rejected'?String(result[i].reason?.message??'Request failed'):'Response unqualified';
  state.textContent='UTC '+f+' → '+t+' · Finance: '+(data.financialObservedAt?(data.financialSourceStatus==='NO_POSTED_ACTIVITY'?'No transactions posted':'Records loaded')+' · '+data.financialObservedAt:reason(0))+' | Departments connected: '+(data.observed===null?reason(1):data.observed+'/16 observed')+' | Approved plan: '+(data.projection?'R'+data.projection.revision:'Unavailable')+'.';
  render();refresh.disabled=false;
 }
 filter.addEventListener('submit',event=>{event.preventDefault();void load();});
 let started=false;const sync=()=>{if(!started&&!shell.hidden&&document.body.hasAttribute('data-jarvis-home')){started=true;void load();}};
 new MutationObserver(sync).observe(shell,{attributes:true,attributeFilter:['hidden']});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-jarvis-home']});render();sync();
}
if(typeof document!=='undefined')mountEnterpriseDashboard(document.getElementById('vyndi-enterprise-dashboard'));
