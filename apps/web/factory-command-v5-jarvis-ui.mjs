import {factoryQueryIntent,answerFactoryQuery,formatDesMaterialBalance} from './factory-command-v5-jarvis.mjs';
import {simulateStochasticFactoryDes} from './factory-twin-des-v3.mjs';
import {simulateCarbonFactory} from './factory-twin-carbon-sim-v2.mjs';
import {evaluateFactoryInvestment,simulateInvestmentRisk} from './factory-command-v5-economics.mjs';
import {optimizeFactoryResources} from './factory-command-v5-optimization.mjs';
import {evaluateFactorySustainability} from './factory-command-v5-sustainability.mjs';
import {evaluateMaintenanceScenario} from './factory-command-v5-maintenance.mjs';
import {replayFactoryTimeline} from './factory-command-v5-replay.mjs';
import {prepareLocalSpeech} from './lib/local-speech.mjs';
import {createWakeListener} from './lib/hey-vaos.mjs';
import {createNeuralSynthesis,NeuralUtterance,mountNeuralConnection,speechOutputReady,authorizeVoiceOutput,voiceOutputAuthorized,neuralSpeechFailureMessage} from './lib/local-neural-speech.mjs';
import {createVoiceReadback} from './lib/voice-readback.mjs';

export async function requestFactoryDesignGuidance(question, { fetcher = fetch, signal } = {}) {
 const task = /^design guidance:\s*(.+)$/i.exec(question.trim())?.[1];
 if(!task)return null;
 const response=await fetcher('/api/design-guidance',{
  method:'POST',credentials:'same-origin',signal,
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({task:'Factory Digital Twin UI: '+task})
 });
 if(!response.ok)return 'Factory design guidance is unavailable.';
 const {data}=await response.json();
 const guidance=data?.actionAuthorized===false&&Array.isArray(data.skills)
  ? data.skills.map(skill=>skill.guidance).join(' '):'';
 return guidance ? 'Design guidance. '+guidance : 'No design skill matched this question.';
}

export function setupFactoryJarvis(root,{readSalesEvidence=()=>null}={}){
 const $=id=>root.getElementById(id);
 const form=$('command-jarvis-form'),question=$('command-jarvis-question'),answer=$('command-jarvis-answer'),status=$('command-jarvis-status');
 const listen=$('command-jarvis-listen'),stop=$('command-jarvis-stop'),speak=$('command-jarvis-speak'),auto=$('command-jarvis-auto');
 const panelLink=$('command-jarvis-panel');
 let disposed=false,locale=null,voiceGeneration=0,lastAnswer='',designRequest=null;
 const fields=id=>{
  const node=$(id);if(!node?.checkValidity())return null;
  return Object.fromEntries([...new FormData(node)].map(([k,v])=>[k,k==='assetId'?v:Number(v)]));
 };
 const capacity=()=>fields('command-capacity-form');
 const fmt=n=>n===null?'unavailable':Number(n.toFixed(2)).toLocaleString('en-IN');
 const money=n=>n===null?'unavailable':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
 const readers={
  salesEvidence:readSalesEvidence,
  materialBalance:()=>{const v=fields('command-des-form');return v?formatDesMaterialBalance(simulateStochasticFactoryDes({...v,replications:10})):null},
  capacity:()=>{const b=capacity(),r=b&&simulateCarbonFactory(b);return r?.status==='SCENARIO'?r.goodBicyclesPerShift+' good bicycles per shift, '+r.projectedGoodPerMonth+' per month. Limiting factor: '+r.constraint+'.':null},
  investment:()=>{const b=capacity(),v=fields('command-investment-form'),c=b&&simulateCarbonFactory(b);if(!v||c?.status!=='SCENARIO')return null;
   const i={...v,monthlyCapacity:c.projectedGoodPerMonth},r=evaluateFactoryInvestment(i),risk=simulateInvestmentRisk(i,i);
   return r.status==='SCENARIO'?'Monthly operating surplus '+money(r.monthlyOperatingSurplus)+'. Break-even units '+(r.breakEvenUnits??'unavailable')+'. '+(risk.status==='SCENARIO'?'Loss in '+fmt(risk.lossPercent)+' percent of hypothetical samples.':'Risk inputs unavailable.'):null},
  optimization:()=>{const b=capacity(),v=fields('command-optimization-form'),r=b&&v&&optimizeFactoryResources(b,v);return r?.status==='SCENARIO'?'Recommended scenario: '+r.recommendation.autoclaves+' autoclaves, '+r.recommendation.stations+' assembly stations, '+r.recommendation.monthlyOutput+' good bicycles per month. Additional equipment cost '+money(r.recommendation.incrementalCapex)+'. Unmet target '+r.recommendation.shortfall+'.':null},
  sustainability:()=>{const b=capacity(),v=fields('command-sustainability-form'),r=b&&v&&evaluateFactorySustainability(b,v);return r?.status==='SCENARIO'?fmt(r.shift.totalKwh)+' kilowatt hours per shift, '+fmt(r.shift.gridEmissionsKg)+' kilograms of estimated electricity-related carbon dioxide equivalent, '+fmt(r.shift.cuttingWasteKg)+' kilograms of cutting waste. Not a verified carbon footprint.':null},
  maintenance:()=>{const v=fields('ops-maintenance-scenario-form'),r=v&&evaluateMaintenanceScenario(v);return r?.status==='SCENARIO'?r.assetId+'. MTBF '+fmt(r.mtbfHours)+' hours, MTTR '+fmt(r.mttrHours)+' hours. Next modeled review in '+fmt(r.nextReviewOperatingHours)+' operating hours. Not an approved maintenance interval.':null},
  replay:()=>{const r=replayFactoryTimeline(Number($('ops-factory-timeline').value));return r.status==='SCENARIO'?'Synthetic shift minute '+r.minute+'. '+r.wip+' work in progress, '+r.qualityHolds+' quality holds, '+r.dispatched+' dispatched, '+r.downtimeMinutes+' asset downtime minutes.':null}
 };
 const synthesis=createNeuralSynthesis();
 const player=createVoiceReadback({synthesis,UtteranceClass:NeuralUtterance,startTimeout:60000,
  onState:s=>{if(s==='SPEAKING')status.textContent='Playing JARVIS neural voice.'},
  onError:code=>{status.textContent=neuralSpeechFailureMessage(code)+' Text answer remains available.'},
  onFinished:()=>{if(!disposed)wake.resume()}});
 const RecognitionClass=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
 const wake=createWakeListener({RecognitionClass,isVisible:()=>!disposed&&!root.hidden,
  validateQuestion:q=>factoryQueryIntent(q)!==null,
  configureRecognition:r=>{if(!locale||!('processLocally' in r))throw Error('LOCAL_REQUIRED');r.processLocally=true;r.lang=locale},
  onStatus:s=>{status.textContent=s},
  onChange:s=>{listen.disabled=s.enabled;stop.disabled=!s.enabled&&!player.active()},
  onDraft:q=>{question.value=q},
  onConfirm:q=>submit(q),
 });
 function readAloud(){
  if(!lastAnswer||!speechOutputReady()||!voiceOutputAuthorized()){status.textContent='Neural speech unavailable or not authorized. Text answer remains available.';return false}
  wake.pause();const started=player.speak(lastAnswer);stop.disabled=false;return started;
 }
 async function submit(q){
  player.cancel();
  designRequest?.abort();designRequest=null;
  let r;
  if(/^design guidance:\s*\S/i.test(q.trim())){
   const controller=new AbortController();designRequest=controller;
   lastAnswer='';speak.disabled=true;panelLink.hidden=true;
   answer.textContent='Checking design guidance…';
   let advice;
   try{advice=await requestFactoryDesignGuidance(q,{signal:controller.signal});}
   catch{advice='Factory design guidance is unavailable.';}
   if(disposed||controller.signal.aborted)return;
   designRequest=null;
   r={answer:advice,panel:null};
  }else r=answerFactoryQuery(q,readers);
  // Business figures stay in the page; neural readback may use a remote provider.
  lastAnswer=r.kind==='salesEvidence'?'':r.answer;answer.textContent=r.answer;
  panelLink.hidden=!r.panel;if(r.panel)panelLink.href='#'+r.panel;else panelLink.removeAttribute('href');
  speak.disabled=!lastAnswer;
  if(lastAnswer&&auto.checked&&readAloud())return;
  wake.resume();
 }
 form.onsubmit=e=>{e.preventDefault();wake.pause();submit(question.value)};
 speak.onclick=()=>{if(authorizeVoiceOutput())readAloud()};
 auto.onchange=()=>{if(auto.checked&&!authorizeVoiceOutput())auto.checked=false};
 listen.onclick=async()=>{
  const generation=++voiceGeneration;listen.disabled=false;status.textContent='Checking on-device English speech recognition.';
  const ready=await prepareLocalSpeech(RecognitionClass,'en');
  if(disposed||generation!==voiceGeneration)return;
  if(ready.status!=='LOCAL_READY'){status.textContent='On-device recognition unavailable. Type a question. No remote microphone fallback.';return}
  locale=ready.locale;wake.enable();
 };
 stop.onclick=()=>{voiceGeneration++;wake.disable();player.cancel();stop.disabled=true;status.textContent='Voice stopped.'};
 const visibility=()=>{if(root.hidden){voiceGeneration++;wake.onVisibilityChange();player.cancel();stop.disabled=true}};
 root.addEventListener('visibilitychange',visibility);
 mountNeuralConnection($('command-jarvis-voice-settings'));
 return ()=>{disposed=true;designRequest?.abort();voiceGeneration++;wake.disable();player.cancel();synthesis.dispose();root.removeEventListener('visibilitychange',visibility)};
}
