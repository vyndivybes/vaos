import {
 validateSankey,waterfallSteps,heatmapCells,factoryStationMap,timelineBars,routePoints
} from './lib/advanced-visual-model.mjs';
import {
 renderSankey,renderWaterfall,renderHeatmap,renderTimeline,
 renderFunnel,renderLogistics
} from './advanced-visual-renderers.mjs';
import {renderSignalDeck} from './visual-signal-deck.mjs';
import {mountFactoryTwin} from './factory-twin-view.mjs';

const svgNS='http://www.w3.org/2000/svg';
const format=new Intl.NumberFormat('en-IN',{maximumFractionDigits:1});
const element=(tag,cls,text)=>{
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(text!==undefined)n.textContent=String(text);
 return n;
};
const svg=(tag,attrs={},content)=>{
 const n=document.createElementNS(svgNS,tag);
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
 if(content!==undefined)n.textContent=String(content);
 return n;
};
function metricValue(n,unit=''){
 if(!Number.isFinite(n))return 'Unverified';
 return (unit.toLowerCase().includes('inr')?'₹':'')+format.format(n);
}
function createKpi(root,{eyebrow,value,suffix,note,tone='mint',spark}){
 const card=element('article','av-dashboard-kpi');
 card.dataset.tone=tone;
 const top=element('div','av-kpi-top');
 top.append(element('span','av-kpi-label',eyebrow));
 const marker=element('span','av-kpi-marker');
 marker.setAttribute('aria-hidden','true');marker.textContent='◆';
 top.append(marker);
 card.append(top);
 const main=element('div','av-kpi-main');
 main.append(element('strong','av-kpi-value',value));
 if(suffix)main.append(element('span','av-kpi-unit',suffix));
 card.append(main);
 card.append(element('p','av-kpi-note',note));
 if(spark?.length)card.append(drawSparkline(spark,tone));
 root.append(card);
}
function drawSparkline(values,tone='mint'){
 const w=220,h=46,pad=4;
 const valid=values.filter(Number.isFinite);
 if(!valid.length)return element('span','av-mini-no-data','No observed values');
 const lo=Math.min(...valid),hi=Math.max(...valid);
 const span=Math.max(1,hi-lo);
 const points=values.map((v,i)=>Number.isFinite(v)?{
  x:pad+i*(w-pad*2)/Math.max(1,values.length-1),
  y:pad+(1-(v-lo)/span)*(h-pad*2)
 }:null);
 const graph=svg('svg',{viewBox:'0 0 220 46',class:'av-kpi-sparkline',role:'img',
  'aria-label':'Scenario trend miniature; not real-time telemetry'});
 let path='';
 for(let i=0;i<points.length;i++){
  if(!points[i])continue;
  path+=(i===0||!points[i-1]?'M ':'L ')+points[i].x+' '+points[i].y+' ';
 }
 graph.append(svg('path',{d:path,fill:'none',stroke:tone==='gold'?'#f1c279':'#70d1c2',
  'stroke-width':2.5,'stroke-linecap':'round','stroke-linejoin':'round'}));
 return graph;
}
function card(root,{mode,title,detail,eyebrow,wide='half',render}){
 const section=element('article','av-dashboard-card');
 section.dataset.span=wide;
 const header=element('header','av-dashboard-card-head');
 const headings=element('div');
 headings.append(element('p','av-dashboard-card-eyebrow',eyebrow),
   element('h3','',title),element('p','av-dashboard-card-detail',detail));
 const action=element('button','av-dashboard-open','Expand ↗');
 action.type='button';action.dataset.openViz=mode;action.setAttribute('aria-label','Expand '+title);
 header.append(headings,action);
 const chart=element('div','av-dashboard-chart');
 chart.dataset.chartMode=mode;
 const footer=element('div','av-dashboard-card-footer');
 footer.append(element('span','','SCENARIO / NOT LIVE'),
   element('span','',mode.toUpperCase()+' VIEW'));
 section.append(header,chart,footer);
 root.append(section);
 try{render(chart);}catch(error){
  chart.replaceChildren();
  chart.append(element('p','av-dashboard-error','Unable to render this scenario: '+String(error.message||error)));
 }
 return section;
}
function renderTrend(host,scenario){
 const matrix=heatmapCells(scenario.heatmap);
 const daily=matrix.columns.map((column,i)=>{
  const observed=matrix.rows.map(r=>r.values[i]).filter(Number.isFinite);
  return observed.length?observed.reduce((a,b)=>a+b,0)/observed.length:null;
 });
 const canvas=svg('svg',{viewBox:'0 0 720 265',role:'img',class:'av-dashboard-trend',
   'aria-label':'Illustrative station measurements by sample period. Missing cells are not plotted.'});
 const gridY=[40,88,136,184,232];
 for(const y of gridY){
  canvas.append(svg('line',{x1:50,y1:y,x2:690,y2:y,stroke:'#2a4355',
   'stroke-width':1,'stroke-dasharray':'3 6'}));
 }
 const valid=daily.filter(Number.isFinite),min=valid.length?Math.min(...valid):0,max=valid.length?Math.max(...valid):100;
 const scale=Math.max(1,max-min);
 const points=daily.map((v,i)=>Number.isFinite(v)?{
  x:50+i*(640/Math.max(1,daily.length-1)),
  y:210-(v-min)/scale*145,value:v
 }:null);
 let line='';
 points.forEach((p,i)=>{if(p)line+=(i===0||!points[i-1]?'M ':'L ')+p.x+' '+p.y+' ';});
 if(line){
  const defs=svg('defs');
  const gradient=svg('linearGradient',{id:'av-trend-grad',x1:'0%',y1:'0%',x2:'0%',y2:'100%'});
  gradient.append(svg('stop',{offset:'0%','stop-color':'#50baa9','stop-opacity':'.38'}));
  gradient.append(svg('stop',{offset:'100%','stop-color':'#50baa9','stop-opacity':'0'}));
  defs.append(gradient);canvas.append(defs);
  const first=points.find(Boolean),last=[...points].reverse().find(Boolean);
  if(first&&last)canvas.append(svg('path',{
    d:line+'L '+last.x+' 232 L '+first.x+' 232 Z',fill:'url(#av-trend-grad)'
  }));
  canvas.append(svg('path',{d:line,fill:'none',stroke:'#68d0c2','stroke-width':3.2,
   'stroke-linecap':'round','stroke-linejoin':'round'}));
 }
 points.forEach((p,i)=>{
  if(p){
   const dot=svg('circle',{cx:p.x,cy:p.y,r:5,fill:'#73d6c5',stroke:'#092637','stroke-width':2});
   dot.append(svg('title',{},matrix.columns[i]+': '+format.format(p.value)+' scenario units'));
   canvas.append(dot);
  }
  const x=50+i*(640/Math.max(1,points.length-1));
  canvas.append(svg('text',{x,y:251,fill:'#9fb5c2','font-size':13,'text-anchor':'middle'},matrix.columns[i]));
 });
 host.append(canvas);
 const strip=element('div','av-dashboard-trend-key');
 strip.append(element('span','','● Modelled operating trend'),
   element('span','','Sample periods · not production history'));
 host.append(strip);
}
function renderPreview(renderer,scenarioField){
 return host=>renderer(host,scenarioField);
}

/** One focused interactive visualization; all values remain scenario-only. */
export function renderVisualOverview(host,scenario,{provenance='SYNTHETIC DEMO',onNavigate,onDispose}={}){
 host.replaceChildren();
 const sankey=validateSankey(scenario.sankey),
  factory=factoryStationMap(scenario.factory),
  waterfall=waterfallSteps(scenario.waterfall),
  heatmap=heatmapCells(scenario.heatmap),
  timeline=timelineBars(scenario.timeline);
 const totalOrigin=sankey.nodes.filter(n=>n.incoming===0).reduce((s,n)=>s+n.outgoing,0);
 const terminal=sankey.nodes.filter(n=>n.outgoing===0).reduce((s,n)=>s+n.incoming,0);
 const series=heatmap.columns.map((_,i)=>{
  const vals=heatmap.rows.map(row=>row.values[i]).filter(Number.isFinite);
  return vals.length?vals.reduce((s,v)=>s+v,0)/vals.length:null;
 });
 const dashboard=element('div','av-dashboard av-focused-dashboard');
 dashboard.setAttribute('aria-label','Scenario-only intelligence workbench');
 const kpis=element('div','av-dashboard-kpis');
 createKpi(kpis,{eyebrow:'Origin flow',value:metricValue(totalOrigin),
  suffix:sankey.unit,note:'Synthetic / unverified material input',tone:'mint',spark:series});
 createKpi(kpis,{eyebrow:'Terminal flow',value:metricValue(terminal),
  suffix:sankey.unit,note:'Illustrative flow at final sinks',tone:'blue',spark:[totalOrigin,terminal]});
 createKpi(kpis,{eyebrow:'Scenario cost bridge',value:metricValue(waterfall.total,waterfall.unit),
  suffix:waterfall.unit,note:'Arithmetic example · not actual profit',tone:'gold',
  spark:waterfall.steps.map(s=>s.end)});
 createKpi(kpis,{eyebrow:'Factory stations',value:String(factory.stations.length),
  suffix:'modelled cells',note:'Synthetic layout · no connected machines',
  tone:'violet',spark:[factory.stations.length,factory.stations.length]});
 dashboard.append(kpis);
 const modes=[
  {mode:'factory',title:'Factory layout',detail:'Interactive conceptual geometry. Not connected machinery.',render:node=>mountFactoryTwin(node,scenario.factory,{autoThree:true})},
  {mode:'sankey',title:'Material flow',detail:'Scenario input, transfer and output quantities.',render:renderPreview(renderSankey,scenario.sankey)},
  {mode:'flow',title:'Process network',detail:'Select a scenario node to inspect incoming and outgoing quantities.',render:node=>renderSignalDeck(node,scenario.sankey,{provenance,onNavigate})},
  {mode:'heatmap',title:'Utilization',detail:'Scenario workload by period. Missing values stay unknown.',render:renderPreview(renderHeatmap,scenario.heatmap)},
  {mode:'trend',title:'Operating trend',detail:'Calculated from illustrative station samples.',render:node=>renderTrend(node,scenario)},
  {mode:'waterfall',title:'Cost bridge',detail:'Illustrative revenue and cost arithmetic.',render:renderPreview(renderWaterfall,scenario.waterfall)},
  {mode:'timeline',title:'Production schedule',detail:timeline.tasks.length+' hypothetical work packages',render:renderPreview(renderTimeline,scenario.timeline)},
  {mode:'funnel',title:'CRM funnel',detail:'Scenario opportunity stages.',render:renderPreview(renderFunnel,scenario.funnel)},
  {mode:'logistics',title:'Logistics sketch',detail:'Coordinate connections, not routing or ETA.',render:renderPreview(renderLogistics,scenario.logistics)}
 ];
 const grid=element('div','av-dashboard-grid av-focus-grid');
 const selector=element('nav','av-focus-selector');
 selector.setAttribute('aria-label','Choose analytics visualization');
 const stage=element('section','av-focus-stage');
 stage.setAttribute('aria-labelledby','av-focus-title');
 const heading=element('header','av-focus-heading');
 const title=element('h3','','Factory layout');title.id='av-focus-title';
 const detail=element('p','av-focus-detail');detail.setAttribute('role','status');
 const expand=element('button','av-dashboard-open','Open full view');expand.type='button';
 heading.append(title,expand);
 const chart=element('div','av-dashboard-chart av-focus-chart');
 stage.append(heading,detail,chart);
 grid.append(selector,stage);dashboard.append(grid);host.append(dashboard);
 let activeDispose=null,active='factory';
 const buttons=new Map();
 function choose(mode){
  const item=modes.find(x=>x.mode===mode);if(!item)return;
  activeDispose?.();activeDispose=null;chart.replaceChildren();active=mode;
  title.textContent=item.title;detail.textContent=item.detail;
  expand.hidden=mode==='trend'||mode==='flow';
  for(const [key,button] of buttons)button.setAttribute('aria-pressed',String(key===mode));
  try{const dispose=item.render(chart);if(typeof dispose==='function')activeDispose=dispose;}
  catch(error){chart.append(element('p','av-dashboard-error','Unable to render: '+String(error.message||error)));}
 }
 for(const item of modes){
  const button=element('button','av-focus-button',item.title);
  button.type='button';button.dataset.openViz=item.mode;button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>choose(item.mode));buttons.set(item.mode,button);selector.append(button);
 }
 const simulate=element('button','av-focus-button','Cash simulation');simulate.type='button';
 simulate.addEventListener('click',()=>onNavigate?.('simulation'));selector.append(simulate);
 expand.addEventListener('click',()=>onNavigate?.(active));
 choose('factory');
 const dispose=()=>{activeDispose?.();activeDispose=null;};
 onDispose?.(dispose);
 return dispose;
}
