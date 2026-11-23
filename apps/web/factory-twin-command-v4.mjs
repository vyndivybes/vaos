/**
 * VAOS Factory Command Center V4 — navigation for a simulated factory.
 * No physical telemetry, live MES data or AI runtime state is inferred here.
 */
const dept=(id,name,subtitle,zoneId,source,inspect)=>Object.freeze({
 id,name,subtitle,zoneId,source,inspect,status:zoneId?'SIMULATED':'HOLD'
});
export const DEPARTMENTS_V4=Object.freeze([
 dept('receiving','Receiving & GRN','Inbound receipts and verification','receiving','VYNDI OS Procurement / GRN','Receipts, quarantine and three-way-match evidence'),
 dept('store01','Store 01','Raw materials and spare parts','store01','VYNDI OS Inventory','Lots, stock ageing, shortages and bin positions'),
 dept('carbon','Carbon Manufacturing','Cutting, layup, curing and finishing','production','VIBPE / VYNDI OS MES','Cure scenarios, layup queues and engineering baselines'),
 dept('assembly','Bicycle Assembly','Mechanical assembly and setup','production','VYNDI OS MES','Kits, cycle times, simulated WIP and work packages'),
 dept('quality','Quality & NDT','Inspection and conformity','quality','VYNDI OS QA / NCR / CAPA','Inspection history, release, rework and traceability'),
 dept('finished','Finished Goods & Dispatch','Storage, packing and fulfillment','finished','VYNDI OS Inventory / Dispatch','Serials, packing and fulfillment readiness'),
 dept('maintenance','Maintenance & Assets','Equipment and reliability',null,'VYNDI OS Assets / Maintenance','Future equipment condition, calibration and servicing'),
 dept('utilities','Utilities & Energy','Electrical and facility systems',null,'VYNDI OS Utilities / BI','Future meters, compressors and curing-energy data')
]);
const view=(id,title,summary,source,href=null)=>Object.freeze({id,title,summary,source,href,availability:href?'RELATED_TOOL':'ROADMAP'});
const workspace=(id,title,views)=>Object.freeze({id,title,views:Object.freeze(views)});
export const WORKSPACES_V4=Object.freeze([
 workspace('manufacturing','Manufacturing',[
 view('factory-layout','Factory Layout & Virtual Commissioning','Layout A/B/C, workstation positioning and prospective machinery constraints. No surveyed clearance.','VYNDI OS Engineering / VAOS Simulation','/factory-twin.html#ft-layout-message'),
 view('mes-tower','Production MES Control Tower','Work orders, scheduling, queues, WIP, takt and bottleneck evidence.','VYNDI OS MES'),
 view('carbon-process','Carbon Composite Process Twin','Ply cutting, layup, curing, finishing, NDT and hypothetical defects.','VIBPE / VYNDI OS QA','/factory-twin.html#ft-v2-sim-result'),
 view('bicycle-product','Bicycle Product Digital Twin','Frame, assemblies, revision controls, BOM, geometry and compatibility.','VIBPE / Engineering','/engineering-viewer.html')
 ]),
 workspace('supply','Supply Chain & Quality',[
 view('smart-store','Smart Store 01','3D racks, GRN, lots, quarantine, age and QR traceability.','VYNDI OS Inventory'),
 view('procurement','Procurement & Supplier Intelligence','Supplier risks, shortage planning, RFQ drafts and founder approval gates.','VYNDI OS Procurement'),
 view('quality','Quality & Traceability Command Center','NCR/CAPA, inspection records, serial genealogy and disposition.','VYNDI OS QA'),
 view('dispatch','Finished Goods & Dispatch Twin','Finished serials, packing and order fulfillment.','VYNDI OS Dispatch')
 ]),
 workspace('assets','Assets & Commercial',[
 view('maintenance','Equipment Health & Maintenance','Machine health, planned maintenance, calibration and spare parts.','Asset Management'),
 view('energy','Energy, Utilities & Sustainability','Electrical load, curing energy, waste and energy per frame.','VYNDI OS Utilities'),
 view('workforce','Workforce & HR Operations','Skills, certifications, training and shift readiness.','VYNDI OS HR'),
 view('finance','Factory Finance & Costing','BOM costs, overhead, inventory valuation and cash requirements.','VYNDI OS Finance / Tally')
 ]),
 workspace('jarvis','JARVIS Intelligence',[
 view('agents','AI Agents Operations Center','Agent registry, handoffs, queue, failures, permissions and evidence.','VAOS JARVIS'),
 view('knowledge','Enterprise Knowledge Graph & Memory','Links between designs, inventory, work orders, machines, people and decisions.','VAOS Knowledge / Graphify'),
 view('missions','JARVIS Mission & Approval Center','A01–A10, authorized internal actions and founder approval queue.','VAOS Mission Runtime'),
 view('executive','Executive BI & Decision Cockpit','Evidence-based KPIs and cross-department founder briefing.','VAOS Executive Intelligence','/spatial-command.html')
 ]),
 workspace('future','Planning & Governance',[
 view('investment','Factory Scenario & Investment Simulator','Compare factory configurations, capacity, staffing and estimated capex/opex.','VAOS Simulation','/factory-twin.html#ft-v2-layout-result'),
 view('assurance','Security, Digital Thread & Qualification Center','Source identity, audits, certification gates, security and recoverability.','VAOS Governance / Engineering','/factory-twin.html#ft-standards-status')
 ])
]);
export const JARVIS_SIGNALS_V4=Object.freeze([
 ['orchestration','Agent orchestration','Registry, queue depth and failed jobs'],
 ['memory','Semantic memory','Last verified update and retrieval health'],
 ['graph','Knowledge graph','Node / edge sync and evidence lineage'],
 ['vibpe','VIBPE engineering copilot','Design baseline, revisions and tasks'],
 ['predictive','Predictive intelligence','Model validation, drift and version'],
 ['multimodal','Multimodal AI','Documents, images, voice and 3D readiness'],
 ['autonomy','Autonomous workflows','Approval gates and write audit'],
 ['integration','Integration health','VYNDI OS bridge, Windmill and data sources']
].map(([id,name,check])=>Object.freeze({id,name,check,status:'UNVERIFIED'})));
export const describeDepartmentV4=id=>DEPARTMENTS_V4.find(d=>d.id===id)||null;
export function summarizeEnterpriseReadV4(read){
 const observed=Number.isSafeInteger(read?.observedFamilies)&&read.observedFamilies>=0?read.observedFamilies:0;
 const expected=Number.isSafeInteger(read?.expectedFamilies)&&read.expectedFamilies>=0?read.expectedFamilies:0;
 return {status:read?.status==='OBSERVED'&&observed>0?'OBSERVED':'HOLD',observed,expected,
  physicalVerified:false,aiVerified:false,writesAuthorized:false};
}
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
export function setupFactoryCommandV4({onSelectZone=()=>{},readSourceHealth=async()=>null}={}){
 const departments=$('ft-v4-departments'),deptDetail=$('ft-v4-department-detail'),workspaces=$('ft-v4-workspaces');
 const viewList=$('ft-v4-view-list'),viewDetail=$('ft-v4-view-detail'),aiHost=$('ft-v4-ai-signals');
 const refresh=$('ft-v4-source-refresh'),source=$('ft-v4-source-summary');
 if([departments,deptDetail,workspaces,viewList,viewDetail,aiHost,refresh,source].some(x=>!x))return ()=>{};
 let alive=true;
 const departmentButtons=new Map(),workspaceButtons=new Map();
 function chooseDepartment(id){
  const record=describeDepartmentV4(id);if(!record)return;
  for(const [key,button] of departmentButtons)button.setAttribute('aria-pressed',String(key===id));
  deptDetail.replaceChildren();
  deptDetail.append(el('strong',null,record.name),el('span','ft-v4-detail-status',record.status+' · '+record.source),
   el('p',null,record.inspect),el('small',null,record.zoneId?
   'Conceptual floor area. No signed live manufacturing or equipment observations.':
   'No corresponding physical 3D zone or qualified live data source.'));
  if(record.zoneId)onSelectZone(record.zoneId);
 }
 for(const d of DEPARTMENTS_V4){
  const b=el('button','ft-v4-department-card');b.type='button';b.dataset.v4Department=d.id;
  b.setAttribute('aria-pressed','false');
  b.append(el('strong',null,d.name),el('span',null,d.subtitle),el('small',null,d.status));
  b.addEventListener('click',()=>chooseDepartment(d.id));departmentButtons.set(d.id,b);departments.append(b);
 }
 function chooseView(id){
  const v=WORKSPACES_V4.flatMap(w=>w.views).find(x=>x.id===id);if(!v)return;
  for(const b of viewList.querySelectorAll('[data-v4-view]'))b.setAttribute('aria-pressed',String(b.dataset.v4View===id));
  viewDetail.replaceChildren();
  viewDetail.append(el('strong',null,v.title),el('span','ft-v4-detail-status',v.availability==='RELATED_TOOL'?
   'RELATED TOOL · not a completed V4 view':'ROADMAP · not connected'),el('p',null,v.summary),
   el('small',null,'Proposed authority: '+v.source));
  if(v.href){const a=el('a','ft-v4-related-link','Open related existing tool');a.href=v.href;viewDetail.append(a)}
 }
 function chooseWorkspace(id){
  const w=WORKSPACES_V4.find(x=>x.id===id);if(!w)return;
  for(const [key,b] of workspaceButtons)b.setAttribute('aria-pressed',String(key===id));
  viewList.replaceChildren();
  for(const v of w.views){
   const b=el('button','ft-v4-view-card');b.type='button';b.dataset.v4View=v.id;
   b.append(el('strong',null,v.title),el('small',null,v.availability==='RELATED_TOOL'?'Related tool':'Planned view'));
   b.addEventListener('click',()=>chooseView(v.id));viewList.append(b);
  }
  chooseView(w.views[0].id);
 }
 for(const w of WORKSPACES_V4){
  const b=el('button','ft-v4-workspace-tab',w.title);b.type='button';
  b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>chooseWorkspace(w.id));
  workspaceButtons.set(w.id,b);workspaces.append(b);
 }
 for(const s of JARVIS_SIGNALS_V4){
  const item=el('div','ft-v4-ai-row'),meta=el('div');
  meta.append(el('strong',null,s.name),el('small',null,s.check));
  item.append(meta,el('span','ft-v4-ai-status',s.status));aiHost.append(item);
 }
 async function refreshSources(){
  refresh.disabled=true;source.textContent='Checking authenticated enterprise aggregates…';
  try{
   const summary=summarizeEnterpriseReadV4(await readSourceHealth());if(!alive)return;
   source.textContent=summary.status+' · '+summary.observed+'/'+summary.expected+
    ' aggregate families. This does not verify JARVIS agents, MES or physical factory operation.';
  }catch{if(alive)source.textContent='HOLD · Enterprise source unavailable. AI and factory remain unverified.'}
  finally{if(alive)refresh.disabled=false}
 }
 refresh.addEventListener('click',refreshSources);
 chooseWorkspace('manufacturing');chooseDepartment('carbon');
 return ()=>{alive=false;refresh.removeEventListener('click',refreshSources)};
}
