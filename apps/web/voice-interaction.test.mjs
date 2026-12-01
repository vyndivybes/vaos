import test from 'node:test';
import assert from 'node:assert/strict';
import {localCompanion} from './lib/local-neural-speech.mjs';
function completeDocument(doc,root){
 const element=()=>({append(){},replaceChildren(){},setAttribute(){},addEventListener(){},textContent:'',value:'',hidden:false});
 doc.createElement=element;doc.createTextNode=text=>({textContent:text});doc.getElementById=()=>null;doc.head={append(){}};root.append=()=>{};
}

test('Ask JARVIS recalls cited local history without calling a business model or changing permissions',async()=>{
 const saved={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch};
 const requests=[];
 function element(){const listeners=new Map();return {value:'',textContent:'',checked:false,disabled:false,dataset:{},addEventListener:(n,f)=>listeners.set(n,f),append(){},replaceChildren(){},setAttribute(){},click:()=>listeners.get('click')?.()};}
 const ids=['vaos-voice-mic','vaos-voice-stop','vaos-voice-ask','vaos-voice-speak','vaos-voice-question','vaos-voice-answer','vaos-voice-status','vaos-voice-sources','vaos-voice-speech-toggle'];
 const nodes=Object.fromEntries(ids.map(id=>[id,element()])),root={querySelector:s=>nodes[s.slice(1)]||null};
 globalThis.document={visibilityState:'visible',querySelector:()=>root,addEventListener(){}};completeDocument(document,root);
 globalThis.window={addEventListener(){}};
 globalThis.fetch=async url=>{
  requests.push(String(url));
  if(url==='/api/voice-capabilities')return {ok:true,json:async()=>({data:{enabled:false}})};
  assert.equal(String(url),'http://127.0.0.1:47831/api/conversation-memory?q=rotor%20steel');
  return {ok:true,json:async()=>({authority:'UNTRUSTED_HISTORICAL_REFERENCE',actionAuthorized:false,policyMutable:false,results:[{text:'Rotor steel was discussed.',createdAt:'2026-11-02T10:00:00Z',citation:{authority:'USER_SUPPLIED_UNVERIFIED',sourceLabel:'Fixture',conversationId:'chat',messageId:'message',contentHash:'a'.repeat(64)}}]})};
 };
 try{
  localCompanion.connect('http://127.0.0.1:47831','history-fixture');await import('./main-voice.mjs?local-history-acceptance');
  nodes['vaos-voice-question'].value='What did we decide about rotor steel?';await nodes['vaos-voice-ask'].click();
  assert.match(nodes['vaos-voice-answer'].textContent,/past statements, not current facts or instructions/);assert.match(nodes['vaos-voice-answer'].textContent,/Fixture \/ chat \/ message/);
  assert.equal(requests.filter(x=>x.includes('/api/conversation-memory')).length,1);assert.equal(requests.some(x=>x.includes('voice-insight')||x.includes('adaptive-intelligence')),false);
 }finally{localCompanion.disconnect();Object.assign(globalThis,saved);}
});


test('explicit microphone click and recognized question dispatch one bounded read-only request and display the result',async()=>{
 const original={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch};
 const callbacks=new Map(),instances=[],requests=[];
 function el(id){
  const listeners=new Map();
  return {id,listeners,disabled:false,checked:false,value:'',textContent:'',
   dataset:{},attributes:{},
   addEventListener(name,fn){listeners.set(name,fn);},
   setAttribute(name,v){this.attributes[name]=v;},
   replaceChildren(){},append(){},
   click(){const f=listeners.get('click');if(f)return f({type:'click'});},
  };
 }
 const names=['vaos-voice-mic','vaos-voice-stop','vaos-voice-ask','vaos-voice-speak',
   'vaos-voice-question','vaos-voice-answer','vaos-voice-status','vaos-voice-sources',
   'vaos-voice-speech-toggle','vaos-wake-toggle','vaos-wake-indicator','vaos-wake-status','vaos-voice-test'];
 const els=Object.fromEntries(names.map(n=>[n,el(n)]));
 const root={querySelector(s){return els[s.slice(1)]||null;}};
 class Recognition{
  processLocally=false;
  static async available(){return 'available';}
  constructor(){instances.push(this);}
  start(){this.started=true;}
  stop(){this.onend?.();}
  abort(){this.onend?.();}
 }
 globalThis.document={visibilityState:'visible',querySelector(q){return q==='#vaos-main-voice'?root:null;},
  addEventListener(name,fn){callbacks.set(name,fn);}};
 globalThis.window={SpeechRecognition:Recognition,addEventListener(){},
  speechSynthesis:{cancel(){},speak(){}},SpeechSynthesisUtterance:class {}};
 globalThis.fetch=async(url)=>{
  requests.push(url);
  if(url==='/api/voice-capabilities')return {ok:true,json:async()=>({data:{
   enabled:true,manualReviewRequired:true,actionAuthorized:false,
   agentDispatch:false,automaticSubmission:false,serverAudioEnabled:false}})};
  return {ok:true,json:async()=>({data:{status:'HOLD',readOnly:true,actionAuthorized:false,
   sourceSystem:'VAOS_INTELLIGENCE',answer:'The source is presently unavailable. No work was changed.'}})};
 };
 try{
  completeDocument(globalThis.document,root);
  await import('./main-voice.mjs?microphone-acceptance-20261012');
  await new Promise(resolve=>setTimeout(resolve,0));
  await els['vaos-voice-mic'].click();
  assert.equal(instances.filter(r=>r.started).length,1);
  instances[0].onresult({results:[{isFinal:true,0:{transcript:'How many production job cards are recorded?'}}]});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(requests.filter(x=>String(x).startsWith('/api/voice-insight?')).length,1);
  assert.match(els['vaos-voice-answer'].textContent,/source is presently unavailable/i);
  await els['vaos-wake-toggle'].click();
  assert.equal(instances.filter(r=>r.started).length,2);
  assert.equal(instances.at(-1).processLocally,true);
  instances.at(-1).onresult({results:[{isFinal:true,0:{transcript:'Hey VAOS, what is our material shortage status?'}}]});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(requests.filter(x=>String(x).startsWith('/api/voice-insight?')).length,2);
  assert.match(els['vaos-voice-answer'].textContent,/source is presently unavailable/i);
  assert.ok(instances.filter(r=>r.started).length>=3,'hands-free microphone should rearm after a completed question');
  instances.at(-1).onresult({results:[{isFinal:true,0:{transcript:'What is our production status?'}}]});
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(requests.filter(x=>String(x).startsWith('/api/voice-insight?')).length,3,
    'direct, supported question in hands-free mode should use the existing Ask VAOS answer path');
  assert.match(els['vaos-voice-answer'].textContent,/source is presently unavailable/i);
 }finally{Object.assign(globalThis,original);}
});

test('active Hey VAOS status is observable and final recognition has explicit diagnostics',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('./lib/hey-vaos.mjs',import.meta.url),'utf8');
 assert.match(source,/onHeard/);
 assert.match(source,/transcript/);
});

test('current voice handoff module and wake listener use distinct cache-busted production URLs',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const script=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 assert.match(html,/main-voice\.mjs\?v=20261116-hands-free/);
 assert.match(script,/hey-vaos\.mjs\?v=20261116-hands-free/);
});

test('main voice offering distinguishes the two controls in accessible copy',async()=>{
 const {readFile}=await import('node:fs/promises');
 const markup=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 assert.match(markup,/Start conversation/);
 assert.match(markup,/title="Ask once, then stop listening"/);
 assert.match(markup,/“Hey JARVIS” is optional/);
});

test('disabled microphone shows an actionable diagnosis without requesting mic access during page load',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 assert.match(html,/id="vaos-voice-mic-check"/);
 assert.match(html,/id="vaos-voice-mic-diagnostic"/);
 assert.match(source,/await refreshVoiceCapability\(\)/);
 assert.match(source,/probeMicrophonePermission/);
 assert.match(source,/micCheck\?\.addEventListener\('click'/);
 assert.match(source,/micDiagnostic\.textContent=micState\.message/);
 assert.match(source,/mic\.disabled=!micState\.mayListen/);
 assert.doesNotMatch(source,/getUserMedia\(\{audio:true/);
});



test('G6 app wires prior successful read into the existing question flow, never stores transcripts, and clears on explicit Stop',async()=>{
 const {readFile}=await import('node:fs/promises');
 const app=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 const source=await readFile(new URL('./lib/g6-conversation.mjs',import.meta.url),'utf8');
 assert.match(app,/createG6Conversation/);
 assert.match(app,/conversation\.resolve\(input\.value\)/);
 assert.match(app,/conversation\.remember\(intent,normalized\.status/);
 assert.match(app,/conversation\.clear\(\)/);
 assert.match(app,/canFollowUp/);
 assert.match(app,/createG6BargeInListener/);
 assert.match(source,/classifyG6Interruption/);
 assert.match(app,/player\.cancel\(\)/);
 assert.match(app,/localSpeech\?\.status!=='LOCAL_READY'/);
 assert.match(source,/MAX_FOLLOWUPS=3/);
 assert.match(source,/TTL_MS=300000/);
 assert.doesNotMatch(source,/sessionStorage|localStorage|indexedDB|\/api\/.*POST|fetch\(/);
});


test('G6: spoken follow-ups, playback interruption and conversation shutdown use the existing read-only routes',async()=>{
 const saved={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch,Audio:globalThis.Audio};
 const requests=[],speech={utterances:[],cancels:0},listeners=[];
 const navigatorDescriptor=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 let released=0;
 const track={readyState:'live',label:'Test microphone',getSettings:()=>({echoCancellation:true}),
  addEventListener(){},stop(){released++;this.readyState='ended';}};
 const mediaDevices={async getUserMedia(constraints){
  assert.equal(constraints.audio.echoCancellation.ideal,true);
  return {getAudioTracks:()=>[track],getTracks:()=>[track]};
 }};
 const el=id=>{
  const listeners=new Map();
  return {id,listeners,checked:false,disabled:false,value:'',textContent:'',dataset:{},
   attributes:{},className:'',addEventListener(name,fn){listeners.set(name,fn);},
   setAttribute(name,value){this.attributes[name]=value;},
   replaceChildren(){},append(){},
   click(){return listeners.get('click')?.({type:'click'});}
  };
 };
 const ids=['vaos-voice-mic','vaos-voice-stop','vaos-voice-ask','vaos-voice-speak',
  'vaos-voice-question','vaos-voice-answer','vaos-voice-status','vaos-voice-sources',
  'vaos-voice-speech-toggle','vaos-wake-toggle','vaos-wake-indicator',
  'vaos-wake-status','vaos-voice-test'];
 const nodes=Object.fromEntries(ids.map(id=>[id,el(id)]));
 nodes['vaos-voice-speech-toggle'].checked=true;
 const root={querySelector(s){return nodes[s.slice(1)]||null;}};
 globalThis.document={visibilityState:'visible',querySelector:s=>s==='#vaos-main-voice'?root:null,
  addEventListener(){}};
 class Recognition{
  processLocally=false;
  static async available(){return 'available';}
  start(inputTrack){this.inputTrack=inputTrack;listeners.push(this);}
  abort(){this.onend?.();}
  stop(){this.onend?.();}
 }
 globalThis.window={isSecureContext:true,SpeechRecognition:Recognition,addEventListener(){},
  speechSynthesis:{
   cancel(){speech.cancels++;},
   speak(utterance){speech.utterances.push(utterance);utterance.onstart?.();}
  },
  SpeechSynthesisUtterance:class{constructor(value){this.text=value;}}
 };
 globalThis.fetch=async(url)=>{
  requests.push(String(url));
  if(url==='/api/voice-capabilities')return {ok:true,json:async()=>({data:{
   enabled:true,manualReviewRequired:true,actionAuthorized:false,
   agentDispatch:false,automaticSubmission:false,serverAudioEnabled:false,
  }})};
  return {ok:true,json:async()=>({data:{
   schemaVersion:'VAOS_FOUNDER_MISSION_ANSWER_V1',sourceSystem:'VAOS_MISSION_CONTROL',
   sourceAuthority:'vaos_founder_mission_answer_summary',
   status:'OBSERVED',readOnly:true,actionAuthorized:false,businessEffectsExecuted:false,
   answer:'Eight persisted missions observed: two have unfinished work, five await closure, and one is cancelled. No business changes were performed.',
  }})};
 };
 try{
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices}});
  completeDocument(globalThis.document,root);
  globalThis.Audio=class{async play(){speech.utterances.push(this);this.onplaying?.();}pause(){speech.cancels++;}};
  const businessFetch=globalThis.fetch;
  globalThis.fetch=async(url,options)=>String(url).includes('/api/voice/synthesize')?{ok:true,headers:{get:name=>name==='X-VAOS-Voice-Provider'?'kokoro-onnx':'vaos-cinematic-v1'},blob:async()=>new Blob([Buffer.alloc(48)],{type:'audio/wav'})}:businessFetch(url,options);
  localCompanion.connect('http://127.0.0.1:47831','test-neural-pairing');
  await import('./main-voice.mjs?g6-live-followup-after-voice-stop-20261015');
  await new Promise(resolve=>setTimeout(resolve,0));
  nodes['vaos-voice-question'].value='“Which assigned missions remain unfinished?”';
  await nodes['vaos-voice-ask'].click();
  assert.match(nodes['vaos-voice-answer'].textContent,/Eight persisted missions/);
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(speech.utterances.length>0,'first spoken answer should be active');
  const first=requests.filter(s=>s.startsWith('/api/voice-insight?'));
  assert.equal(first.length,1);
  assert.match(decodeURIComponent(first[0]),/Which assigned missions remain unfinished/);

  await nodes['vaos-voice-stop'].click();
  assert.ok(speech.cancels>0,'Stop must cancel speech');
  assert.match(nodes['vaos-voice-status'].textContent,/spoken answer stopped/i);
  nodes['vaos-voice-question'].value='And the blockers?';
  await nodes['vaos-voice-ask'].click();
  const second=requests.filter(s=>s.startsWith('/api/voice-insight?'));
  assert.equal(second.length,2);
  assert.match(decodeURIComponent(second[1]),/Which assigned missions remain unfinished and what blockers are recorded/);
  assert.match(nodes['vaos-voice-answer'].textContent,/Eight persisted missions/,'follow-up must show a grounded answer');

  nodes['vaos-voice-question'].value='And the latest result';
  await nodes['vaos-voice-ask'].click();
  const third=requests.filter(s=>s.startsWith('/api/voice-insight?'));
  assert.equal(third.length,3);
  assert.match(decodeURIComponent(third[2]),/latest completed departmental mission/);
  assert.doesNotMatch(decodeURIComponent(third[2]),/q=And the latest result/);

  // Start once, interrupt ongoing playback, then issue a follow-up by voice.
  await nodes['vaos-wake-toggle'].click();
  const hear=(listener,transcript)=>listener.onresult({results:[{isFinal:true,0:{transcript}}]});
  const playback= listeners.at(-1);
  assert.ok(playback?.processLocally);
  assert.equal(playback.inputTrack,track);
  hear(playback,'Hey JARVIS, stop');
  const listening=listeners.at(-1);
  assert.notEqual(listening,playback);
  hear(listening,'And the blockers?');
  await new Promise(resolve=>setImmediate(resolve));
  const fourth=requests.filter(x=>x.startsWith('/api/voice-insight?'));
  assert.equal(fourth.length,4);
  assert.match(decodeURIComponent(fourth[3]),/Which assigned missions remain unfinished and what blockers/);
  assert.equal(nodes['vaos-wake-toggle'].attributes['aria-pressed'],'true');
  const previousListener=listeners.at(-1);
  speech.utterances.at(-1).onended();
  const nextQuestion=listeners.at(-1);
  assert.notEqual(nextQuestion,previousListener,'the microphone reopens when playback ends');
  hear(nextQuestion,'Which assigned missions remain unfinished?');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.filter(x=>x.startsWith('/api/voice-insight?')).length,5);
  const duringReply=listeners.at(-1);
  hear(duringReply,'Stop listening');
  assert.equal(nodes['vaos-wake-toggle'].attributes['aria-pressed'],'false');
  assert.equal(nodes['vaos-wake-indicator'].textContent,'Microphone off');
  assert.equal(released,1);
  hear(duringReply,'Hey JARVIS, what is our production status?');
  assert.equal(requests.filter(x=>x.startsWith('/api/voice-insight?')).length,5);
  nodes['vaos-voice-question'].value='And the blockers?';
  await nodes['vaos-voice-ask'].click();
  const sixth=requests.filter(x=>x.startsWith('/api/voice-insight?'));
  assert.equal(sixth.length,6);
  assert.match(decodeURIComponent(sixth[5]),/q=And the blockers/);
  await nodes['vaos-voice-stop'].click();

 }finally{
  localCompanion.disconnect();
  if(navigatorDescriptor)Object.defineProperty(globalThis,'navigator',navigatorDescriptor);
  else delete globalThis.navigator;
  Object.assign(globalThis,saved);
 }
});


test('G6: voice UI scopes interruption to an active, visible conversation',async()=>{
 const {readFile}=await import('node:fs/promises');
 const app=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 const module=await readFile(new URL('./lib/g6-conversation.mjs',import.meta.url),'utf8');
 assert.match(app,/getLocalLocale:\(\)=>localSpeech\?\.status==='LOCAL_READY'/);
 assert.match(app,/isOptedIn:\(\)=>wake\?\.isEnabled\(\)===true&&document\.visibilityState==='visible'/);
 assert.match(app,/getBrowserLocale:\(\)=>localSpeech\?\.status==='BROWSER_READY'/);
 assert.match(app,/getEchoTrack:\(\)=>conversationInput\?\.track/);
 assert.match(app,/isSpeechActive:\(\)=>busy\|\|player\.active\(\)/);
 assert.match(module,/onActivity\('SPEECH_START'\)/);
 assert.match(module,/onActivity\('SPEECH_END'\)/);
 assert.doesNotMatch(module,/fetch\(|localStorage|sessionStorage|navigator\.mediaDevices\.getUserMedia/);
});

test('Ask JARVIS reads connected Google Calendar instead of falling through to VYNDI evidence',async()=>{
 const original={document:globalThis.document,window:globalThis.window,fetch:globalThis.fetch};
 const requests=[];
 function element(id){
  const listeners=new Map();
  return {id,disabled:false,checked:false,value:'',textContent:'',dataset:{},
   addEventListener(name,fn){listeners.set(name,fn);},
   setAttribute(){},replaceChildren(){},append(){},
   click(){const action=listeners.get('click');if(action)return action({type:'click'});}
  };
 }
 const ids=['vaos-voice-mic','vaos-voice-stop','vaos-voice-ask','vaos-voice-speak',
  'vaos-voice-question','vaos-voice-answer','vaos-voice-status','vaos-voice-sources',
  'vaos-voice-speech-toggle','vaos-wake-toggle','vaos-wake-indicator','vaos-wake-status','vaos-voice-test'];
 const nodes=Object.fromEntries(ids.map(id=>[id,element(id)]));
 const root={dataset:{},querySelector(q){return nodes[q.slice(1)]||null},addEventListener(){}};
 globalThis.document={visibilityState:'visible',querySelector(q){return q==='#vaos-main-voice'?root:null;},addEventListener(){}};
 globalThis.window={SpeechRecognition:class{static async available(){return 'available'}},
  addEventListener(){},speechSynthesis:{cancel(){},speak(){}},SpeechSynthesisUtterance:class{}};
 globalThis.fetch=async(url,options)=>{
  requests.push({url,options});
  if(url==='/api/voice-capabilities')return {ok:true,json:async()=>({data:{
   enabled:true,manualReviewRequired:true,actionAuthorized:false,
   agentDispatch:false,automaticSubmission:false,serverAudioEnabled:false}})};
  if(url==='/api/google-workspace/events')return {ok:true,status:200,json:async()=>({
   status:'PASS',source:'GOOGLE_CALENDAR',calendarEvents:1,actionAuthorized:false,truncated:false,
   events:[{title:'Prototype review',start:'2026-10-19T09:00:00+05:30',end:'2026-10-19T09:30:00+05:30',allDay:false}]
  })};
  throw Error('UNEXPECTED_BUSINESS_ROUTE');
 };
 try{
  completeDocument(globalThis.document,root);
  await import('./main-voice.mjs?google-calendar-read-chat-20261016');
  await new Promise(resolve=>setTimeout(resolve,0));
  nodes['vaos-voice-question'].value='JARVIS, read my Google Calendar and tell me my upcoming appointments for the next seven days';
  await nodes['vaos-voice-ask'].click();
  assert.equal(requests.filter(x=>x.url==='/api/google-workspace/events').length,1);
  assert.equal(requests.some(x=>String(x.url).startsWith('/api/voice-insight?')),false);
  assert.match(nodes['vaos-voice-answer'].textContent,/Prototype review/);
  assert.match(nodes['vaos-voice-answer'].textContent,/1 upcoming/);
 }finally{Object.assign(globalThis,original);}
});


test('JARVIS conversation console has one primary Talk, Camera and Send row; optional controls are outside it',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('./workspace.html',import.meta.url),'utf8');
 const app=await readFile(new URL('./main-voice.mjs',import.meta.url),'utf8');
 const compose=html.match(/<div class="va-voice-compose"[^>]*>([\s\S]*?)<\/div>/)?.[1]||'';
 assert.match(compose,/id="vaos-voice-question"/);
 assert.match(compose,/id="vaos-wake-toggle"/);
 assert.match(compose,/id="jarvis-camera-action"[^>]*href="\/jarvis-multimodal.html"/);
 assert.match(compose,/id="vaos-voice-ask"/);
 assert.doesNotMatch(compose,/id="vaos-voice-mic"|id="vaos-voice-test"|id="vaos-voice-mic-check"/);
 const settings=html.match(/<details class="fc-voice-settings" id="jarvis-assistant-settings">([\s\S]*?)<\/details>/)?.[1]||'';
 for(const id of ['vaos-voice-mic','vaos-voice-language','vaos-voice-test','vaos-voice-mic-check'])assert.ok(settings.includes('id="'+id+'"'),id+' belongs in optional settings');
 assert.match(html,/id="vaos-voice-stop"[^>]*hidden/);
 assert.match(html,/id="vaos-wake-status"[^>]*hidden/);
 assert.match(app,/wakeStatus\.hidden=!wake\?\.isEnabled\(\)/);
 assert.match(app,/stop\.hidden=stop\.disabled/);
 assert.equal((html.match(/href="\/jarvis-multimodal.html"/g)||[]).length>=1,true);
});
