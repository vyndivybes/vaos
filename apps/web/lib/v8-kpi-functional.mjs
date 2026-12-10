// Founder-requested data-first V8 KPI behavior. Keep the original M10 artifact
// and its embedded design receipt unchanged; apply only on authenticated live V8.
// Exact-match guards prevent accidentally applying the delta to a different shell.
const replacements=[
  [
    "l('Department source coverage',`<div class=\"grid3\">${ds.map(d=>`<button class=\"kpi\" data-m2-dept=\"${d.id}\"><div class=\"klab\">${m1Text(d.name)}</div><div class=\"val\">${m2Fmt(d.count)}</div><div class=\"kfoot\">${d.status==='OBSERVED'?'Primary source records':'Source unavailable'} · inspect ↗</div></button>`).join('')}</div><p class=\"note\">Canonical primary-table record",
    "l('Department source coverage',`<div class=\"grid3\">${ds.map(d=>`<article class=\"kpi\" data-kpi-card=\"dept_${d.id}\"><div class=\"klab\">${m1Text(d.name)}</div><div class=\"val\">${m2Fmt(d.count)}</div><div class=\"kfoot\">${d.status==='OBSERVED'?'Primary source records':'Source unavailable'}</div><button type=\"button\" class=\"kpi-inspect\" data-m2-dept=\"${d.id}\" aria-label=\"Inspect ${m1Text(d.name)}\">Inspect records</button></article>`).join('')}</div><p class=\"note\">Canonical primary-table record"
  ],
  [
    "ss=\"tag\">${s}</span></div>${c}</section>`;const kpi=(l,v,n,k)=>`<button class=\"kpi\" data-detail=\"${k}\"><div class=\"klab\">${l}<span>↗</span></div><div class=\"val\">${v}</div><div class=\"subtitle\">${n}</div></button>`;const go=(t,l)=>`<button data-go=\"${t}\">${l} ↗</button>`;const",
    "ss=\"tag\">${s}</span></div>${c}</section>`;const kpi=(l,v,n,k)=>`<article class=\"kpi\" data-kpi-card=\"${k}\"><div class=\"klab\">${l}</div><div class=\"val\">${v}</div><div class=\"subtitle\">${n}</div><button type=\"button\" class=\"kpi-inspect\" data-detail=\"${k}\" aria-label=\"Inspect ${l}\">Inspect metric</button></article>`;const go=(t,l)=>`<button data-go=\"${t}\">${l} ↗</button>`;const"
  ],
  [
    "ital allocation',gates(),'PLAN')}</div><div class=\"grid2\">${kpi('Financial actuals',m1Money('revenue'),m1FinanceStatus(),'finance')}${kpi('Quality actuals','—','Physical evidence unavailable','quality')}</div>${tiles([['Product engineering','CAD / laminate / product ",
    "ital allocation',gates(),'PLAN')}</div><div class=\"grid2\">${kpi('Revenue actuals',m1Money('revenue'),m1FinanceStatus(),'m1_revenue')}${kpi('Quality actuals','—','Physical evidence unavailable','quality')}</div><div class=\"controls\"><span class=\"subtitle\">Financial observation: ${m1Text(m1.data?.financialObservedAt)}</span>${location.origin===M2_ORIGIN?`<button type=\"button\" data-m1-refresh ${m1.state==='LOADING'?'disabled':''}>Refresh signed KPI records</button>`:''}</div>${tiles([['Product engineering','CAD / laminate / product "
  ],
  [
    "ability × performance × quality','nx-oee'],['Margin impact','—','Financial source not connected','finance']]:[['Illustrative OEE',d.oee.toFixed(1)+'%','Synthetic availabi",
    "ability × performance × quality','nx-oee'],['Margin impact','—','Scenario margin not calculated','nx-margin']]:[['Illustrative OEE',d.oee.toFixed(1)+'%','Synthetic availabi"
  ],
  [
    "function nxKpiHtml(){return nxKPIs().map(([l,v,n,key])=>`<button class=\"nx-kpi nx-glass\" data-nx-kpi=\"${key}\"><div class=\"nx-label\">${l} <span style=\"float:right\">↗</span></div><div class=\"nx-number\">${v}</div><div class=\"nx-small\">${n}</div></button>`).join('')}",
    "function nxKpiHtml(){return nxKPIs().map(([l,v,n,key])=>`<article class=\"nx-kpi nx-glass\" data-kpi-card=\"${key}\"><div class=\"nx-label\">${l}</div><div class=\"nx-number\">${v}</div><div class=\"nx-small\">${n}</div><button type=\"button\" class=\"kpi-inspect\" data-nx-kpi=\"${key}\" aria-label=\"Inspect ${l}\">Inspect metric</button></article>`).join('')}"
  ],
  [
    "tContent='Selected asset / '+String(nx.zone+1).padStart(2,'0');} $('nx-kpis').innerHTML=nxKpiHtml();$('nx-metrics').innerHTML=nxMetrics();$('nx-time').textContent=nx",
    "tContent='Selected asset / '+String(nx.zone+1).padStart(2,'0');} const kpis=$('nx-kpis'),prior=new Map([...kpis.querySelectorAll('[data-kpi-card]')].map(card=>[card.dataset.kpiCard,card.querySelector('.nx-number')?.dataset.v8Last]));const focused=document.activeElement?.closest?.('[data-kpi-card]')?.dataset.kpiCard;kpis.innerHTML=nxKpiHtml();for(const card of kpis.querySelectorAll('[data-kpi-card]')){const value=card.querySelector('.nx-number');if(prior.get(card.dataset.kpiCard)===value.textContent)value.dataset.v8Last=value.textContent;else v8AnimateNumber(value);if(focused===card.dataset.kpiCard)card.querySelector('button')?.focus({preventScroll:true});}$('nx-metrics').innerHTML=nxMetrics();$('nx-time').textContent=nx"
  ],
  [
    "function nxMetricDetail(key){if(details[key])return details[key];let d=nxData();let items={'nx-sa",
    "function nxMetricDetail(key){if(key==='nx-margin')return ['Scenario margin impact','—','Scenario calculation unavailable',[['Net selling price','Not supplied'],['Variable and fixed cost','Not supplied'],['Scenario saleable output',String(nxData().sale)]],'No financial impact is inferred without approved price and cost inputs.'];if(details[key])return details[key];let d=nxData();let items={'nx-sa"
  ],
  [
    "\"grid3\">${[...new Set(M3.utilityEdges.map(e=>e.group))].map(g=>`<button class=\"kpi\" data-m3-utility=\"${g}\"><div class=\"klab\">${g}</div><div class=\"val\">${M3.utilityEdges.filter(e=>e.group===g).length}</div><div class=\"kfoot\">Conceptual dependencies ↗</div></button>`).join('')}</div><p class=\"note\">No routed MEP, electrical rati",
    "\"grid3\">${[...new Set(M3.utilityEdges.map(e=>e.group))].map(g=>`<article class=\"kpi\" data-kpi-card=\"utility_${g}\"><div class=\"klab\">${g}</div><div class=\"val\">${M3.utilityEdges.filter(e=>e.group===g).length}</div><div class=\"kfoot\">Conceptual dependencies</div><button type=\"button\" class=\"kpi-inspect\" data-m3-utility=\"${g}\" aria-label=\"Inspect ${g} dependencies\">Inspect dependencies</button></article>`).join('')}</div><p class=\"note\">No routed MEP, electrical rati"
  ],
  [
    "'capital')}${kpi('Revenue',m1Money('revenue'),m1FinanceStatus(),'finance')}${kpi('Cash balance',m1Money('cash'),m1FinanceStatus(),'finance')}${kpi('Unit cost',m1Money('unitCost'),m1FinanceStatus(),'finance')}</div>`+panel('Capital allocation',gates(),'PLAN')+m1SourcePan",
    "'capital')}${kpi('Revenue',m1Money('revenue'),m1FinanceStatus(),'m1_revenue')}${kpi('Cash balance',m1Money('cash'),m1FinanceStatus(),'m1_cash')}${kpi('Unit cost',m1Money('unitCost'),m1FinanceStatus(),'m1_unitCost')}</div>`+panel('Capital allocation',gates(),'PLAN')+m1SourcePan"
  ],
  [
    "function v8AnimateNumber(el){if(!el||el.dataset.v8Busy==='1')return;let raw=(el.dataset.rawText||el.textContent).trim();if(!raw)return;el.dataset.rawText=raw;let m=raw.match(/^(₹\\s*|)(-?\\d[\\d,]*(?:\\.\\d+)?)(\\s*(?:%|Cr|lakh|crore|h|min|units|bicycles|°C|mm\\/s)?)$/i);if(!m){el.classList.add('v8-value-live');setTimeout(()=>el.classList.remove('v8-value-live'),720);return}let pre=m[1],num=m[2].replace(/,/g,''),post=m[3],target=parseFloat(num);if(!isFinite(target))return;let dec=(num.split('.')[1]||'').length,dur=motion?0:760+Math.min(640,Math.abs(target)*6),start=0;el.dataset.v8Busy='1';el.classList.add('v8-value-live');if(!dur){el.textContent=raw;el.dataset.v8Busy='0';setTimeout(()=>el.classList.remove('v8-value-live'),10);return}let t0=performance.now();function step(now){if(!el.isConnected)return;let p=Math.min(1,(now-t0)/dur);let eased=1-Math.pow(1-p,3),val=start+(target-start)*eased;el.textContent=pre+Number(val).toLocaleString(undefined,{minimumFractionDigits:dec,maximumFractionDigits:dec})+post;if(p<1)requestAnimationFrame(step);else{el.textContent=raw;el.dataset.v8Busy='0';setTimeout(()=>el.classList.remove('v8-value-live'),220)}}requestAnimationFrame(step)}",
    "function v8AnimateNumber(el){if(!el?.isConnected)return;const raw=el.textContent.trim();if(el.dataset.v8Last===raw)return;el.dataset.v8Last=raw;if(motion||matchMedia('(prefers-reduced-motion:reduce)').matches||!(/\\d/.test(raw)))return;el.animate?.([{opacity:.72,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:350,easing:'ease-out'});}"
  ],
  [
    "function v8AnimateValues(scope=view){scope.querySelectorAll('.val,.nx-big,.row strong,.nx-sim-row strong').forEach((el,i)=>{let raw=(el.dataset.rawText||el.textContent).trim();if(/\\d/.test(raw))setTimeout(()=>v8AnimateNumber(el),motion?0:Math.min(i,8)*70)})}",
    "function v8AnimateValues(scope=view){scope.querySelectorAll('.kpi .val,.nx-number').forEach(v8AnimateNumber)}"
  ],
  [
    "function open(d,el){if(opened)return;origin=el;opened=true;const container=$('detail');container.replaceChildren();function add(tag,txt,cls){let e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;container.append(e);return e}add('h2',d[0]).id='detailtitle';if(d[1])add('div',d[1],'val');add('p',d[2]);for(const [k,v] of d[3]){let r=document.createElement('div');r.className='row';let a=document.createElement('span'),b=document.createElement('strong');a.textContent=k;b.textContent=v;r.append(a,b);container.append(r)}add('p',d[4],'note');$('actions').innerHTML=(d[5]?`<button class=\"primary\" data-go=\"${d[5]}\">Open related work",
    "function open(d,el){if(opened||!d)return;origin=el;opened=true;const container=$('detail');const metric=Boolean(el?.closest?.('[data-kpi-card]'));container.dataset.v8InspectorKind=metric?'metric':'workspace';container.replaceChildren();function add(tag,txt,cls){let e=document.createElement(tag);e.textContent=txt;if(cls)e.className=cls;container.append(e);return e}add('h2',d[0]).id='detailtitle';if(d[1])add('div',d[1],'val');add('p',d[2]);for(const [k,v] of d[3]){let r=document.createElement('div');r.className='row';let a=document.createElement('span'),b=document.createElement('strong');a.textContent=k;b.textContent=v;r.append(a,b);container.append(r)}add('p',d[4],'note');$('actions').innerHTML=(!metric&&d[5]?`<button class=\"primary\" data-go=\"${d[5]}\">Open related work"
  ],
  [
    "vations are shown. No fabricated actuals.'],b);return}if(d.detail){open(details[d.detail],b);return}if(d.module){if(lockedSources[",
    "vations are shown. No fabricated actuals.'],b);return}if(d.detail?.startsWith('m1_')){const key=d.detail.slice(3),fields={revenue:['Revenue','Posted revenue'],cash:['Cash balance','Ledger closing cash'],unitCost:['Unit cost','Unit manufacturing cost']},f=fields[key];if(f)open([f[0],m1Money(key),m1FinanceStatus(),[['Measure',f[1]],['Source','Signed VYNDI OS posted financial statements'],['Observation',m1.data?.financialObservedAt??'Unavailable'],['Period',m2Period?m2Period.from+' → '+m2Period.to:'Not queried']],'Unknown does not mean zero. Only qualified ledger observations are shown.'],b);return}if(d.detail){open(details[d.detail],b);return}if(d.module){if(lockedSources["
  ]
];
const css=".kpi[data-kpi-card],.nx .nx-kpi[data-kpi-card]{display:flex;flex-direction:column;align-items:stretch;gap:6px;cursor:default;min-width:0}\n.kpi[data-kpi-card] .klab,.nx-kpi[data-kpi-card] .nx-label{overflow-wrap:anywhere}\n.kpi[data-kpi-card] .val,.nx-kpi[data-kpi-card] .nx-number{overflow-wrap:anywhere;font-variant-numeric:tabular-nums}\n.kpi[data-kpi-card] .kpi-inspect,.nx-kpi[data-kpi-card] .kpi-inspect{position:relative;z-index:3;align-self:flex-start;margin-top:auto;padding:4px 8px;font-size:10px;min-height:36px;text-align:left;cursor:pointer}\n.kpi[data-kpi-card]:active,.nx .nx-kpi[data-kpi-card]:active{transform:none}\n@media(prefers-reduced-motion:reduce){.kpi[data-kpi-card] *,.nx-kpi[data-kpi-card] *{animation:none!important;transition:none!important}}";
export function applyV8KpiFunctionalPatch(html){
 if(typeof html!=='string')throw Error('V8_KPI_SOURCE_MISMATCH');
 let output=html;
 for(const [from,to] of replacements){
   const index=output.indexOf(from);
   if(index<0||output.indexOf(from,index+from.length)!==-1)throw Error('V8_KPI_SOURCE_MISMATCH');
   output=output.slice(0,index)+to+output.slice(index+from.length);
 }
 const anchor='</style></head>';
 if(output.split(anchor).length!==2)throw Error('V8_KPI_STYLE_ANCHOR_MISMATCH');
 return output.replace(anchor,'</style><style id="v8-kpi-functional-style">'+css+'</style></head>');
}
