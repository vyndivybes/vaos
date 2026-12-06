import { renderAgentFleetStage } from './agent-fleet-viz.mjs';
import { animateNumber } from './lib/spatial-motion.mjs';

const byId=id=>document.getElementById(id);
const periodButtons=[...document.querySelectorAll('[data-exchange-period]')];
const fleetButtons=[...document.querySelectorAll('[data-fleet-view]')];
let current='daily';
let sequence=0;
let fleetView='cloud';
let heldOnly=false;
let lastAgents=[];

function renderFleet(){
  const stage=byId('jix-fleet-stage');
  const drawer=byId('jix-fleet-drawer');
  if(!stage)return;
  renderAgentFleetStage(stage,lastAgents,{
    view:fleetView,
    heldOnly,
    onSelect:node=>{
      if(!drawer)return;
      drawer.replaceChildren();
      drawer.dataset.open='true';
      const box=document.createElement('div');
      box.style.padding='14px 16px';
      appendText(box,'strong',`${node.system} / ${node.id} · ${node.status}`);
      appendText(box,'p',`Provenance: ${node.provenance} · Shortcoming: ${node.shortcoming.replaceAll('_',' ').toLowerCase()} · Receipt: ${node.receipt}`);
      appendText(box,'small','Read-only governance inspection; no autonomous write is authorized.','jix-muted');
      drawer.append(box);
    }
  });
}
function setText(id,value){byId(id).textContent=String(value??'—');}
function appendText(parent,tag,value,className=''){
  const e=document.createElement(tag);
  if(className)e.className=className;
  e.textContent=String(value??'');
  parent.append(e);
  return e;
}
function emptyState(message,error=false){
  const element=byId('exchange-status');
  element.dataset.state=error?'error':'';
  element.textContent=message;
  for(const id of ['jix-observed','jix-holds','jix-bi','jix-learning','jix-count',
    'jix-vaos-source','jix-vyndi-source'])setText(id,'—');
  setText('jix-memory-status','Not verified');
  setText('jix-cognition','Unverified');
  setText('jix-multimodal','Unverified');
  setText('jix-memory-description','No validated memory change or independent learning comparison is recorded.');
  const rows=byId('jix-agent-rows');rows.replaceChildren();
  const row=rows.insertRow();const cell=row.insertCell();cell.colSpan=3;
  cell.textContent='No verified '+current+' report is available.';
  const timeline=byId('jix-communications');timeline.replaceChildren();
  appendText(timeline,'p','A missing archive is an evidence hold, not a successful report.','jix-muted');
}
function renderReport(report){
  if(report?.schemaVersion!=='VAOS_AGENT_EXCHANGE_V1'||!Array.isArray(report.agents)){
    emptyState('Report validation failed. Source data has not been accepted.',true);return;
  }
  const p=report.period||{};
  const periodLabel=String(p.from||'unknown')+' to '+String(p.to||'unknown')+(current==='live'?' (UTC)':'');
  byId('exchange-status').dataset.state='';
  setText('exchange-status',(current==='live'?'On-demand':'Archived '+current)+' observer brief · '+periodLabel+' · '+String(report.generatedAt||'timestamp unavailable'));
  setText('jix-observed',report.summary?.observedAgents);
  setText('jix-holds',report.summary?.heldAgents);
  setText('jix-bi',report.summary?.businessKpisCertified===true?'Qualified':'Not qualified');
  setText('jix-learning',report.summary?.verifiedLearningImprovements===0?'0 verified':'Unverified');
  setText('jix-count',report.agents.length+' sources');
  setText('jix-vaos-source',report.sources?.vaos?.status||'HOLD');
  setText('jix-vyndi-source',report.sources?.vyndi?.status||'HOLD');
  setText('jix-memory-status',report.jarvis?.semanticMemoryUpdated?'Requires verification':'Not promoted');
  setText('jix-memory-description',report.jarvis?.note||
    'Source observations are awaiting independent memory review and do not alter the model.');
  setText('jix-cognition',report.jarvis?.cognitiveImprovementVerified===true?'Verified':'Unverified');
  setText('jix-multimodal',report.jarvis?.multimodalQualified===true?'Qualified':'Unverified');
  const tbody=byId('jix-agent-rows');tbody.replaceChildren();
  const timeline=byId('jix-communications');timeline.replaceChildren();
  for(const agent of report.agents){
    const tr=document.createElement('tr');tbody.append(tr);
    const tdName=tr.insertCell();
    appendText(tdName,'span',agent.id);
    appendText(tdName,'small',agent.system+' · '+(agent.agentAuthored?'Agent-authored':'Observer-derived'),'jix-agent-sub');
    const tdStatus=tr.insertCell();
    const state=appendText(tdStatus,'span',agent.status||'HOLD','jix-status');
    if(agent.status==='OBSERVED')state.classList.add('jix-status--observed');
    const tdGap=tr.insertCell();
    tdGap.textContent=String(agent.shortcoming||'SOURCE_NOT_QUALIFIED').replaceAll('_',' ').toLowerCase();
    const note=document.createElement('div');note.className='jix-note';
    appendText(note,'strong',agent.system+' / '+agent.id);
    appendText(note,'p',String(agent.provenance||'UNVERIFIED')+' · '+
      String(agent.status||'HOLD')+' · Receipt: '+String(agent.jarvisReceipt||'NOT_RECORDED'));
    timeline.append(note);
  }
  const evidence=report.workforceHandoffEvidence;
  if(evidence?.expectedRoles===16&&Array.isArray(evidence.employees)&&evidence.employees.length===16){
    const block=document.createElement('div');block.className='jix-note';
    appendText(block,'strong','VAOS workforce · verified handoff evidence');
    appendText(block,'p',String(evidence.observedRoles)+' of 16 report sources · '+String(evidence.verifiedReportCount??'unavailable')+' verified reports. Checker counts are evidence observed, not online presence.');
    for(const role of evidence.employees){
      appendText(block,'p',String(role.id)+' · authored '+String(role.authoredReportCount??'unverified')+' · checked '+String(role.checkerReviewCount??'unverified'));
    }
    timeline.prepend(block);
  }else appendText(timeline,'p','This archived period predates full workforce handoff evidence.','jix-muted');
  if(!report.agents.length)appendText(timeline,'p','No agent evidence was archived.','jix-muted');
  lastAgents=report.agents;
  if(Number.isFinite(report.summary?.observedAgents))animateNumber(byId('jix-observed'),report.summary.observedAgents);
  if(Number.isFinite(report.summary?.heldAgents))animateNumber(byId('jix-holds'),report.summary.heldAgents);
  renderFleet();
}
async function loadPeriod(period){
  if(!['live','daily','weekly','monthly'].includes(period))return;
  current=period;
  const thisSequence=++sequence;
  periodButtons.forEach(button=>{
    const selected=button.dataset.exchangePeriod===period;
    button.classList.toggle('is-current',selected);
    button.setAttribute('aria-pressed',selected?'true':'false');
  });
  setText('exchange-status',period==='live'?'Collecting live VAOS and VyndiOS evidence…':'Reading '+period+' evidence from the VAOS private archive…');
  try{
    const response=await fetch('/api/agent-exchange?period='+encodeURIComponent(period),{
      credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}
    });
    const payload=await response.json();
    if(thisSequence!==sequence)return;
    if(response.ok){renderReport(payload.data);return;}
    const guidance=response.status===401?'Please sign in to VAOS to access founder reports.'
      :response.status===403?'This intelligence exchange is founder-only.'
      :response.status===404?'No '+period+' report has yet been archived by the scheduled observer.'
      :'Archive unavailable or unverified. '+String(payload.error?.code||'UNKNOWN_ERROR');
    emptyState(guidance,response.status!==404);
  }catch{
    if(thisSequence===sequence)emptyState('The archive could not be reached. No live result can be asserted.',true);
  }
}
periodButtons.forEach(button=>button.addEventListener('click',()=>loadPeriod(button.dataset.exchangePeriod)));
fleetButtons.forEach(button=>button.addEventListener('click',()=>{
  fleetView=button.dataset.fleetView;
  fleetButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fleetView===fleetView)));
  renderFleet();
}));
const heldBtn=byId('jix-held-only');
if(heldBtn){
  heldBtn.addEventListener('click',()=>{
    heldOnly=!heldOnly;
    heldBtn.setAttribute('aria-pressed',String(heldOnly));
    renderFleet();
  });
}
window.addEventListener('keydown',e=>{
  if((e.altKey||e.metaKey)&&e.key.toLowerCase()==='h'&&heldBtn){
    e.preventDefault();heldBtn.click();
  }
});
loadPeriod('daily');
