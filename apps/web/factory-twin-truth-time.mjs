/**
 * Factory Twin: Truth / Trust / Time
 *
 * Truth: all geometric workcells, synthetic flows and KPIs remain scenarios.
 * Trust: enterprise aggregates are not signed, asset-level MES/OT evidence.
 * Time: a recent read attempt is not a recent physical observation.
 *
 * Never elevate caller-supplied sourceVerified or productionWriteAuthorized flags.
 * This module adds zero credentials, subscriptions or business mutations.
 */
const AGGREGATE_RECENT_MS=30*60*1000;
const CHECK_RECENT_MS=2*60*1000;
const safeTimestamp=value=>{
 if(typeof value!=='string'||!value.trim())return null;
 const timestamp=Date.parse(value);
 return Number.isFinite(timestamp)?timestamp:null;
};
const validTime=(value,now)=>Number.isFinite(value)&&value>=0&&value<=now;
export function makeTruthTrustTimeSnapshot(source,{now=Date.now(),checkedAt=null}={}){
 const current=Number.isFinite(now)&&now>=0?now:Date.now();
 const checked=validTime(checkedAt,current)?checkedAt:null;
 const observed=safeTimestamp(source?.observedAt);
 const age=validTime(observed,current)?current-observed:null;
 const count=Number.isSafeInteger(source?.observedFamilies)&&source.observedFamilies>=0
  ?source.observedFamilies:0;
 const expected=Number.isSafeInteger(source?.expectedFamilies)&&source.expectedFamilies>=0
  ?source.expectedFamilies:0;
 const hasAggregate=source?.status==='OBSERVED'&&count>0;
 const aggregateCode=!hasAggregate?'HOLD':age===null?'TIME_UNKNOWN':
  age>AGGREGATE_RECENT_MS?'STALE_AGGREGATE':'AGGREGATE_OBSERVED';
 const checkCode=checked===null?'NOT_CHECKED':
  current-checked>CHECK_RECENT_MS?'STALE_CHECK':'RECENT_CHECK';
 return Object.freeze({
  truth:Object.freeze({code:'SCENARIO',label:'Scenario, not physical telemetry',
   description:'The factory, machinery, movements and production values are simulated.'}),
  trust:Object.freeze({code:'UNVERIFIED',label:'Physical source unverified',
   description:'An authenticated enterprise BI read cannot certify a PLC, MES, AI agent or factory asset.'}),
  time:Object.freeze({code:checkCode,checkedAt:checked,
   label:checkCode==='NOT_CHECKED'?'No source check':checkCode==='STALE_CHECK'?
    'Source check overdue':'Enterprise source checked recently'}),
  enterprise:Object.freeze({code:aggregateCode,observedAt:age===null?null:observed,
   ageMs:age,observedFamilies:count,expectedFamilies:expected}),
  physicalFactoryVerified:false,agentHealthVerified:false,productionWriteAuthorized:false
 });
}
const $=id=>document.getElementById(id);
const formatIST=value=>new Intl.DateTimeFormat('en-IN',{
 timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
}).format(new Date(value))+' IST';
export function setupTruthTrustTime({readSourceHealth,now=()=>Date.now(),
  setTimer=setInterval,clearTimer=clearInterval}={}){
 const truth=$('ft-ttt-truth'),trust=$('ft-ttt-trust'),time=$('ft-ttt-time');
 const source=$('ft-ttt-source'),evidence=$('ft-ttt-evidence');
 const refreshButton=$('ft-ttt-refresh'),clock=$('ft-ttt-clock');
 if(!truth||!trust||!time||!source||!evidence||!refreshButton||!clock||
  typeof readSourceHealth!=='function')return ()=>{};
 let alive=true,busy=false,lastPacket=null,lastCheck=null;
 function paint(){
  const current=now(),state=makeTruthTrustTimeSnapshot(lastPacket,{now:current,checkedAt:lastCheck});
  truth.textContent='SCENARIO';
  trust.textContent=state.trust.code;
  time.textContent=state.time.code==='NOT_CHECKED'?'NOT CHECKED':
   state.time.code==='STALE_CHECK'?'CHECK OVERDUE':'RECENT CHECK';
  clock.textContent=formatIST(current);
  source.textContent='ENTERPRISE AGGREGATES · '+state.enterprise.code.replaceAll('_',' ')+
   ' · '+state.enterprise.observedFamilies+'/'+state.enterprise.expectedFamilies+
   ' families; not MES, equipment or agent telemetry';
  const lastCheckText=lastCheck===null?'none':formatIST(lastCheck);
  const observedText=state.enterprise.observedAt===null?'no valid timestamp':
   formatIST(state.enterprise.observedAt);
  evidence.textContent='Last read attempt: '+lastCheckText+
   '. Enterprise aggregate observed: '+observedText+'. Physical plant source: NOT VERIFIED. '+
   'Agent health: NOT VERIFIED. Purchasing and external communications: founder approval required. '+
   'No robot, PLC, production or ERP writes from this dashboard.';
  source.dataset.status=state.enterprise.code;
  time.dataset.status=state.time.code;
 }
 async function refresh(){
  if(!alive||busy)return;
  busy=true;refreshButton.disabled=true;
  source.textContent='Checking authenticated enterprise aggregates…';
  try{lastPacket=await readSourceHealth()}
  catch{lastPacket=null}
  finally{
   if(alive){lastCheck=now();busy=false;refreshButton.disabled=false;paint()}
  }
 }
 function tick(){
  if(!alive)return;
  paint();
  if(!document.hidden&&(lastCheck===null||now()-lastCheck>=60_000))void refresh();
 }
 const onRefresh=()=>{void refresh()};
 const onVisibility=()=>{if(!document.hidden)tick()};
 refreshButton.addEventListener('click',onRefresh);
 document.addEventListener('visibilitychange',onVisibility);
 const interval=setTimer(tick,15_000);
 paint();void refresh();
 return ()=>{
  alive=false;clearTimer(interval);refreshButton.removeEventListener('click',onRefresh);
  document.removeEventListener('visibilitychange',onVisibility);
 };
}
