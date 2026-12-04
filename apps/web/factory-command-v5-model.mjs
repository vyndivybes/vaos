/**
 * VAOS Factory Command V5 — reference-inspired DEMONSTRATION model.
 * Sample numbers are copied as visual design fixtures, NEVER source-backed ERP/IoT facts.
 */
const department=(id,name,icon,zoneId,progress,note,assetId=null)=>Object.freeze({
 id,name,icon,zoneId,progress,note,assetId,sourceStatus:'UNVERIFIED',demo:true
});
export const FACTORY_COMMAND_V5_DEPARTMENTS=Object.freeze([
 department('receiving','Receiving & GRN','truck','receiving',100,'Inbound GRN / quarantine'),
 department('store01','Store 01 · Raw Materials','layers','store01',98,'Composite prepreg and spare parts'),
 department('composites','Composites & Curing','layers','curing',null,'Prepreg, layup, moulding and autoclave'),
 department('finishing','Surface Finishing & Paint','settings','paint-booth',null,'Trimming, surface preparation and coating'),
 department('quality','Inspection & QA','shield','quality',95,'Inspection / NCR / CAPA'),
 department('assembly','Bicycle Assembly','bike','production',92,'Workstations and WIP'),
 department('finished','Finished Goods','box','finished',97,'Serial-controlled stock'),
 department('dispatch','Packing & Dispatch','truck','dispatch',94,'Packing and shipments'),
 department('maintenance','Maintenance','tool','tool-booth',null,'Tools and equipment service', 'STORAGE_RACK'),
 department('utilities','Utilities & Energy','zap','tool-booth',null,'Meters and electrical systems not connected','UTILITY_SKID')
]);
const metric=(id,title,value,unit,icon,accent,sub)=>Object.freeze({
 id,title,value,unit,icon,accent,sub,evidence:'DEMO'
});
export const FACTORY_COMMAND_V5_KPIS=Object.freeze([
 metric('throughput','Throughput / 24h','412','/ 480 plan','bike','blue','86% scenario attainment'),
 metric('wip','Work in progress','128','frames','layers','blue','Modeled queue'),
 metric('util','Utilization','82','%','settings','mint','Scenario assumption'),
 metric('yield','First pass yield','98.3','%','shield','mint','Illustrative QA yield'),
 metric('oee','OEE / line','81.7','%','activity','mint','Illustrative equipment effectiveness'),
 metric('bottleneck','Bottleneck','CURING','+18 min queue','alert','red','Simulated process constraint')
]);
export const FACTORY_COMMAND_V5_CHARTS=Object.freeze([
 {id:'trend',name:'Production trend',subtitle:'Units / shift · hypothetical'},
 {id:'wip',name:'Work in progress',subtitle:'By area · scenario'},
 {id:'inventory',name:'Key materials',subtitle:'Illustrative inventory'},
 {id:'machinery',name:'Machine status',subtitle:'Proposed assets'},
 {id:'quality',name:'Quality summary',subtitle:'Hypothetical QA result'}
].map(x=>Object.freeze(x)));
export const FACTORY_COMMAND_V5_AI=Object.freeze([
 ['Reasoning engine','UNVERIFIED'],
 ['Predictive analytics','UNVERIFIED'],
 ['Process advisor','UNVERIFIED'],
 ['Anomaly detection','UNVERIFIED'],
 ['Self-learning','UNVERIFIED']
].map(([name,status])=>Object.freeze({name,status})));
export function resolveCommandDepartment(id){
 return FACTORY_COMMAND_V5_DEPARTMENTS.find(d=>d.id===id)||null;
}
export function makeCommandEvidence(_source,{time=new Date().toISOString()}={}){
 const timestamp=typeof time==='string'&&Number.isFinite(Date.parse(time))?time:null;
 return Object.freeze({
  mode:'SCENARIO',status:'UNVERIFIED',factoryLive:false,aiVerified:false,
  writesAuthorized:false,source:'No physical MES / equipment / AI source certified',
  checkedAt:timestamp
 });
}
/** Points mapped to a deterministic scaled SVG line; no DOM/HTML insertion. */
export function makeTrendPath(values,width=120,height=50){
 if(!Array.isArray(values)||values.length===0)return '';
 const vals=values.map(n=>Number.isFinite(n)?n:0);
 const w=Math.max(1,Number.isFinite(width)?width:120);
 const h=Math.max(1,Number.isFinite(height)?height:50);
 if(vals.length===1)return 'M0.00 '+(h/2).toFixed(2);
 const lo=Math.min(...vals),hi=Math.max(...vals),span=Math.max(1,hi-lo);
 return vals.map((v,i)=>(i?'L':'M')+(i*w/(vals.length-1)).toFixed(2)+' '+
  ((1-(v-lo)/span)*h).toFixed(2)).join(' ');
}
